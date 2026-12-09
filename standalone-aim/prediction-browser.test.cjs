const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium,firefox}=require('playwright-core');
const root=__dirname,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const name=process.env.AIM_BROWSER||'chromium',browser=await(name==='firefox'?firefox.launch({headless:true}):chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']}));
 const report={status:'failed',browser:name,mode:'real controller/Wasm; deterministic clock, synthetic spear scene; no server hit-rate claim',controller_sha256:sha(fs.readFileSync(path.join(root,'controller.js'))),wasm_sha256:sha(fs.readFileSync(path.join(root,'dist/standalone_visual_aim.wasm')))};
 try{
  const page=await browser.newPage({viewport:{width:640,height:400}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.setContent('<style>body{margin:0}canvas{display:block;width:640px;height:400px}</style><canvas id="can" width="640" height="400"></canvas>');
  await page.evaluate(()=>{
   const state=globalThis.fixture={clock:1000,age:0,frozen:null,vector:null,angle:null};let serial=0;const frames=new Map();
   Object.defineProperty(performance,'now',{value:()=>state.clock});
   globalThis.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
   state.step=dt=>{state.clock+=dt;const callbacks=[...frames.values()];frames.clear();for(const fn of callbacks)fn(state.clock);};
   state.own=t=>({x:1000+60*t,y:1000-20*t});
   state.target=t=>({x:1150,y:t<=1?960+100*t:1060-100*(t-1)});
   globalThis.__standaloneAimRead=()=>{
    const at=state.frozen??state.clock-state.age,t=(at-1000)/1000,own=state.own(t),target=state.target(t);
    return{at,ownId:7,ownX:own.x,ownY:own.y,cameraX:320-own.x,cameraY:200-own.y,scale:1,viewWidth:640,viewHeight:400,inputOriginX:321,inputOriginY:200,inputRatioX:1,inputRatioY:1,speed:500,range:600,weapon:5,players:[{id:9,entityId:0,generation:1,...target}]};
   };
   globalThis.__standaloneAimSetVector=(x,y)=>state.vector=Number.isFinite(x)?{x,y}:null;
   globalThis.__standaloneAimSyncAngle=(x,y)=>state.angle=Math.atan2(y,x);
  });
  await page.addScriptTag({content:fs.readFileSync(path.join(root,'dist/standalone-visual-aim.user.js'),'utf8')});await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim);
  await page.mouse.move(470,160);await page.keyboard.press('Space');
  await page.evaluate(()=>{for(let i=0;i<55;i++)fixture.step(20);});
  async function check(){
   const sample=await page.evaluate(()=>{const shot=__standaloneVisualAim.shot,t=(fixture.clock-1000)/1000;return{status:__standaloneVisualAim.status,shot,expected:fixture.target(t+0.08+shot.flightSeconds),launch:fixture.own(t+0.08),vector:fixture.vector};});
   const s=sample.shot;assert.equal(sample.status,'tracking');assert.equal(s.speed,500);assert.equal(s.target.id,9);
   assert.ok(Math.hypot(s.impactWorld.x-sample.expected.x,s.impactWorld.y-sample.expected.y)<0.01,'spear intercept follows reversal at current time');
   assert.ok(Math.hypot(s.launchWorld.x-sample.launch.x,s.launchWorld.y-sample.launch.y)<0.01,'own motion and snapshot age share one time base');
   assert.ok(Math.abs(Math.hypot(sample.vector.x,sample.vector.y)-500*s.flightSeconds)<1e-5);
   assert.ok(Math.abs(s.nativeAngle-Math.atan2(sample.vector.y,sample.vector.x))<1e-10,'displayed point and native aim agree');return sample;
  }
  report.reversal=await check();assert.ok(report.reversal.shot.prediction.vy< -99);
  await page.evaluate(()=>{fixture.age=60;for(let i=0;i<12;i++)fixture.step(20);});
  report.agedSnapshot=await check();assert.ok(Math.abs(report.agedSnapshot.shot.prediction.snapshotAgeSeconds-0.06)<1e-9);
  await page.evaluate(()=>{fixture.frozen=fixture.clock-fixture.age;for(let i=0;i<3;i++)fixture.step(20);});
  report.duplicateFrame=await check();assert.ok(report.duplicateFrame.shot.prediction.vy< -99,'duplicate renderer reads preserve velocity');
  await page.mouse.down();await page.evaluate(()=>{fixture.frozen=null;fixture.age=0;fixture.clock+=10;});await page.mouse.up();
  const edge=await page.evaluate(()=>({at:__standaloneVisualAim.shot.at,clock:fixture.clock}));assert.equal(edge.at,edge.clock,'release refreshes native direction before the next animation frame');report.release=edge;
  await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);assert.equal(await page.evaluate(()=>fixture.vector),null);assert.equal(await page.locator('[data-visual-aim-guides]').count(),0);assert.deepEqual(errors,[]);
  report.status='passed';
 }catch(e){report.failure=e.stack;process.exitCode=1;}
 finally{fs.writeFileSync(path.join(root,'dist/prediction-browser-'+name+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,browser:name,failure:report.failure}));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

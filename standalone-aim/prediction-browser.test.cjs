const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium,firefox}=require('playwright-core');
const root=__dirname,payloadFile=process.env.AIM_PAYLOAD||path.join(root,'dist/standalone-visual-aim.user.js'),outputDir=process.env.AIM_TEST_OUT||path.join(root,'dist'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 const name=process.env.AIM_BROWSER||'chromium',browser=await(name==='firefox'?firefox.launch({headless:true}):chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']}));
 const report={status:'failed',browser:name,mode:'real selected controller/predictor; deterministic clock, synthetic spear scene; no server hit-rate claim',controller_sha256:sha(fs.readFileSync(process.env.AIM_CONTROLLER||path.join(root,'controller.js'))),prediction_core_sha256:sha(fs.readFileSync(process.env.AIM_PREDICTION_FACTORY||path.join(root,'prediction-core.js'))),payload_sha256:sha(fs.readFileSync(payloadFile))};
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
   state.packetFeed=false;state.events=[];state.sequence=0;state.epoch=0;state.packetAt=-Infinity;state.latest=new Map();
   state.packet=()=>{
    const t=(state.clock-1000)/1000;
    for(const [id,p]of [[7,state.own(t)],[9,state.target(t)]]){
     const row={sequence:++state.sequence,at:state.clock,type:0,id,generation:1,entityId:0,...p,state:1,weapon:5,active:true};state.events.push(row);state.latest.set(id,row);if(state.notify)globalThis.__standaloneAimOnObservation?.(row,{ownId:7,profiles:{5:{speed:500,range:600}},feedEpoch:state.epoch});
    }state.packetAt=state.clock;
   };
   const oldStep=state.step;state.step=dt=>{if(state.packetFeed&&state.clock+dt-state.packetAt>=60){state.clock+=dt;state.packet();state.clock-=dt;}oldStep(dt);};
   globalThis.__standaloneAimSession=()=>({active:!state.sessionEnded,ownId:7});
   globalThis.__standaloneAimRead=(after=0)=>{
    if(state.stale)return null;
    const at=state.frozen??state.clock-state.age,t=(at-1000)/1000,own=state.own(t),target=state.target(t);
    const shift=state.packetFeed?50:0;return{at,ownId:7,ownX:own.x+shift,ownY:own.y,cameraX:320-own.x-shift,cameraY:200-own.y,scale:1,viewWidth:640,viewHeight:400,inputOriginX:321,inputOriginY:200,inputRatioX:1,inputRatioY:1,speed:500,range:600,weapon:5,players:[{id:9,entityId:0,generation:1,...target,x:target.x+shift}],...(state.packetFeed?{feedEpoch:state.epoch,packetSequence:state.sequence,observations:state.events.filter(p=>p.sequence>after),serverPlayers:[...state.latest.values()],lastReceiveAt:state.packetAt,profiles:{5:{speed:500,range:600}}}:{})};
   };
   globalThis.__standaloneAimSetVector=(x,y)=>state.vector=Number.isFinite(x)?{x,y}:null;
   globalThis.__standaloneAimSyncAngle=(x,y)=>{globalThis.__standaloneAimSetVector(x,y);return state.angle=Math.atan2(y,x);};
  });
  await page.addScriptTag({content:fs.readFileSync(payloadFile,'utf8')});await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim);
  await page.mouse.move(470,160);await page.keyboard.press('Space');
  await page.evaluate(()=>{for(let i=0;i<55;i++)fixture.step(20);});
  async function check(expectedSpeed=500){
   const sample=await page.evaluate(()=>{const shot=__standaloneVisualAim.shot,t=(fixture.clock-1000)/1000;return{status:__standaloneVisualAim.status,shot,expected:fixture.target(t+shot.prediction.delaySeconds+shot.flightSeconds),launch:fixture.own(t+shot.prediction.delaySeconds),vector:fixture.vector};});
   const s=sample.shot;assert.equal(sample.status,'tracking');assert.equal(s.speed,expectedSpeed);assert.equal(s.target.id,9);
   assert.ok(Math.hypot(s.impactWorld.x-sample.expected.x,s.impactWorld.y-sample.expected.y)<0.01,'spear intercept follows reversal at current time');
   assert.ok(Math.hypot(s.launchWorld.x-sample.launch.x,s.launchWorld.y-sample.launch.y)<0.01,'own motion and snapshot age share one time base');
   assert.ok(Math.abs(Math.hypot(sample.vector.x,sample.vector.y)-expectedSpeed*s.flightSeconds)<0.011);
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
  await page.evaluate(()=>{fixture.clock=1000;fixture.packetFeed=true;fixture.events=[];fixture.latest.clear();fixture.sequence=0;fixture.epoch++;fixture.packetAt=-Infinity;fixture.packet();});
  await page.mouse.move(470,160);await page.keyboard.press('Space');await page.evaluate(()=>{for(let i=0;i<60;i++)fixture.step(20);});
  report.nativePackets=await check();assert.equal(report.nativePackets.shot.prediction.source,'native-packets');assert.ok(Math.abs(report.nativePackets.shot.impactWorld.x-1150)<0.01,'render interpolation cannot replace the server position');
  await page.evaluate(()=>{fixture.events.push({sequence:++fixture.sequence,at:fixture.clock,type:2,id:7,generation:3,entityId:55,x:0,y:0,state:(55<<8)|1,weapon:0,active:true});fixture.step(20);});
  report.calibratedProjectile=await check(550);assert.equal(report.calibratedProjectile.shot.prediction.speedSource,'server-projectiles');
  await page.evaluate(()=>{fixture.events.push({sequence:++fixture.sequence,at:fixture.clock,type:0,id:9,generation:1,entityId:0,x:0,y:0,state:0,weapon:0,active:false});fixture.latest.delete(9);fixture.step(20);});
  assert.equal(await page.evaluate(()=>fixture.vector),null,'a removed native actor cannot be revived from an older render frame');
  await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);
  await page.evaluate(()=>{fixture.notify=true;for(let i=0;i<20;i++)fixture.step(20);const row={sequence:++fixture.sequence,at:fixture.clock,type:2,id:7,generation:3,entityId:56,x:0,y:0,state:(60<<8)|1,weapon:0,active:true};fixture.events.push(row);globalThis.__standaloneAimOnObservation(row,{ownId:7,profiles:{5:{speed:500,range:600}},feedEpoch:fixture.epoch});});
  assert.equal(await page.evaluate(()=>fixture.vector),null,'learning while disabled cannot own the native direction');
  const next=await page.evaluate(()=>{const t=(fixture.clock-1000)/1000,p=fixture.target(t),o=fixture.own(t);return{x:320+p.x-o.x,y:200+p.y-o.y};});
  await page.mouse.move(next.x,next.y);await page.keyboard.press('Space');await page.evaluate(()=>fixture.step(20));report.learnedWhileDisabled=await check(575);
  await page.evaluate(()=>{fixture.stale=true;fixture.step(20);});
  assert.deepEqual(await page.evaluate(()=>({enabled:__standaloneVisualAim.enabled,status:__standaloneVisualAim.status,vector:fixture.vector})),{enabled:true,status:'waiting-frame',vector:null},'a stale renderer cannot turn off the toggle');
  await page.evaluate(()=>{fixture.stale=false;fixture.step(20);});assert.equal(await page.evaluate(()=>__standaloneVisualAim.status),'tracking');
  await page.evaluate(()=>{fixture.stale=true;fixture.sessionEnded=true;fixture.step(20);});assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false,'a genuinely ended native session releases the aim');
  report.status='passed';
 }catch(e){report.failure=e.stack;process.exitCode=1;}
 finally{fs.writeFileSync(path.join(outputDir,'prediction-browser-'+name+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,browser:name,failure:report.failure}));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium,firefox}=require('playwright-core'),{sha}=require('./pack-override.cjs');
const root=__dirname,dir=path.join(root,'dist/motion-compatible'),out=process.env.AIM_TEST_OUT||dir,payload=fs.readFileSync(path.join(dir,'aim-payload.js'),'utf8');
(async()=>{
 const name=process.env.AIM_BROWSER||'chromium',browser=await(name==='firefox'?firefox.launch({headless:true}):chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']}));
 const report={status:'failed',browser:name,payload_sha256:sha(payload),cases:[]};
 try{
  for(const dpr of [1,2]){
   const context=await browser.newContext({viewport:{width:640,height:400},deviceScaleFactor:dpr}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<style>body{margin:0}canvas{display:block;width:640px;height:400px;background-color:#000!important;background-image:none!important}</style><canvas id="can" width="640" height="400"></canvas>');
   await page.evaluate(()=>{
    const f=globalThis.fixture={clock:1000,players:[{id:9,entityId:0,generation:1,x:1130,y:960},{id:10,entityId:0,generation:1,x:1170,y:1040},{id:99,entityId:0,generation:1,x:2100,y:1000}],packetFeed:false,events:[],sequence:0,epoch:1,latest:new Map(),vector:null,angle:null,calls:0,syntheticMoves:0,paint:{strokes:0,clears:0,pixels:0}};
    let serial=0;const frames=new Map();Object.defineProperty(performance,'now',{value:()=>f.clock});
    globalThis.requestAnimationFrame=fn=>{frames.set(++serial,fn);return serial;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
    f.step=dt=>{f.clock+=dt;if(f.packetFeed)for(const p of [{id:7,entityId:0,generation:1,x:1000,y:1000},...f.players]){const row={...p,sequence:++f.sequence,at:f.clock,type:0,weapon:p.id===7?10:0,active:true,state:1};f.events.push(row);f.latest.set(p.id,row);}const callbacks=[...frames.values()];frames.clear();for(const fn of callbacks)fn(f.clock);};
    globalThis.__standaloneAimSession=()=>({active:true,ownId:7});
    globalThis.__standaloneAimRead=(after=0)=>({at:f.clock,ownId:7,ownX:1000,ownY:1000,cameraX:-680,cameraY:-800,scale:1,viewWidth:640,viewHeight:400,inputOriginX:321,inputOriginY:200,inputRatioX:1,inputRatioY:1,speed:1400,range:900,weapon:10,playerRadius:38,players:f.players,...(f.packetFeed?{feedEpoch:f.epoch,packetSequence:f.sequence,observations:f.events.filter(p=>p.sequence>after),serverPlayers:[...f.latest.values()],lastReceiveAt:f.clock,profiles:{10:{speed:1400,range:900}}}:{})});
    globalThis.__standaloneAimSetVector=(x,y)=>f.vector=Number.isFinite(x)?{x,y}:null;
    globalThis.__standaloneAimSyncAngle=(x,y)=>{f.calls++;__standaloneAimSetVector(x,y);return f.angle=Number.isFinite(x)?Math.atan2(y,x):null;};
    document.addEventListener('mousemove',e=>{if(!e.isTrusted)f.syntheticMoves++;});
    const stroke=CanvasRenderingContext2D.prototype.stroke,clear=CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.stroke=function(...args){if(this.canvas.hasAttribute('data-visual-aim-guides'))f.paint.strokes++;return stroke.apply(this,args);};
    CanvasRenderingContext2D.prototype.clearRect=function(x,y,w,h){if(this.canvas.hasAttribute('data-visual-aim-guides')){f.paint.clears++;f.paint.pixels+=Math.max(0,w*h)*this.getTransform().a**2;}return clear.call(this,x,y,w,h);};
   });
   await page.addScriptTag({content:payload});await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim);
   await page.evaluate(()=>{const input=document.createElement('input');input.id='chat-test';document.body.append(input);input.focus();});
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false,'typing in chat must not enable aim');
   await page.evaluate(()=>{document.getElementById('chat-test').remove();const hud=document.createElement('div');hud.id='hud-test';hud.style.cssText='position:fixed;left:340px;top:140px;width:40px;height:40px;z-index:3';document.body.append(hud);});
   // Both players are farther than the old 36-pixel acquire radius.
   await page.mouse.move(350,150);await page.keyboard.press('Space');await page.evaluate(()=>fixture.step(40));
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.id),9);
   assert.deepEqual(await page.evaluate(()=>{const c=document.querySelector('[data-visual-aim-guides]');return [getComputedStyle(c).backgroundColor,c.style.getPropertyPriority('background-color'),getComputedStyle(document.getElementById('can')).backgroundColor];}),['rgba(0, 0, 0, 0)','important','rgb(0, 0, 0)']);
   await page.evaluate(()=>{document.getElementById('hud-test').remove();fixture.players[0].clanAlly=true;fixture.step(40);});
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.id),10,'nearer clan ally is excluded');
   await page.evaluate(()=>{fixture.players[1].clanAlly=true;fixture.step(40);});
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.target),null,'all visible players are allies');
   assert.equal(await page.evaluate(()=>fixture.vector),null,'release native direction when target joins the clan');
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),true,'wait for enemies without disabling aim');
   await page.evaluate(()=>{fixture.players[0].clanAlly=false;fixture.step(40);});
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.id),9,'former ally becomes eligible immediately');
   await page.evaluate(()=>{fixture.players[1].clanAlly=false;});
   await page.mouse.move(500,250);await page.evaluate(()=>fixture.step(40));assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.id),10);
   // A stationary cursor must still follow whichever actor becomes nearer.
   await page.evaluate(()=>{fixture.players[0].x=1180;fixture.players[0].y=1050;fixture.players[1].x=1100;fixture.players[1].y=950;fixture.step(40);});
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.id),9);
   await page.evaluate(()=>{fixture.players[0].generation++;fixture.step(40);});assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.generation),2);
   await page.evaluate(()=>{fixture.players=fixture.players.filter(p=>p.id!==9);fixture.step(40);});assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.id),10);
   await page.evaluate(()=>{fixture.overlay=document.querySelector('[data-visual-aim-guides]');fixture.savedPlayers=fixture.players;fixture.players=[];fixture.step(40);});
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.target),null);assert.equal(await page.evaluate(()=>fixture.vector),null);
   assert.equal(await page.evaluate(()=>getComputedStyle(fixture.overlay).display),'none');
   await page.evaluate(()=>{fixture.players=fixture.savedPlayers;fixture.step(40);});assert.equal(await page.evaluate(()=>fixture.overlay===document.querySelector('[data-visual-aim-guides]')),true);
   await page.mouse.move(700,300);await page.evaluate(()=>fixture.step(40));assert.equal(await page.evaluate(()=>__standaloneVisualAim.target),null);
   await page.mouse.move(420,150);await page.evaluate(()=>{for(let i=0;i<20;i++)fixture.step(40);});
   const staticWork=await page.evaluate(()=>{const before={...fixture.paint},calls=fixture.calls;for(let i=0;i<120;i++)fixture.step(20);return {clears:fixture.paint.clears-before.clears,strokes:fixture.paint.strokes-before.strokes,nativeUpdates:fixture.calls-calls};});
   assert.equal(staticWork.strokes,0,'unchanged lines do not redraw');assert.ok(staticWork.nativeUpdates>=100,'drawing must not throttle native aim');
   const movingWork=await page.evaluate(()=>{const before={...fixture.paint};for(let i=0;i<120;i++){fixture.players[0].y=950+8*Math.sin(i/15);fixture.step(20);}return {clears:fixture.paint.clears-before.clears,strokes:fixture.paint.strokes-before.strokes,pixels:fixture.paint.pixels-before.pixels};});
   assert.ok(movingWork.clears>5&&movingWork.clears<=61,'moving guides are capped at 30 Hz');
   const fullSurfaceBaseline=640*400*dpr*dpr*120;assert.ok(movingWork.pixels<fullSurfaceBaseline*.25,'dirty-area clears reduce raster work by at least 75% in this scene');
   await page.evaluate(()=>{for(let i=0;i<10;i++){fixture.players[0].y=950+i*3;fixture.step(40);}});
   const shot=await page.evaluate(()=>__standaloneVisualAim.shot);assert.deepEqual(shot.hitbox,{radius:38,source:'native-client'});
   const hud=await page.locator('[data-visual-aim-telemetry]').innerText();assert.ok(hud.includes('Цель #10')&&hud.includes('1400 ед/с')&&hud.includes('Возраст позиции'));
assert.ok(Math.abs(shot.nativeAngle-Math.atan2(shot.impactWorld.y-shot.launchWorld.y,shot.impactWorld.x-shot.launchWorld.x))<1e-10);
   const guide=await page.evaluate(()=>{const c=document.querySelector('[data-visual-aim-guides]'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data,counts={cyan:0,amber:0,green:0,hitbox:0,predicted:0},colors={cyan:[56,189,248],amber:[251,191,36],green:[74,222,128],hitbox:[251,113,133],predicted:[226,232,240]};for(let i=0;i<data.length;i+=4)if(data[i+3]>64)for(const [key,rgb] of Object.entries(colors))if(rgb.every((v,k)=>Math.abs(data[i+k]-v)<8))counts[key]++;return {width:c.width,height:c.height,counts,syntheticMoves:fixture.syntheticMoves};});
   assert.equal(guide.width,640*Math.min(dpr,1.5));assert.equal(guide.syntheticMoves,0);for(const count of Object.values(guide.counts))assert.ok(count>3);
   await page.screenshot({path:path.join(out,'hitbox-guides-'+name+'-dpr'+dpr+'.png')});
   await page.evaluate(()=>{fixture.packetFeed=true;for(let i=0;i<20;i++)fixture.step(40);});
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.shot.geometry),null);
   await page.evaluate(()=>{for(let i=1;i<=3;i++){fixture.events.push({sequence:++fixture.sequence,at:fixture.clock,type:2,active:true,id:7,generation:55,entityId:i,x:1080,y:961,state:(140<<8)|1,angle:0});fixture.step(80);}});
   const calibrated=await page.evaluate(()=>__standaloneVisualAim.shot);assert.equal(calibrated.geometry.side,-39);assert.equal(calibrated.geometry.samples,3);
   assert.ok(Math.abs(Math.hypot(calibrated.launchWorld.x-1000,calibrated.launchWorld.y-1000)-39)<1e-7);
   assert.ok(Math.abs(Math.hypot(calibrated.impactWorld.x-calibrated.launchWorld.x,calibrated.impactWorld.y-calibrated.launchWorld.y)-1400*calibrated.flightSeconds)<1e-7,'real calibrated profile reaches the same rendered impact point');
   await page.evaluate(()=>fixture.step(120));assert.ok((await page.locator('[data-visual-aim-telemetry]').innerText()).includes('-39.0 ед'));
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);assert.equal(await page.locator('[data-visual-aim-guides]').count(),0);assert.equal(await page.locator('[data-visual-aim-telemetry]').count(),0);assert.deepEqual(errors,[]);
   report.cases.push({dpr,staticWork,movingWork,fullSurfaceBaseline,pixelReduction:1-movingWork.pixels/fullSurfaceBaseline,guide,calibratedGeometry:calibrated.geometry});await context.close();
  }
  report.status='passed';
 }catch(e){report.failure=e.stack;process.exitCode=1;}
 finally{fs.writeFileSync(path.join(out,'compat-browser-'+name+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

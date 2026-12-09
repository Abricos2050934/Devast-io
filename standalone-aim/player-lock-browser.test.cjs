const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{chromium,firefox}=require('playwright-core');
const root=__dirname;
(async()=>{
 const name=process.env.AIM_BROWSER||'chromium';
 const browser=await(name==='firefox'?firefox.launch({headless:true}):chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']}));
 const report={status:'failed',browser:name,browserVersion:browser.version(),mode:'actual controller/independent trajectory engine; simulated players and ballistics, no live server',controller_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'controller.js'))).digest('hex'),prediction_core_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'prediction-core.js'))).digest('hex'),payload_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'dist/standalone-visual-aim.user.js'))).digest('hex'),cases:[]};
 try{
  for(const dpr of[1,2]){
   const context=await browser.newContext({viewport:{width:800,height:500},deviceScaleFactor:dpr}),page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent('<style>body{margin:0}canvas{display:block;position:absolute;left:40px;top:30px;width:640px;height:400px}</style><canvas id="can" width="1280" height="800"></canvas>');
   await page.evaluate(()=>{
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
    const s=globalThis.fixture={active:false,ownX:1000,ownY:1000,x:1130,y:960,vx:0,vy:0,ovx:0,ovy:0,last:performance.now(),speed:1400,range:900,generation:2,visible:true,decoy:false,angle:null,vector:null,moves:0,scale:2};
    // Flat player sprites reproduce the texture tracker's failed acquisition.
    CanvasRenderingContext2D.prototype.getImageData=()=>{throw Error('Pixel sampling is forbidden in this regression')};
    globalThis.__standaloneAimRead=()=>s.active?{at:performance.now(),ownId:7,ownX:s.ownX,ownY:s.ownY,cameraX:640/s.scale-s.ownX,cameraY:400/s.scale-s.ownY,scale:s.scale,viewWidth:1280,viewHeight:800,inputOriginX:641,inputOriginY:400,inputRatioX:2,inputRatioY:2,speed:s.speed,range:s.range,weapon:10,players:[{id:7,entityId:0,generation:1,x:s.ownX,y:s.ownY},...(s.visible?[{id:9,entityId:0,generation:s.generation,x:s.x,y:s.y}]:[]),...(s.decoy?[{id:11,entityId:0,generation:1,x:1100,y:1030}]:[])]}:null;
    globalThis.__standaloneAimSetVector=(x,y)=>s.vector=Number.isFinite(x)&&Number.isFinite(y)?{x,y}:null;
    globalThis.__standaloneAimSyncAngle=(x,y)=>{s.angle=Number.isFinite(x)?Math.atan2(y,x):null;return s.angle};canvas.addEventListener('mousemove',()=>s.moves++);
    function draw(){
     const now=performance.now(),dt=(now-s.last)/1000;s.last=now;
     if(!s.selectionFreeze){s.ownX+=s.ovx*dt;s.ownY+=s.ovy*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;}
     ctx.fillStyle='#38513d';ctx.fillRect(0,0,1280,800);
     if(s.visible){ctx.fillStyle='#cdab89';ctx.beginPath();ctx.arc((s.x-s.ownX)*s.scale+640,(s.y-s.ownY)*s.scale+400,20,0,Math.PI*2);ctx.fill();}
     requestAnimationFrame(draw);
    }draw();
   });
   await page.addScriptTag({content:fs.readFileSync(path.join(root,'dist/standalone-visual-aim.user.js'),'utf8')});
   await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim);
   await page.mouse.move(100,100);await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false,'menu ignores Space');
   await page.evaluate(()=>fixture.active=true);await page.keyboard.press('Space');await page.waitForTimeout(100);
   assert.deepEqual(await page.evaluate(()=>({enabled:__standaloneVisualAim.enabled,status:__standaloneVisualAim.status,target:__standaloneVisualAim.target})),{enabled:true,status:'waiting-target',target:null},'Space can be pressed before hovering the player');
   await page.mouse.move(490,190);await page.waitForFunction(()=>__standaloneVisualAim.shot?.target.id===9);
   await page.mouse.move(70,80);await page.evaluate(()=>{fixture.decoy=true;fixture.ovx=100;fixture.ovy=-20;fixture.vx=-50;fixture.vy=90;fixture.last=performance.now()});
   await page.waitForTimeout(1300);
   const observed=await page.evaluate(()=>{fixture.selectionFreeze=true;return({enabled:__standaloneVisualAim.enabled,status:__standaloneVisualAim.status,error:__standaloneVisualAim.error,shot:__standaloneVisualAim.shot,state:{x:fixture.x,y:fixture.y,ownX:fixture.ownX,ownY:fixture.ownY},vector:fixture.vector,moves:fixture.moves});});
   assert.equal(observed.status,'tracking');assert.equal(observed.shot.target.id,9,'moving the cursor away preserves the chosen player');assert.equal(observed.error,null);
   const shot=observed.shot,t=shot.flightSeconds,dx=shot.impactWorld.x-shot.launchWorld.x,dy=shot.impactWorld.y-shot.launchWorld.y;
   assert.ok(Math.abs(Math.hypot(dx,dy)-1400*t)<0.011,'line and projectile travel are the same solution');
   const age=(await page.evaluate(()=>performance.now()))-shot.at;
   const expectedX=observed.state.x-50*(shot.prediction.delaySeconds+t),expectedY=observed.state.y+90*(shot.prediction.delaySeconds+t);
   assert.ok(Math.hypot(shot.impactWorld.x-expectedX,shot.impactWorld.y-expectedY)<8,'predicted target position includes target motion');
   assert.ok(Math.abs(shot.launchWorld.x-observed.state.ownX-100*shot.prediction.delaySeconds)<7,'own movement shifts launch');
   assert.ok(Math.abs(shot.nativeAngle-Math.atan2(dy,dx))<1e-9,'held direction equals displayed intercept');assert.ok(observed.moves>10);
   await page.screenshot({path:path.join(root,'dist/player-lock-'+name+'-dpr'+dpr+'.png')});
   await page.evaluate(()=>{fixture.ownX=1000;fixture.ownY=1000;fixture.x=1130;fixture.y=960;fixture.scale=1.5;fixture.vx=60;fixture.vy=-70;fixture.last=performance.now();fixture.selectionFreeze=false;});await page.waitForTimeout(1000);
   const reversed=await page.evaluate(()=>({shot:__standaloneVisualAim.shot,s:{x:fixture.x,y:fixture.y}}));
   assert.equal(reversed.shot.target.id,9,'zoom and animation changes preserve identity');assert.ok(reversed.shot.impactWorld.x>reversed.s.x);assert.ok(reversed.shot.impactWorld.y<reversed.s.y,'prediction follows direction reversal');
   // Motion/prediction was checked above. Freeze this scene while testing exact cursor selection so IPC/screenshot delays cannot move the intended actor away.
   await page.evaluate(()=>{fixture.selectionFreeze=true;fixture.ownX=1000;fixture.ownY=1000;fixture.x=1130;fixture.y=960;});
   const decoyPoint=await page.evaluate(()=>({x:40+(1100-fixture.ownX)*fixture.scale/2+320,y:30+(1030-fixture.ownY)*fixture.scale/2+200}));
   await page.mouse.move(decoyPoint.x,decoyPoint.y);await page.waitForFunction(()=>__standaloneVisualAim.target?.id===11);
   await page.mouse.move(70,80);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>__standaloneVisualAim.target.id),11,'moving the cursor away retains the newly chosen player');
   const originalPoint=await page.evaluate(()=>({x:40+(fixture.x-fixture.ownX)*fixture.scale/2+320,y:30+(fixture.y-fixture.ownY)*fixture.scale/2+200}));
   await page.mouse.move(originalPoint.x,originalPoint.y);await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
   await page.evaluate(()=>{fixture.speed=NaN;fixture.range=NaN});await page.waitForFunction(()=>__standaloneVisualAim.status==='tracking-direct');
   assert.equal(await page.evaluate(()=>__standaloneVisualAim.shot.flightSeconds),null,'melee turns without invented flight speed');
   await page.evaluate(()=>{fixture.speed=1400;fixture.range=1});await page.waitForFunction(()=>__standaloneVisualAim.status==='unreachable');
   assert.equal(await page.evaluate(()=>fixture.vector),null,'unreachable solution releases input');
   await page.evaluate(()=>{fixture.visible=false;fixture.decoy=false});await page.waitForFunction(()=>__standaloneVisualAim.target===null);
   assert.equal(await page.evaluate(()=>fixture.vector),null);assert.equal(await page.locator('[data-visual-aim-guides]').count(),0,'lost target removes guides');
   await page.evaluate(()=>{fixture.visible=true;fixture.generation++;fixture.vx=0;fixture.vy=0;fixture.ovx=0;fixture.ovy=0;fixture.x=fixture.ownX+130;fixture.y=fixture.ownY-40;fixture.scale=2;fixture.range=900});
   await page.mouse.move(490,190);await page.waitForFunction(()=>__standaloneVisualAim.shot?.target.generation===3);
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);assert.equal(await page.evaluate(()=>fixture.vector),null);assert.equal(await page.locator('[data-visual-aim-guides]').count(),0);
   assert.deepEqual(errors,[]);report.cases.push({dpr,status:'passed',shot,ballisticError:Math.hypot(shot.impactWorld.x-expectedX,shot.impactWorld.y-expectedY),shotAge:age});await context.close();
  }report.status='passed';
 }catch(e){report.failure=e.stack?.slice(0,1800)||e.message;const last=browser.contexts().at(-1)?.pages().at(-1);report.failureState=await last?.evaluate(()=>({status:__standaloneVisualAim.status,error:__standaloneVisualAim.error,target:__standaloneVisualAim.target,ownX:fixture.ownX,x:fixture.x,y:fixture.y})).catch(()=>null);process.exitCode=1;}
 finally{fs.writeFileSync(path.join(root,'dist/player-lock-verification-'+name+'.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});

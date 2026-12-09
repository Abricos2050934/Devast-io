const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium,firefox}=require('playwright-core');
const root=__dirname;
(async()=>{
 const name=process.env.AIM_BROWSER||'chromium';assert.ok(['chromium','firefox'].includes(name));
 const browser=await (name==='firefox'?firefox.launch({headless:true}):chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']}));
 const report={status:'failed',browser:name,browserVersion:browser.version(),mode:'real independent predictor and canvas; synthetic world/camera; no live game server',cases:[]};
 try{
  for(const dpr of[1,2]){
   const context=await browser.newContext({viewport:{width:640,height:400},deviceScaleFactor:dpr}),page=await context.newPage();
   await page.setContent('<style>body{margin:0}canvas{display:block;width:640px;height:400px}</style><canvas id="game" width="640" height="400"></canvas>');
   await page.evaluate(()=>{
    const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
    const state={active:false,moving:false,ownX:1000,ownY:1000,targetX:1130,targetY:960,last:performance.now(),angle:null,moves:0};globalThis.fixture=state;
    globalThis.__standaloneAimRead=()=>state.active?{at:performance.now(),ownId:7,ownX:state.ownX,ownY:state.ownY,cameraX:320-state.ownX,cameraY:200-state.ownY,scale:1,viewWidth:640,viewHeight:400,inputOriginX:321,inputOriginY:200,inputRatioX:1,inputRatioY:1,speed:1400,range:900,weapon:10,players:[{id:9,entityId:0,generation:1,x:state.targetX,y:state.targetY}]}:null;
    globalThis.__standaloneAimSetVector=()=>{};
    globalThis.__standaloneAimSyncAngle=(x,y)=>{state.angle=Math.atan2(y,x);return state.angle};canvas.addEventListener('mousemove',()=>state.moves++);
    function draw(){
     const now=performance.now();if(state.moving)state.ownX=1000+60*Math.sin((now-state.motionStart)/1000);state.last=now;
     ctx.fillStyle='#38513d';ctx.fillRect(0,0,640,400);
     const x=Math.round(state.targetX+320-state.ownX),y=160;
     for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){const v=((row+4)*31+(col+4)*73)%256;ctx.fillStyle=`rgb(${v},${255-v},${(v*3)%256})`;ctx.fillRect(x+col,y+row,1,1)}
     requestAnimationFrame(draw);
    }draw();
   });
   await page.addScriptTag({content:fs.readFileSync(path.join(root,'dist/standalone-visual-aim.user.js'),'utf8')});
   await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim);
   await page.mouse.move(450,160);await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false,'menu cannot claim Space');
   await page.evaluate(()=>{fixture.active=true;fixture.last=performance.now()});
   await page.keyboard.press('Space');
   await page.waitForFunction(()=>__standaloneVisualAim.shot&&__standaloneVisualAim.status==='tracking');
   await page.evaluate(()=>{fixture.moving=true;fixture.last=performance.now();fixture.motionStart=fixture.last});
   await page.waitForTimeout(1000);
   const observed=await page.evaluate(()=>({enabled:__standaloneVisualAim.enabled,status:__standaloneVisualAim.status,error:__standaloneVisualAim.error,shot:__standaloneVisualAim.shot,ownX:fixture.ownX,moves:fixture.moves,overlays:[...document.querySelectorAll('[data-visual-aim-guides]')].map(e=>({width:e.width,height:e.height,bg:getComputedStyle(e).backgroundColor,pointer:getComputedStyle(e).pointerEvents}))}));
   report.observed=observed;
   const colors=await page.evaluate(()=>{
    const c=document.querySelector('[data-visual-aim-guides]'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    const expected={cyan:[56,189,248],amber:[251,191,36],green:[74,222,128]},counts={cyan:0,amber:0,green:0};
    for(let i=0;i<data.length;i+=4)if(data[i+3]>64)for(const [key,rgb]of Object.entries(expected))if(rgb.every((v,k)=>Math.abs(data[i+k]-v)<8))counts[key]++;
    return counts;
   });
   report.guidePixels=colors;
   for(const count of Object.values(colors))assert.ok(count>3,'all guide colors are actually drawn');
   assert.equal(observed.status,'tracking');assert.equal(observed.error,null);assert.ok(observed.moves>5);
   assert.ok(Math.abs(observed.shot.impactWorld.x-1130)<2,'camera movement must not create target world velocity');
   assert.ok(Math.abs(observed.shot.impactWorld.y-960)<1);
   assert.ok(Math.abs(observed.shot.launchWorld.x-observed.ownX-100*observed.shot.prediction.delaySeconds)<6,'own movement shifts launch during delay');
   assert.ok(Math.abs(observed.shot.nativeAngle-Math.atan2(observed.shot.impactWorld.y-observed.shot.launchWorld.y,observed.shot.impactWorld.x-observed.shot.launchWorld.x))<1e-8);
   assert.equal(observed.overlays.length,1);assert.equal(observed.overlays[0].width,640*dpr);assert.equal(observed.overlays[0].pointer,'none');assert.equal(observed.overlays[0].bg,'rgba(0, 0, 0, 0)');
   await page.screenshot({path:path.join(root,'dist/aim-guides-'+name+'-dpr'+dpr+'.png')});
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);assert.equal(await page.locator('[data-visual-aim-guides]').count(),0);
   report.cases.push({dpr,status:'passed',shot:observed.shot,guidePixels:colors});await context.close();
  }report.status='passed';
 }catch(e){report.failure=e.message.slice(0,1000);process.exitCode=1;}
 finally{fs.writeFileSync(path.join(root,'dist/browser-verification-'+name+'.json'),JSON.stringify(report,null,2));if(name==='chromium')fs.writeFileSync(path.join(root,'dist/browser-verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,1000));process.exitCode=1});

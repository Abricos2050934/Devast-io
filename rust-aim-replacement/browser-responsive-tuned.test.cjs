const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),{chromium,firefox}=require('playwright-core');
const root=path.resolve(__dirname,'..'),dist=path.join(__dirname,'dist'),source=require('../standalone-aim/game/source.json'),{sha}=require('../standalone-aim/pack-override.cjs');
let base=fs.readFileSync(process.env.AIM_CLIENT_FILE||path.join(dist,'client.js'),'utf8');
if(process.env.OPTIONAL_ANIMATIONS==='1'){
 const context=require('node:vm').createContext({console});require('node:vm').runInContext(fs.readFileSync(path.join(dist,'optional-motion.js'),'utf8'),context);base=context.__devastOptionalClientPatch.apply(base);
 assert.equal(context.__devastOptionalMotionStatus.state,'applied');
}
// Real decodable fixture audio avoids browser-specific errors from empty 204s.
const silentWav=Buffer.alloc(76);silentWav.write('RIFF',0);silentWav.writeUInt32LE(68,4);silentWav.write('WAVEfmt ',8);silentWav.writeUInt32LE(16,16);silentWav.writeUInt16LE(1,20);silentWav.writeUInt16LE(1,22);silentWav.writeUInt32LE(8000,24);silentWav.writeUInt32LE(16000,28);silentWav.writeUInt16LE(2,32);silentWav.writeUInt16LE(16,34);silentWav.write('data',36);silentWav.writeUInt32LE(32,40);
const probe=`
globalThis.__replacementNativeProbe=(kind)=>{
 const saved={own:{...І̄︆.ⲅ̜ࡈ},actors:ᴌрމ.ԁᚄ̆[ᴎ٣‌],active:ᴌрމ[ᴌᄉ٢][ᴎ٣‌],meta:І̄︆.ⲥܘ３[9],clan:І̄︆.а︂๐[3]};
 try{
  І̄︆.ⲅ̜ࡈ.id=7;І̄︆.ⲅ̜ࡈ.ᴎ̆๘=kind==='solo'?-1:3;
  І̄︆.ⲥܘ３[9]={...saved.meta,ᴎ̆๘:kind==='enemy'?4:3,іࡅࠅ:kind==='stale'?10:11};І̄︆.а︂๐[3]={...saved.clan,ᅟс̜:11};
  ᴌрމ.ԁᚄ̆[ᴎ٣‌]=[{ոι５:7,id:0,ᅟс̜:1,x:1000,y:1000,о༨̇:10<<8},{ոι５:9,id:0,ᅟс̜:2,x:1180,y:1000}];
  ᴌрމ[ᴌᄉ٢][ᴎ٣‌]={...saved.active,ⲥᄅߓ:[0,1],border:2};ρᚃ︋();
  const frame=__standaloneAimView,angle=__standaloneAimSyncAngle(450,120);__standaloneAimSetVector();
  return {frame,angle,legacyTransport:typeof е͏٠.օއ๑.__devastAimTransport};
 }finally{Object.assign(І̄︆.ⲅ̜ࡈ,saved.own);ᴌрމ.ԁᚄ̆[ᴎ٣‌]=saved.actors;ᴌрމ[ᴌᄉ٢][ᴎ٣‌]=saved.active;І̄︆.ⲥܘ３[9]=saved.meta;І̄︆.а︂๐[3]=saved.clan;}
};
globalThis.__replacementZoomProbe=()=>{
 const saved={scale:ԁࡄރ,previous:ᴌ̵̗,delta:ܐ๒̝,width:ᴎ́๓,height:ᴏⲣᴘ,native:օρ̢.scale,impulses:ρܒߎ.slice(),zoom:__devastMod.settings.zoomFactor};
 const result={frames:0,maxError:0};
 try{
  for(const zoom of [.5,1,1.75])for(const base of [1,2]){
   __devastMod.setSetting('zoomFactor',zoom);
   for(let i=0;i<24;i++){
    ԁࡄރ=base;օρ̢.scale=[0,.35,-.2,1.2][i%4];ρܒߎ.splice(0,4,.01*i,-.002*i,.03,-.01);ⲣރࡆ();result.frames++;
    result.maxError=Math.max(result.maxError,Math.abs(ԁࡄރ-base*zoom),Math.abs(ᴎ́๓-α１ࡉ/(base*zoom)),Math.abs(ᴏⲣᴘ-ⲣބᚂ/(base*zoom)));
   }
  }return result;
 }finally{ԁࡄރ=saved.scale;ᴌ̵̗=saved.previous;ܐ๒̝=saved.delta;ᴎ́๓=saved.width;ᴏⲣᴘ=saved.height;օρ̢.scale=saved.native;ρܒߎ.splice(0,ρܒߎ.length,...saved.impulses);__devastMod.setSetting('zoomFactor',saved.zoom);}
};
globalThis.__replacementHostTick=(time)=>{
 const state=е͏٠.state,own={...І̄︆.ⲅ̜ࡈ};
 try{е͏٠.state=1;І̄︆.ⲅ̜ࡈ.id=7;І̄︆.ⲅ̜ࡈ.x=1000;І̄︆.ⲅ̜ࡈ.y=1000;__devastMod.render(time);
  const row=__devastMod.functionList?.querySelector('[data-function="StandaloneAim"]');return {enabled:row?.dataset.enabled,text:row?.textContent};
 }finally{е͏٠.state=state;Object.assign(І̄︆.ⲅ̜ࡈ,own);}
};
`;
const cameraHeader=/function\s+ρᚃ︋\s*\(/g;assert.equal([...base.matchAll(cameraHeader)].length,1);const client=base.replace(cameraHeader,match=>probe+match);
(async()=>{
 const name=process.env.AIM_BROWSER||'chromium',browser=await(name==='firefox'?firefox.launch({headless:true}):chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']}));
 const report={status:'failed',browser:name,client_sha256:sha(base),mode:'Full Rust host + configurable 0.9.8 aim; controlled native metadata and scene; no live game server',optionalAnimations:process.env.OPTIONAL_ANIMATIONS==='1'};
 let debugPage;
 try{
  const context=await browser.newContext({viewport:{width:1280,height:800}});await context.routeWebSocket('**/*',ws=>ws.close());const page=await context.newPage(),errors=[];debugPage=page;
  page.on('pageerror',e=>{errors.push(e.message);(report.pageErrors??=[]).push(e.stack||e.message);});await page.addInitScript(()=>{document.addEventListener('pointermove',e=>globalThis.__fixturePointer={x:e.clientX,y:e.clientY},true);document.addEventListener('pointerout',e=>{if(e.relatedTarget===null)globalThis.__fixturePointer=null;},true);});
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.href===source.page_url)return r.fulfill({contentType:'text/html',body:zlib.gunzipSync(fs.readFileSync(path.join(root,'standalone-aim/game/page.html.gz'))).toString().replace('</head>','<style>html,body{margin:0;overflow:hidden}#can{position:fixed;left:0;top:0;width:100vw;height:100vh}</style></head>')});if(u.href===source.script_url)return r.fulfill({contentType:'text/javascript',body:client});if(/\.(mp3|wav|ogg)$/i.test(u.pathname))return r.fulfill({contentType:'audio/wav',body:silentWav});if(u.hostname==='webgames.io'&&u.pathname==='/js/widget.min.js')return r.fulfill({contentType:'text/javascript',body:'window.Widget={init(){},filter:v=>v,isBlocked:0};'});return r.fulfill({status:204,body:''});});
  await page.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){const c=get.apply(this,args);if(!c||!this.hasAttribute('data-visual-aim-guides'))return c;let trace={lines:0,arcs:0,ellipses:0};
    for(const name of ['beginPath','lineTo','arc','ellipse','stroke']){const original=c[name];c[name]=function(...values){if(name==='beginPath')trace={lines:0,arcs:0,ellipses:0};if(name==='lineTo'){trace.lines++;globalThis.__guideEndpoint={x:values[0],y:values[1]};}if(name==='arc')trace.arcs++;if(name==='ellipse')trace.ellipses++;if(name==='stroke')globalThis.__guideTrace={...trace,width:this.lineWidth};return original.apply(this,values);};}return c;};
  });
  await page.goto(source.page_url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim&&!!window.__devastMod&&!!window.__devastRustInfo&&typeof globalThis.__standaloneAimRead==='function'&&document.getElementById('can')?.width>0,null,{timeout:60000});
  await page.setViewportSize({width:1281,height:800});await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(100);
  report.host=await page.evaluate(()=>({info:__devastRustInfo,keys:Object.keys(__devastMod),settings:Object.keys(__devastMod.settings),errors:__devastMod.diagnostics.errors}));
  assert.equal(report.host.info.profile,'non-aim-host');assert.equal(report.host.info.functions,182);assert.deepEqual(report.host.errors,[]);
  for(const name of ['aim','aimModule','targets','trackPacket','beforeFire','onMove','nativePacketAngle'])assert.ok(!report.host.keys.includes(name),name);
  for(const key of ['AimBotEnabled','AimbotKey','JitterEnabled','AntiAimbot'])assert.ok(!report.host.settings.includes(key));
  await page.waitForFunction(()=>!!__devastMod.menu.__folders.AimBot);
  report.reversalMenu=await page.evaluate(()=>({enabled:__standaloneVisualAim.settings.rapidReversalEnabled,folder:!!__devastMod.menu.__folders.AimBot.__folders['Анти-развороты W/S'],keyboard:__devastMod.menu.__folders.Keyboard.__controllers.some(c=>c.property==='rapidReversalKey')}));assert.equal(report.reversalMenu.enabled,true);assert.equal(report.reversalMenu.folder,true);assert.equal(report.reversalMenu.keyboard,true);
  await page.evaluate(()=>{__devastMod.menu.domElement.style.display='';__devastMod.menu.open();__devastMod.menu.__folders.Keyboard.open();const c=__devastMod.menu.__folders.Keyboard.__controllers.find(c=>c.property==='rapidReversalKey');c.domElement.querySelector('input').click();});await page.keyboard.press('F9');report.capture=await page.evaluate(()=>({key:__standaloneVisualAim.settings.rapidReversalKey,input:__devastMod.menu.__folders.Keyboard.__controllers.find(c=>c.property==='rapidReversalKey').domElement.querySelector('input').value,active:document.activeElement?.tagName}));assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalKey),'F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),true,'binding capture must not toggle');
  await page.mouse.click(10,10);await page.keyboard.press('F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),false);await page.keyboard.press('F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),true);
  await page.evaluate(()=>{const c=__devastMod.menu.__folders.AimBot.__folders['Анти-развороты W/S'].__controllers.find(c=>c.property==='rapidReversalEnabled');c.setValue(false);});assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),false);await page.keyboard.press('F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),true);
  report.aimControls=await page.evaluate(()=>__devastMod.menu.__folders.AimBot.__controllers.map(c=>c.property));assert.equal(report.aimControls.length,15);
  report.zoom=await page.evaluate(()=>__replacementZoomProbe());assert.equal(report.zoom.frames,144);assert.ok(report.zoom.maxError<1e-8,'environment offsets must not change user zoom');
  report.native={};for(const kind of ['ally','enemy','stale','solo']){
   const p=await page.evaluate(kind=>__replacementNativeProbe(kind),kind);assert.equal(p.frame.players[0].clanAlly,kind==='ally');assert.equal(p.frame.playerRadius,38);assert.equal(p.legacyTransport,'undefined');assert.ok(Math.abs(p.angle-Math.atan2(120,450))<1e-10);report.native[kind]=p.frame.players[0].clanAlly;
  }
  await page.evaluate(()=>{
   document.activeElement?.blur();globalThis.fixture={allied9:false};
   globalThis.__standaloneAimSession=()=>({active:true,ownId:7});
   globalThis.__standaloneAimRead=()=>({at:performance.now(),ownId:7,ownX:1000,ownY:1000,cameraX:-360,cameraY:-600,scale:1,viewWidth:1280,viewHeight:800,inputOriginX:641,inputOriginY:400,inputRatioX:1,inputRatioY:1,speed:1400,range:900,weapon:10,playerRadius:38,players:[{id:9,entityId:0,generation:1,x:1180,y:1000,clanAlly:fixture.allied9},{id:10,entityId:0,generation:1,x:1200,y:1000,clanAlly:true}]});
  });
  await page.mouse.move(840,400);await page.keyboard.press('KeyZ');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false,'removed Z binding');
  report.statusOff=await page.evaluate(()=>__replacementHostTick(1000));assert.equal(report.statusOff.enabled,'false');assert.ok(report.statusOff.text.includes('ВЫКЛ'));
  await page.keyboard.press('Space');await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
  report.statusOn=await page.evaluate(()=>__replacementHostTick(1008));assert.equal(report.statusOn.enabled,'true');assert.ok(report.statusOn.text.includes('ВКЛ'));
  report.pointerSnap=await page.evaluate(async()=>{
   const read=__standaloneAimRead;
   try{
    globalThis.__standaloneAimRead=()=>{const f=read();return {...f,players:[...f.players,{id:11,entityId:0,generation:1,x:900,y:1000,clanAlly:false}]};};
    document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:540,clientY:400,bubbles:true}));await Promise.resolve();
    const left={id:__standaloneVisualAim.target?.id,angle:__standaloneVisualAim.shot?.nativeAngle};
    document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();
    const right={id:__standaloneVisualAim.target?.id,angle:__standaloneVisualAim.shot?.nativeAngle};return {left,right};
   }finally{globalThis.__standaloneAimRead=read;}
  });assert.equal(report.pointerSnap.left.id,11);assert.equal(report.pointerSnap.right.id,9);assert.ok(Math.abs(Math.cos(report.pointerSnap.left.angle)+1)<.01);assert.ok(Math.abs(report.pointerSnap.right.angle)<.1);
  report.adjustments=await page.evaluate(async()=>{
   const api=__standaloneVisualAim,folder=__devastMod.menu.__folders.AimBot;
   const set=(key,value)=>folder.__controllers.find(c=>c.property===key).setValue(value);
   set('muzzleSide',20);set('muzzleForward',15);await Promise.resolve();
   const shot=api.shot,angle=shot.nativeAngle;
   const residual=Math.hypot(shot.launchWorld.x+Math.cos(angle)*shot.speed*shot.flightSeconds-shot.impactWorld.x,shot.launchWorld.y+Math.sin(angle)*shot.speed*shot.flightSeconds-shot.impactWorld.y);
   const guideError=Math.abs(__guideEndpoint.y-shot.impact.y);
   set('targetPredictionCoefficient',.6);set('maxPredictionMs',100);set('selfMotionMs',40);set('selfMotionCoefficient',.5);await Promise.resolve();
   const settings=api.settings;api.resetSettings();await Promise.resolve();return {residual,guideError,settings,reset:api.settings};
  });assert.ok(report.adjustments.residual<1e-6);assert.ok(report.adjustments.guideError<1e-6);assert.equal(report.adjustments.settings.selfMotionMs,40);assert.equal(report.adjustments.reset.muzzleSide,0);assert.equal(report.adjustments.reset.targetPredictionCoefficient,1);
  report.weaponSide=await page.evaluate(async()=>{
   const original=__standaloneAimRead,folder=__devastMod.menu.__folders.AimBot;let weapon=5;
   const set=(key,value)=>folder.__controllers.find(c=>c.property===key).setValue(value);
   globalThis.__standaloneAimRead=(...args)=>{const f=original(...args);return {...f,weapon,profiles:{...f.profiles,5:{speed:500,range:900},10:{speed:1400,range:900},37:{speed:1450,range:900}}};};
   try{set('spearMuzzleSide',28);set('muzzleSide',-12);const result=[];
    for(const id of [5,10,37,5]){weapon=id;document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();const s=__standaloneVisualAim.shot,a=s.nativeAngle;result.push({weapon:s.weapon,side:-(s.launchWorld.x-1000)*Math.sin(a)+(s.launchWorld.y-1000)*Math.cos(a)});}
    return result;
   }finally{globalThis.__standaloneAimRead=original;__standaloneVisualAim.resetSettings();}
  });for(const row of report.weaponSide)assert.ok(Math.abs(row.side-(row.weapon===5?28:-12))<1e-6);
  report.automaticGun=await page.evaluate(async()=>{
   const original=__standaloneAimRead,folder=__devastMod.menu.__folders.AimBot,at=performance.now()-100,epoch=910;
   const rows=[];for(let i=0;i<8;i++)rows.push({sequence:i+1,at:at-(7-i)*50,type:0,id:7,generation:99,entityId:0,x:930+i*10,y:1000,weapon:10,active:true});
   rows.push({sequence:9,at,type:0,id:9,generation:99,entityId:0,x:1180,y:1000,weapon:0,active:true});
   globalThis.__standaloneAimRead=(after=0)=>({...original(),ownX:1000,ownY:1000,weapon:10,players:[{id:9,entityId:0,generation:99,x:1180,y:1000,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:9,observations:rows.filter(r=>r.sequence>after),serverPlayers:[rows[7],rows[8]],lastReceiveAt:at});
   const set=(key,value)=>folder.__controllers.find(c=>c.property===key).setValue(value);
   try{set('autoSelfMotion',false);set('selfMotionMs',250);const results=[];
    for(const factor of [0,.5,1]){set('selfMotionCoefficient',factor);await Promise.resolve();results.push({factor,launchX:__standaloneVisualAim.shot.launchWorld.x});}return results;
   }finally{globalThis.__standaloneAimRead=original;__standaloneVisualAim.resetSettings();}
  });for(const row of report.automaticGun)assert.ok(Math.abs(row.launchX-(1000+7*row.factor))<1e-6);
  report.packetResponse=await page.evaluate(async()=>{
    const originalRead=globalThis.__standaloneAimRead,originalSync=globalThis.__standaloneAimSyncAngle;
    let moves=0,sequence=1000,y=1060,targetId=9,targetGeneration=99,nativeX=1000,nativeY=1000;const epoch=901;
    globalThis.__standaloneAimSyncAngle=(...args)=>{moves++;return originalSync(...args);};
    const rows=[];const own=()=>({sequence:++sequence,at:performance.now(),type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});
    const enemy=()=>({sequence:++sequence,at:performance.now(),type:0,id:targetId,generation:99,entityId:0,x:1180,y,weapon:0,active:true});
    globalThis.__standaloneAimRead=(after=0)=>({...originalRead(),ownX:nativeX,ownY:nativeY,players:[{id:targetId,entityId:0,generation:targetGeneration,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
    try{
      rows.push(own(),enemy());for(const row of rows)__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});
      await Promise.resolve();const first=__standaloneVisualAim.shot,firstGuide={...__guideEndpoint},firstMoves=moves;
      y=970;const next=enemy();rows.push(next);__standaloneAimOnObservation(next,{feedEpoch:epoch,ownId:7});
      await Promise.resolve();const second=__standaloneVisualAim.shot,secondGuide={...__guideEndpoint};
      const previousMoves=moves;targetId=12;y=1000;const appeared=enemy();rows.push(appeared);__standaloneAimOnObservation(appeared,{feedEpoch:epoch,ownId:7});await Promise.resolve();const acquired=__standaloneVisualAim.target?.id;
      const appearanceMoves=moves-previousMoves;targetGeneration=100;y=1005;document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();const incarnation={generation:__standaloneVisualAim.target?.generation,vx:__standaloneVisualAim.shot?.prediction.vx,vy:__standaloneVisualAim.shot?.prediction.vy};
      const anchors=[];for(const [x,z]of [[1030,1000],[970,1000],[1000,1030],[1000,970]]){nativeX=x;nativeY=z;document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();const shot=__standaloneVisualAim.shot;anchors.push({x,z,launch:shot.launchWorld,angle:shot.nativeAngle,expected:Math.atan2(shot.impactWorld.y-z,shot.impactWorld.x-x)});}
      return {anchors,incarnation,acquired,appearanceMoves,firstY:first.impactWorld.y,secondY:second.impactWorld.y,firstGuideY:firstGuide.y,secondGuideY:secondGuide.y,firstImpactY:first.impact.y,secondImpactY:second.impact.y,firstMoves,secondMoves:previousMoves-firstMoves};
    }finally{globalThis.__standaloneAimRead=originalRead;globalThis.__standaloneAimSyncAngle=originalSync;}
  });
  for(const a of report.packetResponse.anchors){assert.equal(a.launch.x,a.x);assert.equal(a.launch.y,a.z);assert.ok(Math.abs(a.angle-a.expected)<1e-8);}
  assert.equal(report.packetResponse.incarnation.generation,100);assert.equal(report.packetResponse.incarnation.vx,0);assert.equal(report.packetResponse.incarnation.vy,0);assert.equal(report.packetResponse.acquired,12);assert.equal(report.packetResponse.appearanceMoves,1);
  assert.equal(report.packetResponse.firstY,1060);assert.equal(report.packetResponse.secondY,970);
  assert.equal(report.packetResponse.firstGuideY,report.packetResponse.firstImpactY);assert.equal(report.packetResponse.secondGuideY,report.packetResponse.secondImpactY);
  assert.equal(report.packetResponse.firstMoves,1,'one packet burst produces one calculation');assert.equal(report.packetResponse.secondMoves,1,'next update is applied without waiting for RAF or the 30 Hz guide timer');

  await page.evaluate(()=>{fixture.originalRead=__standaloneAimRead;const at=performance.now();const rows=[{sequence:1,at,type:0,id:7,generation:1,entityId:0,x:1000,y:1000,weapon:10,active:true},{sequence:2,at,type:0,id:9,generation:1,entityId:0,x:1180,y:1000,weapon:0,active:true}];globalThis.__standaloneAimRead=(after=0)=>({...fixture.originalRead(),weapon:37,profiles:{10:{speed:1400,range:900},37:{speed:1450,range:900}},feedEpoch:77,packetSequence:2,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});});
  await page.waitForFunction(()=>__standaloneVisualAim.shot?.weapon===37&&__standaloneVisualAim.shot?.speed===1450);report.weaponSwitch=await page.evaluate(()=>({weapon:__standaloneVisualAim.shot.weapon,speed:__standaloneVisualAim.shot.speed}));
  await page.evaluate(()=>{globalThis.__standaloneAimRead=fixture.originalRead;});await page.waitForFunction(()=>__standaloneVisualAim.shot?.weapon===10&&__standaloneVisualAim.shot?.speed===1400);
  const display=await page.evaluate(()=>__devastMod.menu.domElement.style.display);await page.keyboard.press('KeyM');assert.equal(await page.evaluate(()=>__devastMod.menu.domElement.style.display),display);await page.keyboard.press('KeyH');assert.notEqual(await page.evaluate(()=>__devastMod.menu.domElement.style.display),display);await page.keyboard.press('KeyH');
  await page.evaluate(()=>fixture.allied9=true);await page.waitForFunction(()=>__standaloneVisualAim.enabled&&__standaloneVisualAim.target===null&&__standaloneAimVector===null);
  await page.evaluate(()=>fixture.allied9=false);await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
  report.guides=await page.evaluate(()=>({count:document.querySelectorAll('[data-visual-aim-guides]').length,background:getComputedStyle(document.querySelector('[data-visual-aim-guides]')).backgroundColor}));assert.equal(report.guides.count,1);assert.equal(report.guides.background,'rgba(0, 0, 0, 0)');
  report.line=await page.evaluate(()=>({...__guideTrace,telemetry:document.querySelectorAll('[data-visual-aim-telemetry]').length}));assert.deepEqual(report.line,{lines:1,arcs:0,ellipses:0,width:1,telemetry:0});
  await page.evaluate(()=>__devastMod.menu.__folders.AimBot.__controllers.find(c=>c.property==='bulletSpeedCoefficient').setValue(2));
  await page.waitForFunction(()=>__standaloneVisualAim.shot?.speed===2800);report.tunedSpeed=await page.evaluate(()=>__standaloneVisualAim.shot.speed);
  await page.evaluate(()=>__standaloneVisualAim.configure({maxDistance:100}));await page.waitForFunction(()=>__standaloneVisualAim.target===null&&__standaloneAimVector===null);
  await page.evaluate(()=>__standaloneVisualAim.resetSettings());await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
  report.invalidSettings=await page.evaluate(()=>{let blocked=0;for(const value of [NaN,Infinity,-1,4])try{__standaloneVisualAim.configure({bulletSpeedCoefficient:value});}catch{blocked++;}return blocked;});assert.equal(report.invalidSettings,4);
  await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);
  await page.evaluate(()=>{__devastMod.setSetting('StandaloneAimKey','KeyQ');if(__standaloneVisualAim.key!=='KeyQ')throw Error('Aim conflict setter not applied');__devastMod.setSetting('FAutoLootKey','KeyQ');if(__standaloneVisualAim.key!=='Space')throw Error('Reverse key conflict not applied');const c=__devastMod.menu.__folders.Keyboard.__controllers.find(c=>c.property==='StandaloneAimKey');c.domElement.querySelector('input').click();});
  await page.keyboard.press('F8');assert.equal(await page.evaluate(()=>__standaloneVisualAim.key),'F8');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false,'binding capture must not toggle aim');
  await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false,'old binding is inactive');
  await page.mouse.move(800,350);await page.mouse.move(840,400);await page.keyboard.press('F8');await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
  report.reboundStatus=await page.evaluate(()=>__replacementHostTick(1016));assert.equal(report.reboundStatus.enabled,'true');
  await page.keyboard.press('F8');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);
  await page.evaluate(()=>__standaloneVisualAim.configure({distanceCoefficient:1.1,bulletSpeedCoefficient:1.2,maxDistance:700,predictionLatencyMs:15,targetPredictionCoefficient:.6,maxPredictionMs:120,selfMotionMs:35,selfMotionCoefficient:.5,muzzleForward:12,muzzleSide:-8,spearMuzzleSide:28,autoSelfMotion:true}));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__standaloneVisualAim?.key==='F8'&&!!window.__devastMod&&typeof globalThis.__standaloneAimRead==='function'&&document.getElementById('can')?.width>0,null,{timeout:60000});
  await page.setViewportSize({width:1281,height:800});await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalKey),'F9','reversal binding persists on reload');
  report.restoredAimSettings=await page.evaluate(()=>__standaloneVisualAim.settings);assert.equal(report.restoredAimSettings.distanceCoefficient,1.1);assert.equal(report.restoredAimSettings.bulletSpeedCoefficient,1.2);assert.equal(report.restoredAimSettings.maxDistance,700);assert.equal(report.restoredAimSettings.predictionLatencyMs,15);for(const [k,v]of Object.entries({targetPredictionCoefficient:.6,maxPredictionMs:120,selfMotionMs:35,selfMotionCoefficient:.5,muzzleForward:12,muzzleSide:-8,spearMuzzleSide:28,autoSelfMotion:true}))assert.equal(report.restoredAimSettings[k],v);
  await page.evaluate(()=>__standaloneVisualAim.resetSettings());assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.bulletSpeedCoefficient),1);
  report.restoredKey=await page.evaluate(()=>__devastMod.settings.StandaloneAimKey);assert.equal(report.restoredKey,'F8');
  await page.evaluate(()=>{document.activeElement?.blur();globalThis.__standaloneAimSession=()=>({active:true,ownId:7});globalThis.__standaloneAimRead=()=>({at:performance.now(),ownId:7,ownX:1000,ownY:1000,cameraX:-360,cameraY:-600,scale:1,viewWidth:1280,viewHeight:800,inputOriginX:641,inputOriginY:400,inputRatioX:1,inputRatioY:1,speed:1400,range:900,weapon:10,playerRadius:38,players:[{id:9,entityId:0,generation:1,x:1180,y:1000,clanAlly:false}]});});
  await page.mouse.move(800,400);await page.mouse.move(840,400);await page.keyboard.press('F8');await page.waitForFunction(()=>__standaloneVisualAim.enabled);await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
  report.disposed=await page.evaluate(()=>{const api=__standaloneVisualAim;__devastMod.dispose();return {aimEnabled:api.enabled,guides:document.querySelectorAll('[data-visual-aim-guides]').length,errors:__devastMod.diagnostics.errors};});assert.equal(report.disposed.aimEnabled,false);assert.equal(report.disposed.guides,0);assert.deepEqual(report.disposed.errors,[]);
  assert.deepEqual(errors,[]);report.status='passed';
 }catch(e){report.debug=await debugPage?.evaluate(()=>({enabled:__standaloneVisualAim?.enabled,status:__standaloneVisualAim?.status,error:__standaloneVisualAim?.error,key:__standaloneVisualAim?.key,vector:__standaloneAimVector,rect:document.getElementById('can')?.getBoundingClientRect().toJSON(),pointer:globalThis.__fixturePointer,active:document.activeElement?.tagName,hidden:document.hidden,session:__standaloneAimSession?.(),read:__standaloneAimRead?.()})).catch(()=>null);report.failure=e.stack;process.exitCode=1;}
 finally{fs.writeFileSync(path.join(dist,'responsive-tuned-browser-'+name+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

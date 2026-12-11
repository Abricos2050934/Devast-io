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
globalThis.__replacementLootProbe=()=>{
 const saved={state:е͏٠.state,own:{...І̄︆.ⲅ̜ࡈ},group:ᴌрމ.ԁᚄ̆[1],border:ᴌрމ.border[1],enabled:__devastMod.settings.FAutoLootEnabled,all:__devastFastLootState.allItems};
 try{
  е͏٠.state=1;Object.assign(І̄︆.ⲅ̜ࡈ,{id:7,x:0,y:0});
  const drops=Array.from({length:600},(_,id)=>({id,x:1000+id,y:0,о̙︁:0,о༨̇:99999,ᅟс̜:1}));for(let i=0;i<32;i++){const a=i*Math.PI/16;drops.push({id:1000+i,x:100*Math.cos(a),y:100*Math.sin(a),о̙︁:0,о༨̇:99999,ᅟс̜:1});}
  ᴌрމ.ԁᚄ̆[1]=drops;ᴌрމ.border[1]={border:drops.length,ⲥᄅߓ:drops.map((_,i)=>i)};
  globalThis.__fixtureLootPackets=[];__devastFastLootState.allItems=true;__devastMod.setSetting('FAutoLootEnabled',true);
  for(const time of [1000,1025,1050,1075])__fixtureFastLootPump(time);
  return {packets:__fixtureLootPackets.length,ids:[...new Set(__fixtureLootPackets.map(p=>p[1]))],errors:__devastMod.diagnostics.errors};
 }finally{delete globalThis.__fixtureLootPackets;е͏٠.state=saved.state;Object.assign(І̄︆.ⲅ̜ࡈ,saved.own);ᴌрމ.ԁᚄ̆[1]=saved.group;ᴌрމ.border[1]=saved.border;__devastMod.setSetting('FAutoLootEnabled',saved.enabled);__devastFastLootState.allItems=saved.all;}
};
globalThis.__replacementFramePoseProbe=()=>{
 const saved={own:{...І̄︆.ⲅ̜ࡈ},group:ᴌрމ.ԁᚄ̆[0],border:ᴌрމ.border[0]};
 try{
  І̄︆.ⲅ̜ࡈ.id=7;const actors=[{ոι５:7,id:0,angle:-.7},{ոι５:9,id:0,angle:.3}];ᴌрމ.ԁᚄ̆[0]=actors;ᴌрމ.border[0]={border:2,ⲥᄅߓ:[0,1]};
  __standaloneAimBeforeRender();return {ownAngle:actors[0].angle,enemyAngle:actors[1].angle,shotAngle:__standaloneVisualAim.shot?.nativeAngle};
 }finally{Object.assign(І̄︆.ⲅ̜ࡈ,saved.own);ᴌрމ.ԁᚄ̆[0]=saved.group;ᴌрމ.border[0]=saved.border;}
};
globalThis.__replacementWeaponProbe=()=>ρ︃︍[ᴎ٣‌].ﾠࡂс.map((p,id)=>({id,image:p?.ܐ٠३?.src,speed:Number(p?.і༩ܖ)*1000,range:Number(p?.path)})).filter(p=>/day-(AK47|laser-(pistol|submachine|sniper))\\.png$/.test(p.image||''));
globalThis.__replacementNativeProbe=(kind)=>{
 const saved={own:{...І̄︆.ⲅ̜ࡈ},actors:ᴌрމ.ԁᚄ̆[ᴎ٣‌],active:ᴌрމ[ᴌᄉ٢][ᴎ٣‌],meta:І̄︆.ⲥܘ３[9],clan:І̄︆.а︂๐[3]};
 try{
  І̄︆.ⲅ̜ࡈ.id=7;І̄︆.ⲅ̜ࡈ.ᴎ̆๘=kind==='solo'?-1:3;
  І̄︆.ⲥܘ３[9]={...saved.meta,ᴎ̆๘:kind==='enemy'?4:3,іࡅࠅ:kind==='stale'?10:11};І̄︆.а︂๐[3]={...saved.clan,ᅟс̜:11};
  ᴌрމ.ԁᚄ̆[ᴎ٣‌]=[{ոι５:7,id:0,ᅟс̜:1,x:1000,y:1000,о༨̇:10<<8},{ոι５:9,id:0,ᅟс̜:2,x:1180,y:1000}];
  ᴌрމ[ᴌᄉ٢][ᴎ٣‌]={...saved.active,ⲥᄅߓ:[0,1],border:2};ρᚃ︋();
  if(kind==='camera'){
   const savedInput={x:ᴌсࡈ.x,y:ᴌсࡈ.y,rawX:ᴌсࡈ.ᴇіߌ,rawY:ᴌсࡈ.ⲥ̜́,angle:ᴌсࡈ.angle,distance:ᴌсࡈ.ᅠ१ࠃ,offsetX:рߓ︃,offsetY:ᴇ︈̇};
   try{
    ᴌсࡈ.x=ɑεߍ+1000;ᴌсࡈ.y=ⲅࡀ༠+400;ᴌсࡈ.ᴇіߌ=ᴌсࡈ.x*ԁࡄރ;ᴌсࡈ.ⲥ̜́=ᴌсࡈ.y*ԁࡄރ;ᴌсࡈ.ᅠ१ࠃ=Math.hypot(1000,400);
    let baseline=null,maxCameraError=0,maxInputError=0,maxAngleError=0;
    for(const mode of ['spiner','aim'])for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
     __standaloneAimSetVector();__devastSpiderSyncAngle();
     const angle=(mode==='aim'?__standaloneAimSyncAngle:__devastSpiderSyncAngle)(Math.cos(a)*1024,Math.sin(a)*1024);
     maxAngleError=Math.max(maxAngleError,Math.abs(Math.atan2(Math.sin(angle-a),Math.cos(angle-a))));
     maxInputError=Math.max(maxInputError,Math.abs(ᴌсࡈ.x-(ɑεߍ+1000)),Math.abs(ᴌсࡈ.y-(ⲅࡀ༠+400)));
     рߓ︃=0;ᴇ︈̇=0;ρᚃ︋();const camera=[рߓ︃,ᴇ︈̇];baseline??=camera;maxCameraError=Math.max(maxCameraError,Math.hypot(camera[0]-baseline[0],camera[1]-baseline[1]));
    }
    return {maxCameraError,maxInputError,maxAngleError,lookAhead:Math.hypot(...baseline)};
   }finally{__standaloneAimSetVector();__devastSpiderSyncAngle();Object.assign(ᴌсࡈ,{x:savedInput.x,y:savedInput.y,ᴇіߌ:savedInput.rawX,ⲥ̜́:savedInput.rawY,angle:savedInput.angle,ᅠ१ࠃ:savedInput.distance});рߓ︃=savedInput.offsetX;ᴇ︈̇=savedInput.offsetY;}
  }
  const frame=__standaloneAimView,angle=__standaloneAimSyncAngle(450,120);__standaloneAimSetVector();
  return {frame,angle,legacyTransport:typeof е͏٠.օއ๑.__devastAimTransport};
 }finally{Object.assign(І̄︆.ⲅ̜ࡈ,saved.own);ᴌрމ.ԁᚄ̆[ᴎ٣‌]=saved.actors;ᴌрމ[ᴌᄉ٢][ᴎ٣‌]=saved.active;І̄︆.ⲥܘ３[9]=saved.meta;І̄︆.а︂๐[3]=saved.clan;}
};
globalThis.__replacementZoomProbe=()=>{
 const saved={scale:ԁࡄރ,previous:ᴌ̵̗,delta:ܐ๒̝,width:ᴎ́๓,height:ᴏⲣᴘ,native:օρ̢.scale,impulses:ρܒߎ.slice(),zoom:__devastMod.settings.zoomFactor};
 const result={frames:0,maxError:0};
 try{
  for(const zoom of [.05,.1,.5,1,1.75,3,8,25])for(const base of [1,2]){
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
const cameraHeader=/function\s+ρᚃ︋\s*\(/g;assert.equal([...base.matchAll(cameraHeader)].length,1);let fixtureBase=base;
if(process.env.WORKBENCH_VERIFY==='1'){
 const send='function օއ๑(ﾠ︊︄) {';assert.equal(fixtureBase.split(send).length,2);fixtureBase=fixtureBase.replace(send,send+`if(globalThis.__fixtureLootPackets){const packet=JSON.parse(ﾠ︊︄);if(packet[0]===12){__fixtureLootPackets.push(packet);return;}}`);
 const pump='return createFastLootSweep(env,read);';assert.equal(fixtureBase.split(pump).length,2);fixtureBase=fixtureBase.replace(pump,'return (globalThis.__fixtureFastLootPump=createFastLootSweep(env,read));');
}
const client=fixtureBase.replace(cameraHeader,match=>probe+match);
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
  if(process.env.WORKBENCH_VERIFY==='1'){
   await page.waitForFunction(()=>!!globalThis.__devastMenuWorkbench);
   await page.evaluate(()=>{__devastMod.menu.domElement.style.display='';__devastMod.menu.open();});
   const accordion=await page.evaluate(()=>__devastMod.menu.domElement.dataset.menuLayout==='purple-accordion');
   if(accordion){await page.evaluate(()=>{for(const folder of Object.values(__devastMod.menu.__folders))folder.close();});await page.locator('.dg.main').screenshot({path:'/workspace/Devast-0.9.8-Purple-Menu-Closed.png'});}
   await page.evaluate(()=>__devastMenuWorkbench.select('Automation'));
   report.workbench=await page.evaluate(()=>({layout:__devastMod.menu.domElement.dataset.menuLayout||'compact-grid',tabs:__devastMenuWorkbench.tabs(),folders:Object.keys(__devastMod.menu.__folders),root:__devastMod.menu.domElement.outerHTML.slice(0,1700),state:__devastFastLootState,rows:[...__devastMod.menu.domElement.querySelectorAll('[data-dv-page]')].map(e=>({tag:e.tagName,cls:e.className,name:e.dataset.dvPage,visible:!!e.getClientRects().length}))}));
   assert.deepEqual(report.workbench.tabs,report.workbench.folders);assert.equal(report.workbench.rows.filter(r=>r.visible).length,accordion?report.workbench.tabs.length:1);
   report.fastLootNative=await page.evaluate(()=>__replacementLootProbe());assert.equal(report.fastLootNative.packets,32);assert.equal(report.fastLootNative.ids.length,32);assert.deepEqual(report.fastLootNative.errors,[]);
   for(let i=0;i<report.workbench.tabs.length;i++){await page.locator(accordion?'.dg.main>ul>li.folder>.dg>ul>.title':'.dv-pages .dv-page-button').nth(i).click();assert.equal(await page.evaluate(()=>__devastMenuWorkbench.active),report.workbench.tabs[i]);}
   await page.evaluate(()=>{if(__devastMod.menu.domElement.dataset.menuLayout==='purple-accordion')for(const folder of Object.values(__devastMod.menu.__folders))folder.close();__devastMenuWorkbench.select('Automation');});
   await page.setViewportSize({width:360,height:700});report.workbench.mobile=await page.locator('.dg.main').boundingBox();assert.ok(report.workbench.mobile.x>=0&&report.workbench.mobile.width<=340);await page.setViewportSize({width:1280,height:800});
   await page.locator('.dg.main').screenshot({path:accordion?'/workspace/Devast-0.9.8-Purple-Menu-Open.png':'/workspace/Devast-0.9.8-Menu-Workbench.png'});
   await page.locator('.dg.main .close-button').click();assert.equal(await page.locator('.dg.main').isVisible(),false);await page.keyboard.press('KeyH');assert.equal(await page.locator('.dg.main').isVisible(),true);report.workbench.closeAndReopen=true;
  }
  report.host=await page.evaluate(()=>({info:__devastRustInfo,keys:Object.keys(__devastMod),settings:Object.keys(__devastMod.settings),errors:__devastMod.diagnostics.errors}));
  assert.equal(report.host.info.profile,'non-aim-host');assert.equal(report.host.info.functions,182);assert.deepEqual(report.host.errors,[]);
  for(const name of ['aim','aimModule','targets','trackPacket','beforeFire','onMove','nativePacketAngle'])assert.ok(!report.host.keys.includes(name),name);
  for(const key of ['AimBotEnabled','AimbotKey','JitterEnabled','AntiAimbot'])assert.ok(!report.host.settings.includes(key));
  await page.waitForFunction(()=>!!__devastMod.menu.__folders.AimBot);
  report.reversalMenu=await page.evaluate(()=>({enabled:__standaloneVisualAim.settings.rapidReversalEnabled,folder:!!__devastMod.menu.__folders.AimBot.__folders['Анти-развороты W/S'],keyboard:__devastMod.menu.__folders.Keyboard.__controllers.some(c=>c.property==='rapidReversalKey')}));assert.equal(report.reversalMenu.enabled,true);assert.equal(report.reversalMenu.folder,true);assert.equal(report.reversalMenu.keyboard,true);
  await page.evaluate(()=>{__devastMod.menu.domElement.style.display='';__devastMod.menu.open();__devastMod.menu.__folders.Keyboard.open();const c=__devastMod.menu.__folders.Keyboard.__controllers.find(c=>c.property==='rapidReversalKey');c.domElement.querySelector('input').click();});await page.keyboard.press('F9');report.capture=await page.evaluate(()=>({key:__standaloneVisualAim.settings.rapidReversalKey,input:__devastMod.menu.__folders.Keyboard.__controllers.find(c=>c.property==='rapidReversalKey').domElement.querySelector('input').value,active:document.activeElement?.tagName}));assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalKey),'F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),true,'binding capture must not toggle');
  await page.mouse.click(10,10);await page.keyboard.press('F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),false);await page.keyboard.press('F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),true);
  await page.evaluate(()=>{const c=__devastMod.menu.__folders.AimBot.__folders['Анти-развороты W/S'].__controllers.find(c=>c.property==='rapidReversalEnabled');c.setValue(false);});assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),false);await page.keyboard.press('F9');assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalEnabled),true);
  report.aimControls=await page.evaluate(()=>__devastMod.menu.__folders.AimBot.__controllers.map(c=>c.property));assert.equal(report.aimControls.length,7);
  await page.waitForFunction(()=>!!globalThis.__devastZoom);
  report.zoomValidation=await page.evaluate(()=>{const rejected=[0,-1,NaN,Infinity].map(v=>{try{__devastMod.setSetting('zoomFactor',v);return false;}catch{return true;}});__devastMod.setSetting('zoomFactor',25);const factor=__devastZoom.factor;__devastMod.setSetting('zoomFactor',1);return {rejected,factor};});assert.ok(report.zoomValidation.rejected.every(Boolean));assert.equal(report.zoomValidation.factor,25);
  report.zoom=await page.evaluate(()=>__replacementZoomProbe());assert.equal(report.zoom.frames,384);assert.ok(report.zoom.maxError<1e-8,'environment offsets must not change user zoom');
  await page.evaluate(()=>{__devastMod.menu.__folders.Keyboard.close();__devastMod.menu.__folders.Zoom.open();});
  await page.evaluate(()=>{const input=__devastMod.menu.__folders.Zoom.__controllers.find(c=>c.property==='zoomFactor').domElement.querySelector('input');input.focus();input.select();});await page.keyboard.type('4.5');await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__devastZoom.factor),4.5);
  report.zoomAngles=await page.evaluate(()=>{let error=0;for(const zoom of [.05,1,25]){__devastZoom.setFactor(zoom);for(const [x,y]of [[1024,0],[150,80],[-150,80],[-150,-80],[150,-80],[0,1024]]){const angle=__standaloneAimSyncAngle(x,y),expected=Math.atan2(y,x);error=Math.max(error,Math.abs(Math.atan2(Math.sin(angle-expected),Math.cos(angle-expected))));}}__standaloneAimSetVector();__devastZoom.setFactor(1);return {maxError:error};});assert.ok(report.zoomAngles.maxError<1e-10);
  report.weaponProfiles=await page.evaluate(()=>__replacementWeaponProbe());for(const [name,speed]of [['AK47',1400],['laser-pistol',1450],['laser-submachine',1450],['laser-sniper',1500]]){const profile=report.weaponProfiles.find(p=>p.image.endsWith('day-'+name+'.png'));assert.ok(profile,name);assert.equal(profile.speed,speed);assert.ok(profile.range>0);}
  report.camera=await page.evaluate(()=>__replacementNativeProbe('camera'));assert.ok(report.camera.lookAhead>0);assert.ok(report.camera.maxCameraError<1e-10);assert.ok(report.camera.maxInputError<1e-10);assert.ok(report.camera.maxAngleError<1e-10);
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
  report.zoomWheel=await page.evaluate(()=>{__devastZoom.setFactor(8);document.getElementById('can').dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}));const factor=__devastZoom.factor;__devastZoom.setFactor(1);return factor;});assert.ok(report.zoomWheel>8);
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
  report.networkCompensation=await page.evaluate(async()=>{
   const saved=globalThis.__devastAngleFeedback;
   try{
    globalThis.__devastAngleFeedback={info:()=>({source:'angle-echo-estimate',delayMs:180,uncertaintyMs:5,samples:10})};
    const control=__devastMod.menu.__folders.AimBot.__folders['Сетевая компенсация'].__controllers.find(c=>c.property==='networkCompensationEnabled');
    const move=()=>document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));
    move();await Promise.resolve();const automatic=__standaloneVisualAim.shot?.prediction.delaySeconds;
    control.setValue(false);move();await Promise.resolve();const disabled=__standaloneVisualAim.shot?.prediction.delaySeconds;
    control.setValue(true);return {automatic,disabled};
   }finally{globalThis.__devastAngleFeedback=saved;}
  });assert.equal(report.networkCompensation.automatic,.18);assert.equal(report.networkCompensation.disabled,0);
  if(process.env.NATIVE_FRAME_VERIFY==='1'){report.renderPose=await page.evaluate(()=>__replacementFramePoseProbe());assert.ok(Number.isFinite(report.renderPose.shotAngle));assert.ok(Math.abs(report.renderPose.ownAngle-report.renderPose.shotAngle)<1e-10);assert.equal(report.renderPose.enemyAngle,.3);}
  if(process.env.CLOSE_RANGE_VERIFY==='1'){
   report.closeRange=await page.evaluate(async()=>{
    const read=__standaloneAimRead;
    try{
     globalThis.__standaloneAimRead=()=>{const f=read();return {...f,playerRadius:38,profiles:{10:{speed:1400,range:900,forward:0,side:39}},players:[{id:9,entityId:0,generation:99,x:1020,y:1000,clanAlly:false}]};};
     document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:660,clientY:400,bubbles:true}));await Promise.resolve();
     const s=__standaloneVisualAim.shot;return s?{mode:s.mode,flight:s.flightSeconds,rayError:Math.hypot(s.launchWorld.x+Math.cos(s.nativeAngle)*s.speed*s.flightSeconds-s.impactWorld.x,s.launchWorld.y+Math.sin(s.nativeAngle)*s.speed*s.flightSeconds-s.impactWorld.y),impact:s.impactWorld}:null;
    }finally{globalThis.__standaloneAimRead=read;document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));}
   });assert.ok(report.closeRange);assert.equal(report.closeRange.mode,'projectile');assert.ok(report.closeRange.rayError<1e-6);assert.ok(Math.abs(report.closeRange.impact.x-1039)<1e-6);
  }
  report.packetResponse=await page.evaluate(async()=>{
    const originalRead=globalThis.__standaloneAimRead,originalSync=globalThis.__standaloneAimSyncAngle;
    let moves=0,sequence=1000,y=1060;const epoch=901;
    globalThis.__standaloneAimSyncAngle=(...args)=>{moves++;return originalSync(...args);};
    const rows=[];const own=()=>({sequence:++sequence,at:performance.now(),type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});
    const enemy=()=>({sequence:++sequence,at:performance.now(),type:0,id:9,generation:99,entityId:0,x:1180,y,weapon:0,active:true});
    globalThis.__standaloneAimRead=(after=0)=>({...originalRead(),players:[{id:9,entityId:0,generation:99,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
    try{
      rows.push(own(),enemy());for(const row of rows)__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});
      await Promise.resolve();const first=__standaloneVisualAim.shot,firstGuide={...__guideEndpoint},firstMoves=moves;
      y=970;const next=enemy();rows.push(next);__standaloneAimOnObservation(next,{feedEpoch:epoch,ownId:7});
      await Promise.resolve();const second=__standaloneVisualAim.shot,secondGuide={...__guideEndpoint};
      return {firstY:first.impactWorld.y,secondY:second.impactWorld.y,firstGuideY:firstGuide.y,secondGuideY:secondGuide.y,firstImpactY:first.impact.y,secondImpactY:second.impact.y,firstMoves,secondMoves:moves-firstMoves};
    }finally{globalThis.__standaloneAimRead=originalRead;globalThis.__standaloneAimSyncAngle=originalSync;}
  });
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
  await page.evaluate(()=>__standaloneVisualAim.configure({distanceCoefficient:1.1,bulletSpeedCoefficient:1.2,maxDistance:700,predictionLatencyMs:15}));
  await page.evaluate(()=>__devastZoom.setFactor(4.5));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__standaloneVisualAim?.key==='F8'&&!!window.__devastMod&&typeof globalThis.__standaloneAimRead==='function'&&document.getElementById('can')?.width>0,null,{timeout:60000});
  await page.setViewportSize({width:1281,height:800});await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalKey),'F9','reversal binding persists on reload');
  report.restoredAimSettings=await page.evaluate(()=>__standaloneVisualAim.settings);assert.equal(report.restoredAimSettings.distanceCoefficient,1.1);assert.equal(report.restoredAimSettings.bulletSpeedCoefficient,1.2);assert.equal(report.restoredAimSettings.maxDistance,700);assert.equal(report.restoredAimSettings.predictionLatencyMs,15);
  await page.evaluate(()=>__standaloneVisualAim.resetSettings());assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.bulletSpeedCoefficient),1);
  await page.waitForFunction(()=>!!globalThis.__devastZoom);report.restoredZoom=await page.evaluate(()=>__devastZoom.factor);assert.equal(report.restoredZoom,4.5);await page.evaluate(()=>__devastZoom.setFactor(1));
  report.restoredKey=await page.evaluate(()=>__devastMod.settings.StandaloneAimKey);assert.equal(report.restoredKey,'F8');
  await page.evaluate(()=>{document.activeElement?.blur();globalThis.__standaloneAimSession=()=>({active:true,ownId:7});globalThis.__standaloneAimRead=()=>({at:performance.now(),ownId:7,ownX:1000,ownY:1000,cameraX:-360,cameraY:-600,scale:1,viewWidth:1280,viewHeight:800,inputOriginX:641,inputOriginY:400,inputRatioX:1,inputRatioY:1,speed:1400,range:900,weapon:10,playerRadius:38,players:[{id:9,entityId:0,generation:1,x:1180,y:1000,clanAlly:false}]});});
  await page.mouse.move(800,400);await page.mouse.move(840,400);await page.keyboard.press('F8');await page.waitForFunction(()=>__standaloneVisualAim.enabled);await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
  report.disposed=await page.evaluate(()=>{const api=__standaloneVisualAim;__devastMod.dispose();return {nativeHook:typeof globalThis.__standaloneAimBeforeRender,aimEnabled:api.enabled,guides:document.querySelectorAll('[data-visual-aim-guides]').length,errors:__devastMod.diagnostics.errors};});assert.equal(report.disposed.aimEnabled,false);assert.equal(report.disposed.guides,0);assert.deepEqual(report.disposed.errors,[]);if(process.env.NATIVE_FRAME_VERIFY==='1')assert.equal(report.disposed.nativeHook,'undefined');
  assert.deepEqual(errors,[]);report.status='passed';
 }catch(e){report.debug=await debugPage?.evaluate(()=>({enabled:__standaloneVisualAim?.enabled,status:__standaloneVisualAim?.status,error:__standaloneVisualAim?.error,key:__standaloneVisualAim?.key,vector:__standaloneAimVector,rect:document.getElementById('can')?.getBoundingClientRect().toJSON(),pointer:globalThis.__fixturePointer,active:document.activeElement?.tagName,hidden:document.hidden,session:__standaloneAimSession?.(),read:__standaloneAimRead?.()})).catch(()=>null);report.failure=e.stack;process.exitCode=1;}
 finally{fs.writeFileSync(path.join(dist,'browser-'+name+(process.env.OPTIONAL_ANIMATIONS==='1'?'-optional':'')+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

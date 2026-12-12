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
  return {frame,angle,projectileRadius:Number(ρ︃︍[2].ᴌߓі),legacyTransport:typeof е͏٠.օއ๑.__devastAimTransport};
 }finally{Object.assign(І̄︆.ⲅ̜ࡈ,saved.own);ᴌрމ.ԁᚄ̆[ᴎ٣‌]=saved.actors;ᴌрމ[ᴌᄉ٢][ᴎ٣‌]=saved.active;І̄︆.ⲥܘ３[9]=saved.meta;І̄︆.а︂๐[3]=saved.clan;}
};
globalThis.__replacementSnapProbe=()=>{
 const saved={state:е͏٠.state,own:{...І̄︆.ⲅ̜ࡈ},actors:ᴌрމ.ԁᚄ̆[ᴎ٣‌],active:ᴌрމ.border[ᴎ٣‌],mouse:{...ᴌсࡈ},publish:е͏٠.іࡉᴉ,cx:рߓ︃,cy:ᴇ︈̇,shake:օρ̢.ᴏ̋ϲ,jolt:օρ̢.ι̉ކ,view:globalThis.__standaloneAimView};let publishes=0;
 try{
  е͏٠.state=1;І̄︆.ⲅ̜ࡈ.id=7;е͏٠.іࡉᴉ=()=>publishes++;
  const own={ոι５:7,id:0,ᅟс̜:1,x:1000,y:1000,о༨̇:10<<8,angle:0};
  ᴌрމ.ԁᚄ̆[ᴎ٣‌]=[own];ᴌрމ.border[ᴎ٣‌]={...saved.active,ⲥᄅߓ:[0],border:1};
  ᴌсࡈ.ᅠ१ࠃ=10000;ᴌсࡈ.x=ɑεߍ+1001;ᴌсࡈ.y=ⲅࡀ༠;օρ̢.ᴏ̋ϲ=0;օρ̢.ι̉ކ=0;рߓ︃=100;ᴇ︈̇=0;
  __standaloneAimSyncAngle(-100,0);const firstAngle=own.angle;ρᚃ︋();const firstCamera={x:рߓ︃,y:ᴇ︈̇};
  __standaloneAimSyncAngle(0,100);const secondAngle=own.angle;ρᚃ︋();const secondCamera={x:рߓ︃,y:ᴇ︈̇};
  __standaloneAimSetVector();const spin=[];
  for(const a of [0,1.5,3.1,4.7]){__devastSpiderSyncAngle(Math.cos(a)*1000,Math.sin(a)*1000);ρᚃ︋();spin.push({x:рߓ︃,y:ᴇ︈̇,pointerX:ᴌсࡈ.x,pointerY:ᴌсࡈ.y});}__devastSpiderSyncAngle();
  return {firstAngle,secondAngle,firstCamera,secondCamera,publishes,spin};
 }finally{е͏٠.state=saved.state;е͏٠.іࡉᴉ=saved.publish;Object.assign(І̄︆.ⲅ̜ࡈ,saved.own);Object.assign(ᴌсࡈ,saved.mouse);ᴌрމ.ԁᚄ̆[ᴎ٣‌]=saved.actors;ᴌрމ.border[ᴎ٣‌]=saved.active;рߓ︃=saved.cx;ᴇ︈̇=saved.cy;օρ̢.ᴏ̋ϲ=saved.shake;օρ̢.ι̉ކ=saved.jolt;globalThis.__standaloneAimView=saved.view;__standaloneAimSetVector();}
};
globalThis.__replacementWithNativeFacing=async (callback,nativeWire=false)=>{
 const saved={state:е͏٠.state,own:{...І̄︆.ⲅ̜ࡈ},actors:ᴌрމ.ԁᚄ̆[ᴎ٣‌],active:ᴌрމ.border[ᴎ٣‌],mouse:{...ᴌсࡈ},publish:е͏٠.іࡉᴉ,cx:рߓ︃,cy:ᴇ︈̇,shake:օρ̢.ᴏ̋ϲ,jolt:օρ̢.ι̉ކ,view:globalThis.__standaloneAimView};const publishes=[];
 try{
  е͏٠.state=1;І̄︆.ⲅ̜ࡈ.id=7;if(!nativeWire)е͏٠.іࡉᴉ=()=>publishes.push(ᴌсࡈ.angle);
  const own={ոι５:7,id:0,ᅟс̜:1,x:1000,y:1000,о༨̇:10<<8,angle:0};
  ᴌрމ.ԁᚄ̆[ᴎ٣‌]=[own];ᴌрމ.border[ᴎ٣‌]={...saved.active,ⲥᄅߓ:[0],border:1};
  ᴌсࡈ.ᅠ१ࠃ=10000;ᴌсࡈ.x=ɑεߍ+1001;ᴌсࡈ.y=ⲅࡀ༠;օρ̢.ᴏ̋ϲ=0;օρ̢.ι̉ކ=0;рߓ︃=100;ᴇ︈̇=0;
  return await callback(()=>{const actorAngle=own.angle;ρᚃ︋();return {actorAngle,publishedAngle:publishes.at(-1),calls:publishes.length,cameraX:рߓ︃,cameraY:ᴇ︈̇};});
 }finally{е͏٠.state=saved.state;е͏٠.іࡉᴉ=saved.publish;Object.assign(І̄︆.ⲅ̜ࡈ,saved.own);Object.assign(ᴌсࡈ,saved.mouse);ᴌрމ.ԁᚄ̆[ᴎ٣‌]=saved.actors;ᴌрމ.border[ᴎ٣‌]=saved.active;рߓ︃=saved.cx;ᴇ︈̇=saved.cy;օρ̢.ᴏ̋ϲ=saved.shake;օρ̢.ι̉ކ=saved.jolt;globalThis.__standaloneAimView=saved.view;__standaloneAimSetVector();}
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
const wireProbe=`
globalThis.__replacementWireHarness=async callback=>{
 const saved={socket:ᴑ༤̙,sender:ι̡ࡄ,codec:ⲟ४ᴎ.Ꮷᚈᴀ,clock:ᅟᚈᚁ,last:αܕࡅ,angle:ᴑ̍༠,wire:globalThis.__standaloneAimWireAngle};const packets=[];
 try{ᴑ༤̙={readyState:1};ι̡ࡄ=p=>packets.push(Array.from(p));ⲟ४ᴎ.Ꮷᚈᴀ=p=>p;ᅟᚈᚁ=1000;αܕࡅ=0;ᴑ̍༠=0;delete globalThis.__standaloneAimWireAngle;
  return await callback({packets,setClock:t=>{ᅟᚈᚁ=t;},fire:()=>е͏٠.ᴎ︇๖()});
 }finally{ᴑ༤̙=saved.socket;ι̡ࡄ=saved.sender;ⲟ४ᴎ.Ꮷᚈᴀ=saved.codec;ᅟᚈᚁ=saved.clock;αܕࡅ=saved.last;ᴑ̍༠=saved.angle;if(saved.wire===undefined)delete globalThis.__standaloneAimWireAngle;else globalThis.__standaloneAimWireAngle=saved.wire;}
};
`;
const cameraHeader=/function\s+ρᚃ︋\s*\(/g;assert.equal([...base.matchAll(cameraHeader)].length,1);const client=base.replace(cameraHeader,match=>probe+match).replace('function іࡉᴉ(__aimForce = false)',wireProbe+'function іࡉᴉ(__aimForce = false)').replace('  let menuRoot=null,menuFolder=null,menuControls=[];', '  globalThis.__replacementAimTick=(at)=>{const saved=lastAt;try{updateAim(at,true,false);}finally{lastAt=saved;}};\n  let menuRoot=null,menuFolder=null,menuControls=[];');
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
  report.aimControls=await page.evaluate(()=>__devastMod.menu.__folders.AimBot.__controllers.map(c=>c.property));assert.equal(report.aimControls.length,7);
  report.zoom=await page.evaluate(()=>__replacementZoomProbe());assert.equal(report.zoom.frames,144);assert.ok(report.zoom.maxError<1e-8,'environment offsets must not change user zoom');
  report.native={};for(const kind of ['ally','enemy','stale','solo']){
   const p=await page.evaluate(kind=>__replacementNativeProbe(kind),kind);assert.equal(p.frame.players[0].clanAlly,kind==='ally');assert.equal(p.frame.playerRadius,38);assert.equal(p.legacyTransport,'undefined');assert.ok(Math.abs(p.angle-15*Math.PI/180)<1e-10);report.native[kind]=p.frame.players[0].clanAlly;report.nativeRadii={player:p.frame.playerRadius,projectile:p.projectileRadius};assert.equal(p.projectileRadius,4);
  }
  report.nativeSnap=await page.evaluate(()=>__replacementSnapProbe());assert.ok(Math.abs(report.nativeSnap.firstAngle-Math.PI)<1e-8);assert.ok(Math.abs(report.nativeSnap.secondAngle-Math.PI/2)<1e-8);for(const point of [report.nativeSnap.firstCamera,report.nativeSnap.secondCamera,...report.nativeSnap.spin]){assert.ok(Math.abs(point.x-100)<1e-8);assert.ok(Math.abs(point.y)<1e-8);}assert.equal(report.nativeSnap.publishes,2);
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
  report.coefficients=await page.evaluate(async()=>{
   const read=__standaloneAimRead,folder=__devastMod.menu.__folders.AimBot,base=performance.now()-450,epoch=960,rows=[];
   for(let i=0;i<8;i++){rows.push({sequence:2*i+1,at:base+i*50,type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});rows.push({sequence:2*i+2,at:base+i*50,type:0,id:9,generation:99,entityId:0,x:1180,y:1000+i*10,weapon:0,active:true});}
   globalThis.__standaloneAimRead=(after=0)=>({...read(),players:[{id:9,entityId:0,generation:99,x:1180,y:1070,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:16,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
   const dc=folder.__controllers.find(c=>c.property==='distanceCoefficient'),bc=folder.__controllers.find(c=>c.property==='bulletSpeedCoefficient');
   const sample=()=>{const s=__standaloneVisualAim.shot,a=s.nativeAngle;return {speed:s.speed,targetY:s.collision.targetCenterWorld.y,point:{...s.impactWorld},flight:s.flightSeconds,distanceCoefficient:s.prediction.distanceCoefficient,bulletSpeedCoefficient:s.prediction.bulletSpeedCoefficient,guideError:Math.abs(__guideEndpoint.y-s.impact.y),rayError:Math.abs((s.impactWorld.x-s.launchWorld.x)*Math.sin(a)-(s.impactWorld.y-s.launchWorld.y)*Math.cos(a))};};
   try{bc.setValue(1);dc.setValue(0);await Promise.resolve();const zero=sample();dc.setValue(.5);await Promise.resolve();const half=sample();dc.setValue(1);await Promise.resolve();const full=sample();bc.setValue(2);await Promise.resolve();const fast=sample();return {zero,half,full,fast,labels:[bc.domElement.closest('.cr').querySelector('.property-name').textContent,dc.domElement.closest('.cr').querySelector('.property-name').textContent]};}
   finally{globalThis.__standaloneAimRead=read;bc.setValue(1);dc.setValue(1);}
  });assert.ok(report.coefficients.zero.targetY<report.coefficients.half.targetY);assert.ok(report.coefficients.half.targetY<report.coefficients.full.targetY);assert.ok(report.coefficients.fast.targetY<report.coefficients.full.targetY);assert.equal(report.coefficients.full.speed,1400);assert.equal(report.coefficients.fast.speed,2800);assert.deepEqual(report.coefficients.labels,['BulletSpeedCoefficient','DistanceCoefficient']);for(const key of ['zero','half','full','fast']){assert.ok(report.coefficients[key].guideError<1e-8);assert.ok(report.coefficients[key].rayError<1e-8);}
  report.crossingSnap=await page.evaluate(async()=>{
   const read=__standaloneAimRead,sync=__standaloneAimSyncAngle,base=performance.now()-180,epoch=980;let frameAt=base,x=1000,y=1024,sequence=14,moves=0;
   const rows=[];for(let i=0;i<7;i++){rows.push({sequence:2*i+1,at:base+i*20,type:0,id:7,generation:99,entityId:0,x:1000+i*4,y:1000,weapon:10,active:true});rows.push({sequence:2*i+2,at:base+i*20,type:0,id:9,generation:99,entityId:0,x:1180,y:1000+i*4,weapon:0,active:true});}
   globalThis.__standaloneAimSyncAngle=(...args)=>{moves++;return sync(...args);};
   globalThis.__standaloneAimRead=(after=0)=>({...read(),at:frameAt,ownX:x,ownY:1000,weapon:10,players:[{id:9,entityId:0,generation:99,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
   try{for(let i=0;i<7;i++){frameAt=base+i*20;x=1000+i*4;document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();}
    const result=[];for(const [i,sign]of [-1,1,-1].entries()){frameAt=base+140+i*20;x+=4;y+=sign*4;const row={...rows.at(-1),at:frameAt,sequence:++sequence,y};rows.push(row);const prior=moves;__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});await Promise.resolve();const s=__standaloneVisualAim.shot;result.push({sign,ownVx:s.prediction.selfVx,targetVy:s.prediction.vy,leadY:s.collision.targetCenterWorld.y-y,rapid:s.prediction.rapidReversal,moves:moves-prior,guideError:Math.abs(__guideEndpoint.y-s.impact.y),angleError:Math.abs(Math.atan2(Math.sin(s.nativeAngle-Math.atan2(s.impactWorld.y-s.launchWorld.y,s.impactWorld.x-s.launchWorld.x)),Math.cos(s.nativeAngle-Math.atan2(s.impactWorld.y-s.launchWorld.y,s.impactWorld.x-s.launchWorld.x))))});}return result;
   }finally{globalThis.__standaloneAimRead=read;globalThis.__standaloneAimSyncAngle=sync;}
  });for(const row of report.crossingSnap){assert.ok(Math.abs(row.ownVx-200)<1e-6);assert.ok(Math.abs(row.targetVy-row.sign*200)<1e-6);if(row.rapid){assert.ok(row.leadY*row.sign>=-1e-6);assert.ok(Math.abs(row.leadY)<=15.001);}else assert.ok(row.leadY*row.sign>8);assert.equal(row.moves,1);assert.ok(row.guideError<1e-8);assert.ok(row.angleError<1e-8);}assert.equal(report.crossingSnap[2].rapid,true);
  report.sameTargetTurn=await page.evaluate(async()=>__replacementWithNativeFacing(async sampleNative=>{
   const read=__standaloneAimRead,results=[];let epoch=1000;
   try{for(const degree of [10,-15,45,-90,180]){
    const base=performance.now()-600,rows=[];let x=1250,y=1000,sequence=16;epoch++;
    for(let i=0;i<8;i++){rows.push({sequence:2*i+1,at:base+i*50,type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});rows.push({sequence:2*i+2,at:base+i*50,type:0,id:9,generation:99,entityId:0,x:1180+i*10,y:1000,weapon:0,active:true});}
    globalThis.__standaloneAimRead=(after=0)=>({...read(),at:performance.now(),ownX:1000,ownY:1000,weapon:10,players:[{id:9,entityId:0,generation:99,x,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
    document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:890,clientY:400,bubbles:true}));await Promise.resolve();
    const initialTarget={...__standaloneVisualAim.target},rad=degree*Math.PI/180,steps=[];
    for(let i=0;i<5;i++){
     x+=10*Math.cos(rad);y+=10*Math.sin(rad);const row={...rows.at(-1),sequence:++sequence,at:base+400+i*50,x,y};rows.push(row);
     const prior=sampleNative().calls;__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});await Promise.resolve();
     const shot=__standaloneVisualAim.shot,native=sampleNative();
     steps.push({index:i,target:{...shot.target},vx:shot.prediction.vx,vy:shot.prediction.vy,model:shot.prediction.model,angle:shot.nativeAngle,...native,updates:native.calls-prior,guideError:Math.hypot(__guideEndpoint.x-shot.impact.x,__guideEndpoint.y-shot.impact.y)});
    }results.push({degree,initialTarget,steps});
   }return results;}finally{globalThis.__standaloneAimRead=read;}
  }));
  for(const scenario of report.sameTargetTurn)for(const step of scenario.steps){
   assert.deepEqual(step.target,scenario.initialTarget,'keep the same player and generation');const rad=scenario.degree*Math.PI/180;
   assert.ok(Math.abs(step.vx-200*Math.cos(rad))<1e-6);assert.ok(Math.abs(step.vy-200*Math.sin(rad))<1e-6);assert.equal(step.model,'linear');
   assert.ok(Math.abs(step.actorAngle-step.angle)<1e-8);assert.ok(Math.abs(step.publishedAngle-step.angle)<1e-8);assert.equal(step.updates,1);assert.ok(step.guideError<.36);if(step.index===0)assert.ok(step.guideError<1e-8,'first turned point is drawn immediately');
   assert.ok(Math.abs(step.cameraX-100)<1e-8);assert.ok(Math.abs(step.cameraY)<1e-8);
  }
  report.steppedCharacter=await page.evaluate(async()=>__replacementWithNativeFacing(async sampleNative=>{
   const read=__standaloneAimRead,epoch=1100,base=performance.now()-180,rows=[];let y=1070,sequence=16;
   for(let i=0;i<8;i++){rows.push({sequence:2*i+1,at:base-350+i*50,type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});rows.push({sequence:2*i+2,at:base-350+i*50,type:0,id:9,generation:99,entityId:0,x:1180,y:1000+i*10,weapon:0,active:true});}
   globalThis.__standaloneAimRead=(after=0)=>({...read(),at:performance.now(),ownX:1000,ownY:1000,weapon:10,players:[{id:9,entityId:0,generation:99,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
   const sample=()=>{const s=__standaloneVisualAim.shot;return {target:s?.target,angle:s?.nativeAngle,steering:s?.steering,...sampleNative()};};
   try{
    document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();
    const first=sample(),now=performance.now(),frames=[];
    for(let i=1;i<=6;i++){__replacementAimTick(now+i*12);frames.push(sample());}
    const other={...rows.at(-1),id:11,sequence:++sequence,at:base+25,x:1700,y:1100};rows.push(other);__standaloneAimOnObservation(other,{feedEpoch:epoch,ownId:7});await Promise.resolve();const unrelated=sample();
    y-=10;const row={...rows[15],sequence:++sequence,at:base+50,y};rows.push(row);__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});await Promise.resolve();const turned=sample();
    return {first,frames,unrelated,turned};
   }finally{globalThis.__standaloneAimRead=read;}
  }));
  {const r=report.steppedCharacter;assert.equal(r.first.steering.mode,'stepped');
   for(const s of [...r.frames,r.unrelated]){assert.deepEqual(s.target,r.first.target);assert.equal(s.steering.held,true);assert.ok(Math.abs(s.angle-r.first.angle)<1e-10);assert.ok(Math.abs(s.actorAngle-r.first.angle)<1e-10);}
   assert.deepEqual(r.turned.target,r.first.target);assert.equal(r.turned.steering.held,false);assert.ok(Math.abs(r.turned.angle-r.first.angle)>.1);assert.ok(Math.abs(r.turned.actorAngle-r.turned.angle)<1e-10);assert.ok(Math.abs(r.turned.publishedAngle-r.turned.angle)<1e-10);
  }
  report.wireRay=await page.evaluate(async()=>__replacementWireHarness(async wire=>__replacementWithNativeFacing(async sampleNative=>{
   const read=__standaloneAimRead,epoch=1200,base=performance.now()-180,rows=[];let y=1070,sequence=16;
   for(let i=0;i<8;i++){rows.push({sequence:2*i+1,at:base-350+i*50,type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});rows.push({sequence:2*i+2,at:base-350+i*50,type:0,id:9,generation:99,entityId:0,x:1180,y:1000+i*10,weapon:0,active:true});}
   globalThis.__standaloneAimRead=(after=0)=>({...read(),at:performance.now(),ownX:1000,ownY:1000,weapon:10,players:[{id:9,entityId:0,generation:99,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
   const sample=()=>{const s=__standaloneVisualAim.shot;const dx=s.impactWorld.x-s.launchWorld.x,dy=s.impactWorld.y-s.launchWorld.y;return {angle:s.nativeAngle,rayAngle:Math.atan2(dy,dx),requestedAngle:s.steering.requestedAngle,packet:wire.packets.filter(p=>p[0]===6).at(-1)?.[1],...sampleNative()};};
   try{
    document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();const first=sample();
    wire.setClock(1005);y-=10;const row={...rows[15],sequence:++sequence,at:base+50,y};rows.push(row);__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});await Promise.resolve();const blocked=sample();
    wire.fire();const firePackets=wire.packets.map(p=>p.slice());wire.setClock(1021);__replacementAimTick(performance.now()+1);const applied=sample();
    return {first,blocked,applied,firePackets,packets:wire.packets.map(p=>p.slice())};
   }finally{globalThis.__standaloneAimRead=read;}
  },true)));
  {const r=report.wireRay;for(const s of [r.first,r.blocked,r.applied]){const wire=s.packet*Math.PI/180;assert.ok(Math.abs(s.angle-wire)<1e-10);assert.ok(Math.abs(s.actorAngle-wire)<1e-10);assert.ok(Math.abs(Math.atan2(Math.sin(s.rayAngle-wire),Math.cos(s.rayAngle-wire)))<1e-10);assert.ok(Math.abs(s.cameraX-100)<1e-8);assert.ok(Math.abs(s.cameraY)<1e-8);}
   assert.equal(r.blocked.angle,r.first.angle);assert.ok(Math.abs(r.blocked.requestedAngle-r.blocked.angle)>.1);assert.notEqual(r.applied.packet,r.first.packet);const fire=r.firePackets.findIndex(p=>p[0]===4);assert.ok(fire>0);assert.equal(r.firePackets.slice(0,fire).filter(p=>p[0]===6).at(-1)[1],r.blocked.packet);
  }
  report.antiStrafeLifecycle=await page.evaluate(async()=>__replacementWithNativeFacing(async sampleNative=>{
   const read=__standaloneAimRead,api=__standaloneVisualAim,saved=api.settings,folder=__devastMod.menu.__folders.AimBot.__folders['Анти-развороты W/S'],toggle=folder.__controllers.find(c=>c.property==='rapidReversalEnabled'),status=folder.__controllers.find(c=>c.property==='mode');
   const epoch=1300,base=performance.now()-180,rows=[];let y=1056,sequence=16,at=base;
   for(let i=0;i<8;i++){rows.push({sequence:2*i+1,at:base-140+i*20,type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});rows.push({sequence:2*i+2,at:base-140+i*20,type:0,id:9,generation:99,entityId:0,x:1180,y:1000+i*8,weapon:0,active:true});}
   globalThis.__standaloneAimRead=(after=0)=>({...read(),at:performance.now(),ownX:1000,ownY:1000,weapon:10,players:[{id:9,entityId:0,generation:99,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
   const sample=()=>{const shot=api.shot;return {target:shot?.target,enabled:api.settings.rapidReversalEnabled,active:shot?.prediction.rapidReversal,limit:shot?.prediction.rapidLeadLimit,targetY:shot?.collision.targetCenterWorld.y,y,label:status.getValue(),distanceCoefficient:api.settings.distanceCoefficient,latency:api.settings.predictionLatencyMs,...sampleNative()};};
   const move=async delta=>{y+=delta;at+=20;const row={...rows[15],sequence:++sequence,at,y};rows.push(row);__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});await Promise.resolve();return sample();};
   try{
    api.configure({rapidReversalEnabled:true,distanceCoefficient:1.2,predictionLatencyMs:37});document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();
    const alternating=[];for(const sign of [-1,1,-1])alternating.push(await move(sign*8));const breakout=await move(-8),reactivated=await move(8);
    document.dispatchEvent(new KeyboardEvent('keydown',{code:'F9',bubbles:true}));await Promise.resolve();const keyOff=sample();document.dispatchEvent(new KeyboardEvent('keydown',{code:'F9',bubbles:true}));await Promise.resolve();const keyOn=sample();
    await move(-8);const resumed=await move(8);toggle.setValue(false);await Promise.resolve();const off=sample();toggle.setValue(true);await Promise.resolve();const on=sample();
    return {alternating,breakout,reactivated,keyOff,keyOn,resumed,off,on};
   }finally{globalThis.__standaloneAimRead=read;api.configure({rapidReversalEnabled:saved.rapidReversalEnabled,distanceCoefficient:saved.distanceCoefficient,predictionLatencyMs:saved.predictionLatencyMs});}
  }));
  {const r=report.antiStrafeLifecycle;for(const s of [...r.alternating,r.reactivated,r.resumed]){assert.equal(s.active,true);assert.equal(s.label,'Активен: W/S');assert.ok(Math.abs(s.targetY-s.y)<=15.001);assert.equal(s.target.id,9);assert.equal(s.target.generation,99);}
   assert.equal(r.breakout.active,false);assert.equal(r.breakout.label,'Обычный прогноз');for(const s of [r.keyOff,r.off]){assert.equal(s.enabled,false);assert.equal(s.active,false);assert.equal(s.label,'Выключено');}for(const s of [r.keyOn,r.on]){assert.equal(s.enabled,true);assert.equal(s.active,false);}
   for(const s of [...r.alternating,r.breakout,r.reactivated,r.keyOff,r.keyOn,r.resumed,r.off,r.on]){assert.equal(s.distanceCoefficient,1.2);assert.equal(s.latency,37);}
  }
  report.localMovement=await page.evaluate(async()=>{
   const read=__standaloneAimRead,results=[];let epoch=940;
   try{for(const [vx,vy]of [[200,0],[-200,0],[0,200],[0,-200]]){
    epoch++;const base=performance.now()-180;let frameAt=base,x=1000,y=1000;
    const rows=[];for(let i=0;i<8;i++)rows.push({sequence:i+1,at:base-370+i*50,type:0,id:7,generation:99,entityId:0,x:930+i*10,y:1000,weapon:10,active:true});
    rows.push({sequence:9,at:base+100,type:0,id:9,generation:99,entityId:0,x:1180,y:1100,weapon:0,active:true});
    globalThis.__standaloneAimRead=(after=0)=>({...read(),at:frameAt,ownX:x,ownY:y,weapon:10,players:[{id:9,entityId:0,generation:99,x:1180,y:1100,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:9,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
    const tick=async()=>{document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();return __standaloneVisualAim.shot;};
    for(let i=0;i<7;i++){frameAt=base+i*20;x=1000+vx*(i-6)*.02;y=1000+vy*(i-6)*.02;await tick();}
    const moving=__standaloneVisualAim.shot.prediction;
    frameAt=base+140;const stopped=await tick();
    frameAt=base+160;x-=vx*.02;y-=vy*.02;const reversed=await tick();
    results.push({vx,vy,moving:{vx:moving.selfVx,vy:moving.selfVy,source:moving.shooterSource},stopped:{vx:stopped.prediction.selfVx,vy:stopped.prediction.selfVy,launch:stopped.launchWorld},reversed:{vx:reversed.prediction.selfVx,vy:reversed.prediction.selfVy}});
   }return results;}finally{globalThis.__standaloneAimRead=read;}
  });for(const row of report.localMovement){assert.equal(row.moving.source,'native-local-frames');assert.ok(Math.abs(row.moving.vx-row.vx)<1e-6);assert.ok(Math.abs(row.moving.vy-row.vy)<1e-6);assert.equal(row.stopped.vx,0);assert.equal(row.stopped.vy,0);assert.equal(row.stopped.launch.x,1000);assert.equal(row.stopped.launch.y,1000);assert.ok(row.reversed.vx*row.vx+row.reversed.vy*row.vy<0);}
  report.stopResponse=await page.evaluate(async()=>{
   const read=__standaloneAimRead,sync=__standaloneAimSyncAngle,epoch=920,base=performance.now()-450;let y=1070,moves=0;
   const rows=[];for(let i=0;i<8;i++){rows.push({sequence:2*i+1,at:base+i*50,type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});rows.push({sequence:2*i+2,at:base+i*50,type:0,id:9,generation:99,entityId:0,x:1180,y:1000+i*10,weapon:0,active:true});}
   globalThis.__standaloneAimSyncAngle=(...args)=>{moves++;return sync(...args);};
   globalThis.__standaloneAimRead=(after=0)=>({...read(),players:[{id:9,entityId:0,generation:99,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:rows.at(-1).sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
   try{for(const r of rows)__standaloneAimOnObservation(r,{feedEpoch:epoch,ownId:7});await Promise.resolve();const moving=__standaloneVisualAim.shot.collision.targetCenterWorld.y,priorMoves=moves;
    y=1071;const stop={...rows.at(-1),sequence:17,at:base+400,y};rows.push(stop);__standaloneAimOnObservation(stop,{feedEpoch:epoch,ownId:7});await Promise.resolve();const shot=__standaloneVisualAim.shot;
    return {moving,stopped:shot.collision.targetCenterWorld.y,guideY:__guideEndpoint.y,impactY:shot.impact.y,moves:moves-priorMoves};
   }finally{globalThis.__standaloneAimRead=read;globalThis.__standaloneAimSyncAngle=sync;}
  });assert.ok(report.stopResponse.moving>1071);assert.equal(report.stopResponse.stopped,1071);assert.equal(report.stopResponse.guideY,report.stopResponse.impactY);assert.equal(report.stopResponse.moves,1);
  report.contact=await page.evaluate(async()=>{
   document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();
   const s=__standaloneVisualAim.shot,c=s.collision,a=s.nativeAngle;
   return {model:c,insideDistance:Math.hypot(c.contactWorld.x-c.targetCenterWorld.x,c.contactWorld.y-c.targetCenterWorld.y),rayError:Math.hypot(s.launchWorld.x+Math.cos(a)*s.speed*s.flightSeconds-s.impactWorld.x,s.launchWorld.y+Math.sin(a)*s.speed*s.flightSeconds-s.impactWorld.y)};
  });assert.equal(report.contact.model.source,'client-estimate');assert.equal(report.contact.model.projectileRadius,4);assert.equal(report.contact.model.contactRadius,30);assert.ok(report.contact.insideDistance<=30.0001);assert.ok(report.contact.rayError<1e-6);
  report.packetResponse=await page.evaluate(async()=>{
    const originalRead=globalThis.__standaloneAimRead,originalSync=globalThis.__standaloneAimSyncAngle;
    let moves=0,sequence=1000,y=1060,targetId=9,targetGeneration=99;const epoch=901;
    globalThis.__standaloneAimSyncAngle=(...args)=>{moves++;return originalSync(...args);};
    const rows=[];const own=()=>({sequence:++sequence,at:performance.now(),type:0,id:7,generation:99,entityId:0,x:1000,y:1000,weapon:10,active:true});
    const enemy=()=>({sequence:++sequence,at:performance.now(),type:0,id:targetId,generation:99,entityId:0,x:1180,y,weapon:0,active:true});
    globalThis.__standaloneAimRead=(after=0)=>({...originalRead(),players:[{id:targetId,entityId:0,generation:targetGeneration,x:1180,y,clanAlly:false}],profiles:{10:{speed:1400,range:900}},feedEpoch:epoch,packetSequence:sequence,observations:rows.filter(r=>r.sequence>after),serverPlayers:rows,lastReceiveAt:performance.now()});
    try{
      rows.push(own(),enemy());for(const row of rows)__standaloneAimOnObservation(row,{feedEpoch:epoch,ownId:7});
      await Promise.resolve();const first=__standaloneVisualAim.shot,firstGuide={...__guideEndpoint},firstMoves=moves;
      y=970;const next=enemy();rows.push(next);__standaloneAimOnObservation(next,{feedEpoch:epoch,ownId:7});
      await Promise.resolve();const second=__standaloneVisualAim.shot,secondGuide={...__guideEndpoint};
      const previousMoves=moves;targetId=12;y=1000;const appeared=enemy();rows.push(appeared);__standaloneAimOnObservation(appeared,{feedEpoch:epoch,ownId:7});await Promise.resolve();const acquired=__standaloneVisualAim.target?.id;
      const appearanceMoves=moves-previousMoves;targetGeneration=100;y=1005;document.getElementById('can').dispatchEvent(new PointerEvent('pointermove',{clientX:840,clientY:400,bubbles:true}));await Promise.resolve();const incarnation={generation:__standaloneVisualAim.target?.generation,vx:__standaloneVisualAim.shot?.prediction.vx,vy:__standaloneVisualAim.shot?.prediction.vy};
      return {incarnation,acquired,appearanceMoves,firstY:first.collision.targetCenterWorld.y,secondY:second.collision.targetCenterWorld.y,firstGuideY:firstGuide.y,secondGuideY:secondGuide.y,firstImpactY:first.impact.y,secondImpactY:second.impact.y,firstMoves,secondMoves:previousMoves-firstMoves};
    }finally{globalThis.__standaloneAimRead=originalRead;globalThis.__standaloneAimSyncAngle=originalSync;}
  });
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
  await page.evaluate(()=>__standaloneVisualAim.configure({distanceCoefficient:1.1,bulletSpeedCoefficient:1.2,maxDistance:700,predictionLatencyMs:15}));
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>globalThis.__standaloneVisualAim?.key==='F8'&&!!window.__devastMod&&typeof globalThis.__standaloneAimRead==='function'&&document.getElementById('can')?.width>0,null,{timeout:60000});
  await page.setViewportSize({width:1281,height:800});await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(100);
  assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.rapidReversalKey),'F9','reversal binding persists on reload');
  report.restoredAimSettings=await page.evaluate(()=>__standaloneVisualAim.settings);assert.equal(report.restoredAimSettings.distanceCoefficient,1.1);assert.equal(report.restoredAimSettings.bulletSpeedCoefficient,1.2);assert.equal(report.restoredAimSettings.maxDistance,700);assert.equal(report.restoredAimSettings.predictionLatencyMs,15);
  await page.evaluate(()=>__standaloneVisualAim.resetSettings());assert.equal(await page.evaluate(()=>__standaloneVisualAim.settings.bulletSpeedCoefficient),1);
  report.restoredKey=await page.evaluate(()=>__devastMod.settings.StandaloneAimKey);assert.equal(report.restoredKey,'F8');
  await page.evaluate(()=>{document.activeElement?.blur();globalThis.__standaloneAimSession=()=>({active:true,ownId:7});globalThis.__standaloneAimRead=()=>({at:performance.now(),ownId:7,ownX:1000,ownY:1000,cameraX:-360,cameraY:-600,scale:1,viewWidth:1280,viewHeight:800,inputOriginX:641,inputOriginY:400,inputRatioX:1,inputRatioY:1,speed:1400,range:900,weapon:10,playerRadius:38,players:[{id:9,entityId:0,generation:1,x:1180,y:1000,clanAlly:false}]});});
  await page.mouse.move(800,400);await page.mouse.move(840,400);await page.keyboard.press('F8');await page.waitForFunction(()=>__standaloneVisualAim.enabled);await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
  report.disposed=await page.evaluate(()=>{const api=__standaloneVisualAim;__devastMod.dispose();return {aimEnabled:api.enabled,guides:document.querySelectorAll('[data-visual-aim-guides]').length,errors:__devastMod.diagnostics.errors};});assert.equal(report.disposed.aimEnabled,false);assert.equal(report.disposed.guides,0);assert.deepEqual(report.disposed.errors,[]);
  assert.deepEqual(errors,[]);report.status='passed';
 }catch(e){report.debug=await debugPage?.evaluate(()=>({enabled:__standaloneVisualAim?.enabled,status:__standaloneVisualAim?.status,error:__standaloneVisualAim?.error,key:__standaloneVisualAim?.key,vector:__standaloneAimVector,rect:document.getElementById('can')?.getBoundingClientRect().toJSON(),pointer:globalThis.__fixturePointer,active:document.activeElement?.tagName,hidden:document.hidden,session:__standaloneAimSession?.(),read:__standaloneAimRead?.()})).catch(()=>null);report.failure=e.stack;process.exitCode=1;}
 finally{fs.writeFileSync(path.join(dist,'responsive-tuned-browser-'+name+'.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),{chromium,firefox}=require('playwright-core');
const root=path.resolve(__dirname,'..'),dist=path.join(__dirname,'dist'),source=require('../standalone-aim/game/source.json'),{sha}=require('../standalone-aim/pack-override.cjs');
let base=fs.readFileSync(path.join(dist,'client.js'),'utf8');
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
    for(const name of ['beginPath','lineTo','arc','ellipse','stroke']){const original=c[name];c[name]=function(...values){if(name==='beginPath')trace={lines:0,arcs:0,ellipses:0};if(name==='lineTo')trace.lines++;if(name==='arc')trace.arcs++;if(name==='ellipse')trace.ellipses++;if(name==='stroke')globalThis.__guideTrace={...trace,width:this.lineWidth};return original.apply(this,values);};}return c;};
  });
  await page.goto(source.page_url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim&&!!window.__devastMod&&!!window.__devastRustInfo&&typeof globalThis.__standaloneAimRead==='function'&&document.getElementById('can')?.width>0,null,{timeout:60000});
  await page.setViewportSize({width:1281,height:800});await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(100);

  await page.setViewportSize({width:1280,height:1100});

  const expected=['Visuals','Zoom','Automation','Keyboard','Players','Token changer','Chat','Connection','Config','AimBot','Spiner'];
  assert.deepEqual(await page.evaluate(()=>Object.keys(__devastMod.menu.__folders)),expected);
  await page.evaluate(()=>{for(const f of Object.values(__devastMod.menu.__folders))f.close();__devastMod.menu.__folders.AimBot.open();});
  await page.locator('.dg.main.dv-theme').screenshot({path:path.join(root,'assets/runtime/data/r098/7c42/segments/menu.png')});
  assert.equal(await page.locator('.dv-menu-header').count(),1);
  assert.equal(await page.locator('[data-devast-theme]').count(),1);
  for(const name of expected){await page.evaluate(name=>__devastMod.menu.__folders[name].open(),name);assert.equal(await page.evaluate(name=>__devastMod.menu.__folders[name].closed,name),false);await page.evaluate(name=>__devastMod.menu.__folders[name].close(),name);}
  await page.keyboard.press('h');assert.equal(await page.locator('.dg.main').isVisible(),false);await page.keyboard.press('h');assert.equal(await page.locator('.dg.main').isVisible(),true);

  await page.evaluate(()=>{
    const api=__standaloneVisualAim;globalThis.__spiderOriginalAim=api;
    globalThis.__standaloneVisualAim={enabled:false,target:null,key:'Space'};
    globalThis.__standaloneAimSession=()=>({active:true,ownId:7});
    globalThis.__standaloneAimRead=()=>({at:performance.now(),ownId:7,feedEpoch:1});
  });
  await page.keyboard.press('j');await page.waitForTimeout(300);
  const spinning=await page.evaluate(()=>({enabled:__devastSpider.enabled,angle:__devastSpider.angle,vector:__devastSpiderVector}));
  assert.ok(spinning.enabled&&spinning.angle>50&&spinning.vector,'J rotates at the original 360 degrees/sec');
  await page.mouse.move(400,500);await page.waitForTimeout(70);
  assert.ok(await page.evaluate(()=>!!__devastSpiderVector),'Mouse movement does not stop idle rotation');
  const manualAngle=await page.evaluate(()=>{const v=__devastSpiderVector;const a=__devastSpiderSyncAngle();__devastSpiderSyncAngle(v.x,v.y);return a;});
  await page.mouse.down();assert.equal(await page.evaluate(()=>__devastSpiderVector),null,'Manual fire releases rotation before native input');
  await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>__devastSpiderVector),null);
  await page.mouse.up();await page.waitForTimeout(300);assert.ok(await page.evaluate(()=>!!__devastSpiderVector));
  await page.evaluate(()=>{__standaloneVisualAim.enabled=true;__standaloneVisualAim.target={id:9};});await page.waitForTimeout(70);
  assert.equal(await page.evaluate(()=>__devastSpiderVector),null,'Aim target has priority');
  await page.evaluate(()=>{__standaloneVisualAim.enabled=false;__standaloneVisualAim.target=null;});await page.waitForTimeout(120);
  assert.ok(await page.evaluate(()=>!!__devastSpiderVector));
  await page.keyboard.press('j');assert.equal(await page.evaluate(()=>__devastSpider.enabled),false);assert.equal(await page.evaluate(()=>__devastSpiderVector),null);
  assert.ok(Math.abs(await page.evaluate(()=>__devastSpiderSyncAngle())-manualAngle)<1e-8,'Turning off restores the physical mouse direction');
  await page.evaluate(()=>__devastMod.menu.__folders.Spiner.__controllers.find(c=>c.property==='speed').setValue(720));
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('DevastSpider:v1')).speed),720);
  await page.keyboard.press('j');await page.waitForTimeout(120);
  await page.evaluate(()=>{__standaloneAimSession=()=>({active:false,ownId:0});});await page.waitForTimeout(70);
  assert.equal(await page.evaluate(()=>__devastSpider.enabled),false);assert.equal(await page.evaluate(()=>__devastSpiderVector),null);
  await page.evaluate(()=>{globalThis.__standaloneVisualAim=__spiderOriginalAim;__devastMod.dispose();});
  assert.equal(await page.evaluate(()=>typeof __devastSpider),'undefined');
  fs.writeFileSync(path.join(root,'assets/runtime/data/r098/7c42/segments/spider-verification.json'),JSON.stringify({status:'passed',folders:expected,rotation:spinning,manualFirePriority:true,aimPriority:true,keyToggle:true,speedPersisted:true,sessionEndResets:true,disposeClears:true},null,2));
  console.log('Spider: rotation, J, mouse movement, manual fire, aim priority, speed saving, session end and disposal passed.');

 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

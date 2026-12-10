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


  const out=path.join(root,'assets/runtime/data/r098/7c42/segments');
  const result=await page.evaluate(()=>{
    const canvas=document.createElement('canvas');canvas.width=700;canvas.height=300;const ctx=canvas.getContext('2d');
    ctx.fillStyle='#0b1021';ctx.fillRect(0,0,700,300);
    function label(name,color){const c=document.createElement('canvas');c.width=280;c.height=65;const t=c.getContext('2d');t.font='bold 30px sans-serif';t.textAlign='center';t.lineWidth=3;t.strokeStyle='#000';t.strokeText(name,140,43);t.fillStyle=color;t.fillText(name,140,43);return c;}
    const colors=['#35e9a1','#fa667f'];
    let bad=false;const alpha=ctx.globalAlpha,shadow=ctx.shadowColor;
    colors.forEach((color,i)=>{const image=label(i===0?'[MY CLAN]':'[ENEMY CLAN]',color);__devastDrawClanGlow(ctx,image,color,210,35+i*120,280,65);bad ||= ctx.globalAlpha!==alpha||ctx.shadowColor!==shadow;});
    document.body.replaceChildren(canvas);canvas.id='glow-preview';canvas.style.cssText='display:block;width:700px;height:300px';
    return {stateRestored:!bad,canvas:canvas.toDataURL(),colors};
  });
  assert.ok(result.stateRestored,'Canvas state must not leak');
  fs.writeFileSync(path.join(out,'clan-glow.png'),Buffer.from(result.canvas.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,'clan-glow-verification.json'),JSON.stringify({status:'passed',canvasStateRestored:true,colors:result.colors,mode:'Existing clan colours; cached glow and sharp original text'},null,2));
  console.log('Clan glow: existing colours and canvas state preserved.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

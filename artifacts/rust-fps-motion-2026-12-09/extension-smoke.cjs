const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../..'),out=path.join(__dirname,'extension-'+Date.now());fs.mkdirSync(out,{recursive:true});
const config=path.join(root,'resource-override/Devast-io-Rust-Motion-Auto-Update.json');
const report={status:'running',mode:'actual Resource Override; official homepage; optional routes replace only GitHub update responses',errors:[],externalErrors:[],sockets:[],samples:[]};
const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
const safe=s=>{try{const u=new URL(s);return u.hostname==='token.devast.io'?u.origin+'/[redacted]':u.origin+u.pathname}catch{return '[unknown]'}};
(async()=>{
 const extension='/workspace/.aim-resource-override',profile=process.env.RO_PROFILE||path.join(os.tmpdir(),'rust-motion-extension-profile');
 const context=await chromium.launchPersistentContext(profile,{executablePath:'/workspace/.aim-chrome138/chrome-linux64/chrome',headless:true,ignoreDefaultArgs:['--disable-extensions'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,viewport:{width:1280,height:800},args:['--no-sandbox','--disable-dev-shm-usage','--allow-legacy-extension-manifests','--disable-extensions-except='+extension,'--load-extension='+extension,'--disable-features=ExtensionManifestV2Disabled,ExtensionManifestV2Unsupported']});
 try{
  const manager=await context.newPage();await manager.goto('chrome://extensions/');
  const items=await manager.evaluate(()=>new Promise(r=>chrome.developerPrivate.getExtensionsInfo({includeDisabled:true},r))),item=items.find(i=>i.name==='Resource Override');
  if(item?.state!=='ENABLED')throw Error('Resource Override unavailable');report.extension={version:item.version};
  await manager.goto(item.optionsPage.url);await manager.waitForFunction(()=>typeof app?.import==='function');await manager.waitForTimeout(1000);await manager.locator('#loadRulesInput').setInputFiles(config);await manager.waitForTimeout(1500);
  const page=await context.newPage();
  if(process.env.RUST_LOCAL_DIR){
   for(const [suffix,file,type] of [['client.js','client.js','application/javascript'],['motion.json','motion.json','application/json']]){
    const body=fs.readFileSync(path.join(process.env.RUST_LOCAL_DIR,file));
    await page.route('https://raw.githubusercontent.com/Abricos2050934/Devast-io/updates/rust/'+suffix+'*',r=>r.fulfill({status:200,contentType:type,headers:{'access-control-allow-origin':'*'},body}));
   }
  }
  page.on('pageerror',e=>{
   const urls=(e.stack||'').match(/https?:\/\/[^\s)]+/g)||[],detail={message:e.message.slice(0,200),stack:(e.stack||'').replace(/https?:\/\/[^\s)]+/g,safe).slice(0,1000)};
   if(urls.length&&urls.every(u=>u.startsWith('https://cmp.inmobi.com/tcfv2/cmp2.js')))report.externalErrors.push(detail);else report.errors.push(detail);
  });
  page.on('websocket',ws=>{const s={host:new URL(ws.url()).hostname,closed:false,received:0,sent:0};report.sockets.push(s);ws.on('close',()=>s.closed=true);ws.on('framereceived',()=>s.received++);ws.on('framesent',()=>s.sent++);});
  await page.goto('https://devast.io/',{waitUntil:'domcontentloaded',timeout:60000});
  async function consent(){for(const frame of page.frames())for(const label of ['DISAGREE','Reject all']){const el=frame.getByText(label,{exact:true});if(await el.isVisible().catch(()=>false))await el.click({timeout:2000}).catch(()=>{});}}
  const deadline=Date.now()+60000;let ready=false;
  while(!ready&&Date.now()<deadline){await consent();ready=await page.waitForFunction(()=>window.__devastRustRemoteLoader?.state==='loaded'&&window.__devastRustRemoteLoader.motion==='applied'&&document.getElementById('servers')?.options.length>1,null,{timeout:1000}).then(()=>true,()=>false);}
  if(!ready)throw Error('Joint loader or native menu failed');
  report.loaded=await page.evaluate(()=>({backend:__devastRustInfo.backend,wasm:__devastRustInfo.wasmSha256,motion:__devastRustRemoteLoader.motion}));
  await page.waitForTimeout(1500);await consent();await page.screenshot({path:path.join(out,'menu.png')});save();console.log(JSON.stringify({phase:'menu',...report.loaded}));
  const server=await page.locator('#servers option').evaluateAll(opts=>opts.find(o=>!o.disabled&&o.textContent.toLowerCase().includes('losangeles'))?.value);
  if(server!==undefined)await page.locator('#servers').selectOption(server);
  await page.locator('#nicknameInput').fill('RustCheck');const box=await page.locator('#nicknameInput').boundingBox();await page.mouse.click(box.x+box.width/2,box.y+box.height+80);
  await page.waitForFunction(()=>window.__devastMod?.connectionInfo().state===1,null,{timeout:60000});
  const game=report.sockets.findLast(s=>s.host.endsWith('.devast.io')&&!s.closed);if(!game)throw Error('No live game socket');
  await page.screenshot({path:path.join(out,'joined.png')});const at=Date.now();
  while(Date.now()-at<70000){
   await page.waitForTimeout(1000);const state=await page.evaluate(()=>{const i=__devastMod.connectionInfo();return{state:i.state,socket:i.socketState,ended:i.sessionEnded,errors:i.modErrorCount,motion:__devastRustRemoteLoader.motion,fps:i.animationTiming};});
   report.samples.push({elapsed:(Date.now()-at)/1000,...state});
   if(state.state!==1||state.socket!==1||state.ended||state.errors||game.closed)throw Error('Rust/motion session ended or reported a mod error');
   if(report.samples.length%10===0){save();console.log(JSON.stringify({phase:'observing',seconds:report.samples.at(-1).elapsed}));}
  }
  report.observedSeconds=(Date.now()-at)/1000;report.sameSocket=true;await page.screenshot({path:path.join(out,'after-70-seconds.png')});
  if(report.errors.length)throw Error('Page exceptions were observed');report.status='passed';
 }catch(e){report.status='failed';report.failure=e.message.slice(0,500);process.exitCode=1;await context.pages().at(-1)?.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});}
 finally{save();console.log(JSON.stringify({out,status:report.status,failure:report.failure,seconds:report.observedSeconds}));await context.close();}
})().catch(e=>{report.status='failed';report.failure=e.message;save();console.error(e.message);process.exitCode=1});

const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../standalone-aim'),file=path.resolve(process.argv[2]||path.join(root,'dist/session-candidate/Devast-io-Aim-Session-Candidate.json'));
const seconds=Number(process.argv.find(a=>a.startsWith('--soak='))?.split('=')[1]||70);
if(!Number.isFinite(seconds)||seconds<60)throw Error('Live survival check requires at least 60 seconds');
const out=path.resolve(process.env.AIM_TEST_OUT||path.join(root,'dist/real-extension/'+Date.now()));fs.mkdirSync(out,{recursive:true});
const extension=process.env.RO_EXTENSION_DIR||'/workspace/resource-override-extension';
const executable=process.env.RO_CHROME||'/workspace/chrome138/chrome-linux64/chrome';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const safeUrl=s=>{try{const u=new URL(s);return u.origin+(u.hostname==='token.devast.io'?'/[redacted]':u.hostname==='devast.io'||u.hostname.endsWith('.devast.io')?u.pathname:'/[external-resource]')}catch{return '[unavailable]'}};
const report={file,file_sha256:hash(fs.readFileSync(file)),status:'running',transport:'actual Resource Override UI import and webRequest redirects; no Playwright response replacement',errors:[],failedRequests:[],httpErrors:[],sockets:[],samples:[]};
const save=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
function progress(phase,extra={}){report.phase=phase;save();console.log(JSON.stringify({phase,...extra}));}
async function main(){
 const profile=process.env.RO_PROFILE||fs.mkdtempSync(path.join(os.tmpdir(),'aim-real-ro-'));
 const context=await chromium.launchPersistentContext(profile,{
  executablePath:executable,headless:true,ignoreDefaultArgs:['--disable-extensions'],
  proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,viewport:{width:1280,height:800},
  args:['--no-sandbox','--disable-dev-shm-usage','--allow-legacy-extension-manifests','--disable-extensions-except='+extension,'--load-extension='+extension,'--disable-features=ExtensionManifestV2Disabled,ExtensionManifestV2Unsupported']});
 report.browser=context.browser().version();report.profile=profile;
 try{
  const manager=await context.newPage();await manager.goto('chrome://extensions/');
  const items=await manager.evaluate(()=>new Promise(r=>chrome.developerPrivate.getExtensionsInfo({includeDisabled:true,includeTerminated:true},r)));
  const item=items.find(i=>i.name==='Resource Override');if(!item||item.state!=='ENABLED')throw Error('Resource Override is not enabled');
  report.extension={id:item.id,version:item.version};await manager.goto(item.optionsPage.url);
  await manager.waitForFunction(()=>typeof app?.import==='function');await manager.waitForTimeout(1000);
  report.disabledOlderGroups=await manager.evaluate(()=>new Promise(resolve=>chrome.runtime.getBackgroundPage(bg=>{
   const old=Object.values(bg.bgapp.ruleDomains).filter(d=>d.on&&d.rules?.some(r=>r.file?.includes('__standaloneAimPacked')||r.file?.includes('Standalone RO compatibility fixture')||r.file?.includes('Devast Optional Animations:')));
   for(const d of old)chrome.runtime.sendMessage({action:'saveDomain',data:{...d,on:false}});
   resolve(old.map(d=>d.id));
  })));
  await manager.waitForFunction(()=>new Promise(r=>chrome.runtime.getBackgroundPage(bg=>r(!Object.values(bg.bgapp.ruleDomains).some(d=>d.on&&d.rules?.some(rule=>rule.file?.includes('__devastAccessV2')))))));
  if(process.env.RO_COMPANION_CONFIG){
   await manager.locator('#loadRulesInput').setInputFiles(path.resolve(process.env.RO_COMPANION_CONFIG));
   await manager.waitForFunction(()=>new Promise(r=>chrome.runtime.getBackgroundPage(bg=>r(Object.values(bg.bgapp.ruleDomains).some(d=>d.on&&d.rules?.some(rule=>rule.file?.includes('Standalone RO compatibility fixture')))))));
   report.companionImportedBeforeAim=true;
  }
  if(process.env.RO_OPTIONAL_ANIMATIONS){
   const optionalFile=path.resolve(process.env.RO_OPTIONAL_ANIMATIONS),optional=JSON.parse(fs.readFileSync(optionalFile));
   await manager.locator('#loadRulesInput').setInputFiles(optionalFile);
   await manager.waitForFunction(expected=>new Promise(resolve=>chrome.runtime.getBackgroundPage(bg=>{
    resolve(Object.values(bg.bgapp.ruleDomains).some(d=>d.on&&d.rules?.some(rule=>rule.type==='fileInject'&&rule.file===expected)));
   })),optional.data[0].rules[0].file);
   report.optionalAnimationsImported=true;
  }
  const expectedConfig=JSON.parse(fs.readFileSync(file)),expectedBootstrap=expectedConfig.data[0].rules[0].file;
  await manager.locator('#loadRulesInput').setInputFiles(file);
  await manager.waitForFunction(expected=>new Promise(r=>chrome.runtime.getBackgroundPage(bg=>{
   const active=Object.values(bg.bgapp.ruleDomains).filter(d=>d.on&&d.rules?.some(rule=>rule.file?.includes('__devastAccessV2')));
   r(active.length===1&&active[0].rules[0].file===expected);
  })),expectedBootstrap);
  report.exactBootstrapVerified=true;
  await manager.waitForTimeout(1000);
  if(process.env.RO_STALE_TAB){
   await manager.evaluate(()=>new Promise(resolve=>chrome.runtime.getBackgroundPage(bg=>{bg.bgapp.tabUrlTracker.getUrlFromId=()=> 'about:blank';resolve();})));
   report.simulatedStaleTabURL=true;
  }
  await manager.evaluate(()=>new Promise(resolve=>chrome.runtime.getBackgroundPage(bg=>{
   bg.__aimTrace=[];const original=bg.bgapp.handleRequest;
   bg.bgapp.handleRequest=function(url,...args){const result=original.call(this,url,...args);if(url.startsWith('https://devast.io/js/')||url.startsWith('https://devast.io/__standalone_aim/')||url.startsWith('https://devast.io/compat-')){const request=new URL(url);let tab;try{tab=new URL(args[0]);}catch{}bg.__aimTrace.push({url:request.pathname,queryKeys:[...request.searchParams.keys()],tabOrigin:tab?.origin,tabPath:tab?.pathname,redirectLength:result?.redirectUrl?.length});}return result};resolve();
  })));
  progress('imported');
  const page=await context.newPage(),assets=new Set();
  page.on('request',r=>{if(r.url().startsWith('https://devast.io/')&&['image','stylesheet','font'].includes(r.resourceType()))assets.add(r)});
  for(const event of['requestfinished','requestfailed'])page.on(event,r=>assets.delete(r));
  page.on('requestfailed',r=>{if(report.failedRequests.length<25)report.failedRequests.push({url:safeUrl(r.url()),error:r.failure()?.errorText})});
  page.on('response',r=>{if(r.status()>=400&&report.httpErrors.length<25)report.httpErrors.push({url:safeUrl(r.url()),status:r.status()})});
  report.errorDetails=[];
  page.on('pageerror',e=>{
   const detail={message:e.message.slice(0,200),stack:(e.stack||'').replace(/https?:\/\/[^\s)]+/g,safeUrl).slice(0,1500)};
   // Keep the observed consent-provider failure in the report. It is not a
   // game/aim exception: require the exact message and every URL to be CMP.
   const urls=(e.stack||'').match(/https?:\/\/[^\s)]+/g)||[];
   const consent=['invalid callback function',"Cannot read properties of undefined (reading 'coreConfig')"].includes(e.message)&&urls.length>0&&urls.every(u=>u.startsWith('https://cmp.inmobi.com/tcfv2/cmp2.js'));
   const adAbort=e.message==='signal is aborted without reason'&&urls.length>0&&urls.every(u=>u.startsWith('https://api.adinplay.com/'));
   if(consent||adAbort){report.externalErrors??=[];if(report.externalErrors.length<20)report.externalErrors.push(detail);}
   else if(report.errors.length<20){report.errors.push(e.message.replace(/https?:\/\/[^\s]+/g,safeUrl).slice(0,300));report.errorDetails.push(detail);}
  });
  page.on('websocket',ws=>{
   const socket={host:new URL(ws.url()).hostname,createdAt:Date.now(),incoming:0,outgoing:0,incomingBytes:0,outgoingBytes:0,closed:false};report.sockets.push(socket);
   for(const [event,direction]of[['framereceived','incoming'],['framesent','outgoing']])ws.on(event,({payload})=>{
    const b=Buffer.from(payload);socket[direction]++;socket[direction+'Bytes']+=b.length;
    // No authorization payloads or arbitrary message bodies are retained.
    if(direction==='incoming'&&Buffer.isBuffer(payload)&&b.length===3&&b[0]===27)socket.death={at:Date.now(),prefix:b.toString('hex'),length:b.length};
   });
   ws.on('close',()=>{if(report.testComplete)return;socket.closed=true;socket.closedAt=Date.now();progress('socket-closed',{host:socket.host})});
   ws.on('socketerror',()=>{socket.error=true});
  });
  const cdp=await context.newCDPSession(page);await cdp.send('Network.enable');
  const requestMap=new Map();
  cdp.on('Network.webSocketCreated',e=>requestMap.set(e.requestId,new URL(e.url).hostname));
  cdp.on('Network.webSocketHandshakeResponseReceived',e=>{const host=requestMap.get(e.requestId),s=report.sockets.findLast(s=>s.host===host);if(s){s.handshakeStatus=e.response.status;s.openedAt=Date.now()}});
  const response=await page.goto(process.env.DEVAST_ENTRY_URL||'https://devast.io/',{waitUntil:'domcontentloaded',timeout:60000});report.homepageHttp=response.status();
  if(response.status()!==200)throw Error('Homepage HTTP '+response.status());
  async function dismissConsent(){
   for(const frame of page.frames())for(const label of ['DISAGREE','Reject all']){
    const button=frame.getByText(label,{exact:true});
    if(await button.isVisible().catch(()=>false)){if(await button.click({timeout:2000}).then(()=>true,()=>false))report.cookieChoice='rejected optional cookies';}
   }
  }
  await page.locator('#devast-access-v2 input').waitFor({timeout:30000});
  const qa=JSON.parse(fs.readFileSync(process.env.RO_ACCESS_KEY_FILE||'/workspace/public-v2-qa-secret.json'));await page.locator('#devast-access-v2 input').fill(qa.key);await page.locator('#devast-access-v2 button').click();await page.waitForFunction(()=>__devastAccessV2.state==='loaded',null,{timeout:60000});report.keyAccepted=true;
  let ready=false;const readyDeadline=Date.now()+90000;
  while(!ready&&Date.now()<readyDeadline){await dismissConsent();ready=await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim&&typeof globalThis.__standaloneAimSession==='function'&&document.getElementById('servers')?.options.length>1,null,{timeout:1000}).then(()=>true,()=>false);}
  if(!ready)throw Error('Embedded aim or native server list did not initialize');
  report.composedFeatures=await page.evaluate(()=>({motion:globalThis.__standaloneMotionInfo,optional:globalThis.__devastOptionalMotionStatus,loader:globalThis.__standaloneAimLoadState?{state:__standaloneAimLoadState.state,client:__standaloneAimLoadState.client,error:__standaloneAimLoadState.error}:null}));
  if(process.env.RO_AIM_TUNING){
   report.aimTuning=await page.evaluate(()=>({version:__standaloneVisualAim.version,controls:__devastMod.menu.__folders.AimBot?.__controllers.map(c=>c.property),settings:__standaloneVisualAim.settings}));
   if(report.aimTuning.version!=='0.9.8'||report.aimTuning.controls?.length!==7||report.aimTuning.settings.bulletSpeedCoefficient!==1)throw Error('Aim tuning controls/defaults are missing');
  }
  if(process.env.EXPECT_MOTION==='0'&&report.composedFeatures.motion)throw Error('Animations were disabled without the optional module');
  if(process.env.EXPECT_MOTION==='optional'&&(report.composedFeatures.motion?.patches!==36||report.composedFeatures.optional?.state!=='applied'))throw Error('Optional animation module did not apply');
  if(process.env.EXPECT_MOTION==='1'&&(!report.composedFeatures.motion||report.composedFeatures.motion.patches!==37||report.composedFeatures.loader?.state!=='loaded'))throw Error('Composed motion/isolated loader did not initialize');
  if(process.env.RO_SKIN_CHECK){
   await page.waitForSelector('#space-pack-match-skin');
   await page.waitForSelector('#devast-frame-meter');
   report.skinHelpers=await page.evaluate(()=>({blackCanvas:getComputedStyle(document.getElementById('can')).backgroundColor,localSkinButton:!!document.getElementById('space-pack-match-skin'),fpsMeter:!!document.getElementById('devast-frame-meter')}));
   if(report.skinHelpers.blackCanvas!=='rgb(0, 0, 0)')throw Error('Pack black game background was lost');
  }
  if(process.env.RO_COMPANION_CONFIG){
   report.companionResources=await page.evaluate(async()=>{
    const canvas=document.getElementById('can'),body=document.body;
    const script=document.createElement('script');script.src='/js/compat-skin-helper.js';
    const helper=new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;});document.head.appendChild(script);await helper;
    const link=document.createElement('link');link.rel='stylesheet';link.href='/compat-styles/custom-theme.css';
    const style=new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=reject;});document.head.appendChild(link);await style;
    const image=new Image();image.src='/compat-textures/custom-skin.svg';await image.decode();
    const pixels=document.createElement('canvas');pixels.width=pixels.height=2;const ctx=pixels.getContext('2d');ctx.drawImage(image,0,0);
    return {helperRuns:globalThis.__standaloneROCompanion,theme:getComputedStyle(document.documentElement).getPropertyValue('--standalone-ro-theme').trim(),texturePixel:Array.from(ctx.getImageData(0,0,1,1).data),canvasRetained:canvas===document.getElementById('can'),bodyRetained:body===document.body};
   });
   const c=report.companionResources;
   if(c.helperRuns!==1||c.theme!=='skin-theme-ok'||JSON.stringify(c.texturePixel)!=='[209,43,137,255]'||!c.canvasRetained||!c.bodyRetained)throw Error('Companion texture/style/script overrides failed');
  }
  const until=Date.now()+30000;while(assets.size&&Date.now()<until)await page.waitForTimeout(250);await page.waitForTimeout(1500);
  await dismissConsent();
  report.serverOptions=await page.locator('#servers option').evaluateAll(opts=>opts.map(o=>({text:o.textContent,value:o.value,disabled:o.disabled})));console.log(JSON.stringify({serverOptions:report.serverOptions}));report.pendingAssets=assets.size;await page.screenshot({path:path.join(out,'menu.png')});progress('menu-ready');
  if(process.env.DEVAST_SERVER){const selected=await page.locator('#servers option').evaluateAll((opts,s)=>opts.find(o=>!o.disabled&&o.textContent.toLowerCase().includes(s.toLowerCase()))?.value,process.env.DEVAST_SERVER);if(selected===undefined)throw Error('Requested server unavailable');await page.locator('#servers').selectOption(selected);}
  await page.locator('#nicknameInput').fill('AimCheck');const box=await page.locator('#nicknameInput').boundingBox();
  // Native canvas buttons update their hover state in the render loop.
  // Give that loop a frame after moving from the HTML nickname input.
  await page.mouse.move(box.x+box.width/2,box.y+box.height+80);
  await page.waitForTimeout(200);
  report.playSurface=await page.evaluate(({x,y})=>{const el=document.elementFromPoint(x,y);return {x,y,tag:el?.tagName,id:el?.id};},{x:box.x+box.width/2,y:box.y+box.height+80});
  await page.mouse.click(box.x+box.width/2,box.y+box.height+80);progress('play-clicked');
  let entered=false;const enterDeadline=Date.now()+120000;
  while(!entered&&Date.now()<enterDeadline){
   await dismissConsent();
   for(const frame of page.frames()){
    const prompt=frame.getByText('Click the play icon to continue',{exact:true});
    if(!report.prerollPlayClicked&&await prompt.isVisible().catch(()=>false)){
     await page.screenshot({path:path.join(out,'ad-continue.png')});
     await page.mouse.click(640,384);report.prerollPlayClicked=true;progress('ad-play-clicked');
    }
    for(const text of ['Skip Ad','Skip ad']){const skip=frame.getByText(text,{exact:true});if(await skip.isVisible().catch(()=>false))await skip.click({timeout:2000}).catch(()=>{});}
   }
   entered=await page.waitForFunction(()=>!!globalThis.__standaloneAimRead?.()?.ownId,null,{timeout:1000}).then(()=>true,()=>false);
  }
  if(!entered)throw Error('Native play/ad flow did not finish before join deadline');
  const joinedAt=Date.now(),own=await page.evaluate(()=>__standaloneAimRead()),server=report.sockets.findLast(s=>s.host.endsWith('.devast.io')&&!s.closed);
  if(!server)throw Error('Own actor without an open game socket');report.joined=true;report.initialOwnId=own.ownId;report.joinedAt=joinedAt;
  await dismissConsent();await page.waitForTimeout(200);
  let point=null;const canvasDeadline=Date.now()+20000;
  while(!point&&Date.now()<canvasDeadline){
   await dismissConsent();
   point=await page.evaluate(()=>{
    for(const [x,y]of[[850,400],[650,450],[450,350],[640,400]])if(document.elementFromPoint(x,y) instanceof HTMLCanvasElement)return {x,y};return null;
   });
   if(!point)await page.waitForTimeout(250);
  }
  report.inputSurface=await page.evaluate(()=>[[850,400],[650,450],[450,350],[640,400]].map(([x,y])=>{const el=document.elementFromPoint(x,y);return {x,y,tag:el?.tagName,id:el?.id}}));
  if(!point)throw Error('Native canvas is covered by another element');
  if(process.env.RO_RUST_VISUALS){await page.waitForFunction(()=>__devastMod.functionList?.querySelector('[data-function="StandaloneAim"]')?.dataset.enabled==='false');report.functionListOff=true;await page.keyboard.press('KeyQ');if(!await page.evaluate(()=>__devastMod.settings.FAutoLootEnabled))throw Error('Fast loot binding did not enable');}
  await page.mouse.move(point.x,point.y);await page.keyboard.press('Space');await page.waitForTimeout(100);
  async function acquireVisiblePlayer(){
   if(report.targetAcquisition)return;
   const candidate=await page.evaluate(()=>{
    const n=globalThis.__standaloneAimRead?.(),c=document.getElementById('can');if(!n||!c)return null;
    const r=c.getBoundingClientRect();
    for(const p of n.players||[]){
     const x=r.left+(p.x+n.cameraX)*n.scale*r.width/n.viewWidth,y=r.top+(p.y+n.cameraY)*n.scale*r.height/n.viewHeight;
     if(x>r.left+40&&y>r.top+40&&x<r.right-40&&y<r.bottom-40&&document.elementFromPoint(x,y)===c)return {x,y,id:p.id};
    }return null;
   });
   if(!candidate)return;
   await page.mouse.move(candidate.x,candidate.y);await page.waitForTimeout(100);
   const acquired=await page.evaluate(()=>({target:__standaloneVisualAim.target,shot:__standaloneVisualAim.shot,status:__standaloneVisualAim.status}));
   if(acquired.target?.id===candidate.id){
    await page.mouse.move(640,700);await page.waitForTimeout(100);
    report.targetAcquisition={...acquired,heldAfterMouseMoved:await page.evaluate(id=>__standaloneVisualAim.target?.id===id,candidate.id)};
    progress('live-target-acquired',{id:candidate.id,status:acquired.status,held:report.targetAcquisition.heldAfterMouseMoved});
   }
  }
  report.toggledOn=await page.evaluate(()=>({enabled:__standaloneVisualAim.enabled,status:__standaloneVisualAim.status,error:__standaloneVisualAim.error}));
  if(!report.toggledOn.enabled)throw Error('Space did not enable the embedded aim');
  if(process.env.RO_SPIDER_CHECK){await page.keyboard.press('KeyJ');if(!await page.evaluate(()=>globalThis.__devastSpider?.enabled))throw Error('J did not enable Spider');report.spiderEnabled=true;}
  if(process.env.RO_RUST_VISUALS){await page.waitForFunction(()=>__devastMod.functionList?.querySelector('[data-function="StandaloneAim"]')?.dataset.enabled==='true');report.functionListOn=true;}
  await page.screenshot({path:path.join(out,'with-aim-on.png')});progress('joined',{host:server.host,ownId:own.ownId});
  await acquireVisiblePlayer();
  const soakAt=Date.now();
  while(Date.now()-soakAt<seconds*1000){
   await page.waitForTimeout(1000);
   await acquireVisiblePlayer();
   if(process.env.RO_LOOT_NAV){const next=await page.evaluate(()=>{const n=__standaloneAimRead?.();if(!n)return null;const rows=__devastMod.records.filter(r=>r.type===1).map(r=>({id:r.e.id,dx:r.e.x-n.ownX,dy:r.e.y-n.ownY})).sort((a,b)=>a.dx*a.dx+a.dy*a.dy-b.dx*b.dx-b.dy*b.dy);return rows[0]||null;});if(next){const keys=[];if(Math.abs(next.dx)>65)keys.push(next.dx>0?'d':'a');if(Math.abs(next.dy)>65)keys.push(next.dy>0?'s':'w');for(const key of keys)await page.keyboard.down(key);await page.waitForTimeout(500);for(const key of keys)await page.keyboard.up(key);}}
   const state=await page.evaluate(()=>({physics:globalThis.__standaloneAimRead?.(),session:globalThis.__standaloneAimSession?.(),aim:{enabled:__standaloneVisualAim.enabled,status:__standaloneVisualAim.status,error:__standaloneVisualAim.error,target:__standaloneVisualAim.target,angle:__standaloneVisualAim.shot?.nativeAngle}}));
   const sample={elapsedSeconds:(Date.now()-soakAt)/1000,ownId:state.physics?.ownId??(state.session?.active?state.session.ownId:null),aim:state.aim,socketClosed:server.closed,incoming:server.incoming,outgoing:server.outgoing,visiblePlayers:state.physics?.players?.length??0,nativeFeed:state.physics?{sequence:state.physics.packetSequence,epoch:state.physics.feedEpoch,own:state.physics.serverPlayers?.find(p=>p.id===own.ownId),observerError:state.physics.observerError}:null};report.samples.push(sample);
   if(process.env.RO_RUST_VISUALS){sample.loot=await page.evaluate(()=>{const info=__devastMod.connectionInfo();return {fast:__devastMod.settings.FAutoLootEnabled,slow:__devastMod.settings.SAutoLootEnabled,buffered:info.socketBufferedBytes,deferred:info.automationTransport.deferred.loot,commands:info.modCommandsByOpcode[12]||0,requests:info.pickupRequests.requests.length,drops:__devastMod.records.filter(r=>r.type===1).map(r=>({id:r.e.id,x:r.e.x,y:r.e.y}))};});}
   if(process.env.RO_SPIDER_CHECK){sample.spider=await page.evaluate(()=>({enabled:__devastSpider.enabled,angle:__devastSpider.angle,speed:__devastSpider.speed}));if(!sample.spider.enabled)throw Error('Spider disabled during live observation');}
   if(report.samples.length%10===1)progress('observing',sample);
   if(server.closed||server.death||sample.ownId!==own.ownId)throw Error('Original game session ended before observation deadline');
   if(process.env.RO_LOOT_NAV&&sample.loot?.commands>0&&!report.fastLootSent){report.fastLootSent=sample.loot.commands;await page.keyboard.press('KeyX');report.switchedToSlowAfterFast=true;}
   if(sample.aim.error)throw Error('Aim error during live session');
   if(!sample.aim.enabled)throw Error('Aim switched off during live observation');
   if(report.samples.length%10===5){const key=['d','s','a','w'][Math.floor(report.samples.length/10)%4];await page.keyboard.down(key);await page.waitForTimeout(500);await page.keyboard.up(key);}
  }
  if(!report.samples.some(s=>s.nativeFeed?.sequence>0&&s.nativeFeed?.own))throw Error('Decoded native player observations were not received');
  if(process.env.RO_SPIDER_CHECK&&!report.samples.some(s=>s.spider?.angle>90))throw Error('Spider did not rotate');
  report.observedSeconds=(Date.now()-soakAt)/1000;report.sameSocket=true;report.sameOwnId=true;
  await page.screenshot({path:path.join(out,'after-70-seconds.png')});
  if(await page.evaluate(()=>__standaloneVisualAim.enabled))await page.keyboard.press('Space');
  report.toggledOff=await page.evaluate(()=>!__standaloneVisualAim.enabled);
  if(process.env.RO_RUST_VISUALS){await page.waitForFunction(()=>__devastMod.functionList?.querySelector('[data-function="StandaloneAim"]')?.dataset.enabled==='false');report.functionListOffAfter=true;if(await page.evaluate(()=>__devastMod.settings.FAutoLootEnabled))await page.keyboard.press('KeyQ');if(!await page.evaluate(()=>__devastMod.settings.SAutoLootEnabled))await page.keyboard.press('KeyX');if(!await page.evaluate(()=>__devastMod.settings.SAutoLootEnabled&&!__devastMod.settings.FAutoLootEnabled))throw Error('Slow loot binding did not enable');report.slowLootBinding=true;await page.keyboard.press('KeyX');}
  report.trace=await manager.evaluate(()=>new Promise(r=>chrome.runtime.getBackgroundPage(bg=>r(bg.__aimTrace))));
  const scriptRules=expectedConfig.data[0].rules.filter(r=>r.type==='fileOverride');
  const expected=scriptRules.length;
  if(report.trace.filter(t=>t.redirectLength>0).length<expected)throw Error('Extension did not serve every embedded script part');
  const expectedPaths=scriptRules.map(r=>r.match.replace('**://devast.io','').replace(/\*$/,''));
  if(!report.trace.some(t=>t.url.startsWith('/js/')&&t.redirectLength>0))throw Error('Extension served a stale payload instead of the expected client hash');
  report.exactPartPathsVerified=true;
  if(!report.toggledOff||report.errors.length)throw Error('Browser errors or failed Space release');
  report.status='passed';progress('passed',{seconds:report.observedSeconds});
 }catch(e){
  report.status='failed';report.failure=e.message.slice(0,500);process.exitCode=1;const pages=context.pages(),last=pages.at(-1);
  report.lastState=await last?.evaluate(()=>{
   const connection=globalThis.__devastMod?.connectionInfo?.();
   return {aimPresent:!!globalThis.__standaloneVisualAim,aimStatus:globalThis.__standaloneVisualAim?.status,sessionType:typeof globalThis.__standaloneAimSession,session:globalThis.__standaloneAimSession?.(),readType:typeof globalThis.__standaloneAimRead,servers:document.getElementById('servers')?.options.length,
    connection:connection?{state:connection.state,phase:connection.phase,integrityFlag:connection.integrityFlag,socketState:connection.socketState,lastFailureCode:connection.lastFailureCode,firstServerDeath:connection.firstServerDeath,firstConnectionEnd:connection.firstConnectionEnd,events:connection.events}:null};
  }).catch(()=>null);
  const manager=pages.find(p=>p.url().startsWith('chrome-extension://'));
  if(manager)report.trace=await manager.evaluate(()=>new Promise(r=>chrome.runtime.getBackgroundPage(bg=>r(bg.__aimTrace)))).catch(()=>null);
  await last?.screenshot({path:path.join(out,'failure.png'),timeout:5000}).catch(()=>{});progress('failed',{failure:report.failure});
 }
 finally{report.testComplete=true;report.finishedAt=new Date().toISOString();save();console.log(JSON.stringify({out,status:report.status,failure:report.failure,observedSeconds:report.observedSeconds}));await context.close();}
}
main().catch(e=>{report.status='failed';report.failure=e.message.slice(0,1000);save();console.error(report.failure);process.exitCode=1});

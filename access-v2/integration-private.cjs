// Integration QA against the deployed private API. The service credential is
// forwarded by the test driver only and never appears in the shipped loader.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto'),readline=require('node:readline');
const {chromium}=require('../node_modules/playwright-core');
(async()=>{
 const rl=readline.createInterface({input:process.stdin,terminal:false});const secret=JSON.parse(await new Promise(resolve=>rl.once('line',resolve)));rl.close();process.stdin.pause();
 const root=path.resolve(__dirname,'..'),service=require('./deployment.json').url;
 const source=require('../standalone-aim/game/source.json'),config=JSON.parse(fs.readFileSync(path.join(root,'assets/runtime/data/r098/7c42/segments/manifest.json'))),gate=config.data[0].rules[0].file;
 const ownerKey=secret.key;assert.ok(/^DV2_[a-f0-9]{64}$/.test(ownerKey),'A current test key is required through hidden stdin');
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,args:['--no-sandbox']});
 let contextPage;
 const report={status:'failed',testDriverPrivateServiceAccess:!!secret.bypass,embeddedGamePayload:false,unlockRequests:0,loadRequests:0};
 try{
  const context=await browser.newContext({viewport:{width:1280,height:800}});await context.routeWebSocket('**/*',ws=>ws.close());const page=await context.newPage();contextPage=page;
  if(!secret.bypass)page.on('response',async response=>{const url=new URL(response.url());if(url.origin!==service)return;report.serviceResponses??=[];report.serviceResponses.push({path:url.pathname,status:response.status(),type:response.headers()['content-type']});if(url.pathname==='/load'&&response.ok()){const b=await response.body();report.downloadedBytes=b.length;report.downloadedSha256=crypto.createHash('sha256').update(b).digest('hex');}});
  await page.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url());
   if(url.origin===service){
    if(url.pathname==='/unlock')report.unlockRequests++;if(url.pathname==='/load')report.loadRequests++;
    if(!secret.bypass)return route.continue();
    const headers={...request.headers(),'user-agent':'Mozilla/5.0 DevastAccessVerifier/2.0','OAI-Sites-Authorization':'Bearer '+secret.bypass};delete headers.host;
    let response;try{response=await context.request.fetch(request.url(),{method:request.method(),headers,data:request.postDataBuffer(),failOnStatusCode:false});}catch{report.forwardingFailure='Service forwarding failed';return route.abort();}
    report.serviceResponses??=[];report.serviceResponses.push({path:url.pathname,status:response.status(),type:response.headers()['content-type']});
    if(url.pathname==='/load'&&response.ok()){const b=await response.body();report.downloadedBytes=b.length;report.downloadedSha256=crypto.createHash('sha256').update(b).digest('hex');}
    return route.fulfill({response});
   }
   if(url.href===source.page_url)return route.fulfill({contentType:'text/html',body:zlib.gunzipSync(fs.readFileSync(path.join(root,'standalone-aim/game/page.html.gz')))});
   if(url.href===source.script_url)return route.fulfill({contentType:'application/javascript',body:gate});
   if(url.hostname==='webgames.io'&&url.pathname==='/js/widget.min.js')return route.fulfill({contentType:'application/javascript',body:'window.Widget={init(){},filter:v=>v,isBlocked:0};'});
   if(/\.(mp3|wav|ogg)$/i.test(url.pathname)){const b=Buffer.alloc(76);b.write('RIFF',0);b.writeUInt32LE(68,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(32,40);return route.fulfill({contentType:'audio/wav',body:b});}
   return route.fulfill({status:204,body:''});
  });
  await page.goto(source.page_url,{waitUntil:'domcontentloaded'});await page.locator('#devast-access-v2 input').waitFor();
  report.before=await page.evaluate(()=>({gate:__devastAccessV2.state,game:typeof __devastClientLoaded,mod:typeof __devastMod,aim:typeof __standaloneVisualAim}));
  assert.deepEqual(report.before,{gate:'locked',game:'undefined',mod:'undefined',aim:'undefined'});assert.equal(report.unlockRequests,0);assert.equal(report.loadRequests,0);
  await page.locator('#devast-access-v2 input').fill('wrong');await page.locator('#devast-access-v2 button').click();
  await page.waitForFunction(()=>__devastAccessV2.state==='locked'&&document.getElementById('devast-access-v2').shadowRoot.querySelector('.status').textContent.includes('Неверный'));
  assert.equal(report.loadRequests,0);assert.equal(await page.evaluate(()=>typeof __devastMod),'undefined');report.invalidKeyDenied=true;
  await page.locator('#devast-access-v2 input').fill(ownerKey);await page.locator('#devast-access-v2 button').click();
  await page.waitForFunction(()=>__devastAccessV2.state==='loaded'&&!!globalThis.__standaloneVisualAim&&!!globalThis.__devastMod?.menu?.__folders?.Spiner&&!!globalThis.__devastSpider,null,{timeout:60000});
  report.after=await page.evaluate(()=>({gate:__devastAccessV2.state,version:__devastAccessV2.version,galaxy:!!document.querySelector('[data-devast-theme="galaxy"]'),spiner:!!__devastMod.menu.__folders.Spiner,animations:__standaloneMotionInfo.patches,glow:typeof __devastDrawClanGlow,folders:Object.keys(__devastMod.menu.__folders)}));
  assert.equal(report.loadRequests,1);assert.equal(report.after.galaxy,true);assert.equal(report.after.spiner,true);assert.equal(report.after.animations,36);assert.equal(report.after.glow,'function');assert.equal(report.after.folders.length,11);
  assert.equal(report.downloadedSha256,'094765d6bde7a444a9eb06beff88de0cd02f69bd13a0ec4bf1aadc3da26de38e');assert.equal(await page.locator('#devast-access-v2').count(),0);report.status='passed';
 }catch(e){report.loaderState=await contextPage?.evaluate(()=>({state:__devastAccessV2.state,message:document.getElementById('devast-access-v2')?.shadowRoot?.querySelector('.status')?.textContent})).catch(()=>null);report.failure=e.message.replaceAll(secret.key,'[redacted-key]');if(secret.bypass)report.failure=report.failure.replaceAll(secret.bypass,'[redacted]');throw Error(report.failure);}
 finally{fs.writeFileSync(path.join(__dirname,secret.bypass?'integration-check.json':'integration-public-check.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});

// Actual Devast HTML + generated loader, with ordinary browser API requests.
// Only the main game JS is replaced; no service requests or responses are mocked.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{firefox}=require('playwright-core');
(async()=>{
 const keyFile=process.env.RO_ACCESS_KEY_FILE||'/workspace/public-v2-qa-secret.json',secret=JSON.parse(fs.readFileSync(keyFile));
 const config=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../assets/runtime/data/r098/7c42/segments/manifest.json'))),results=[];
 const browser=await firefox.launch({headless:true,proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
 try{for(const blocked of [false,true])for(const entry of ['https://devast.io/','http://devast.io/']){
  // The managed test proxy uses a certificate absent from the bundled Firefox trust store.
  const context=await browser.newContext({ignoreHTTPSErrors:true}),page=await context.newPage();
  await page.route('**/js/*.js*',r=>['http://devast.io','https://devast.io'].includes(new URL(r.request().url()).origin)?r.fulfill({contentType:'application/javascript',body:config.data[0].rules[0].file}):r.continue());
  await page.goto(entry,{waitUntil:'domcontentloaded',timeout:60000});await page.locator('#devast-access-v2 input').waitFor({timeout:30000});
  assert.equal(new URL(page.url()).origin,'https://devast.io');
  const service=require('./deployment.json').url;
  if(blocked)await page.route(service+'/**',route=>{const u=new URL(route.request().url());if(['/unlock','/load'].includes(u.pathname)&&route.request().frame().url().startsWith('https://devast.io/'))return route.abort('blockedbyclient');return route.continue();});
  await page.locator('#devast-access-v2 input').fill('wrong');await page.locator('#devast-access-v2 button').click();await page.waitForFunction(()=>__devastAccessV2.state==='locked'&&document.getElementById('devast-access-v2').shadowRoot.querySelector('.status').textContent.includes('Неверный'),null,{timeout:60000});assert.equal(await page.evaluate(()=>typeof __devastMod),'undefined');
  await page.locator('#devast-access-v2 input').fill(secret.key);await page.locator('#devast-access-v2 button').click();
  await page.waitForFunction(()=>['loaded','locked','failed'].includes(__devastAccessV2.state),null,{timeout:60000});
  const result=await page.evaluate(()=>({origin:location.origin,secure:isSecureContext,state:__devastAccessV2.state,transport:__devastAccessV2.transport,build:__devastAccessV2.build,mod:typeof __devastMod,folders:Object.keys(globalThis.__devastMod?.menu?.__folders||{}),message:document.getElementById('devast-access-v2')?.shadowRoot?.querySelector('.status').textContent}));
  assert.equal(result.state,'loaded');assert.equal(result.secure,true);assert.equal(result.mod,'object');assert.equal(result.folders.length,11);assert.equal(result.transport,blocked?'bridge':'direct');results.push({entry,directCrossSiteBlocked:blocked,invalidKeyDenied:true,...result});await context.close();
 }}finally{await browser.close();}
 const report={status:'passed',browser:'Firefox',apiMocked:false,privateServiceCredential:false,results};fs.writeFileSync(path.join(__dirname,'firefox-access-check.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e.message);process.exitCode=1;});

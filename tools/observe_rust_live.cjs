// Observe a normal UI join without altering WebSocket or suppressing game events.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium,firefox}=require('playwright-core');
const [output,mode='rust',engine='chromium']=process.argv.slice(2);
if(!output)throw Error('Usage: node tools/observe_rust_live.cjs output-dir [rust|clean] [chromium|firefox]');
fs.mkdirSync(output,{recursive:true});
const client=fs.readFileSync('artifacts/rust-operators-2026-11-30/client.js','utf8');
const start=Date.now(),at=()=>Date.now()-start;
const report={startedAt:new Date().toISOString(),mode,engine,scope:'normal official survival UI join, fresh guest context, no IP or authentication changes',clientSha256:mode==='rust'?crypto.createHash('sha256').update(client).digest('hex'):null,frames:[],samples:[],pageErrors:[],socketErrors:[],httpFailures:[]};
let browser,page;
function save(){fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');}
(async()=>{
  browser=await (engine==='firefox'?firefox:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']}:{}),proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
  report.browser=browser.version();
  const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:800}});
  if(mode==='rust')await context.route('https://devast.io/js/u86nYlvtmJS6lWntVKCCO.js',r=>r.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:client}));
  page=await context.newPage();
  page.on('pageerror',e=>report.pageErrors.push({at:at(),message:e.message.slice(0,500)}));
  page.on('response',r=>{if(r.status()>=400&&report.httpFailures.length<50){const u=new URL(r.url());report.httpFailures.push({at:at(),host:u.hostname,status:r.status()});}});
  page.on('websocket',ws=>{
    const host=new URL(ws.url()).hostname,createdAt=at();
    if(!host.endsWith('.devast.io'))return;
    report.socket={host,createdAt};console.log(JSON.stringify({event:'socket-created',host,at:createdAt}));save();
    function frame(direction,{payload}){
      const bytes=typeof payload==='string'?Buffer.from(payload):Buffer.from(payload);
      const entry={at:at(),host,direction,bytes:bytes.length};
      if(direction==='received'){
        if(typeof payload==='string'){try{const p=JSON.parse(payload);entry.jsonType=Array.isArray(p)?p[0]:typeof p;}catch(_){}}
        else{entry.opcode=bytes[0];if(bytes.length===3&&bytes[0]===27){entry.deathHex=bytes.toString('hex');report.deathAt=entry.at;}}
      }
      if(report.frames.length<10000)report.frames.push(entry);
    }
    ws.on('framesent',p=>frame('sent',p));ws.on('framereceived',p=>frame('received',p));
    ws.on('socketerror',e=>report.socketErrors.push({at:at(),host,error:String(e).slice(0,250)}));
    ws.on('close',()=>{report.closeAt=at();console.log(JSON.stringify({event:'socket-closed',at:at()}));save();});
  });
  const response=await page.goto('https://devast.io/',{waitUntil:'domcontentloaded',timeout:45000});report.homepageHttp=response.status();
  if(response.status()!==200)throw Error('Homepage unavailable: HTTP '+response.status());
  await page.locator('#nicknameInput').waitFor({state:'visible',timeout:30000});
  if(mode==='rust')await page.waitForFunction(()=>!!window.__devastMod?.menu,{timeout:30000});
  await page.waitForFunction(()=>document.querySelector('#servers')?.options.length>1,{timeout:30000});
  await page.waitForTimeout(5000);
  report.serverOptions=await page.locator('#servers option').evaluateAll(opts=>opts.map(o=>({label:o.textContent,disabled:o.disabled,selected:o.selected})));
  if(process.env.DEVAST_SERVER_LABEL){
    const option=page.locator('#servers option').filter({hasText:process.env.DEVAST_SERVER_LABEL}).first();
    const value=await option.getAttribute('value');
    if(value===null)throw Error('Requested enabled server option unavailable');
    await page.locator('#servers').selectOption(value);
    report.requestedServerLabel=process.env.DEVAST_SERVER_LABEL;
  }
  await page.locator('#nicknameInput').fill('ConnectionTest');
  await page.screenshot({path:path.join(output,'before-play.png')});
  report.playAt=at();await page.mouse.click(640,357);
  console.log(JSON.stringify({event:'play-clicked',at:at()}));save();
  let moved=false;
  const until=Date.now()+75000;
  while(Date.now()<until){
    await page.waitForTimeout(1000);
    const sample=await page.evaluate(()=>({rust:window.__devastRustInfo?{backend:window.__devastRustInfo.backend,functions:window.__devastRustInfo.functions}:null,connection:window.__devastMod?.connectionInfo(),errors:window.__devastMod?[...window.__devastMod.diagnostics.errors]:[]}));
    report.samples.push({at:at(),...sample});
    if(!moved&&sample.connection?.state===1){moved=true;report.joinedAt=at();await page.keyboard.down('KeyW');await page.waitForTimeout(500);await page.keyboard.up('KeyW');console.log(JSON.stringify({event:'joined-and-moved',at:at()}));}
    if(report.deathAt||report.closeAt){await page.waitForTimeout(1500);report.finalConnection=await page.evaluate(()=>window.__devastMod?.connectionInfo());break;}
    if(report.samples.length%10===0){console.log(JSON.stringify({event:'sample',at:at(),state:sample.connection?.state,frames:report.frames.length}));save();}
  }
  report.result=report.deathAt?'server-death-observed':report.closeAt?'socket-closed':report.joinedAt?'session-observed':report.socket?'socket-created-without-confirmed-join':'no-game-socket';
  await page.screenshot({path:path.join(output,'final.png')});
})().catch(e=>{report.result='blocked-or-error';report.failure=e.message;console.error(e.message);}).finally(async()=>{report.finishedAt=new Date().toISOString();save();console.log(JSON.stringify({result:report.result,report:path.join(output,'report.json'),frames:report.frames.length,pageErrors:report.pageErrors}));if(browser)await browser.close();});

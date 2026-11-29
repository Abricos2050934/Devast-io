const fs=require('node:fs'),path=require('node:path');
const {chromium,firefox}=require('playwright-core');
const fixture=require('../tests/fixtures/native-performance-2026-11-28.json');
const {SHADOW_REPLACEMENT}=require('./native_performance_fixes.cjs');

async function benchmark(page) {
  return page.evaluate(({fixture,replacement})=>{
    const keys=Object.keys(fixture.constants),values=Object.values(fixture.constants);
    function make(patched){
      const cache=patched?new WeakMap():[],results=[];
      return new Function(...keys,'а‌ᴌ','ϲ༥ᄈ','ࡀѕ७',
        'return ('+(patched?replacement:fixture.functions['ᴌ๐̊'].source)+');')(...values,cache,results,image=>({id:image.id}));
    }
    const rows=[];
    for(const size of [32,128,512]){
      const pool=Array.from({length:size},(_,id)=>({'ᅟѕᚃ':{'аᚆ︇':1,id}}));
      const before=make(false),after=make(true);
      for(const image of pool){if(before(image).id!==after(image).id)throw Error('Cache identity differs');}
      const samples={before:[],after:[]},calls=60000;
      function run(fn){let checksum=0;const start=performance.now();for(let i=0;i<calls;i++)checksum+=fn(pool[(i*73)%size]).id;
        const time=performance.now()-start;if(!Number.isFinite(checksum)||checksum<=0)throw Error('Invalid benchmark');return time;}
      for(let i=0;i<3;i++){run(before);run(after);}
      for(let i=0;i<7;i++){
        if(i%2){samples.after.push(run(after));samples.before.push(run(before));}
        else{samples.before.push(run(before));samples.after.push(run(after));}
      }
      const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
      rows.push({cachedImages:size,callsPerRound:calls,beforeMedianMs:median(samples.before),afterMedianMs:median(samples.after),samples});
    }
    return rows;
  },{fixture,replacement:SHADOW_REPLACEMENT});
}

async function verifyMenu(output,originalPath){
  const sourceCheck=JSON.parse(fs.readFileSync(path.join(output,'source-check.json'),'utf8'));
  const url=sourceCheck.scripts.find(s=>s.sha256===fixture.nativeSha256)?.url;
  if(!url)throw Error('Current native source was not verified');
  const rows=[];
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{
    for(const [version,file]of [['decoded-before',originalPath],['decoded-patched',path.join(output,'native-reviewed.fixed.js')]]){
      const source=fs.readFileSync(file,'utf8'),errors=[];
      const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:900}});
      try{
        await context.route('**/*',r=>{
          const u=new URL(r.request().url());
          if(r.request().url()===url)return r.fulfill({status:200,contentType:'application/javascript',body:source});
          if(u.hostname==='devast.io'||u.hostname==='webgames.io'&&u.pathname==='/js/widget.min.js')return r.continue();
          return r.abort();
        });
        await context.addInitScript(()=>{const original=requestAnimationFrame;window.__auditFrames=0;
          window.requestAnimationFrame=function(callback){return original.call(this,t=>{window.__auditFrames++;callback(t);});};});
        const page=await context.newPage();let sockets=0;page.on('websocket',()=>sockets++);page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
        const response=await page.goto('https://devast.io/',{waitUntil:'domcontentloaded',timeout:45000});
        await page.locator('#nicknameInput').waitFor({state:'visible',timeout:30000});
        await page.waitForTimeout(5000);const start=await page.evaluate(()=>window.__auditFrames);
        await page.waitForTimeout(1500);const frames=await page.evaluate(()=>window.__auditFrames)-start;
        if(response.status()!==200||errors.length||frames<1)throw Error(version+' menu failed: '+JSON.stringify({status:response.status(),errors,frames}));
        rows.push({version,http:response.status(),pageErrors:errors,animationCallbacksDuring1500ms:frames,webSockets:sockets});
      }finally{await context.close();}
    }
  }finally{await browser.close();}
  return {scope:'original homepage with locally substituted decoded JS; menu only, no server login',localProxyCertificateException:true,rows};
}

async function main(){
  const output=process.argv[2];if(!output)throw Error('Usage: node tools/verify_native_performance.cjs output-directory');
  fs.mkdirSync(output,{recursive:true});
  const report={scope:'isolated native shadow-cache hit CPU benchmark; not live game FPS',browsers:[]};
  for(const [name,type]of [['chromium',chromium],['firefox',firefox]]){
    const browser=await type.launch(name==='chromium'?{executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']}:{headless:true});
    try{const page=await browser.newPage();report.browsers.push({browser:name,version:browser.version(),results:await benchmark(page)});}
    finally{await browser.close();}
  }
  if(process.argv[3]){
    report.menu=await verifyMenu(output,process.argv[3]);
    fs.writeFileSync(path.join(output,'native-menu-check.json'),JSON.stringify(report.menu,null,2)+'\n');
  }
  fs.writeFileSync(path.join(output,'shadow-cache-benchmark.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={benchmark,verifyMenu};

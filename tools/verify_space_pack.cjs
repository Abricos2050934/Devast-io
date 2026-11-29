// Offline browser checks: the real pack UI and draw wrapper, with deterministic
// image fixtures. This measures wrapper CPU cost, not live-server/device FPS.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium,firefox}=require('playwright-core');
const [input,optimized,out]=process.argv.slice(2);
if(!input||!optimized||!out)throw Error('Usage: node tools/verify_space_pack.cjs original.json optimized.json report-directory');
const packs=[input,optimized].map(file=>JSON.parse(fs.readFileSync(file,'utf8')));
const scripts=packs.map(pack=>pack.data.flatMap(g=>g.rules).find(r=>r.fileName==='space_local_skins.js').file);
assert.deepEqual(JSON.parse(scripts[0].match(/const catalog = (\[[\s\S]*?\]);/)[1]),JSON.parse(scripts[1].match(/const catalog = (\[[\s\S]*?\]);/)[1]),'Skin catalogue changed');
for(const rule of packs[0].data.flatMap(g=>g.rules).filter(r=>r.type==='fileInject'&&r.fileName!=='space_local_skins.js')){
 const other=packs[1].data.flatMap(g=>g.rules).find(r=>r.fileName===rule.fileName);assert.deepEqual(other,rule,'Unrelated injected rule changed: '+rule.fileName);
}
function importConfig(config){let imported=false;const messages=[];const app={util:{showToast:t=>messages.push(t)}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../tests/fixtures/resource-override/importExport.js'),'utf8'),{window:{app},$:{isArray:Array.isArray},chrome:{runtime:{sendMessage(){imported=true;}}}});
 app.import(config.data,config.v);assert.ok(imported,JSON.stringify(messages));return messages;
}
packs.forEach(importConfig);
const html='<!doctype html><meta charset="utf-8"><div id="homeButtons"><button id="shopButton">Cosmetics</button></div><canvas id="can" width="640" height="480"></canvas>';
async function check(browser,code){
 const context=await browser.newContext({viewport:{width:900,height:800}}),fail=new Set();
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:html});
  if(url.pathname.startsWith('/img/')){
   if(fail.delete(url.pathname))return route.fulfill({status:404,body:''});
   const original=/-(?:skin|left-arm|right-arm)0\.png$/.test(url.pathname),body=url.pathname.includes('skin')&&!url.pathname.includes('arm');
   const width=original?(body?120:70):(body?150:90),height=original?(body?100:40):(body?80:50);
   const c=[...url.pathname].reduce((a,c)=>(a*33+c.charCodeAt(0))>>>0,5381).toString(16).slice(-6).padStart(6,'0');
   return route.fulfill({contentType:'image/svg+xml',body:`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#${c}"/><path d="M0 0L${width} ${height}M0 ${height}L${width} 0" stroke="white" stroke-width="4"/></svg>`});
  }
  return route.abort();
 });
 const p=await context.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 try{
  await p.goto('https://devast.io/fixture');
  await p.evaluate(()=>{
   window.imageCreations=0;const NativeImage=window.Image;window.NativeImage=NativeImage;
   window.Image=function(...args){window.imageCreations++;return new NativeImage(...args);};window.Image.prototype=NativeImage.prototype;
   const c=document.getElementById('can').getContext('2d');window.nativeDraw=c.drawImage;window.calls=[];window.sink=0;
   c.drawImage=function(image){window.sink+=arguments.length+(image.naturalWidth||image.width||0);if(window.recordCalls)window.calls.push([image.src||'canvas',...Array.prototype.slice.call(arguments,1)]);};
   window.stubDraw=c.drawImage;
  });
  await p.addScriptTag({content:code});
  const open=async()=>{await p.locator('#space-pack-match-skin').click();await p.waitForFunction(()=>document.querySelector('.space-pack-preview-status').textContent==='');};
  await open();const firstPreview=await p.evaluate(()=>window.imageCreations);
  await p.locator('dialog').evaluate(d=>d.close());await open();const secondPreview=await p.evaluate(()=>window.imageCreations);
  await p.locator('[data-space-skin="apply"]').click();await p.waitForFunction(()=>document.querySelector('.space-pack-local-selection').textContent.startsWith('Выбран'));
  const firstApply=await p.evaluate(()=>window.imageCreations);
  await p.locator('[data-space-skin="apply"]').click();await p.waitForFunction(()=>!document.querySelector('[data-space-skin="apply"]').disabled);
  const secondApply=await p.evaluate(()=>window.imageCreations);
  const pixelsAndCalls=await p.evaluate(async()=>{
   async function image(file){const i=new window.NativeImage();i.src='https://devast.io/img/'+file;await i.decode();return i;}
   const body=await image('day-skin0.png'),other=await image('terrain.png'),canvas=document.createElement('canvas'),c=document.getElementById('can').getContext('2d');canvas.width=40;canvas.height=40;
   window.benchBody=body;window.benchOther=other;window.recordCalls=true;window.calls=[];
   for(const i of [body,other,canvas]){c.drawImage(i,1,2);c.drawImage(i,3,4,50,60);const w=i.naturalWidth||i.width,h=i.naturalHeight||i.height;c.drawImage(i,0,0,w,h,5,6,100,80);c.drawImage(i,1,2,w-3,h-4,7,8,99,77);}
   const result=window.calls.slice();window.recordCalls=false;
   body.src='https://devast.io/img/changed-terrain.png';await body.decode();window.recordCalls=true;c.drawImage(body,2,3);const sourceChanged=window.calls.at(-1);window.recordCalls=false;
   body.src='https://devast.io/img/day-skin0.png';await body.decode();return {calls:result,sourceChanged};
  });
  await p.locator('[data-space-skin="reset"]').click();assert.equal(await p.evaluate(()=>document.getElementById('can').getContext('2d').drawImage===window.stubDraw),true);
  // A failed image is retryable rather than permanently poisoning the cache.
  await p.locator('select').selectOption('2');await p.waitForFunction(()=>document.querySelector('.space-pack-preview-status').textContent==='');
  fail.add('/img/night-skin-right-arm-2.png');await p.locator('[data-space-skin="apply"]').click();await p.waitForFunction(()=>document.querySelector('.space-pack-local-selection').textContent==='Подмена не включилась.');
  await p.locator('[data-space-skin="apply"]').click();await p.waitForFunction(()=>document.querySelector('.space-pack-local-selection').textContent.startsWith('Выбран'));
  // Applying another skin updates the active draw mapping.
  await p.locator('select').selectOption('3');await p.locator('[data-space-skin="apply"]').click();
  await p.waitForFunction(()=>!document.querySelector('[data-space-skin="apply"]').disabled);
  await p.locator('dialog').evaluate(d=>d.close());
  const forwardingCpu=await p.evaluate(()=>{
   const c=document.getElementById('can').getContext('2d'),i=window.benchOther,j=window.benchBody,rows=[];
   for(let round=0;round<9;round++){
    let start=performance.now();for(let n=0;n<120000;n++)c.drawImage(i,12,13,64,32);const unrelated=performance.now()-start;
    start=performance.now();for(let n=0;n<60000;n++)c.drawImage(j,12,13,64,32);const replaced=performance.now()-start;
    if(round>=2)rows.push({unrelated,replaced});
   }
   rows.sort((a,b)=>a.unrelated-b.unrelated);return {callsPerRound:120000,unrelatedMedianMs:rows[3].unrelated,replacedMedianMs:rows.map(r=>r.replaced).sort((a,b)=>a-b)[3]};
  });
  // Compare pixels using the actual Canvas renderer, including rotated/cropped draws.
  await p.locator('#space-pack-match-skin').click();await p.locator('[data-space-skin="reset"]').click();
  await p.evaluate(()=>{document.getElementById('can').getContext('2d').drawImage=window.nativeDraw;});
  await p.locator('select').selectOption('1');await p.locator('[data-space-skin="apply"]').click();await p.waitForFunction(()=>document.querySelector('.space-pack-local-selection').textContent.startsWith('Выбран'));
  const rendered=await p.evaluate(()=>{
   const c=document.getElementById('can').getContext('2d'),a=window.benchBody,b=window.benchOther;
   c.clearRect(0,0,640,480);for(let k=0;k<20;k++){c.save();c.translate(40+k*27,70+(k%3)*80);c.rotate(k*.13);c.drawImage(k%2?a:b,-20,-20,60,40);c.drawImage(a,1,2,60,40,8,12,50,50);c.restore();}
   const pixels=Array.from(c.getImageData(0,0,640,480).data);return pixels;
  });
  // Visiting many previews must not retain an unbounded cache; revisit the oldest.
  const selections=['4','5','6','7','8','9','10','11','12','13','14','15','16'];
  for(const key of selections){await p.locator('select').selectOption(key);await p.waitForFunction(()=>document.querySelector('.space-pack-preview-status').textContent==='');}
  const beforeEvicted=await p.evaluate(()=>window.imageCreations);await p.locator('select').selectOption('4');await p.waitForFunction(()=>document.querySelector('.space-pack-preview-status').textContent==='');
  const afterEvicted=await p.evaluate(()=>window.imageCreations);
  assert.deepEqual(errors,[]);
  return {firstPreview,secondPreview,firstApply,secondApply,pixelsAndCalls,forwardingCpu,oldestPreviewReloaded:afterEvicted>beforeEvicted,rendered,errors};
 }finally{await context.close();}
}
(async()=>{
 const report={scope:'offline browser UI/pixel equivalence and CPU wrapper benchmark; not game FPS',importer:'passed',rows:[]};
 for(const name of ['chromium','firefox']){
  const browser=await (name==='chromium'?chromium:firefox).launch(name==='chromium'?{headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']}:{headless:true});
  try{
   const [before,after]=[await check(browser,scripts[0]),await check(browser,scripts[1])];
   assert.deepEqual(after.pixelsAndCalls,before.pixelsAndCalls,name+': draw arguments differ');
   assert.deepEqual(after.rendered,before.rendered,name+': canvas pixels differ');
   assert.equal(after.firstPreview,3);assert.equal(after.secondPreview,3);assert.equal(after.firstApply,6);assert.equal(after.secondApply,6);assert.ok(after.oldestPreviewReloaded);
   report.rows.push({browser:name,version:browser.version(),drawArgumentsEquivalent:true,canvasPixelsEquivalent:true,resetAndFailedLoadRetry:'passed',boundedCache:'passed',before:{...before,rendered:undefined,pixelsAndCalls:undefined},after:{...after,rendered:undefined,pixelsAndCalls:undefined}});
  }finally{await browser.close();}
 }
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'browser-check.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})().catch(e=>{console.error(e.stack);process.exitCode=1;});

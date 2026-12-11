const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
(async()=>{
const extension='/workspace/resource-override-extension',profile=fs.mkdtempSync(path.join(os.tmpdir(),'access-ro-import-'));
const context=await chromium.launchPersistentContext(profile,{executablePath:'/workspace/chrome138/chrome-linux64/chrome',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--no-sandbox','--disable-dev-shm-usage','--allow-legacy-extension-manifests','--disable-extensions-except='+extension,'--load-extension='+extension,'--disable-features=ExtensionManifestV2Disabled,ExtensionManifestV2Unsupported']});
try{
const page=await context.newPage();await page.goto('chrome://extensions/');
const items=await page.evaluate(()=>new Promise(r=>chrome.developerPrivate.getExtensionsInfo({includeDisabled:true},r)));
const item=items.find(i=>i.name==='Resource Override');assert.equal(item.state,'ENABLED');await page.goto(item.optionsPage.url);await page.waitForFunction(()=>typeof app?.import==='function');
const file=path.resolve(__dirname,'../assets/runtime/data/r098/7c42/segments/manifest.json'),config=JSON.parse(fs.readFileSync(file));
await page.locator('#loadRulesInput').setInputFiles(file);
await page.waitForFunction(expected => new Promise(resolve => { chrome.runtime.getBackgroundPage(bg => { resolve(Object.values(bg.bgapp.ruleDomains).some(d => d.on && d.rules?.some(rule => rule.file === expected))); }); }), config.data[0].rules[0].file);
console.log(JSON.stringify({status:'passed',extension:item.name,version:item.version,actual_file_input_import:true,domain_id:config.data[0].id,file_id:config.data[0].rules[0].fileId}));
}finally{await context.close();fs.rmSync(profile,{recursive:true,force:true});}
})().catch(e=>{console.error(e.message);process.exitCode=1;});

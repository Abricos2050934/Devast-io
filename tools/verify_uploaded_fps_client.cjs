const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {chromium} = require('playwright-core');

const output = process.argv[2];
if (!output) throw Error('Usage: node tools/verify_uploaded_fps_client.cjs output-directory');
const clientPath = path.join(output, 'client.js');
const resourcePath = path.join(output, 'Devast-io-ScriptIO-u86-Updated.json');
const client = fs.readFileSync(clientPath, 'utf8');
const resource = JSON.parse(fs.readFileSync(resourcePath, 'utf8'));
const rules = (resource.data || []).flatMap(group => group.rules || []);
if (rules.length !== 1 || rules[0].file !== client || !rules[0].on) throw Error('Resource Override does not embed the generated client exactly');
if (rules[0].match !== '*://devast.io/js/u86nYlvtmJS6lWntVKCCO.js*') throw Error('Resource Override is not pinned to u86');

(async () => {
  const report = {scope:'Current Devast homepage with local u86 substitution; no game-server login',clientSha256:crypto.createHash('sha256').update(client).digest('hex'),pageErrors:[],consoleErrors:[]};
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined});
  try {
    const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1280,height:800}});
    await context.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.hostname==='devast.io'&&url.pathname.startsWith('/js/')&&url.pathname.endsWith('.js'))return route.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:client});
      if(url.hostname==='devast.io')return route.continue();
      if(url.hostname==='webgames.io'&&url.pathname==='/js/widget.min.js')return route.fulfill({status:200,contentType:'text/javascript',body:'window.Widget={init(){},filter:v=>v,isBlocked:0,preroll(){},createAdPlayer(){}};'});
      return route.abort();
    });
    const page=await context.newPage();
    page.on('pageerror',error=>report.pageErrors.push((error.stack||error.message).slice(0,1000)));
    page.on('console',event=>{if(event.type()==='error'&&report.consoleErrors.length<20)report.consoleErrors.push(event.text().slice(0,500));});
    const response=await page.goto('https://devast.io/',{waitUntil:'domcontentloaded',timeout:60000});
    await page.locator('#nicknameInput').waitFor({state:'visible',timeout:30000});
    await page.waitForFunction(()=>!!window.MOD&&!!window.GROK_MOD&&!!window.AimbotMenu&&!!window.__scriptIoCompatibility,{timeout:30000});
    await page.waitForTimeout(1000);
    report.http=response.status();
    report.browser=browser.version();
    report.runtime=await page.evaluate(()=>{
      const s=window.ScriptLegacySettings,hud=document.getElementById('scriptio-performance-hud');
      const before=MOD.AimBotEnabled;s.AimBotEnable=!before;const aliasWrite=MOD.AimBotEnabled===!before;s.AimBotEnable=before;
      const oldDisplay=hud.style.display;s.ShowFps=false;window.__scriptIoCompatibility.save();s.ShowFps=true;
      return {menu:!!window.AimbotMenu,aim:!!window.Aimbot,camera:!!window.__d4Camera,compat:!!window.__scriptIoCompatibility,hud:!!hud,hudText:/^FPS:/.test(hud.textContent),performanceFolder:!!window.AimbotMenu.__scriptIoPerformanceFolder,aliasWrite,oldDisplay,startupError:window.__scriptIoCompatError||window.__d4StartupError||null};
    });
    const required=['menu','aim','camera','compat','hud','hudText','performanceFolder','aliasWrite'];
    if(report.http!==200||report.pageErrors.length||!required.every(key=>report.runtime[key])||report.runtime.startupError)throw Error('Browser verification failed: '+JSON.stringify(report));
    report.status='passed';
    fs.writeFileSync(path.join(output,'browser-check.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(report,null,2));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error.stack||error.message);process.exitCode=1;});

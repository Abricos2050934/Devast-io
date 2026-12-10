// Private fixture: pass the uploaded resource-only pack and the previous payload.
// The extension supplies all images/CSS/helpers; only the scene HTML is simulated.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const [packFile,beforeFile]=process.argv.slice(2),out=process.env.AIM_TEST_OUT;
if(!packFile||!beforeFile||!out)throw Error('Provide PACK_ONLY.json BEFORE_PAYLOAD.js and AIM_TEST_OUT');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const extension=process.env.RO_EXTENSION_DIR||'/workspace/.aim-resource-override';
 const context=await chromium.launchPersistentContext(fs.mkdtempSync(path.join(os.tmpdir(),'aim-skin-probe-')),{
  executablePath:'/workspace/.aim-chrome138/chrome-linux64/chrome',headless:true,ignoreDefaultArgs:['--disable-extensions'],
  proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY}:undefined,viewport:{width:640,height:400},
  args:['--no-sandbox','--disable-dev-shm-usage','--allow-legacy-extension-manifests','--disable-extensions-except='+extension,'--load-extension='+extension,'--disable-features=ExtensionManifestV2Disabled,ExtensionManifestV2Unsupported']});
 const report={status:'failed',transport:'actual Resource Override; controlled scene HTML and actor adapters',cases:[]};
 try{
  const manager=await context.newPage();await manager.goto('chrome://extensions/');
  const items=await manager.evaluate(()=>new Promise(r=>chrome.developerPrivate.getExtensionsInfo({includeDisabled:true,includeTerminated:true},r)));
  const extensionInfo=items.find(i=>i.name==='Resource Override');assert.equal(extensionInfo?.state,'ENABLED');
  await manager.goto(extensionInfo.optionsPage.url);await manager.waitForFunction(()=>typeof app?.import==='function');await manager.waitForTimeout(500);
  await manager.locator('#loadRulesInput').setInputFiles(path.resolve(packFile));
  await manager.waitForFunction(()=>new Promise(r=>chrome.runtime.getBackgroundPage(bg=>r(Object.values(bg.bgapp.ruleDomains).some(d=>d.on&&d.rules.length===250)))));
  for(const [name,payloadFile]of [['before',beforeFile],['after',path.join(__dirname,'dist/motion-compatible/aim-payload.js')]]){
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('https://devast.io/',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>body{margin:0}#can{position:absolute;inset:0;width:640px;height:400px}#homeButtons{position:absolute;left:0;bottom:0;z-index:2}</style><canvas id="can" width="640" height="400"></canvas><div id="homeButtons"><button id="shopButton">Shop</button></div>'}));
   await page.goto('https://devast.io/');
   await page.waitForSelector('#space-pack-match-skin');await page.waitForSelector('#devast-frame-meter');
   const assets=await page.evaluate(async()=>{
    const urls=['day-AK47.png','day-skin0.png'],images=await Promise.all(urls.map(async name=>{const image=new Image();image.src='/img/'+name;await image.decode();return image;}));
    const ctx=document.getElementById('can').getContext('2d');
    globalThis.paintTexture=()=>{ctx.clearRect(0,0,640,400);ctx.drawImage(images[0],24,115,180,110);ctx.drawImage(images[1],230,115,80,110);};paintTexture();
    return images.map(i=>({width:i.naturalWidth,height:i.naturalHeight}));
   });
   await page.screenshot({path:path.join(out,name+'-off.png')});
   await page.evaluate(()=>{
    globalThis.__standaloneAimSession=()=>({active:true,ownId:7});
    globalThis.__standaloneAimRead=()=>({at:performance.now(),ownId:7,ownX:1000,ownY:1000,cameraX:-680,cameraY:-800,scale:1,viewWidth:640,viewHeight:400,inputOriginX:321,inputOriginY:200,inputRatioX:1,inputRatioY:1,speed:1400,range:900,weapon:10,playerRadius:38,players:[{id:9,entityId:0,generation:1,x:1180,y:1000}]});
    globalThis.__standaloneAimSetVector=()=>{};globalThis.__standaloneAimSyncAngle=(x,y)=>Math.atan2(y,x);
   });
   await page.addScriptTag({content:fs.readFileSync(payloadFile,'utf8')});await page.waitForFunction(()=>!!globalThis.__standaloneVisualAim);
   await page.mouse.move(500,200);await page.keyboard.press('Space');
   await page.waitForFunction(()=>globalThis.__standaloneVisualAim.target?.id===9&&document.querySelector('[data-visual-aim-guides]'));
   await page.waitForTimeout(100);await page.screenshot({path:path.join(out,name+'-on.png')});
   const state=await page.evaluate(()=>{
    const c=document.querySelector('[data-visual-aim-guides]');return {background:getComputedStyle(c).backgroundColor,priority:c.style.getPropertyPriority('background-color'),gameBackground:getComputedStyle(document.getElementById('can')).backgroundColor,enabled:__standaloneVisualAim.enabled,target:__standaloneVisualAim.target.id};
   });
   assert.equal(state.gameBackground,'rgb(0, 0, 0)');
   assert.equal(state.background,name==='before'?'rgb(0, 0, 0)':'rgba(0, 0, 0, 0)');
   if(name==='after'){
    assert.equal(state.priority,'important');
    // Applying the local skin wraps only the main context. Editing its select
    // intentionally releases aim; return to the game and enable it again.
    await page.locator('#space-pack-match-skin').click();await page.locator('#space-pack-skin-choice').selectOption('');
    await page.waitForFunction(()=>document.querySelector('#space-pack-skin-preview [role="status"]').textContent==='');
    await page.locator('[data-space-skin="apply"]').click();
    await page.waitForFunction(()=>document.querySelector('.space-pack-local-selection').textContent==='Выбран для твоего экрана: Devaster');
    state.localSkinApplied=await page.evaluate(()=>localStorage.getItem('SpacePack:localDevasterSkin')===''&&Object.hasOwn(document.getElementById('can').getContext('2d'),'drawImage'));
    assert.equal(state.localSkinApplied,true);
    await page.evaluate(()=>document.getElementById('space-pack-skin-preview').close());await page.evaluate(()=>paintTexture());
    await page.mouse.click(400,80);
    if(!await page.evaluate(()=>__standaloneVisualAim.enabled))await page.keyboard.press('Space');
    await page.waitForFunction(()=>__standaloneVisualAim.target?.id===9);
    assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),true);
    await page.screenshot({path:path.join(out,'after-local-skin-on.png')});
    await page.mouse.click(400,80);await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__standaloneVisualAim.enabled),false);
    await page.screenshot({path:path.join(out,'after-off-again.png')});
   }
   assert.deepEqual(errors,[]);report.cases.push({name,assets,...state,errors});await page.close();
  }
  report.status='passed';
 }catch(e){report.failure=e.stack;throw e;}
 finally{fs.writeFileSync(path.join(out,'paint-report.json'),JSON.stringify(report,null,2));await context.close();console.log(JSON.stringify(report));}
})().catch(e=>{console.error(e);process.exitCode=1;});

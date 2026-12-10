const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),{chromium,firefox}=require('playwright-core');
const {prefix,suffix,signers,flag}=require('./session-signatures.cjs');
const root=__dirname,outputDir=process.env.AIM_TEST_OUT||path.join(root,'dist/session-candidate'),source=JSON.parse(fs.readFileSync(path.join(root,'game/source.json')));
const base=fs.readFileSync(process.env.AIM_CLIENT||path.join(root,'dist/resource-override/client.js'),'utf8');
const probe=`
globalThis.__signatureProbe=()=>{
 const savedFlag=${flag},savedNetwork={...е͏٠};
 function restore(){for(const k of Object.keys(е͏٠))if(!Object.hasOwn(savedNetwork,k))delete е͏٠[k];Object.assign(е͏٠,savedNetwork);}
 function snapshot(){return JSON.stringify(Object.fromEntries(Object.entries(е͏٠).filter(([,v])=>['number','string','boolean'].includes(typeof v))));}
 const cases=[];
 try{for(const fn of[${signers.join(',')}]){
  restore();${flag}=0;fn('__signature_fixture__');const nativeClear=snapshot();
  restore();${flag}=1;fn('__signature_fixture__');const nativeFlagged=snapshot();
  restore();${flag}=1;${prefix}fn('__signature_fixture__')${suffix};
  cases.push({changedWithoutFix:nativeClear!==nativeFlagged,scopedEqualsNativeClear:nativeClear===snapshot(),flagRestored:${flag}===1});
 }return cases;}finally{restore();${flag}=savedFlag;}
};
globalThis.__physicsContractReady=()=>[ɑεߍ,ⲅࡀ༠,аࡈࡂ.options.рނ︆,аࡈࡂ.options.ܐ̣ࠄ].every(Number.isFinite)&&аࡈࡂ.options.рނ︆>0&&аࡈࡂ.options.ܐ̣ࠄ>0;
globalThis.__physicsContractProbe=()=>{
 const rows=ρ︃︍[ᴎ٣‌].ﾠࡂс;
 const weapon=rows.findIndex(p=>Array.isArray(p?.е̎ᚁ)&&p.е̎ᚁ.includes('audio/ak47-shot.mp3'));
 const desired=Math.atan2(120,450),actual=globalThis.__standaloneAimSyncAngle(450,120);
 ᴌсࡈ.ᴌ६ࡂ(new MouseEvent('mousemove',{clientX:0,clientY:0}),ᴌсࡈ.ⲣᚁ̝);ᴌсࡈ.а９ߎ();const held=ᴌсࡈ.angle;
 globalThis.__standaloneAimSetVector();
 ᴌсࡈ.ᴌ६ࡂ(new MouseEvent('mousemove',{clientX:0,clientY:0}),ᴌсࡈ.ⲣᚁ̝);ᴌсࡈ.а９ߎ();
 const spear=rows.findIndex(p=>Array.isArray(p?.е̎ᚁ)&&p.е̎ᚁ.includes('audio/spear-shot.mp3'));
 return {weapon,speed:rows[weapon]?.і༩ܖ*1000,range:rows[weapon]?.path,spear:{weapon:spear,speed:rows[spear]?.і༩ܖ*1000,range:rows[spear]?.path},angleError:Math.abs(actual-desired),heldError:Math.abs(held-desired),releaseError:Math.abs(ᴌсࡈ.angle-Math.atan2(-ⲅࡀ༠,-ɑεߍ-1))};
};
`;
const marker='/* Standalone numeric physics snapshot */';assert.equal(base.split(marker).length,2);
const cameraProbe=`
globalThis.__cameraContractProbe=(weapon=10,clanCase=null)=>{
 const actors=ᴌрމ.ԁᚄ̆[ᴎ٣‌],active=ᴌрމ[ᴌᄉ٢][ᴎ٣‌],savedOwn={...І̄︆.ⲅ̜ࡈ};
 const savedMetadata=І̄︆.ⲥܘ３[9],savedClan=І̄︆.а︂๐[3];
 try{
  if(clanCase){
   І̄︆.ⲅ̜ࡈ.ᴎ̆๘=clanCase==='solo'?-1:3;
   І̄︆.ⲥܘ３[9]={...savedMetadata,ᴎ̆๘:clanCase==='enemy'?4:3,іࡅࠅ:clanCase==='stale'?10:11};
   І̄︆.а︂๐[3]={...savedClan,ᅟс̜:11};
  }
  const own={ոι５:7,id:0,ᅟс̜:1,x:1000,y:1000,о༨̇:weapon<<8};
  const enemy={ոι５:9,id:0,ᅟс̜:2,x:1130,y:960};
  // The inactive pooled actor must never become a selectable target.
  ᴌрމ.ԁᚄ̆[ᴎ٣‌]=[own,enemy,{ոι５:99,id:0,ᅟс̜:1,x:1131,y:960}];
  ᴌрމ[ᴌᄉ٢][ᴎ٣‌]={...active,ⲥᄅߓ:[0,1],border:2};
  І̄︆.ⲅ̜ࡈ.id=7;ρᚃ︋();return globalThis.__standaloneAimView;
 }finally{ᴌрމ.ԁᚄ̆[ᴎ٣‌]=actors;ᴌрމ[ᴌᄉ٢][ᴎ٣‌]=active;Object.assign(І̄︆.ⲅ̜ࡈ,savedOwn);if(clanCase){І̄︆.ⲥܘ３[9]=savedMetadata;І̄︆.а︂๐[3]=savedClan;}}
};
`;
const motionProbe=process.env.EXPECT_MOTION?`
globalThis.__motionContractProbe=()=>{
 const owner=motionBuildingOwner,entries=[...motionMapBuildings];
 try{resetMotionMapBuildings(7);rememberMotionMapBuilding(7,12,1,ᅟߓߑ);rememberMotionMapBuilding(8,13,1,ᅟߓߑ);const added=motionMapBuildings.size;forgetDestroyedMotionMapBuilding(7,12,2,ᅟߓߑ);const wrongGeneration=motionMapBuildings.size;forgetDestroyedMotionMapBuilding(7,12,1,ᅟߓߑ);const removed=motionMapBuildings.size;rememberMotionMapBuilding(7,14,1,ᅟߓߑ);resetMotionMapBuildings(8);return {added,wrongGeneration,removed,reset:motionMapBuildings.size,levelHelper:typeof І̄︆.motionDisplayedLevel};}
 finally{motionBuildingOwner=owner;motionMapBuildings.clear();for(const [k,v]of entries)motionMapBuildings.set(k,v);}
};
`:'';
const client=base.replace(marker,marker+probe+motionProbe).replace('function ρᚃ︋()',cameraProbe+'function ρᚃ︋()');
(async()=>{
 const name=process.env.AIM_BROWSER||'chromium';assert.ok(['chromium','firefox'].includes(name));
 const browser=await (name==='firefox'?firefox.launch({headless:true}):chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox']}));
 const report={browser:name,browserVersion:browser.version(),mode:'actual native signature and angle functions; isolated browser fixture; no live server',status:'failed'};
 try{
  const context=await browser.newContext();await context.routeWebSocket('**/*',ws=>ws.close());const page=await context.newPage();
  report.pageErrors=[];page.on('pageerror',e=>report.pageErrors.push(e.message.slice(0,200)));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.href===source.page_url)return r.fulfill({status:200,contentType:'text/html',body:zlib.gunzipSync(fs.readFileSync(path.join(root,'game/page.html.gz')))});if(u.href===source.script_url)return r.fulfill({status:200,contentType:'text/javascript',body:client});if(u.hostname==='webgames.io'&&u.pathname==='/js/widget.min.js')return r.fulfill({status:200,contentType:'text/javascript',body:'window.Widget={init(){},filter:v=>v,isBlocked:0};'});return r.fulfill({status:204,body:''});});
  report.phase='initializing-client';
  await page.goto(source.page_url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!globalThis.__signatureProbe&&!!globalThis.__standaloneVisualAim);
  report.phase='waiting-for-native-input';await page.waitForFunction(()=>__physicsContractReady());report.phase='checking-contracts';
  report.cases=await page.evaluate(()=>__signatureProbe());assert.equal(report.cases.length,3);
  for(const c of report.cases){assert.equal(c.changedWithoutFix,true);assert.equal(c.scopedEqualsNativeClear,true);assert.equal(c.flagRestored,true);}
  report.physics=await page.evaluate(()=>__physicsContractProbe());assert.ok(report.physics.weapon>=0);assert.equal(report.physics.speed,1400);assert.equal(report.physics.range,900);
  assert.deepEqual(report.physics.spear,{weapon:5,speed:500,range:600});
  for(const key of['angleError','heldError','releaseError'])assert.ok(report.physics[key]<1e-10,key);
  report.camera=await page.evaluate(()=>__cameraContractProbe());
  assert.deepEqual(report.camera.players,[{id:9,entityId:0,generation:2,x:1130,y:960,...(process.env.EXPECT_CLAN?{clanAlly:false}:{})}]);
  if(process.env.EXPECT_CLAN){
   report.clanCases={};
   for(const name of ['ally','enemy','stale','solo']){
    const frame=await page.evaluate(name=>__cameraContractProbe(10,name),name);
    report.clanCases[name]=frame.players[0].clanAlly;assert.equal(frame.players[0].clanAlly,name==='ally');
   }
  }
  if(process.env.EXPECT_MOTION)assert.equal(report.camera.playerRadius,38,'radius is read from the native player descriptor');
  assert.equal(report.camera.ownId,7);assert.equal(report.camera.ownX,1000);assert.equal(report.camera.speed,1400);assert.equal(report.camera.range,900);
  const profiles=JSON.parse(fs.readFileSync(path.join(root,'game/physics-contract.json'))).reviewed_projectiles;
  report.projectiles=[];
  for(const expected of profiles){const frame=await page.evaluate(id=>__cameraContractProbe(id),expected.weapon);assert.equal(frame.weapon,expected.weapon);assert.equal(frame.speed,expected.speed);assert.equal(frame.range,expected.range);report.projectiles.push(expected);}
  if(process.env.EXPECT_MOTION){report.motion=await page.evaluate(()=>__motionContractProbe());assert.deepEqual(report.motion,{added:1,wrongGeneration:1,removed:0,reset:0,levelHelper:'function'});}
  report.status='passed';
 }catch(e){report.failure=e.message.slice(0,1000);process.exitCode=1;}
 finally{fs.writeFileSync(path.join(outputDir,'signature-verification-'+name+'.json'),JSON.stringify(report,null,2));if(name==='chromium')fs.writeFileSync(path.join(outputDir,'signature-verification.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,1000));process.exitCode=1});

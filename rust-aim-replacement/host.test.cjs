const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
process.env.DEVAST_RUST_MOD=path.join(__dirname,'profile');process.env.DEVAST_TEST_CANDIDATE=path.join(__dirname,'dist/fixture');process.env.DEVAST_RUST_NONAIM='1';
const {fixture,scene,player,menu}=require('../tests/mod-fixture.cjs');
test('actual Wasm exports only the host controls and never starts the removed aim',()=>{
 const f=fixture({dom:true});try{
  for(const key of ['aim','aimModule','targets','trackPacket','beforeFire','onMove','nativePacketAngle','controlsAimDirection'])assert.equal(key in f.mod,false,key);
  for(const key of ['AimBotEnabled','AimbotKey','AntiAimbot','JitterEnabled','autoFire'])assert.equal(key in f.mod.settings,false,key);
  assert.throws(()=>f.mod.setSetting('AimBotEnabled',true),/Invalid setting/);
  for(const fn of f.listeners.get('keydown'))fn({code:'KeyZ',target:{tagName:'BODY'}});
  assert.deepEqual(f.packets,[]);assert.ok(f.mod.diagnostics.errors.length===0);
 }finally{f.mod.dispose();assert.equal(f.frames.size,0);assert.equal(f.timers.size,0);}
});
test('menu, zoom, visual settings and clan labels still work through Wasm',()=>{
 const f=fixture({dom:true});try{
  const gui=menu(f);assert.ok(gui.__folders.Visuals&&gui.__folders.Zoom&&gui.__folders.Automation);
  assert.equal(Object.keys(gui.__folders).some(n=>/aim|jitter/i.test(n)),false);
  f.mod.setSetting('zoomFactor',1.5);assert.equal(f.mod.zoomOffset(0),.5);
  f.mod.setSetting('NicknameColor','#123456');assert.equal(f.mod.settings.NicknameColor,'#123456');
  assert.equal(f.mod.settings.ModMenuKey,'KeyH');
  const previous=fixture({saved:{'DevastILM:settings:v3':JSON.stringify({ModMenuKey:'KeyM',StandaloneAimKey:'KeyH'})}});try{assert.equal(previous.mod.settings.ModMenuKey,'KeyH');assert.equal(previous.mod.settings.StandaloneAimKey,'Space');}finally{previous.mod.dispose();}
  assert.equal(f.mod.settings.StandaloneAimKey,'Space');
  f.mod.setSetting('XrayKey','KeyV');assert.equal(f.mod.settings.XrayKey,'KeyV');
  Object.assign(f.world['ᅠᏧ‍'],{а༤̘:3});f.world['ᴎ︃ᄉ'][1].а༤̘=3;f.world['ᴎ︃ᄉ'][1].ᴌ̗ⲟ=9;f.world['ﾠࡅ‍'][3]={ոᚄރ:9,name:'Team'};
  assert.equal(f.mod.clanColor(1),f.mod.settings.TeamClanColor);
  f.mod.setSetting('PlayersListEnabled',true);scene(f,1,[player(1),player(2,100,100)]);f.mod.step(1000);
  assert.ok(f.mod.playerList);assert.deepEqual(Array.from(f.mod.diagnostics.errors),[]);
  const rows=[];function scan(el){if(el.dataset?.playerId)rows.push(el);for(const child of el.children||[])scan(child);}scan(f.mod.playerList);
  const row=rows.find(r=>r.dataset.playerId==='2');assert.ok(row);assert.equal(row.children[1].textContent,'Target');
  f.mod.step(1040);const unchanged=[];function scanAgain(el){if(el.dataset?.playerId)unchanged.push(el);for(const child of el.children||[])scanAgain(child);}scanAgain(f.mod.playerList);assert.equal(unchanged.find(r=>r.dataset.playerId==='2'),row,'unchanged roster keeps the same row');
  f.world['ᴎ︃ᄉ'][2].ο̏︇='Changed';f.mod.step(1080);assert.equal(row.children[1].textContent,'Changed','roster cache refreshes changed metadata');
 }finally{f.mod.dispose();}
});
test('new aim status is shown in the function list and its Keyboard binding persists',()=>{
 const f=fixture({dom:true});try{
  f.B.synchronizedRender=true;const gui=menu(f),control=gui.__folders.Keyboard.__controllers.find(c=>c.property==='StandaloneAimKey');assert.ok(control);assert.equal(control.label,'AimBot');
  f.context.__standaloneVisualAim={enabled:false};f.mod.render(1000);
  const row=f.mod.functionList.children.find(r=>r.dataset.function==='StandaloneAim');assert.ok(row);assert.equal(row.dataset.enabled,'false');assert.ok(row.textContent.includes('ВЫКЛ'));
  f.context.__standaloneVisualAim.enabled=true;f.mod.render(1008);assert.equal(row.dataset.enabled,'true');assert.ok(row.textContent.includes('ВКЛ'));
  f.context.__standaloneVisualAim.enabled=false;f.mod.render(1016);assert.equal(row.dataset.enabled,'false');
  const input=control.domElement.querySelector('input');for(const fn of input.listeners.get('click'))fn();for(const fn of f.listeners.get('keydown'))fn({code:'F8',target:{tagName:'BODY'},preventDefault(){},stopImmediatePropagation(){}});
  assert.equal(f.mod.settings.StandaloneAimKey,'F8');const saved=f.storage.get('DevastILM:settings:v3');assert.equal(JSON.parse(saved).StandaloneAimKey,'F8');
  const restored=fixture({saved:{'DevastILM:settings:v3':saved}});try{assert.equal(restored.mod.settings.StandaloneAimKey,'F8');}finally{restored.mod.dispose();}
  assert.throws(()=>f.mod.setSetting('StandaloneAimKey','invalid'),/Invalid key/);
 }finally{f.mod.dispose();}
});
test('right-click doors retain native coordinates and send only the door command',()=>{
 const f=fixture({dom:true});try{
  f.B.view=()=>({x:-100,y:-300,scale:2,ctx:f.dom.canvas.getContext('2d')});
  const door={id:20,x:150,y:350,е̝ހ:0,Іࡈ５:33<<7,ᴘ४１:1,αބ̞:1,ᴀܛ٤:3,state:0};
  const descriptor=f.B.items[33]={ࡀ︂̄:15};f.B.isManualDoor=d=>d===descriptor;
  Object.assign(f.world['ᅠᏧ‍'],{x:150,y:350,І๔︊:2,ⲟܐ༠:8,с̣ߏ:1,ࡀ︂̄:16});scene(f,3,[door]);f.mod.step(0);
  let prevented=false;for(const fn of f.listeners.get('mousedown'))fn({button:2,clientX:60,clientY:70,target:f.dom.canvas,preventDefault(){prevented=true;},stopImmediatePropagation(){}});
  assert.equal(prevented,true);assert.deepEqual(f.packets,[[15,20,1]]);assert.equal(door.state,0);assert.deepEqual(Array.from(f.mod.diagnostics.errors),[]);
 }finally{f.mod.dispose();}
});
test('the cleaned source and packed artifact contain no legacy runtime',()=>require('./audit.cjs').audit());

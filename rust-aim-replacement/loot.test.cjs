const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
process.env.DEVAST_RUST_MOD=path.join(__dirname,'profile');process.env.DEVAST_TEST_CANDIDATE=path.join(__dirname,'dist/fixture');process.env.DEVAST_RUST_NONAIM='1';
const {fixture,scene}=require('../tests/mod-fixture.cjs');
const drop=(id,x,item=6)=>({id,x,y:0,'е̝ހ':0,'Іࡈ５':item});
test('slow loot picks the nearest nearby drop without a cursor selection',()=>{
 const f=fixture();try{
  scene(f,2,[drop(10,30),drop(11,10),drop(12,1000)]);Object.assign(f.world['ᅠᏧ‍'],{'І๔︊':2,'ιᄁ८':999});
  f.mod.setSetting('SAutoLootEnabled',true);f.mod.step(1000);f.setClock(1200);f.mod.step(1200);assert.deepEqual(f.packets,[[12,11]]);
  f.mod.step(1201);assert.equal(f.packets.length,1);f.mod.setSetting('SAutoLootEnabled',false);f.mod.step(1400);assert.equal(f.packets.length,1);
 }finally{f.mod.dispose();}
});
test('both loot modes honor the item filter and reject removed or distant drops',()=>{
 for(const mode of ['SAutoLootEnabled','FAutoLootEnabled']){
  const f=fixture();try{
   const allowed=Object.values(f.mod.loot).find(i=>i.acquire);assert.ok(allowed);
   scene(f,2,[drop(10,10,999999),drop(11,20,allowed.id),{...drop(12,1,allowed.id),'е̝ހ':1},drop(13,1000,allowed.id)]);
   f.mod.setSetting('LootDataEnabled',true);f.mod.setSetting(mode,true);f.mod.step(1000);f.setClock(1200);f.mod.step(1200);
   assert.ok(f.packets.length>0,mode);assert.ok(f.packets.every(p=>p[0]===12&&p[1]===11),mode);assert.deepEqual(Array.from(f.mod.diagnostics.errors),[]);
  }finally{f.mod.dispose();}
 }
});
test('fast loot works in native render frames with bounded bursts and keyboard switching',()=>{
 const f=fixture();try{
  f.B.synchronizedRender=true;scene(f,2,Array.from({length:30},(_,i)=>drop(10+i,10)));
  const press=code=>{for(const fn of f.listeners.get('keydown'))fn({code,target:{tagName:'BODY'}});};
  press('KeyQ');assert.equal(f.mod.settings.FAutoLootEnabled,true);f.mod.render(1000);assert.equal(f.packets.length,8);
  f.mod.render(1008);assert.equal(f.packets.length,8);f.mod.render(1025);assert.equal(f.packets.length,16);
  press('KeyX');assert.equal(f.mod.settings.FAutoLootEnabled,false);assert.equal(f.mod.settings.SAutoLootEnabled,true);
  assert.deepEqual(Array.from(f.mod.diagnostics.errors),[]);
 }finally{f.mod.dispose();}
});

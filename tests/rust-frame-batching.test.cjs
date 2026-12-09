const test=require('node:test'),assert=require('node:assert/strict');
process.env.DEVAST_RUST_MOD=process.env.DEVAST_RUST_MOD||'rust-mod';
const {fixture,scene,player}=require('./mod-fixture.cjs');
test('an open roster refreshes metadata without forcing another world scan every native frame',()=>{
 const f=fixture({dom:true});try{
  f.B.synchronizedRender=true;let reads=0;
  const actor=player(2,100,100);Object.defineProperty(actor,'x',{get(){reads++;return 100;}});
  scene(f,1,[player(1),actor]);f.mod.setSetting('PlayersListEnabled',true);f.mod.render(1000);assert.ok(reads>0);reads=0;
  f.world['ᴎ︃ᄉ'][2]['ο̏︇']='Changed immediately';f.mod.render(1001);
  assert.equal(reads,0,'roster-only update must not collect or draw the world');
  const rows=f.mod.playerList.children[1].children[1].children;assert.equal(rows[1].children[1].textContent,'Changed immediately');
  f.mod.render(1035);assert.ok(reads>0,'normal overlay cadence must continue');
 }finally{f.mod.dispose();}
});

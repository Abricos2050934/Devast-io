const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./mod-fixture.cjs');

test('automatic browser RTT estimate updates avgPing and is labelled as an estimate',()=>{
 const f=fixture({dom:true,adaptive:true});try{
  f.navigator.connection={rtt:125};
  let timing=f.mod.aimTiming();
  assert.equal(timing.source,'network-estimate');assert.equal(timing.avgPing,125);assert.equal(timing.currentPing,125);assert.equal(timing.samples,0);
  f.mod.render();
  assert.ok(f.dom.calls.some(c=>c.name==='fillText'&&/avgPing: 125\.0 ms \(оценка сети/.test(c.args[0])));
  f.navigator.connection.rtt=200;timing=f.mod.aimTiming();assert.equal(timing.avgPing,200);
  assert.equal(f.packets.length,0,'Reading network estimates must not create game packets');
 }finally{f.mod.dispose();}
});

test('real RTT samples take priority and expiration returns to the current network estimate',()=>{
 const f=fixture({adaptive:true});try{
  f.navigator.connection={rtt:200};f.mod.sampleAimRtt(80);f.mod.sampleAimRtt(120);
  let timing=f.mod.aimTiming();assert.equal(timing.source,'measured');assert.equal(timing.avgPing,100);assert.equal(timing.samples,2);
  f.setClock(11001);timing=f.mod.aimTiming();assert.equal(timing.source,'network-estimate');assert.equal(timing.avgPing,200);assert.equal(timing.samples,0);
 }finally{f.mod.dispose();}
});

test('unavailable, denied or invalid network RTT preserves the configured fallback',()=>{
 const f=fixture({adaptive:true});try{
  for(const rtt of [undefined,null,0,-1,NaN,Infinity,2001,'150']){
   f.navigator.connection={rtt};const timing=f.mod.aimTiming();
   assert.equal(timing.source,'configured');assert.equal(timing.currentPing,null);assert.equal(timing.avgPing,90);
  }
  Object.defineProperty(f.navigator,'connection',{configurable:true,get(){throw Error('Network API denied');}});
  assert.equal(f.mod.aimTiming().source,'configured');assert.equal(f.mod.diagnostics.errors.length,0);
 }finally{f.mod.dispose();}
});

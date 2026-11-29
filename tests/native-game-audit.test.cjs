const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {hash}=require('../tools/updater/static.cjs');
const {patchCapsAnimation,SHADOW_REPLACEMENT,prepare}=require('../tools/native_performance_fixes.cjs');
const fixture=require('./fixtures/native-performance-2026-11-28.json');

function capsHarness(patched) {
  const queue=[],element={textContent:'110',parentNode:{className:'caps',offsetWidth:1}};
  const context={...fixture.constants,Math,String,$:()=>element,requestAnimationFrame:cb=>queue.push(cb),
    'օ９̂':{caps:110},'ⲣࡀއ':()=>{},'е๗̠':()=>{}};
  vm.createContext(context,{codeGeneration:{strings:false,wasm:false}});
  vm.runInContext(fixture.functions['ᅟࡈᄇ'].source,context,{timeout:1000});
  const source=fixture.functions['ⲟ︍ߌ'].source;
  vm.runInContext(patched?patchCapsAnimation(source):source,context,{timeout:1000});
  return {context,element,queue,gain(n){context['ⲟ︍ߌ'](n);},frame(time){const next=queue.shift();assert.ok(next);next(time);},
    update(caps,replace=true){if(replace)context['օ９̂']={caps};else context['օ９̂'].caps=caps;element.textContent=String(caps);}};
}

test('native fixture has exact source hashes and full-client patch rejects other versions',()=>{
  for(const f of Object.values(fixture.functions))assert.equal(hash(f.source),f.sha256);
  assert.throws(()=>prepare('function otherVersion() {}'),/SHA-256/);
});

test('reproduces the native caps animation overwriting a newer authoritative balance',()=>{
  const h=capsHarness(false);h.gain(10);h.update(80);h.frame(100);
  assert.equal(h.element.textContent,'100');assert.equal(h.context['օ９̂'].caps,80);assert.equal(h.queue.length,0);
});

test('caps fix preserves normal animation and the authoritative balance',()=>{
  const h=capsHarness(true);h.gain(10);h.frame(100);h.frame(700);h.frame(1300);
  assert.equal(h.element.textContent,'110');assert.equal(h.context['օ９̂'].caps,110);assert.equal(h.queue.length,0);
});

test('caps fix discards stale callbacks before or during animation, including in-place account updates',()=>{
  for(const start of [false,true])for(const replace of [false,true]){
    const h=capsHarness(true);h.gain(10);if(start){h.frame(100);h.frame(700);}
    h.update(80,replace);h.frame(1000);
    assert.equal(h.element.textContent,'80');assert.equal(h.context['օ９̂'].caps,80);assert.equal(h.queue.length,0);
  }
});

test('caps fix does not overwrite logout or another account with the same balance',()=>{
  for(const next of [null,{caps:110}]){
    const h=capsHarness(true);h.gain(10);h.context['օ９̂']=next;h.element.textContent=next?'110':'0';h.frame(100);
    assert.equal(h.element.textContent,next?'110':'0');assert.equal(h.queue.length,0);
  }
});

test('caps fix keeps only the current gain animation after consecutive account refreshes',()=>{
  const h=capsHarness(true);h.gain(10);h.update(120);h.gain(10);
  h.frame(100);h.frame(100);h.frame(1300);
  assert.equal(h.element.textContent,'120');assert.equal(h.context['օ９̂'].caps,120);assert.equal(h.queue.length,0);
  assert.throws(()=>patchCapsAnimation(patchCapsAnimation(fixture.functions['ⲟ︍ߌ'].source)),/Already patched/);
});

function shadowHarness(patched,build) {
  let builds=0;
  const context={...fixture.constants,'а‌ᴌ':patched?new WeakMap():[],'ϲ༥ᄈ':[],
    'ࡀѕ७':image=>{builds++;return build(image);}};
  vm.createContext(context,{codeGeneration:{strings:false,wasm:false}});
  vm.runInContext(patched?SHADOW_REPLACEMENT:fixture.functions['ᴌ๐̊'].source,context,{timeout:1000});
  return {lookup:image=>context['ᴌ๐̊']({'ᅟѕᚃ':image}),builds:()=>builds};
}

test('shadow cache preserves image identity, lazy creation, cached null, readiness and retry after throw',()=>{
  for(const patched of [false,true]){
    const values=new WeakMap();let fail=true;
    const h=shadowHarness(patched,image=>{if(image.retry&&fail){fail=false;throw Error('decode');}return image.empty?null:values.get(image);});
    const first={'аᚆ︇':1},second={'аᚆ︇':1},empty={'аᚆ︇':1,empty:true},late={'аᚆ︇':0},retry={'аᚆ︇':1,retry:true};
    const canvasA={width:128,height:96,pixels:'unchanged'},canvasB={width:256,height:64,pixels:'unchanged'};
    values.set(first,canvasA);values.set(second,canvasB);values.set(late,canvasA);values.set(retry,canvasB);
    assert.equal(h.lookup(late),null);assert.equal(h.builds(),0);
    assert.equal(h.lookup(first),canvasA);assert.equal(h.lookup(first),canvasA);
    assert.equal(h.lookup(second),canvasB);assert.equal(h.lookup(first),canvasA);
    assert.equal(h.lookup(empty),null);assert.equal(h.lookup(empty),null);assert.equal(h.builds(),3);
    late['аᚆ︇']=1;assert.equal(h.lookup(late),canvasA);assert.equal(h.builds(),4);
    assert.throws(()=>h.lookup(retry),/decode/);assert.equal(h.lookup(retry),canvasB);assert.equal(h.builds(),6);
  }
});

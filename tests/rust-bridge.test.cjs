const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function bridge(){const c=vm.createContext({});vm.runInContext(fs.readFileSync('rust-mod/bridge.js','utf8'),c);return c.__devastRustOps;}
test('frame collection clears stale rows while entity tables are incomplete',()=>{
 const b=bridge(),globals={B:{categories:{player:0}},collectedRecords:[{}],playerRecords:[{}],entityRecords:new WeakMap()};
 const env=b.op('root',[globals]);
 for(const entities of [undefined,{border:[{border:1}]},{border:[{border:1}],__RUST_ENTITY_GROUPS__:[[]]}]){
   globals.B.entities=entities;
   b.frameCollect(env);
   assert.equal(globals.collectedRecords.length,0);
   assert.equal(globals.playerRecords.length,0);
 }
 const player={x:1,y:2,__RUST_ENTITY_STATE__:0};
 globals.B.entities={border:[{border:1,__RUST_BORDER_INDICES__:[0]}],__RUST_ENTITY_GROUPS__:[[player]]};
 b.frameCollect(env);
 assert.equal(globals.playerRecords[0].e,player);
});
test('object rest preserves own proto data and rejects nullish inputs',()=>{
 const b=bridge(),source={['__proto__']:7,skip:4};
 const result=b.op('rest_object',[source,['skip']]);
 assert.deepEqual(Object.keys(result),['__proto__']);
 assert.equal(result.__proto__,7);
 for(const value of [null,undefined])assert.throws(()=>b.op('rest_object',[value,[]]),/destructure/);
});
test('iterator close resolves return once and validates its result',()=>{
 const b=bridge();let reads=0;
 const iterator={get return(){reads++;return function(){assert.equal(this,iterator);return {};};}};
 b.op('close_iterator',[{iterator}]);assert.equal(reads,1);
 for(const iterator of [{return:1},{return(){return 1;}}])assert.throws(()=>b.op('close_iterator',[{iterator}]),{name:'TypeError'});
});
test('iteration captures next once and rejects malformed iterators and steps',()=>{
 const b=bridge();let reads=0;
 const iterator={get next(){reads++;return function(){assert.equal(this,iterator);return {done:true};};}};
 const open=value=>b.op('iterator',[{[Symbol.iterator](){return value;}}]);
 const record=open(iterator);
 assert.equal(b.op('next',[record]).done,true);
 assert.equal(b.op('next',[record]).done,true);
 assert.equal(reads,1);
 assert.throws(()=>open(2),{name:'TypeError'});
 assert.throws(()=>b.op('next',[open({next:()=>2})]),{name:'TypeError'});
});
test('fast scope bindings preserve TDZ, shadowing, const and outer var assignment',()=>{
 const b=bridge(),root=b.op('root',[{}]),fn=b.functionScope(root,{id:1},['argument']);
 b.decl(fn,'value','let');assert.throws(()=>b.read(fn,'value'),/before initialization/);b.init(fn,'value',4);
 const block=b.scope(fn);b.decl(block,'value','const');b.init(block,'value',9);
 assert.equal(b.read(block,'value'),9);assert.equal(b.read(fn,'value'),4);assert.throws(()=>b.write(block,'value',0),/constant/);
 b.decl(block,'shared','var');b.init(block,'shared',12);assert.equal(b.read(fn,'shared'),12);
 b.write(block,'shared',15);assert.equal(b.read(fn,'shared'),15);assert.equal(b.read(fn,'arguments')[0],'argument');
});
test('direct property operations and aliases preserve getters, setters and thrown errors',()=>{
 const b=bridge(),e=b.op('root',[{}]);let value=3;const object={get x(){return value;},set x(n){value=n;}};
 assert.equal(b.fastGet(object,'x'),3);assert.equal(b.fastSet(object,'x',7),7);assert.equal(value,7);
 b.alias(e,'client',()=>value,n=>{value=n;});assert.equal(b.read(e,'client'),7);b.write(e,'client',9);assert.equal(value,9);
 const failure=new Error('getter');assert.throws(()=>b.fastGet({get x(){throw failure;}},'x'),e=>e===failure);
});
test('fused calls preserve receivers, ordered arguments, callback reentry and exceptions',()=>{
 const b=bridge(),receiver={id:4};
 for(let n=0;n<=6;n++){
  const args=Array.from({length:n},(_,i)=>i+10);
  const fn=function(...received){assert.equal(this,receiver);assert.deepEqual(received,args);return 23;};
  assert.equal(b['call'+n](fn,receiver,...args),23);
 }
 const e=b.op('root',[{}]);b.decl(e,'result','let');b.init(e,'result',0);
 assert.equal(b.call1(function(value){b.write(e,'result',value);return b.read(e,'result');},null,12),12);
 const failure=new Error('callback');assert.throws(()=>b.call0(()=>{throw failure;},null),e=>e===failure);
});
test('fast unary operations preserve signed zero and native coercion errors',()=>{
 const b=bridge();assert.ok(Object.is(b.fastUnary('-',0),-0));assert.ok(Number.isNaN(b.fastUnary('+','bad')));
 assert.equal(b.fastUnary('typeof',undefined),'undefined');assert.throws(()=>b.fastUnary('+',Symbol('x')),/Symbol/);
});
test('update uses ToNumeric once and preserves BigInt, prefix and postfix semantics',()=>{
 const b=bridge();
 for(const operator of ['++','--'])for(const prefix of [false,true])for(const original of [3,0,-0,NaN,Infinity,'4',4n]){
  const expected={x:original},actual={x:original};
  const value=operator==='++'?(prefix?++expected.x:expected.x++):(prefix?--expected.x:expected.x--);
  assert.ok(Object.is(b.op('update',[['prop',actual,'x'],operator,prefix]),value));
  assert.ok(Object.is(actual.x,expected.x));
 }
 let reads=0,writes=0,coercions=0,result;
 const object={get x(){reads++;return {[Symbol.toPrimitive](){coercions++;return 8n;}};},set x(v){writes++;result=v;}};
 assert.equal(b.op('update',[['prop',object,'x'],'--',false]),8n);
 assert.equal(result,7n);assert.equal(reads,1);assert.equal(writes,1);assert.equal(coercions,1);
 const failure=new Error('conversion');
 assert.throws(()=>b.op('update',[['prop',{x:{[Symbol.toPrimitive](){throw failure;}}},'x'],'--',false]),e=>e===failure);
});
test('object spread creates data properties without invoking target setters or changing prototype',()=>{
 const b=bridge(),symbol=Symbol('key');let setters=0,reads=0;
 const target={set value(v){setters++;}},source={get value(){reads++;return 7;},[symbol]:9};
 Object.defineProperty(source,'__proto__',{value:{unexpected:true},enumerable:true});
 Object.defineProperty(source,'hidden',{value:99,enumerable:false});
 const proto=Object.getPrototypeOf(target);
 assert.equal(b.op('object_spread',[target,source]),target);
 assert.equal(setters,0);assert.equal(reads,1);assert.equal(target.value,7);assert.equal(target[symbol],9);
 assert.equal(Object.getPrototypeOf(target),proto);assert.equal(Object.hasOwn(target,'__proto__'),true);assert.equal(Object.hasOwn(target,'hidden'),false);
 assert.deepEqual(Object.getOwnPropertyDescriptor(target,'value'),{value:7,writable:true,configurable:true,enumerable:true});
 for(const value of [null,undefined])assert.equal(b.op('object_spread',[target,value]),target);
 const chars=b.op('object_spread',[{},'ab']);assert.equal(chars[0],'a');assert.equal(chars[1],'b');
});

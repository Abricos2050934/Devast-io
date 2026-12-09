// Generic browser/ECMAScript interop. Mod functions are compiled in generated.rs.
var __devastRustOps = (() => {
  let wasm;
  const functionIds=new WeakMap(),functionParents=new WeakMap();
  const U = undefined;
  function scope(parent, fn = false) { return { parent, fn, slots: new Map(), globals: parent?.globals || globalThis }; }
  function slot(env, key) {
    for (let e = env; e; e = e.parent) if (e.slots.has(key)) return e.slots.get(key);
    return null;
  }
  function read(env, key, soft = false) {
    const found = slot(env, key);
    if (found) {
      if (!found.ready) throw new ReferenceError('Cannot access ' + key + ' before initialization');
      return found.value;
    }
    if (key in env.globals) return env.globals[key];
    if (soft) return U;
    throw new ReferenceError(key + ' is not defined');
  }
  function write(env, key, value) {
    const found = slot(env, key);
    if (!found) { env.globals[key] = value; return value; }
    if (!found.ready) throw new ReferenceError('Cannot access ' + key + ' before initialization');
    if (found.kind === 'const') throw new TypeError('Assignment to constant variable');
    found.value = value;
    return value;
  }
  function decl(env, key, kind) {
    if (kind === 'var') { while (!env.fn && env.parent) env = env.parent; }
    if (!env.slots.has(key)) env.slots.set(key, { kind, ready: kind === 'var', value: U });
  }
  function init(env, key, value) {
    const found = slot(env, key);
    if (!found) throw new ReferenceError('Missing binding ' + key);
    found.value = value; found.ready = true;
    return value;
  }
  function makefn(id, env, name, arity, arrow, async, classOnly) {
    const lexicalThis = arrow ? read(env, '@this', true) : U;
    let fn;
    if (arrow) fn = (...args) => wasm.dispatch(id, env, lexicalThis, args, fn);
    else fn = function (...args) {
      if (classOnly && !new.target) throw new TypeError('Class constructor cannot be invoked without new');
      return wasm.dispatch(id, env, this, args, fn);
    };
    Object.defineProperty(fn, 'name', { value: name || '', configurable: true });
    Object.defineProperty(fn, 'length', { value: arity, configurable: true });
    functionIds.set(fn,id);functionParents.set(fn,env);
    return fn;
  }
  function binary(code, a, c) {
    switch (code) {
      case '+': return a + c; case '-': return a - c; case '*': return a * c;
      case '/': return a / c; case '%': return a % c; case '**': return a ** c;
      case '===': return a === c; case '!==': return a !== c;
      case '==': return a == c; case '!=': return a != c;
      case '<': return a < c; case '>': return a > c; case '<=': return a <= c; case '>=': return a >= c;
      case '|': return a | c; case '&': return a & c; case '^': return a ^ c;
      case '<<': return a << c; case '>>': return a >> c; case '>>>': return a >>> c;
      case 'in': return a in c; case 'instanceof': return a instanceof c;
      default: throw new Error('Unsupported binary operation ' + code);
    }
  }
  function functionScope(parent,receiver,args) {
    const e=scope(parent,true);
    e.slots.set('@this',{kind:'var',ready:true,value:receiver});
    e.slots.set('arguments',{kind:'var',ready:true,value:args});
    return e;
  }
  function fastUnary(operator,value) {
    switch(operator){case '+':return +value;case '-':return -value;case '~':return ~value;case '!':return !value;case 'typeof':return typeof value;case 'void':return U;default:throw new Error('Unsupported unary operation');}
  }
  function frameCollect(env) {
    // The updater rewrites the placeholder keys to the current native field
    // names. The logical-name fallback keeps the canonical fixture build
    // usable without a native binding adaptation step.
    const B=read(env,'B'),entities=B.entities,borders=entities?.border,
      groups=entities?.['__RUST_ENTITY_GROUPS__']??entities?.['ᴎ̂２'];
    const playerType=B.categories.player,records=read(env,'collectedRecords'),players=read(env,'playerRecords'),cache=read(env,'entityRecords');
    let count=0,playerCount=0;
    for(let type=0;borders&&groups&&type<borders.length;type++){
      const border=borders[type],group=groups[type];if(!border||!group)continue;
      const indices=border['__RUST_BORDER_INDICES__']??border['ⲣᴑᴏ'];
      if(!indices)continue;
      for(let i=0;i<border.border;i++){
        const entity=group[indices[i]];
        const state=entity?.['__RUST_ENTITY_STATE__']??entity?.['е̝ހ'];
        if(!entity||state!==0||!Number.isFinite(entity.x)||!Number.isFinite(entity.y))continue;
        let record=cache.get(entity);
        if(!record){record={type,e:entity};cache.set(entity,record);}else record.type=type;
        records[count++]=record;if(type===playerType)players[playerCount++]=record;
      }
    }
    records.length=count;players.length=playerCount;return records;
  }
  // Batch property reads at the host boundary. Drawing and prediction still
  // run through Rust; a world scan must not cross Wasm for every field.
  function frameDrawRecords(env, tileX, tileY) {
    const settings=read(env,'MOD');
    if(!settings.ShowBuildingOwner&&!settings.RightClickDoors)return read(env,'playerRecords');
    const records=read(env,'records'),type=read(env,'B').categories.player,out=[];
    let cursor,loaded=false,x,y;
    for(const record of records){
      if(record.type===type){out.push(record);continue;}
      const entity=record.e,tx=entity[tileX];
      if(typeof tx!=='number')continue;
      if(!loaded){
        loaded=true;cursor=read(env,'cursorWorld')();
        write(env,'ownerCursor',cursor);write(env,'ownerCursorRead',true);
        if(cursor){x=Math.floor(cursor.x/100);y=Math.floor(cursor.y/100);}
      }
      if(cursor&&tx===x&&entity[tileY]===y)out.push(record);
    }
    return out;
  }
  const rosterSnapshots=new WeakMap();
  function rosterSnapshot(env,ownKey,rosterKey,clansKey,nameKey,teamKey,membershipKey,serialKey){
    const settings=read(env,'MOD');
    if(!read(env,'playing')()||!settings.PlayersListEnabled){rosterSnapshots.delete(env);return null;}
    const bindings=read(env,'B'),world=bindings.world,roster=world[rosterKey],clans=world[clansKey],departed=read(env,'departedPlayers');
    const snapshot=[settings.NicknameColor,settings.TeamClanColor,settings.EnemyClanColor,bindings.nativePlayerLabels,world[ownKey].id];
    for(let id=1;id<roster.length;id++){
      const meta=roster[id];if(!meta)continue;
      const name=meta[nameKey];if(typeof name!=='string')continue;
      const left=departed.get(id),index=meta[teamKey],serial=meta[membershipKey];
      const clan=Number.isInteger(index)&&index>=0?clans[index]:undefined;
      snapshot.push(id,meta,name,left===meta,index,serial,clan,clan?clan[serialKey]:undefined,clan?clan.name:undefined);
    }
    const previous=rosterSnapshots.get(env),panel=read(env,'playerListPanel');
    if(previous&&previous.length===snapshot.length&&snapshot.every((value,i)=>value===previous[i])&&panel&&panel.style.display==='flex')return undefined;
    return snapshot;
  }
  function rosterCommit(env,snapshot){rosterSnapshots.set(env,snapshot);}
  function playerInfo(env,id,rosterKey,teamKey,membershipKey){
    const meta=read(env,'B').world[rosterKey][id];
    return {exists:!!meta,team:meta?.[teamKey]??-1,membership:meta?.[membershipKey]};
  }
  function clanInfo(env,id,clansKey,serialKey){
    const clan=read(env,'B').world[clansKey][id];
    return {exists:!!clan,membership:clan?.[serialKey]};
  }
  function samplePoints(samples,start){
    const data=new Float64Array((samples.length-start)*3);
    for(let i=start,j=0;i<samples.length;i++){
      const p=samples[i],x=p.x,y=p.y,at=p.at;
      data[j++]=typeof x==='number'?x:NaN;data[j++]=typeof y==='number'?y:NaN;data[j++]=typeof at==='number'?at:NaN;
    }
    return data;
  }
  function deref(ref) { return ref[0] === 'name' ? read(ref[1], ref[2]) : ref[1][ref[2]]; }
  function putref(ref, value) {
    if (ref[0] === 'name') return write(ref[1], ref[2], value);
    ref[1][ref[2]] = value; return value;
  }
  function op(name, a) {
    switch (name) {
      case 'scope': return scope(a[0]);
      case 'root': { const e = scope(null, true); e.globals = a[0]; return e; }
      case 'function_scope': {
        return functionScope(a[0],a[1],a[2]);
      }
      case 'clone_scope': { const e = scope(a[0].parent, a[0].fn); for (const [k,v] of a[0].slots) e.slots.set(k, {...v}); return e; }
      case 'decl': return decl(a[0], a[1], a[2]);
      case 'init': return init(a[0], a[1], a[2]);
      case 'read': return read(a[0], a[1]);
      case 'soft_read': return read(a[0], a[1], true);
      case 'write': return write(a[0], a[1], a[2]);
      case 'get': return a[0][a[1]];
      case 'set': a[0][a[1]] = a[2]; return a[2];
      case 'ref_name': return ['name', a[0], a[1]];
      case 'ref_prop': return ['prop', a[0], a[1]];
      case 'deref': return deref(a[0]);
      case 'putref': return putref(a[0], a[1]);
      case 'update': { let value = deref(a[0]); const old = a[1] === '--' ? value-- : value++; putref(a[0], value); return a[2] ? value : old; }
      case 'binary': return binary(a[0], a[1], a[2]);
      case 'unary': switch (a[0]) { case '+': return +a[1]; case '-': return -a[1]; case '~': return ~a[1]; case '!': return !a[1]; case 'typeof': return typeof a[1]; case 'void': return U; default: throw new Error('Unsupported unary operation'); }
      case 'delete': return a[0][0] === 'prop' ? delete a[0][1][a[0][2]] : false;
      case 'object': return {};
      case 'array': return [];
      case 'push': a[0].push(a[1]); return a[0];
      case 'hole': a[0].length++; return a[0];
      case 'spread': for (const v of a[1]) a[0].push(v); return a[0];
      case 'object_spread': {
        // Object spread uses CreateDataProperty, not assignment: target setters
        // (including __proto__) must not run. Read each enumerable source value
        // once, in own-key order, just as CopyDataProperties does.
        if (a[1] == null) return a[0];
        const source = Object(a[1]);
        for (const key of Reflect.ownKeys(source)) {
          if (Object.prototype.propertyIsEnumerable.call(source,key)) {
            Object.defineProperty(a[0],key,{value:source[key],writable:true,enumerable:true,configurable:true});
          }
        }
        return a[0];
      }
      case 'rest_object': {
        if (a[0] == null) throw new TypeError('Cannot destructure null or undefined');
        const source = Object(a[0]), out = {}, skip = new Set(a[1]);
        for (const key of Reflect.ownKeys(source)) {
          if (!skip.has(key) && Object.prototype.propertyIsEnumerable.call(source,key)) {
            Object.defineProperty(out,key,{value:source[key],writable:true,enumerable:true,configurable:true});
          }
        }
        return out;
      }
      case 'array_from': return Array.from(a[0]);
      case 'slice': return a[0].slice(a[1]);
      case 'define': Object.defineProperty(a[0], a[1], a[2] === 'value' ? {value:a[3], writable:true, configurable:true, enumerable:a[4]} : {[a[2]]:a[3],configurable:true,enumerable:a[4]}); return a[0];
      case 'fn': return makefn(...a);
      case 'apply': return Reflect.apply(a[0], a[1], a[2]);
      case 'new': return Reflect.construct(a[0], a[1]);
      case 'regexp': return new RegExp(a[0], a[1]);
      case 'iterator': {
        const iterator = a[0][Symbol.iterator]();
        if (Object(iterator) !== iterator) throw new TypeError('Expected an iterator object');
        return {iterator,next:iterator.next};
      }
      case 'next': {
        const record = a[0];
        const result = Reflect.apply(record.next,record.iterator,[]);
        if (Object(result) !== result) throw new TypeError('Iterator next must produce an object');
        return result;
      }
      case 'close_iterator': {
        const iterator = a[0].iterator, close = iterator.return;
        if (close == null) return U;
        const result = Reflect.apply(close,iterator,[]);
        if (Object(result) !== result) throw new TypeError('Iterator return must produce an object');
        return U;
      }
      case 'keys_in': { const out=[]; for (const k in a[0]) out.push(k); return out; }
      case 'error': return new Error(a[0]);
      default: throw new Error('Unknown Rust bridge operation ' + name);
    }
  }
  function alias(env,key,getter,setter){env.slots.set(key,{kind:'var',ready:true,get value(){return getter();},set value(value){setter(value);}});}
  const dispatchOp=(name,a,b,c,d,e,f,g)=>op(name,[a,b,c,d,e,f,g]);
  return { op, dispatchOp, attach(value) { wasm = value; }, scope, read, write, decl, init, alias,
    binary,functionScope,fastUnary,frameCollect,frameDrawRecords,rosterSnapshot,rosterCommit,samplePoints,playerInfo,clanInfo,deref,putref,functionId:fn=>functionIds.get(fn)??-1,functionParent:fn=>functionParents.get(fn),
    fastGet:(object,key)=>object[key],fastSet:(object,key,value)=>{object[key]=value;return value;},
    fastArray:()=>[],fastPush:(array,value)=>{array.push(value);return array;},
    fastApply:(fn,receiver,args)=>Reflect.apply(fn,receiver,args),
    call0:(fn,receiver)=>Reflect.apply(fn,receiver,[]),
    call1:(fn,receiver,a)=>Reflect.apply(fn,receiver,[a]),
    call2:(fn,receiver,a,b)=>Reflect.apply(fn,receiver,[a,b]),
    call3:(fn,receiver,a,b,c)=>Reflect.apply(fn,receiver,[a,b,c]),
    call4:(fn,receiver,a,b,c,d)=>Reflect.apply(fn,receiver,[a,b,c,d]),
    call5:(fn,receiver,a,b,c,d,e)=>Reflect.apply(fn,receiver,[a,b,c,d,e]),
    call6:(fn,receiver,a,b,c,d,e,f)=>Reflect.apply(fn,receiver,[a,b,c,d,e,f])
  };
})();

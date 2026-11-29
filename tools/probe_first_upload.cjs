// Static correspondence discovery for the first uploaded client. No game code runs.
const fs=require('node:fs'),crypto=require('node:crypto');
const {analyze}=require('./updater/static.cjs');
const {readonlyConstants,semanticCanonical}=require('./updater/semantic.cjs');
const builtins=new Set('window globalThis document console Math Number String Array Object JSON RegExp Date Boolean undefined NaN Infinity parseInt parseFloat isNaN isFinite Uint8Array Uint16Array Uint32Array Int8Array Int16Array Int32Array Float32Array Float64Array ArrayBuffer DataView WebSocket Image Audio XMLHttpRequest Promise Map Set WeakMap WeakSet Error TypeError RangeError performance navigator localStorage location requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval atob btoa encodeURIComponent decodeURIComponent'.split(' '));
const props=new Set('x y id name type state angle width height length prototype constructor call apply bind push pop shift unshift slice splice split join indexOf lastIndexOf includes map filter reduce forEach find findIndex some every sort reverse keys values entries from of isArray assign create defineProperty getOwnPropertyDescriptor hasOwnProperty freeze get set has add delete clear size now getTime random floor ceil round abs min max pow sqrt hypot sin cos tan atan2 PI parse stringify charAt charCodeAt fromCharCode substr substring replace trim toString toFixed toLowerCase toUpperCase isFinite isInteger log warn error data byteLength byteOffset buffer subarray send close readyState onopen onclose onmessage onerror binaryType addEventListener removeEventListener target key code preventDefault stopPropagation clientX clientY touches getElementById querySelector querySelectorAll createElement createTextNode appendChild removeChild parentNode style display textContent innerHTML src value checked className getContext drawImage fillText strokeText fillStyle strokeStyle globalAlpha font textAlign textBaseline lineWidth save restore translate rotate scale setTransform clearRect fillRect strokeRect beginPath closePath moveTo lineTo arc fill stroke rect clip shadowBlur shadowColor canvas body head complete naturalWidth naturalHeight getBoundingClientRect getItem setItem removeItem'.split(' '));
function index(source){
 const a=readonlyConstants(analyze(source)),groups=new Map();
 function root(n,seen=new Set()){
  if(n?.type!=='Identifier'||seen.has(n))return null;
  if(builtins.has(n.name)&&!a.binding(n))return n.name;
  seen.add(n);const b=a.binding(n);return b?.kind==='const'&&b.init?root(b.init,seen):null;
 }
 // Analysis-only normalization: old readable native fields must be eligible
 // for the same renaming as the new obfuscated property names.
 const propertyName=p=>props.has(p)||/[^\x00-\x7f]/.test(p)?p:Array.from(p,c=>String.fromCharCode(c.charCodeAt(0)+0x5000)).join('');
 for(const n of [...a.nodes].reverse()){
  if(n.type==='MemberExpression'){
   const p=n.computed?a.constant(n.property):n.property.name;
   if(['window','globalThis'].includes(root(n.object))&&builtins.has(p)){
    delete n.object;delete n.property;delete n.computed;n.type='Identifier';n.name=p;
   }else if(typeof p==='string'){
    n.computed=false;n.property={type:'Identifier',name:propertyName(p),start:n.property.start,end:n.property.end};
   }
  }else if(n.type==='Property'&&!n.method){
   const p=n.computed?a.constant(n.key):n.key.name??n.key.value;
   if(typeof p==='string'){n.computed=false;n.key={type:'Identifier',name:propertyName(p),start:n.key.start,end:n.key.end};}
  }
 }
 for(const f of a.functions){
  if(f.end-f.start<160||f.end-f.start>40000)continue;
  const ids=new Map(),properties=new Map(),id=(m,k)=>{if(!m.has(k))m.set(k,m.size);return m.get(k);};
  let count=0;
  function member(p){return props.has(p)?['api',p]:['field',id(properties,p)];}
  function walk(n){
   count++;
   if(!n)return null;
   if(n.type==='Identifier'){
    const value=a.constant(n);if(value!==undefined)return ['value',value];
    const builtin=root(n);return builtin?['global',builtin]:['id',id(ids,n.name)];
   }
   if(n.type==='Literal')return ['value',n.regex?['regexp',n.regex.pattern,n.regex.flags]:n.value];
   if(n.type==='MemberExpression'){
    const value=n.computed?a.constant(n.property):n.property.name;
    if(['window','globalThis'].includes(root(n.object))&&builtins.has(value))return ['global',value];
    const folded=a.constant(n);if(folded!==undefined)return ['value',folded];
    return ['member',walk(n.object),typeof value==='string'?member(value):walk(n.property)];
   }
   if(n.type==='Property'){
    const key=n.computed?a.constant(n.key):n.key.name??n.key.value;
    return ['property',n.kind,typeof key==='string'?member(key):walk(n.key),walk(n.value)];
   }
   const out=[n===f?'function':n.type];
   for(const[k,v]of Object.entries(n)){
    if(['type','start','end','raw','directive','shorthand'].includes(k)||n===f&&k==='id')continue;
    if(v?.type)out.push([k,walk(v)]);
    else if(Array.isArray(v))out.push([k,v.map(x=>x?.type?walk(x):x)]);
    else out.push([k,v]);
   }
   return out;
  }
  const shape=walk(f);if(count<30)continue;
  const hash=semanticCanonical(a,f).hash;
  const row={name:f.id?.name||null,start:f.start,end:f.end,nodes:count,identifiers:[...ids.keys()],fields:[...properties.keys()]};
  if(!groups.has(hash))groups.set(hash,[]);groups.get(hash).push(row);
 }
 return {functions:a.functions.length,groups};
}
const [first,current,output]=process.argv.slice(2);
if(!first||!current||!output)throw Error('Usage: node tools/probe_first_upload.cjs first.js decoded-current.js report.json');
const old=index(fs.readFileSync(first,'utf8')),next=index(fs.readFileSync(current,'utf8'));
const pairs=[];
for(const[hash,rows]of old.groups){const matches=next.groups.get(hash);if(rows.length===1&&matches?.length===1)pairs.push({old:rows[0],current:matches[0]});}
const report={scope:'Candidate correspondences only; not verified bindings or a completed port',oldFunctions:old.functions,currentFunctions:next.functions,uniqueCandidates:pairs.length,pairs};
fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({oldFunctions:old.functions,currentFunctions:next.functions,uniqueCandidates:pairs.length}));

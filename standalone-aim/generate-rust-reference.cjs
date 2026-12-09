// Run only in the full repository. Portable tests consume the frozen outputs.
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const root=__dirname,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const reference=path.resolve(process.argv[2]||path.join(root,'../rust-mod'));
const rust=vm.createContext({});require('../tools/rust_fixture.cjs').install(rust,reference);
let seed=0x47b04,random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const defaults=JSON.parse(fs.readFileSync(path.join(root,'prediction-settings.json'))),profiles=JSON.parse(fs.readFileSync(path.join(root,'game/physics-contract.json'))).reviewed_projectiles;
const cases=[];
for(let sample=0;sample<96;sample++){
 const kind=sample%6,frequency=[2.25,3.6,4.8,5.3][sample%4],phase=.4+random()*.2,axis=.5+random()*.3,amp=42+random()*10,drift=120+random()*30;
 for(const video of [false,true])for(const selected of [profiles[sample%profiles.length],profiles[(sample+5)%profiles.length],profiles[(sample+10)%profiles.length]]){
  let now=0;const settings={...defaults,VideoAimEnabled:video},aim=rust.__createBallisticAim(settings,()=>now),events=[];
  const add=(id,x,y,meta)=>{events.push({at:now,id,x,y,meta});aim.track(id,x,y,true,meta)};
  for(let i=-24;i<=0;i++){
   const t=i*.05;now=1500+i*50;
   let x,y;
   if(kind===0){x=320+90*Math.cos(t*2.2);y=100+90*Math.sin(t*2.2);}
   else if(kind===1){x=320+100*t;y=100+80*t;}
   else if(kind===2){x=320;y=100;}
   else if(kind===3){x=320;y=100+(t<-.4?100*t:-100*t-80);}
   else{const side=amp*(Math.sin(frequency*t+phase)-Math.sin(phase)),forward=kind===5?drift*t:0;x=350+forward*Math.cos(axis)-side*Math.sin(axis);y=110+forward*Math.sin(axis)+side*Math.cos(axis);}
   if(sample%2){x=Math.round(x);y=Math.round(y);}
   add('self',40*t,-25*t,{weapon:selected.weapon,generation:1});add('target',x,y,{generation:2});
  }
  now=1575;const profile={speed:selected.speed,range:selected.range,...(sample%8===0?{forward:22,side:-39}:{})};
  const expected=aim.resolve('self','target',profile);
  cases.push({name:sample+':'+(video?'video':'adaptive')+':'+selected.weapon,events,at:now,settings,profile,expected});
 }
}
const result={schema:1,source:'Actual repository Rust/WebAssembly prediction outputs, not fitted to standalone results',prediction_core_sha256:sha(fs.readFileSync(path.join(root,'prediction-core.js'))),reference_wasm_sha256:sha(fs.readFileSync(path.join(reference,'pkg/mod_bg.wasm'))),cases};
fs.writeFileSync(path.join(root,'tests/rust-golden.json'),JSON.stringify(result)+'\n');console.log(JSON.stringify({cases:cases.length,reference_wasm_sha256:result.reference_wasm_sha256,models:[...new Set(cases.map(c=>c.expected.motionModel).filter(Boolean))]}));

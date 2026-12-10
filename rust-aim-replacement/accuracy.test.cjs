const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {predictionParts}=require('../standalone-aim/combine-motion.cjs'),{benchmark}=require('../tools/benchmark_projectile_accuracy.cjs');
const root=__dirname,output=path.join(root,'dist');
function load(file){const parts=predictionParts(fs.readFileSync(path.join(root,file),'utf8')),context=vm.createContext({});vm.runInContext('globalThis.__createBallisticAim='+parts.factory,context);return {factory:context.__createBallisticAim,source:'globalThis.__createBallisticAim='+parts.factory,settings:parts.settings};}
const old=load('aim-0.9.6.js'),next=load('aim-0.9.7.js');
const testSeed=Number(process.env.AIM_ACCURACY_SEED||0x9a71c);let seed=testSeed;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const cases=Array.from({length:120},(_,i)=>({distance:250+random()*480,angle:random()*Math.PI*2,cadence:[40,50,80,100][i%4],age:[0,35,70][Math.floor(i/4)%3],acceleration:(i%3===0?-1:1)*(450+random()*200),currentSpeed:i%3===0?60:320,kind:i%3===0?'braking':'accelerating',selfVx:(random()-.5)*140,selfVy:(random()-.5)*140})).flatMap(c=>[10,37].map(weapon=>({...c,weapon,speed:weapon===10?1400:1450})));
function position(c,t){const displacement=c.currentSpeed*t+(t<0?.5*c.acceleration*t*t:0);return {x:1000+c.distance+Math.cos(c.angle)*displacement,y:1000+Math.sin(c.angle)*displacement};}
function run(model,c){let now=1000;const aim=model.factory({...model.settings},()=>now);
 for(let tick=-8;tick<=0;tick++){const t=tick*c.cadence/1000;now=1000+tick*c.cadence+(tick===0?0:Math.sin(tick*13+c.angle)* (c.jitter||0));const p=position(c,t);aim.track('self',Math.round(1000+c.selfVx*t),Math.round(1000+c.selfVy*t),true,{weapon:c.weapon});aim.track('target',Math.round(p.x),Math.round(p.y),true,{generation:1});}
 now=1000+c.age;const result=aim.resolve('self','target',{speed:c.speed,range:900});let miss=900;
 if(result.valid){const a=Math.round(result.angle)*Math.PI/180,launch=c.age/1000,ox=1000+c.selfVx*launch,oy=1000+c.selfVy*launch;for(let t=0;t<=900/c.speed;t+=.0005){const p=position(c,launch+t);miss=Math.min(miss,Math.hypot(p.x-ox-c.speed*t*Math.cos(a),p.y-oy-c.speed*t*Math.sin(a)));}}
 return {miss,valid:result.valid,within20:miss<=20};}
const rows=cases.map(c=>({...c,before:run(old,c),after:run(next,c)}));
const noisy=cases.flatMap(c=>[4,8].map(jitter=>({...c,jitter}))).map(c=>({...c,before:run(old,c),after:run(next,c)}));
function summarize(rs,field){return {cases:rs.length,within20:rs.filter(r=>r[field].within20).length,meanMiss:rs.reduce((sum,r)=>sum+r[field].miss,0)/rs.length};}
let now=1000;const switched=next.factory({...next.settings},()=>now);for(let i=0;i<5;i++){now=1000+i*50;switched.track('self',1000,1000,true,{weapon:10});switched.track('target',1450,1000,true);}switched.projectile('previous-AK',10,1400,1400);assert.equal(switched.resolve('self','target',{weapon:37,speed:1450,range:900}).speed,1450,'New laser profile must not use a previous AK speed');
const general={before:benchmark(old.source,0x82f119,320),after:benchmark(next.source,0x82f119,320)};
const report={noisyArrival:{cases:noisy.length,before:summarize(noisy,'before'),after:summarize(noisy,'after')},scope:'Independent synthetic flight with quantized positions/angles, native AK 1400 and laser 1450 speeds. Twenty-unit closest-approach tolerance is not a live hit rate; no obstacles, spread or unknown latency modeled.',seed:testSeed,trend:{before:summarize(rows,'before'),after:summarize(rows,'after')},byWeapon:Object.fromEntries([10,37].map(w=>[w,{before:summarize(rows.filter(r=>r.weapon===w),'before'),after:summarize(rows.filter(r=>r.weapon===w),'after')}])),regression:{seed:'0x82f119',before:general.before.overall,after:general.after.overall,byTrajectory:Object.fromEntries(Object.keys(general.before.byTrajectory).map(k=>[k,{before:general.before.byTrajectory[k],after:general.after.byTrajectory[k]}]))},rows};
fs.mkdirSync(output,{recursive:true});fs.writeFileSync(process.env.AIM_ACCURACY_REPORT||path.join(output,'accuracy.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,rows:undefined}));
assert.ok(report.trend.after.meanMiss<report.trend.before.meanMiss*.95,'Accurate current velocity must improve independent acceleration/braking scenes');
assert.ok(report.trend.after.within20>report.trend.before.within20,'All opportunities remain in the denominator');
assert.ok(report.regression.after.within20>=report.regression.before.within20,'General held-out scenes must not lose successful intercepts');
assert.ok(report.regression.after.meanMissWithNoSolutionPenalty<=report.regression.before.meanMissWithNoSolutionPenalty*1.03,'General miss must not materially regress');

assert.ok(report.noisyArrival.after.meanMiss<=report.noisyArrival.before.meanMiss,'Jittered arrival times must not regress average miss');
assert.ok(report.noisyArrival.after.within20>=report.noisyArrival.before.within20,'Jittered scenes must retain successful intercepts');

for(const r of Object.values(report.byWeapon))assert.ok(r.after.meanMiss<r.before.meanMiss,'Both AK and laser must improve');

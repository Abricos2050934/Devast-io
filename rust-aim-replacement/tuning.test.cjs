const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {predictionParts}=require('../standalone-aim/combine-motion.cjs'),{benchmark}=require('../tools/benchmark_projectile_accuracy.cjs');
function load(file){const p=predictionParts(fs.readFileSync(path.join(__dirname,file),'utf8')),context=vm.createContext({});vm.runInContext('globalThis.__createBallisticAim='+p.factory,context);return {factory:context.__createBallisticAim,source:'globalThis.__createBallisticAim='+p.factory,settings:p.settings};}
const old=load('aim-0.9.7.js'),next=load('aim-0.9.8.js');
function fixture(extra={}){let at=1000;const settings={...next.settings,...extra},aim=next.factory(settings,()=>at);for(let i=-6;i<=0;i++){at=1000+i*50;aim.track('self',1000+i*2,1000,true,{weapon:10});aim.track('target',1500,1000+i*5,true);}return {settings,aim,solve:()=>aim.resolve('self','target',{speed:1400,range:900,weapon:10})};}
test('manual coefficients affect every speed source and the actual predicted impact',()=>{
 const f=fixture(),base=f.solve();assert.ok(base.valid);f.settings.bulletSpeedCoefficient=2;const fast=f.solve();assert.equal(fast.speed,2800);assert.ok(fast.flight<base.flight);assert.ok(fast.y<base.y);
 f.settings.bulletSpeedCoefficient=1;f.settings.distanceCoefficient=0;assert.equal(f.solve().y,1000);
 f.settings.distanceCoefficient=1;f.settings.predictionAutoSpeed=false;f.settings.manualBulletSpeed=1000;assert.equal(f.solve().speed,1000);
 f.settings.bulletSpeedCoefficient=1.2;assert.equal(f.solve().speed,1200);f.settings.predictionAutoSpeed=true;
 f.aim.projectile('sample',10,1380,1400);assert.equal(f.solve().speed,1656);
});
test('stationary packet noise no longer produces a moving target lead; moving trajectories do not regress',()=>{
 let seed=0x9a71c;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};let before=0,after=0;
 for(let trial=0;trial<240;trial++){const noise=Array.from({length:10},()=>({x:(random()-.5)*.8,y:(random()-.5)*.8}));for(const [model,which]of [[old,'before'],[next,'after']]){let now=1000;const aim=model.factory({...model.settings},()=>now);for(let i=0;i<noise.length;i++){now=1000+i*50;aim.track('s',1000,1000,true,{weapon:10});aim.track('t',1650+noise[i].x,1000+noise[i].y,true);}now+=50;const r=aim.resolve('s','t',{weapon:10,speed:1400,range:900});assert.ok(r.valid);const miss=Math.hypot(r.x-1650,r.y-1000);if(which==='before')before+=miss;else after+=miss;}}
 const regression={};for(const seed of [0x82f119,0x114cb]){const a=benchmark(old.source,seed,320),b=benchmark(next.source,seed,320,{bulletSpeedCoefficient:1});assert.ok(b.overall.within20>=a.overall.within20);assert.ok(b.overall.meanMissWithNoSolutionPenalty<=a.overall.meanMissWithNoSolutionPenalty*1.01);regression[seed]={before:a.overall,after:b.overall};}
 const report={status:'passed',mode:'independent synthetic trajectories, not a server hit-rate guarantee',stationary:{scenes:240,beforeMeanMiss:before/240,afterMeanMiss:after/240},regression};fs.writeFileSync(path.join(__dirname,'dist/tuning-accuracy.json'),JSON.stringify(report,null,2)+'\n');assert.ok(after<before*.8);console.log(JSON.stringify(report));
});

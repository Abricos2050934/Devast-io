const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const {predictionParts}=require('../standalone-aim/combine-motion.cjs');
function load(file){const p=predictionParts(fs.readFileSync(__dirname+'/'+file,'utf8')),ctx=vm.createContext({});vm.runInContext('globalThis.f='+p.factory,ctx);return {...p,f:ctx.f};}
const before=load('aim-0.9.8-pre-precision.js'),after=load('aim-responsive-tuned.js');
function setup(model,dx,dy){let now=1000;const aim=model.f({...model.settings},()=>now);for(let i=0;i<8;i++){now=1000+i*50;aim.track('self',1000,1000,true,{weapon:10});aim.track('target',1500+dx*i*10,1100+dy*i*10,true);}return {aim,step(x,y){now+=50;aim.track('self',1000,1000,true,{weapon:10});aim.track('target',x,y,true);},at:now};}
test('first near-stopped observation clears old velocity lead in all four directions',()=>{
 let scenarios=0;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]])for(const speed of [500,1400,1450])for(const jitter of [0,1]){
  const values=[];for(const model of [before,after]){const f=setup(model,dx,dy),x=1500+dx*(70+jitter),y=1100+dy*(70+jitter);f.step(x,y);const r=f.aim.resolve('self','target',{weapon:10,speed,range:1100});assert.ok(r.valid);values.push(Math.hypot(r.x-x,r.y-y));if(model===after){assert.equal(f.aim.motion('target').stationary,true);assert.ok(values.at(-1)<1e-8);}}
  if(jitter===1)assert.ok(values[0]>10);scenarios++;
 }console.log({stopScenarios:scenarios});
});
test('prediction resumes on the first moving observation after a stop',()=>{const f=setup(after,0,1);f.step(1500,1171);f.step(1500,1171);f.step(1500,1181);const r=f.aim.resolve('self','target',{weapon:10,speed:1400,range:900});assert.ok(r.valid);assert.equal(f.aim.motion('target').stationary,false);assert.ok(r.y>1181);});

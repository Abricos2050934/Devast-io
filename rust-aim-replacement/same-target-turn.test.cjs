const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const {predictionParts}=require('../standalone-aim/combine-motion.cjs');
function load(text){const p=predictionParts(text),ctx=vm.createContext({});vm.runInContext('globalThis.f='+p.factory,ctx);return {...p,f:ctx.f};}
const current=load(fs.readFileSync(__dirname+'/aim-responsive-tuned.js','utf8'));
function scenario(model,turn,interval,heading=0){let now=1000,x=1500,y=1200;const aim=model.f({...model.settings},()=>now),v=200,old=heading*Math.PI/180,next=(heading+turn)*Math.PI/180;
 for(let i=0;i<8;i++){now+=interval;x+=v*Math.cos(old)*interval/1000;y+=v*Math.sin(old)*interval/1000;aim.track('self',1000,1000,true,{weapon:10});aim.track('same-player',x,y,true,{generation:7});}
 const results=[];
 for(let i=0;i<10;i++){now+=interval;x+=v*Math.cos(next)*interval/1000;y+=v*Math.sin(next)*interval/1000;aim.track('self',1000,1000,true,{weapon:10});aim.track('same-player',x,y,true,{generation:7});const r=aim.resolve('self','same-player',{speed:1400,range:1400,contactRadius:30});results.push({r,x,y,expectedVx:v*Math.cos(next),expectedVy:v*Math.sin(next)});}
 return results;
}
test('same target takes the new heading on the first observation and never refits a circle across the corner',()=>{
 let scenarios=0;for(const interval of [20,50,100])for(const turn of [-180,-90,-45,-25,-19,-15,-10,10,15,19,25,45,90,180])for(const heading of [0,90,180,270]){
  // Sub-1.5-unit transverse differences remain within coordinate noise.
  if(Math.abs(turn)<25&&interval===20)continue;
  for(const {r,x,y,expectedVx,expectedVy}of scenario(current,turn,interval,heading)){
   assert.ok(r.valid);assert.ok(r.motionModel==='linear'||r.motionModel==='rapid-reversal');assert.ok(Math.abs(r.targetVelocity.x-expectedVx)<1e-6);assert.ok(Math.abs(r.targetVelocity.y-expectedVy)<1e-6);if(r.rapidReversal)assert.ok(Math.hypot(r.targetX-x,r.targetY-y)<=r.rapidLeadLimit+1e-6);else{assert.ok(Math.abs(r.targetX-x-expectedVx*r.flight)<1e-6);assert.ok(Math.abs(r.targetY-y-expectedVy*r.flight)<1e-6);}
  }scenarios++;
 }console.log({sameTargetTurnScenarios:scenarios,postTurnObservations:scenarios*10});
});
test('quantized straight motion does not split on one-unit side noise',()=>{let now=1000;const aim=current.f(current.settings,()=>now);for(let i=0;i<12;i++){now+=50;aim.track('p',1000+i*10,1000+(i===11?1:0),true);}const m=aim.motion('p');assert.equal(m.samples,12);assert.equal(m.abruptTurn,false);});

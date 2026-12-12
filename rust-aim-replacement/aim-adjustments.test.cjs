const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const {predictionParts}=require('../standalone-aim/combine-motion.cjs');
const parts=predictionParts(fs.readFileSync(__dirname+'/aim-responsive-tuned.js','utf8')),ctx=vm.createContext({});
vm.runInContext('globalThis.f='+parts.factory,ctx);
function shot(settings={},profile={},velocity={x:200,y:0}){
 let now=1000;const aim=ctx.f({...parts.settings,...settings},()=>now);
 for(let i=0;i<8;i++){now=1000+i*50;aim.track('self',1000+velocity.x*(i-7)*.05,1000+velocity.y*(i-7)*.05,true,{weapon:10});aim.track('enemy',1500,1000+i*10,true);}
 return aim.resolve('self','enemy',{weapon:10,speed:1400,range:900,shooterPosition:{x:1000,y:1000},...profile});
}
test('prediction strength zero removes lead; fractions reduce it and cap limits the horizon',()=>{
 const zero=shot({targetPredictionCoefficient:0}),half=shot({targetPredictionCoefficient:.5}),full=shot();
 assert.equal(zero.y,1070);assert.ok(half.y>zero.y&&half.y<full.y);
 const capped=shot({maxPredictionMs:50});assert.ok(capped.valid);assert.ok(Math.abs(capped.y-1080)<1e-7);
 assert.ok(Math.abs(Math.hypot(capped.x-capped.ox,capped.y-capped.oy)-1400*capped.flight)<1e-6);
});
test('spear manual movement has its own time window and coefficient in all four directions',()=>{
 for(const velocity of [{x:200,y:0},{x:-200,y:0},{x:0,y:200},{x:0,y:-200}]){
  const a=shot({selfMotionMs:50,selfMotionCoefficient:.5},{weapon:5},velocity);
  assert.ok(Math.abs(a.ox-(1000+velocity.x*.025))<1e-7);assert.ok(Math.abs(a.oy-(1000+velocity.y*.025))<1e-7);
  const off=shot({selfMotionMs:200,selfMotionCoefficient:0},{weapon:5},velocity);assert.equal(off.ox,1000);assert.equal(off.oy,1000);
  const reverse=shot({selfMotionMs:50,selfMotionCoefficient:-1},{weapon:5},velocity);assert.ok(Math.abs(reverse.ox-(1000-velocity.x*.05))<1e-7);
 }
});
test('manual muzzle offsets change the launch and angle consistently with the drawn ray',()=>{
 for(const muzzleForward of [-25,0,25])for(const muzzleSide of [-30,30]){
  const r=shot({muzzleForward,muzzleSide}),angle=r.angle*Math.PI/180;
  assert.ok(r.valid);assert.ok(Math.abs(r.ox-(1000+Math.cos(angle)*muzzleForward-Math.sin(angle)*muzzleSide))<1e-7);
  assert.ok(Math.abs(r.oy-(1000+Math.sin(angle)*muzzleForward+Math.cos(angle)*muzzleSide))<1e-7);
  assert.ok(Math.abs(r.ox+Math.cos(angle)*1400*r.flight-r.x)<1e-6);assert.ok(Math.abs(r.oy+Math.sin(angle)*1400*r.flight-r.y)<1e-6);
 }
});

test('automatic movement follows each direction, subtracts rendered displacement and bounds correction',()=>{
 for(const velocity of [{x:200,y:0},{x:-200,y:0},{x:0,y:200},{x:0,y:-200}]){
  let now=1000;const aim=ctx.f({...parts.settings},()=>now);
  for(let i=0;i<8;i++){now=1000+i*50;aim.track('self',1000+velocity.x*(i-7)*.05,1000+velocity.y*(i-7)*.05,true,{weapon:10});aim.track('enemy',1500,1000,true);}
  now+=100;
  for(const renderedTime of [0,.08,.1]){
   const start={x:1000+velocity.x*renderedTime,y:1000+velocity.y*renderedTime};
   const r=aim.resolve('self','enemy',{weapon:10,speed:1400,range:900,shooterPosition:start});
   const dt=Math.min(.035,Math.max(0,.1-renderedTime));
   assert.ok(Math.abs(r.ox-start.x-velocity.x*dt)<1e-7);assert.ok(Math.abs(r.oy-start.y-velocity.y*dt)<1e-7);
  }
  now+=50;const last=aim.motion('self');aim.track('self',last.x,last.y,true,{weapon:10});
  const stopped=aim.resolve('self','enemy',{weapon:10,speed:1400,range:900,shooterPosition:{x:1000,y:1000}});assert.equal(stopped.ox,1000);assert.equal(stopped.oy,1000);
 }
});
test('spear side is selected by equipped weapon and restores other weapons on every switch',()=>{
 let now=1000;const aim=ctx.f({...parts.settings,spearMuzzleSide:28,muzzleSide:-12},()=>now);
 for(let i=0;i<8;i++){now+=50;aim.track('self',1000,1000,true,{weapon:5});aim.track('enemy',1450,1100,true);}
 for(const weapon of [5,10,37,5,10]){
  const r=aim.resolve('self','enemy',{weapon,speed:weapon===5?500:1400,range:900,shooterPosition:{x:1000,y:1000}}),a=r.angle*Math.PI/180;
  assert.ok(r.valid);const side=-(r.ox-1000)*Math.sin(a)+(r.oy-1000)*Math.cos(a);assert.ok(Math.abs(side-(weapon===5?28:-12))<1e-7);
 }
});

test('guns always calculate movement automatically; only strength changes correction',()=>{
 for(const weapon of [9,10,11,20,29,30,31,34,37,38,53])for(const factor of [0,.5,1,2]){
  let now=1000;const aim=ctx.f({...parts.settings,autoSelfMotion:false,selfMotionMs:250,selfMotionCoefficient:factor},()=>now);
  for(let i=0;i<8;i++){now=1000+i*50;aim.track('self',1000+i*10,1000,true,{weapon});aim.track('enemy',1500,1100,true);}
  now+=100;const r=aim.resolve('self','enemy',{weapon,speed:1400,range:900,shooterPosition:{x:1070,y:1000}});
  assert.ok(r.valid);assert.ok(Math.abs(r.ox-(1070+200*.035*factor))<1e-7);assert.equal(r.oy,1000);
 }
});

const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname,context=vm.createContext({});vm.runInContext(fs.readFileSync(path.join(root,'compat-0.9/shot-calibration.js'),'utf8'),context);
function fixture(moving=false){const engine=context.createShotCalibration();let at=1000;for(let i=0;i<12;i++){at=1000+i*40;engine.observeSelf({id:7,generation:1,weapon:10,x:1000+(moving?i*4:0),y:1000,at});}return {engine,at};}
function shot(f,index,side,angle=0,distance=80){const at=f.at+index*80;f.engine.observeSelf({id:7,generation:1,weapon:10,x:1000,y:1000,at});f.engine.sample({type:2,active:true,id:7,generation:3,entityId:index,x:1000+Math.cos(angle)*distance-Math.sin(angle)*side,y:1000+Math.sin(angle)*distance+Math.cos(angle)*side,state:(140<<8)|1,angle,at},10,1400);return at;}
test('requires independent stationary observations; rejects motion, invalid angles and duplicate projectile rows',()=>{
 const f=fixture();let at=shot(f,1,-39);assert.equal(f.engine.geometry(10,at),null);shot(f,1,-39);at=shot(f,2,-39);assert.equal(f.engine.geometry(10,at),null);at=shot(f,3,-39);assert.ok(Math.abs(f.engine.geometry(10,at).side+39)<1e-8);
 const moving=fixture(true);for(let i=1;i<=5;i++)shot(moving,i,39);assert.equal(moving.engine.geometry(10,moving.at+400),null);
 const invalid=fixture();for(let i=1;i<=5;i++)shot(invalid,i,39,null);assert.equal(invalid.engine.geometry(10,invalid.at+400),null);
});
test('robust samples ignore an isolated different ray and expire/reset instead of inventing a muzzle offset',()=>{
 const f=fixture();let at;for(let i=1;i<=6;i++)at=shot(f,i,i===4?-10:-39);const g=f.engine.geometry(10,at);assert.equal(g.side,-39);assert.equal(g.forward,0);assert.equal(g.samples,5);assert.equal(f.engine.geometry(10,at+120001),null);f.engine.reset();assert.equal(f.engine.geometry(10,at),null);
});
test('measured lateral rays reduce physical miss across directions without adding forward offset or RTT',()=>{
 const rows=[];vm.runInContext(fs.readFileSync(path.join(root,'dist/motion-compatible/prediction-factory.js'),'utf8'),context);
 for(const angleByte of [0,40,90,150,230])for(const side of [-39,24]){
  const f=fixture(),reported=angleByte*Math.PI*2/255,actual=reported+.17*Math.PI*2/255;
  let at;for(let i=1;i<=5;i++){
   at=f.at+i*80;f.engine.observeSelf({id:7,generation:1,weapon:10,x:1000,y:1000,at});
   f.engine.sample({type:2,active:true,id:7,generation:3,entityId:i,x:1000+Math.cos(actual)*80-Math.sin(actual)*side,y:1000+Math.sin(actual)*80+Math.cos(actual)*side,state:(140<<8)|1,angle:reported,at},10,1400);
  }
  const learned=f.engine.geometry(10,at);assert.ok(learned);assert.ok(Math.abs(learned.side-side)<.4);
  let now=0;const predictor=context.__createBallisticAim({predictionAutoSpeed:true,predictionLatencyMs:0,bulletSpeedCoefficient:1.4},()=>now);
  const radial={x:Math.cos(reported),y:Math.sin(reported)},transverse={x:-radial.y,y:radial.x};
  const target=t=>({x:1000+450*radial.x+120*t*transverse.x,y:1000+450*radial.y+120*t*transverse.y});
  for(let i=0;i<5;i++){now=1000+i*50;const p=target((i-4)*.05);predictor.track('self',1000,1000,true,{weapon:10});predictor.track('target',p.x,p.y,true);}
  const old=predictor.resolve('self','target',{speed:1400,range:900}),corrected=predictor.resolve('self','target',{speed:1400,range:900,forward:0,side:learned.side});
  function physicalMiss(result){const a=Math.round(result.angle)*Math.PI/180,ox=1000-Math.sin(a)*side,oy=1000+Math.cos(a)*side;let miss=Infinity;for(let t=0;t<=900/1400;t+=.0002){const p=target(t);miss=Math.min(miss,Math.hypot(p.x-ox-1400*t*Math.cos(a),p.y-oy-1400*t*Math.sin(a)));}return miss;}
  const before=physicalMiss(old),after=physicalMiss(corrected);assert.ok(before>20);assert.ok(after<6);assert.ok(after<before*.25);rows.push({angleByte,side,before,after});
 }
 fs.mkdirSync(path.join(root,'dist/motion-compatible'),{recursive:true});fs.writeFileSync(path.join(root,'dist/motion-compatible/calibration-verification.json'),JSON.stringify({status:'passed',calibration_source_sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(path.join(root,'compat-0.9/shot-calibration.js'))).digest('hex'),mode:'controlled stationary shooter, moving target, actual predictor and independent flight simulation with quantized observed/output angles; no live hit-rate claim',rows},null,2)+'\n');
});
test('native numeric adapter decodes the observed projectile angle byte without executing or changing transport',()=>{
 const scope=vm.createContext({performance:{now:()=>1000},'е͏٠':{state:1},'ρ︃︍':[{ 'ﾠࡂс':[] }],'ᴎ٣‌':0,'І̄︆':{'ⲅ̜ࡈ':{id:7}},__standaloneAimView:{at:1000,ownId:7},'ɑεߍ':200,'ⲅࡀ༠':300,'аࡈࡂ':{options:{'рނ︆':1,'ܐ̣ࠄ':1}},'ᴌсࡈ':{'а９ߎ'(){},angle:0}});
 vm.runInContext(fs.readFileSync(path.join(root,'compat-0.9/native-read.js'),'utf8'),scope);
 scope.__standaloneAimCapture(2,7,3,44,1020,1040,(140<<8)|1,0,true,64);
 const row=scope.__standaloneAimRead().observations[0];assert.ok(Math.abs(row.angle-64*Math.PI*2/255)<1e-12);assert.equal(row.x,1020);assert.equal(row.y,1040);assert.equal(scope.__standaloneAimRead().observerError,null);
});

test('pellets in the same receive burst are not independent calibration evidence',()=>{
 const f=fixture();for(let i=1;i<=8;i++){const at=f.at+20;f.engine.observeSelf({id:7,generation:1,weapon:10,x:1000,y:1000,at});f.engine.sample({type:2,active:true,id:7,generation:3,entityId:i,x:1080,y:961,state:(140<<8)|1,angle:0,at},10,1400);}
 assert.equal(f.engine.geometry(10,f.at+40),null);
});

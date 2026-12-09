const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=__dirname,delay=0.08;
const p=(x,y)=>({x,y}),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const own=t=>p(35*t,-20*t);
const cases=[
 {name:'spear straight',speed:500,range:600,target:t=>p(270+40*t,110+85*t),from:0.6,to:1.0,tolerance:0.01},
 {name:'spear reversal after 80ms',speed:500,range:600,target:t=>p(300,180*(t<=1?t:2-t)),from:1.08,to:1.4,tolerance:1},
 {name:'spear stop after 100ms',speed:500,range:600,target:t=>p(300,180*Math.min(t,1)),from:1.1,to:1.5,tolerance:1},
 {name:'spear corner after 80ms',speed:500,range:600,target:t=>p(270+120*Math.min(t,1),120*Math.max(0,t-1)),from:1.08,to:1.4,tolerance:1},
 {name:'spear established curved motion',speed:500,range:600,target:t=>p(270+80*Math.cos(1.5*t),80*Math.sin(1.5*t)),from:0.6,to:1.0,tolerance:1},
 {name:'AK47 straight',speed:1400,range:900,target:t=>p(350+70*t,120+80*t),from:0.6,to:1.0,tolerance:0.01},
 {name:'noisy straight is not an orbit',speed:500,range:600,target:t=>p(290+50*t,120+80*t),noise:i=>p(0,i%2?0.25:-0.25),from:0.6,to:1.0,tolerance:4},
];
for(const profile of JSON.parse(fs.readFileSync(path.join(root,'game/physics-contract.json'))).reviewed_projectiles){
 cases.push({name:'native weapon '+profile.weapon,speed:profile.speed,range:profile.range,target:t=>p(180+20*t,50+40*t),from:0.6,to:1.0,tolerance:0.01});
}
async function evaluate(file,strict){
 const bytes=fs.readFileSync(file),{instance}=await WebAssembly.instantiate(bytes,{}),core=instance.exports;
 const rows=[];
 for(const scene of cases){
  core.reset();const errors=[];let turns=0;
  for(let i=0;i<=Math.round(scene.to/0.02);i++){
   const at=i*0.02,self=own(at),target=scene.target(at),noise=scene.noise?.(i)||p(0,0);
   const solved=core.process_world(at*1000,7,self.x,self.y,target.x+noise.x,target.y+noise.y,scene.speed,scene.range,delay);
   if(at+1e-9<scene.from)continue;
   assert.equal(solved,1,scene.name+' is reachable');
   const flight=core.flight_seconds(),launch=p(core.launch_x(),core.launch_y()),impact=p(core.aim_x(),core.aim_y());
   assert.ok(Math.abs(distance(launch,impact)-scene.speed*flight)<1e-5,'native speed, displayed point and travel time agree');
   errors.push(distance(impact,scene.target(at+delay+flight)));
   if(core.motion_kind?.())turns++;
  }
  const maximum=Math.max(...errors),mean=errors.reduce((a,b)=>a+b)/errors.length;
  if(strict){assert.ok(maximum<scene.tolerance,scene.name+': '+maximum);if(scene.noise)assert.equal(turns,0,'straight noise does not enable curvature');}
  rows.push({name:scene.name,samples:errors.length,meanError:mean,maxError:maximum,turnSamples:turns});
 }
 if(strict){
  core.reset();for(let i=0;i<=20;i++)core.process_world(i*20,7,0,0,300,i*4,500,600,delay);
  const first=core.target_vy();for(let i=0;i<5;i++)core.process_world(400,7,0,0,300,80,500,600,delay+0.02*i);
  assert.ok(Math.abs(core.target_vy()-first)<1e-8,'same native observation can be projected later without resetting history');
  // Packet-like stairs: cadence adaptation must not interpret each flat
  // renderer interval as a genuine stop or an unbounded burst.
  core.reset();let worst=0;
  for(let i=0;i<=80;i++){
   const t=i*0.02,observed=Math.floor((t+1e-8)/0.1)*0.1;
   core.process_world(t*1000,7,0,0,270,120*observed,500,600,delay);
   if(t>=0.6)worst=Math.max(worst,distance(p(core.aim_x(),core.aim_y()),p(270,120*(t+delay+core.flight_seconds()))));
  }
  assert.ok(worst<30,'packet staircase bound: '+worst);rows.push({name:'100ms packet staircase',maxError:worst});
 }
 return{sha256:crypto.createHash('sha256').update(bytes).digest('hex'),rows};
}
(async()=>{
 const report={status:'failed',mode:'deterministic real Wasm, analytic world trajectories; not hit rates measured from the reference video'};
 try{
  if(process.env.AIM_BASELINE_WASM)report.before=await evaluate(process.env.AIM_BASELINE_WASM,false);
  report.after=await evaluate(path.join(root,'dist/standalone_visual_aim.wasm'),true);report.status='passed';
 }catch(e){report.failure=e.stack;process.exitCode=1;}
 fs.writeFileSync(path.join(root,'dist/prediction-verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
})();

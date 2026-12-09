const fs=require('node:fs'),vm=require('node:vm');
const {install}=require('../../tools/rust_fixture.cjs');
const rows=[];
for(const dir of ['/tmp/rust-fps-baseline','rust-mod']){
 const context=vm.createContext({console});install(context,dir);
 for(const kind of ['linear','circle']){
  const run=`(()=>{let now=0;const aim=__createBallisticAim({predictionAutoSpeed:true,predictionLatencyMs:0,bulletSpeedCoefficient:1.4},()=>now);
   for(let frame=0;frame<100;frame++){now+=50;for(let id=1;id<=30;id++){const p=now/1000+id;aim.track('p:'+id,${kind==='circle'?'480+90*Math.cos(p)':'480+now*.1'},${kind==='circle'?'110+90*Math.sin(p)':'110'},true,{generation:1,weapon:10});}}return aim.motion('p:2',now);})()`;
  vm.runInContext(run,context);
  const samples=[];
  for(let i=0;i<3;i++){const cpu=process.cpuUsage(),at=performance.now();const last=vm.runInContext(run,context);const used=process.cpuUsage(cpu);samples.push({cpuMs:(used.user+used.system)/1000,wallMs:performance.now()-at});if(!last)throw Error('Missing tracked motion');}
  rows.push({dir,kind,samples});
 }
}
fs.writeFileSync(__dirname+'/history-cpu.json',JSON.stringify({scope:'3000 actual Rust track operations per sample; no frame or GPU claim',rows},null,2));console.log(JSON.stringify(rows));

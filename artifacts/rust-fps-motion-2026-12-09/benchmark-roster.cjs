const fs=require('node:fs');
const {fixture,scene,player}=require('../../tests/mod-fixture.cjs');
const rows=[];
for(const dir of ['/tmp/rust-fps-baseline','rust-mod']){
 process.env.DEVAST_RUST_MOD=dir;
 for(const [players,buildings] of [[30,600],[90,2000]]){
  const f=fixture({dom:true,adaptive:true});
  try{
   f.B.synchronizedRender=true;f.B.nativePlayerLabels=true;
   scene(f,1,Array.from({length:players},(_,i)=>player(i+1,1000+i,1000)));
   scene(f,3,Array.from({length:buildings},(_,i)=>({id:i,x:10000+i,y:10000,'е̝ހ':0,'Іࡈ５':0,'αބ̞':100+i,'ᴀܛ٤':100,'ᴘ४１':2})));
   for(let id=1;id<=players;id++)f.world['ᴎ︃ᄉ'][id]={'ο̏︇':'Player '+id,'а༤̘':-1};
   f.mod.setSetting('PlayersListEnabled',true);f.mod.setSetting('ShowBuildingOwner',true);
   for(let frame=0;frame<60;frame++){f.mod.render(1000+frame*1000/60);f.dom.calls.length=0;}
   const start=process.cpuUsage(),at=performance.now();
   for(let frame=60;frame<240;frame++){f.mod.render(1000+frame*1000/60);f.dom.calls.length=0;}
   const used=process.cpuUsage(start);if(f.mod.diagnostics.errors.length)throw Error(f.mod.diagnostics.errors.join(';'));
   rows.push({dir,players,buildings,frames:180,rosterEnabled:true,cpuMsPerFrame:(used.user+used.system)/1000/180,wallMsPerFrame:(performance.now()-at)/180});
  }finally{f.mod.dispose();}
 }
}
const report={scope:'actual Rust overlay and roster with all metadata present; CPU replay only, not device/GPU FPS',rows};
fs.writeFileSync(__dirname+'/roster-cpu.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));

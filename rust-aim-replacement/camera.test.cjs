const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
process.env.DEVAST_RUST_MOD=path.join(__dirname,'profile');process.env.DEVAST_TEST_CANDIDATE=path.join(__dirname,'dist/fixture');process.env.DEVAST_RUST_NONAIM='1';
const {fixture,scene,player}=require('../tests/mod-fixture.cjs');
test('native canvas visuals survive every cleared frame and follow the current camera',()=>{
 const f=fixture({dom:true}),frames=32,report={frames,paintedFrames:0,worldScans:0,projectionErrors:0};
 try{
  f.B.synchronizedRender=true;f.B.nativePlayerLabels=true;
  f.mod.setSetting('ShowPosition',false);f.mod.setSetting('ShowPlayerHitbox',true);f.mod.setSetting('KarmaAboveHead',false);
  const self=player(1,100,100),enemy=player(2,180,120);scene(f,1,[self,enemy]);
  const borders=f.entities.border;Object.defineProperty(f.entities,'border',{get(){report.worldScans++;return borders;}});
  const ctx=f.dom.canvas.getContext('2d');let camera={x:0,y:0,scale:1};f.B.view=()=>({...camera,ctx});
  for(let i=0;i<frames;i++){
   const now=1000+i*8;f.setClock(now);camera={x:-i*2,y:-i,scale:i<16?1:1.25};f.B.graphics.options.еߎ༢=i<8?1:1.5;enemy.x=180+i*.25;
   ctx.clearRect(0,0,800,600);const start=f.dom.calls.length;f.mod.render(now);
   const arcs=f.dom.calls.slice(start).filter(c=>c.name==='arc');if(arcs.length===2)report.paintedFrames++;
   const arc=arcs[1],scale=camera.scale*f.B.graphics.options.еߎ༢;
   if(arc&&[Math.abs(arc.args[0]-(enemy.x+camera.x)*scale),Math.abs(arc.args[1]-(enemy.y+camera.y)*scale),Math.abs(arc.args[2]-38*scale)].some(v=>v>1e-8))report.projectionErrors++;
  }
  fs.writeFileSync(process.env.CAMERA_REPORT||path.join(__dirname,'dist/camera.json'),JSON.stringify(report,null,2)+'\n');
  assert.equal(report.paintedFrames,frames,'painting must not be skipped after the native game clears its canvas');
  assert.equal(report.projectionErrors,0);assert.ok(report.worldScans<=9,'world collection remains throttled');assert.deepEqual(Array.from(f.mod.diagnostics.errors),[]);
 }finally{f.mod.dispose();}
});

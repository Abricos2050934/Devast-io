const test=require('node:test'),assert=require('node:assert/strict');
const {fixture}=require('./mod-fixture.cjs');

function setup(density=1){
 const f=fixture({adaptive:true,dom:true}),canvas=f.dom.canvas,ctx=canvas.getContext('2d');
 f.B.synchronizedRender=true;
 canvas.width=1200*density;canvas.height=800*density;
 canvas.getBoundingClientRect=()=>({left:90,top:40,width:1200,height:800});
 f.B.view=()=>({x:-800,y:-800,scale:1,ctx});f.B.graphics.options['еߎ༢']=density;
 f.B.types={1:{curveWeapons:{10:{curveBulletSpeed:1.4,path:900}}}};
 f.world['ᴎ︃ᄉ'][3]={'ο̏︇':'Third','а༤̘':-1};
 for(const[key,value]of Object.entries({VideoAimEnabled:true,AimBotEnabled:true,mouseFovEnable:true,mouseFov:400,lockId:-1,autoFire:false}))f.mod.setSetting(key,value);
 for(let i=0;i<5;i++){
  f.setClock(1000+i*50);
  f.mod.trackPacket(1,1,1,1000,1000,true,0,10<<8);
  f.mod.trackPacket(1,2,1,1350,1050,true,0,0);
  f.mod.trackPacket(1,3,1,1350,1300,true,0,0);
 }
 f.point=(x,y)=>{for(const handler of f.listeners.get('mousemove'))handler({clientX:90+x-800,clientY:40+y-800});f.mod.render(1200);f.mod.aim.refresh();};
 f.point(1350,1050);assert.equal(f.mod.aim.targetPlayer?.id,2);
 return f;
}

test('video aim switches to the player under or near the cursor while the old target is still in FOV',()=>{
 for(const density of [1,2]){
  const f=setup(density);try{
   f.point(1370,1280);assert.equal(f.mod.aim.targetPlayer?.id,3,'Old in-FOV target must not override the cursor');
   assert.equal(f.mod.aim.prediction.valid,true);
   f.point(1350,1050);assert.equal(f.mod.aim.targetPlayer?.id,2);
   assert.equal(f.mod.aim.prediction.valid,true);
  }finally{f.mod.dispose();}
 }
});

test('explicit target ID has priority over cursor switching until the user releases the lock',()=>{
 const f=setup();try{
  f.mod.setSetting('lockId',2);f.point(1350,1300);assert.equal(f.mod.aim.targetPlayer?.id,2);
  f.mod.setSetting('lockId',-1);f.mod.aim.refresh();assert.equal(f.mod.aim.targetPlayer?.id,3);
 }finally{f.mod.dispose();}
});

test('cursor mode retains the only eligible nearby target and clears it outside FOV',()=>{
 const f=setup();try{
  f.mod.trackPacket(1,3,1,0,0,false);f.point(1380,1080);assert.equal(f.mod.aim.targetPlayer?.id,2);
  f.point(5000,5000);assert.equal(f.mod.aim.targetPlayer,null);assert.equal(f.mod.aim.prediction.valid,false);
  assert.ok(f.mod.targets.lines.every(line=>[line.x1,line.y1,line.x2,line.y2].every(v=>v===-1)));
 }finally{f.mod.dispose();}
});

const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,scene}=require('./mod-fixture.cjs');

test('hover owner label stays on the pointed block across pixel density, camera, zoom and canvas offsets',()=>{
 for(const density of [.5,1,2])for(const zoom of [.5,1,1.7]){
  const f=fixture({dom:true});try{
   f.B.synchronizedRender=true;
   const canvas=f.dom.canvas,ctx=canvas.getContext('2d');
   const rect={left:137,top:63,width:1200,height:800};
   canvas.width=rect.width*density;canvas.height=rect.height*density;canvas.getBoundingClientRect=()=>rect;
   const camera={x:-700,y:-300,scale:zoom,ctx};f.B.view=()=>camera;
   f.B.graphics.options['еߎ༢']=density;
   f.B.items[27]={detail:{name:'Wall'},width:[100],height:[100]};
   f.world['ᴎ︃ᄉ'][2]={'ο̏︇':'Builder'};
   const block={id:1,x:1050,y:650,'αބ̞':10,'ᴀܛ٤':6,'ᴘ४１':2,'Іࡈ５':27<<7,'е̝ހ':0};
   scene(f,21,[block]);
   const pixelX=(camera.x+block.x)*zoom*density,pixelY=(camera.y+block.y)*zoom*density;
   const point={clientX:rect.left+pixelX/canvas.width*rect.width,clientY:rect.top+pixelY/canvas.height*rect.height};
   for(const handler of f.listeners.get('mousemove'))handler(point);
   ctx.setTransform(2,0,0,2,17,23);ctx.globalAlpha=.37;
   f.mod.render(1000);
   const labels=f.dom.calls.filter(c=>c.name==='fillText'&&String(c.args[0]).startsWith('Wall:'));
   assert.equal(labels.length,1,'Missing pointed block at density '+density+', zoom '+zoom);
   assert.equal(labels[0].args[0],'Wall: Builder #2');
   assert.ok(Math.abs(labels[0].args[1]-pixelX)<1e-8);
   assert.ok(Math.abs(labels[0].args[2]-(pixelY-35))<1e-8);
   assert.deepEqual(ctx.getTransform(),[2,0,0,2,17,23]);assert.equal(ctx.globalAlpha,.37);
   assert.equal(f.packets.length,0);
  }finally{f.mod.dispose();}
 }
});

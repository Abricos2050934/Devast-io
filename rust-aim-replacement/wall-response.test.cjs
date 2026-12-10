const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {predictionParts}=require('../standalone-aim/combine-motion.cjs');
function load(file){const p=predictionParts(fs.readFileSync(path.join(__dirname,file),'utf8')),ctx=vm.createContext({});vm.runInContext('globalThis.factory='+p.factory,ctx);return {factory:ctx.factory,settings:p.settings};}
const old=load('aim-0.9.8-pre-wall.js'),next=load('aim-0.9.8.js');
const results=[];
for(const model of [old,next])for(const kind of ['straight','circle','strafe']){
 let now=1000;const aim=model.factory({...model.settings},()=>now);
 let x=0,y=0;
 function put(at,tx,ty){now=at;aim.track('self',500,1000,true,{weapon:10});aim.track('target',tx,ty,true,{generation:1,state:2});}
 for(let i=0;i<24;i++){
  const t=i*.05;x=kind==='straight'?1300+i*10:kind==='circle'?1400+100*Math.cos(t*2):1400+70*Math.sin(t*7);
  y=kind==='circle'?1100+100*Math.sin(t*2):1100;put(1000+i*50,x,y);
 }
 const moving=aim.resolve('self','target',{weapon:10,speed:1400,range:3000});assert.ok(moving.valid);
 put(now+50,x,y);const stop=aim.resolve('self','target',{weapon:10,speed:1400,range:3000});assert.ok(stop.valid);
 const error=Math.hypot(stop.x-x,stop.y-y);
 put(now+50,x+.2,y-.2);const noisy=aim.resolve('self','target',{weapon:10,speed:1400,range:3000});const noiseError=Math.hypot(noisy.x-(x+.2),noisy.y-(y-.2));
 if(model===next){assert.ok(error<1e-8,kind+' must stop leading on first unchanged server position');
  assert.ok(Math.hypot(noisy.x-(x+.2),noisy.y-(y-.2))<5,'stationary collision noise');
  put(now+50,x+.2,y+12);const resumed=aim.resolve('self','target',{weapon:10,speed:1400,range:3000});assert.ok(resumed.y>y+12&&Math.abs(resumed.x-(x+.2))<1e-8,'immediate fresh direction after wall');
 }
 results.push({model:model===next?'fixed':'previous',kind,errorAfterFirstStoppedPacket:error,errorAfterCollisionNoise:noiseError});
}
// Diagonal movement meets a vertical wall and continues sliding along it.
{let now=1000;const aim=next.factory({...next.settings},()=>now);for(let i=0;i<16;i++){now=1000+i*50;aim.track('self',500,1000,true,{weapon:10});aim.track('target',1400+i*10,1000+i*10,true);}
 now+=50;aim.track('self',500,1000,true,{weapon:10});aim.track('target',1550,1160,true);const r=aim.resolve('self','target',{weapon:10,speed:1400,range:3000});assert.ok(r.valid);assert.ok(Math.abs(r.x-1550)<1e-8&&r.y>1160,'slide follows moving axis only');}
fs.writeFileSync(path.join(__dirname,'dist/wall-response.json'),JSON.stringify({status:'passed',results,slide:true,restart:true},null,2));console.log(JSON.stringify(results));

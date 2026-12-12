const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test');
const source=fs.readFileSync(__dirname+'/aim-responsive-tuned.js','utf8');
const move=source.slice(source.indexOf('  function move('),source.indexOf('  function editable('));
function fixture(offset){const ctx=vm.createContext({});vm.runInContext(`globalThis.calls=[];globalThis.__standaloneAimSyncAngle=(x,y)=>{calls.push({x,y});return Math.atan2(y,x)+(${offset});};${move};globalThis.move=move;`,ctx);return ctx;}
test('native applied direction is corrected to the fixed predicted angle across quadrants',()=>{
 for(const angle of [-Math.PI,-2,-1,-.01,0,.01,1,2,Math.PI])for(const offset of [-.025,.025])for(const distance of [25,150,900]){
  const f=fixture(offset);const applied=f.move(0,0,{x:Math.cos(angle)*distance,y:Math.sin(angle)*distance},angle);
  assert.ok(Math.abs(Math.atan2(Math.sin(applied-angle),Math.cos(applied-angle)))<1e-8);assert.equal(f.calls.length,2);
  assert.ok(Math.abs(Math.hypot(f.calls[1].x,f.calls[1].y)-distance)<1e-8);
 }
});
test('matching native input needs one calculation and keeps original direction',()=>{const f=fixture(0),angle=.6;const x=200*Math.cos(angle),y=200*Math.sin(angle);f.move(0,0,{x,y},angle);assert.equal(f.calls.length,1);assert.equal(f.calls[0].x,x);assert.equal(f.calls[0].y,y);});
test('manual pointer restore does not inherit correction from previous aim',()=>{const f=fixture(.025);f.move(0,0,{x:100,y:20},.2);f.calls.length=0;f.move(100,50);assert.equal(f.calls.length,1);assert.equal(f.calls[0].x,undefined);});

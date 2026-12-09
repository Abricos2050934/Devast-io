const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const root=__dirname,bytes=fs.readFileSync(path.join(root,'prediction-core.js')),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),golden=JSON.parse(fs.readFileSync(path.join(root,'tests/rust-golden.json')));
assert.equal(sha(bytes),golden.prediction_core_sha256,'Rebuild the Rust reference before accepting a new prediction source');
const context=vm.createContext({});vm.runInContext(bytes.toString(),context);const models=new Set();let worst=0;
for(const scene of golden.cases){
 let now=0;const engine=context.__createBallisticAim({...scene.settings},()=>now);
 for(const event of scene.events){now=event.at;engine.track(event.id,event.x,event.y,true,event.meta);}
 now=scene.at;const actual=engine.resolve('self','target',scene.profile),expected=scene.expected;
 assert.equal(actual.valid,expected.valid,scene.name);assert.equal(actual.status,expected.status,scene.name);assert.equal(actual.motionModel,expected.motionModel,scene.name);
 if(actual.valid){models.add(actual.motionModel);for(const field of ['x','y','ox','oy','angle','flight','speed']){const error=Math.abs(actual[field]-expected[field]);worst=Math.max(worst,error);assert.ok(error<1e-7,scene.name+' '+field+': '+error);}}
}
for(const kind of ['linear','circle','strafe','drifting-strafe'])assert.ok(models.has(kind),kind);
const report={status:'passed',mode:'Portable replay against actual Rust/WebAssembly golden outputs',cases:golden.cases.length,models:[...models],maximum_numeric_error:worst,prediction_core_sha256:sha(bytes),settings_sha256:sha(fs.readFileSync(path.join(root,'prediction-settings.json'))),reference_wasm_sha256:golden.reference_wasm_sha256};fs.mkdirSync(path.join(root,'dist'),{recursive:true});fs.writeFileSync(path.join(root,'dist/prediction-verification.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));

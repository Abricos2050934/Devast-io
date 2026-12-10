const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {checksum}=require('../tools/motion_auto_loader.cjs');
const dir=path.join(__dirname,'dist'),read=name=>fs.readFileSync(path.join(dir,name),'utf8');
test('base client keeps normal animations and optional companion never overrides game JS',()=>{
 const client=read('base-client.js'),manifest=JSON.parse(read('motion.json')),config=JSON.parse(read('Devast-io-Animations-Optional.json'));
 assert.equal(client.includes('__standaloneMotionInfo'),false);assert.equal(client.includes('rememberMotionMapBuilding'),false);assert.equal(client.includes('drawMotionLandmine'),false);
 assert.equal(client.length,manifest.source_length);assert.equal(checksum(client),manifest.source_checksum);
 for(const p of manifest.patches){assert.equal(client.split(p.before).length,2,'Each optional edit starts from normal animation code');}
 assert.equal(config.data.length,1);assert.equal(config.data[0].rules.length,1);assert.equal(config.data[0].rules[0].type,'fileInject');assert.equal(config.data[0].rules[0].injectLocation,'head');
 assert.ok(!config.data[0].rules.some(r=>r.match?.includes('/js/')));
});
test('separate animation module patches exact client, retains aim/zoom, and skips unknown releases',()=>{
 const context=vm.createContext({console:{warn(){}}});vm.runInContext(read('optional-motion.js'),context);assert.equal(context.__standaloneMotionInfo,undefined);
 const source=read('base-client.js'),patch=context.__devastOptionalClientPatch;
 assert.equal(patch.apply(source+' '),source+' ');assert.equal(context.__devastOptionalMotionStatus.state,'incompatible');
 const output=patch.apply(source);assert.notEqual(output,source);assert.equal(checksum(output),JSON.parse(read('motion.json')).output_checksum);new vm.Script(output);
 assert.equal(context.__devastOptionalMotionStatus.state,'applied');assert.equal(context.__standaloneMotionInfo.patches,36);
 const aim=fs.readFileSync(path.join(__dirname,'aim-0.9.8.js'),'utf8');assert.ok(source.includes(aim));assert.ok(output.includes(aim));
 assert.ok(output.includes('ܐ๒̝=(__responsiveMod?__responsiveMod.zoomOffset(0):('));
});

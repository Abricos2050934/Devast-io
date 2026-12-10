const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {unpack,boundary,predictionParts}=require('./combine-motion.cjs'),{sha}=require('./pack-override.cjs');
const root=__dirname,dir=path.join(root,'dist/motion-compatible');
const config=JSON.parse(fs.readFileSync(path.join(dir,'Devast-io-Aim-0.9-Motion-Compatible.json'))),client=fs.readFileSync(path.join(dir,'client.js'),'utf8'),report=JSON.parse(fs.readFileSync(path.join(dir,'build.json')));
const originalConfig=JSON.parse(fs.readFileSync(process.env.AIM_ORIGINAL_CONFIG||'/workspace/exports/Devast-io-Aim-Rust-Prediction-0.9.json'));
const original=unpack(originalConfig);
function dispatcher(groups){
 const scope=vm.createContext({bgapp:{ruleDomains:Object.fromEntries(groups.map((g,i)=>['g'+i,g])),util:{logOnTab(){}}},browser:{webRequest:{}},btoa:s=>Buffer.from(s,'binary').toString('base64'),unescape,encodeURIComponent});
 for(const name of ['match.js','extractMime.js','requestHandling.js'])vm.runInContext(fs.readFileSync(path.join(root,'vendor/resource-override',name),'utf8'),scope);
 return scope;
}
const other={on:true,matchUrl:'https://devast.io/*',rules:[
 {on:true,type:'fileOverride',match:'**://devast.io/textures/skin.png',file:'/* mime: image/svg+xml */\n<svg xmlns="http://www.w3.org/2000/svg"/>'},
 {on:true,type:'fileOverride',match:'**://devast.io/css/theme.css',file:'body{--custom-skin:1}'},
 {on:true,type:'fileOverride',match:'**://devast.io/js/skin-helper.js',file:'globalThis.customSkin=true;'},
 {on:true,type:'normalOverride',match:'**://devast.io/textures/skin-redirect.png',replace:'https://example.com/custom-skin.png'}]};
function redirected(scope,url){const result=scope.bgapp.handleRequest(url,'https://devast.io/',1,'fixture');return result?.redirectUrl;}
function textOf(data){return Buffer.from(data.slice(data.indexOf(',')+1),'base64').toString();}
test('motion composition preserves the 0.9 prediction factory/settings and all numeric/input/camera adapters',()=>{
 assert.deepEqual(predictionParts(client.split(boundary)[1]),predictionParts(original.payload));assert.equal(report.prediction_factory_preserved_byte_identical,true);
 assert.equal(report.motion_reversible,true);assert.equal(report.motion_patches,require('../resource-override/motion-patches.json').patches.length);
 for(const name of ['native-read.js','native-input-hook.js','native-camera-hook.js']){const file=name==='native-input-hook.js'?path.join(root,name):path.join(root,'compat-0.9',name);assert.ok(client.includes(fs.readFileSync(file,'utf8').trim()),name);}
 assert.deepEqual(report.native_enhancements,['native-read.js','native-camera-hook.js','decoded-angle-byte']);
 assert.equal(client.split('function resetMotionMapBuildings(').length,2);
 assert.ok(client.includes('globalThis.__standaloneMotionInfo=Object.freeze('));
 assert.ok(!config.data[0].rules[0].file.includes('document.write'));
});
test('actual Resource Override dispatcher keeps texture, CSS, helper JS and URL redirects in both group orders',()=>{
 for(const groups of [[config.data[0],other],[other,config.data[0]]]){
  const scope=dispatcher(groups);
  assert.ok(textOf(redirected(scope,'https://devast.io/textures/skin.png')).includes('<svg'));
  assert.equal(textOf(redirected(scope,'https://devast.io/css/theme.css')),other.rules[1].file);
  assert.equal(textOf(redirected(scope,'https://devast.io/js/skin-helper.js')),other.rules[2].file);
  assert.equal(redirected(scope,'https://devast.io/textures/skin-redirect.png'),'https://example.com/custom-skin.png');
  for(const rule of config.data[0].rules){const url=rule.match.replace('**:','https:');assert.equal(textOf(redirected(scope,url)),rule.file);}
 }
});
test('owned exact URLs do not capture source queries, unrelated assets or a newer game script',()=>{
 const scope=dispatcher(config.data);
 const main=config.data[0].rules[0].match.replace('**:','https:');
 for(const url of [main+'?devast-motion-source=1',main+'.backup','https://devast.io/js/new-game-script.js','https://devast.io/audio/shot.mp3','https://devast.io/img/skins.png','https://devast.io/css/main.css'])assert.equal(redirected(scope,url),undefined,url);
 for(const rule of config.data[0].rules.slice(1)){
  const url=rule.match.replace('**:','https:');assert.equal(scope.match('**://devast.io/js/*.js',url).matched,false);
  assert.equal(redirected(scope,url+'?other-resource=1'),undefined);
 }
});
test('exact script rules also work before RO has updated the new tab URL',()=>{
 const scope=dispatcher(config.data),main=config.data[0].rules[0];
 const scoped=dispatcher([{...config.data[0],matchUrl:'https://devast.io/*'}]);
 assert.equal(scoped.bgapp.handleRequest(main.match.replace('**:','https:'),'about:blank',1,'cold-tab'),undefined);
 assert.equal(config.data[0].matchUrl,'*');
 for(const tab of ['about:blank','chrome://newtab/','https://devast.io/']){
  const result=scope.bgapp.handleRequest(main.match.replace('**:','https:'),tab,1,'first-script');
  assert.equal(textOf(result.redirectUrl),main.file);
  assert.equal(scope.bgapp.handleRequest('https://example.com/js/game.js',tab,1,'unrelated'),undefined);
 }
 assert.ok(config.data[0].rules.every(r=>r.type==='fileOverride'),'no global fileInject rules');
});
test('adding a skin pack keeps its file injections scoped to the game origin',()=>{
 const {combine}=require('./combine-skin-pack.cjs');
 const helper={type:'fileInject',fileType:'css',fileName:'skin.css',fileId:'f1',file:'canvas{background:#000!important}',injectLocation:'head',on:true};
 const result=combine(config,{v:1,data:[{matchUrl:'https://devast.io/*',on:true,rules:[helper]}]},[0]);
 assert.equal(result.data[0].matchUrl,'https://devast.io/*');assert.equal(result.data[0].rules.at(-1).file,helper.file);
 const scope=dispatcher(result.data);assert.equal(scope.bgapp.handleRequest(config.data[0].rules[0].match.replace('**:','https:'),'https://example.com/',1,'external-tab'),undefined);
});
test('isolated loader can start after parsing, keeps existing DOM and runs the same client once',()=>{
 let context,code,loads=0,writes=0;const kept={texture:true,customStyle:true},children=[];
 const byPath=new Map(config.data[0].rules.slice(1).map(r=>[r.match.replace('**://devast.io',''),r.file]));
 const scope={document:{createElement:()=>({remove(){}}),write(){writes++;throw Error('Document must not be rewritten');},head:{appendChild(script){children.push(script);loads++;vm.runInContext(byPath.get(script.src),context);script.onload();}}},console,atob:s=>Buffer.from(s,'base64').toString('binary'),eval:s=>code=s,kept};
 context=vm.createContext(scope);vm.runInContext(config.data[0].rules[0].file,context);
 assert.equal(code,client+'\n//# sourceURL='+require('./game/source.json').script_url);assert.equal(writes,0);assert.equal(context.kept,kept);assert.equal(context.__standaloneAimLoadState.state,'loaded');
 const first=loads;vm.runInContext(config.data[0].rules[0].file,context);assert.equal(loads,first);assert.equal(first,config.data[0].rules.length-1);
});

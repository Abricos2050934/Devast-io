const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {clean,nodes}=require('./clean-host.cjs'),{transpile}=require('../tools/rust_transpile.cjs'),parser=require('../tools/parser.cjs');
const {sha,packClient}=require('../standalone-aim/pack-override.cjs');
const root=path.resolve(__dirname,'..'),dist=path.join(__dirname,'dist'),profile=path.join(__dirname,'profile'),base=path.join(__dirname,'native-base');
const read=p=>fs.readFileSync(p,'utf8'),parse=s=>parser.parse(s,{ecmaVersion:'latest'});
function run(bin,args){const r=spawnSync(bin,args,{stdio:'inherit',env:process.env});if(r.error)throw r.error;assert.equal(r.status,0,bin);}
function prepare(){
 fs.mkdirSync(dist,{recursive:true});const cleaned=clean();fs.writeFileSync(path.join(dist,'host.js'),cleaned.source);
 let boot=read(path.join(root,'mod/bootstrap.js'));boot=boot.replace(/^  aimSend:.*\n/m,'');assert.ok(!boot.includes('aimSend'));
 const result=transpile([{name:'non-aim-host.js',source:cleaned.source},{name:'empty.js',source:''},{name:'bootstrap.js',source:boot}]);
 let rust=result.rust;
 function replace(name,body){const f=result.manifest.functions.filter(f=>f.program===0&&f.name===name);assert.equal(f.length,1,name);const start=rust.indexOf('fn f_'+f[0].id+'('),end=rust.indexOf('\n// @program',start);assert.ok(start>0&&end>start);rust=rust.slice(0,start)+`fn f_${f[0].id}(parent:V,receiver:V,args:V,callee:V)->Result<V,V>{${body}}`+rust.slice(end);}
 replace('collect','bridge_frame_collect(&parent)');
 replace('render',`let outcome=frame::render(&parent,&args);if let Err(Flow::Throw(error))=outcome {let result=op("call1",&[get(&parent,"report").map_err(|e|match e{Flow::Throw(v)|Flow::Return(v)=>v,_=>js_sys::Error::new("Render failure").into()})?,u(),error]);return finish(result);}finish(outcome)`);
 const roster=result.manifest.functions.filter(f=>f.name==='syncPlayerList');assert.equal(roster.length,1);
 const id=roster[0].id,signature='fn f_'+id+'(';
 rust=rust.replace(signature,`fn f_${id}(parent:V,receiver:V,args:V,callee:V)->Result<V,V>{let snapshot=bridge_roster_snapshot(&parent,&s("ᅠᏧ‍"),&s("ᴎ︃ᄉ"),&s("ﾠࡅ‍"),&s("ο̏︇"),&s("а༤̘"),&s("ᴌ̗ⲟ"),&s("ոᚄރ"))?;if snapshot.is_undefined(){return Ok(u());}let result=f_${id}_uncached(parent.clone(),receiver,args,callee)?;if !snapshot.is_null(){bridge_roster_commit(&parent,&snapshot)?;}Ok(result)}\nfn f_${id}_uncached(`);
 const start=rust.indexOf('let _=op("init", &[env.clone(),s("drawRecords"),');assert.ok(start>0,'Draw records initializer');
 const valueStart=start+'let _=op("init", &[env.clone(),s("drawRecords"),'.length;let end=valueStart,depth=0,quote=false,escape=false;
 for(;end<rust.length;end++){const c=rust[end];if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c==='"')quote=false;continue;}if(c==='"'){quote=true;continue;}if(!depth&&rust.startsWith('])?;',end))break;if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth--;}
 assert.ok(end<rust.length&&end-valueStart<3000,'Bounded draw initializer');rust=rust.slice(0,valueStart)+'bridge_frame_draw_records(&env,&s("αބ̞"),&s("ᴀܛ٤"))?'+rust.slice(end);
 const symbols=JSON.parse(read(path.join(base,'bindings.json'))).symbols;
 // Native names are compiled into this separate profile; original sources stay intact.
 for(const [canonical,native]of Object.entries(symbols))rust=rust.split(JSON.stringify(canonical)).join(JSON.stringify(native));
 fs.writeFileSync(path.join(profile,'src/generated.rs'),rust);fs.writeFileSync(path.join(profile,'function-manifest.json'),JSON.stringify(result.manifest,null,2)+'\n');
 fs.writeFileSync(path.join(dist,'cleaning.json'),JSON.stringify({...cleaned,source:undefined},null,2)+'\n');
 return {cleaned,manifest:result.manifest,symbols};
}
function nativeHooks(native){
 const tree=parse(native),all=nodes(tree),edits=[],one=(list,label)=>{assert.equal(list.length,1,label);return list[0];};
 const camera=one(all.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name==='ρᚃ︋'),'camera');
 const ret=one(nodes(camera.body).filter(n=>n.type==='ReturnStatement'),'camera return');
 const input=one(all.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name==='а９ߎ'),'native input');
 const startup=one(all.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name==='ᴉ๘ܗ'),'native UI startup');
 // A cached script can run while an editor container exists but its children
 // are still being parsed. Initialize native UI after the full DOM is ready.
 edits.push({original_offset:startup.body.start+1,text:"if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',ᴉ๘ܗ,{once:true});return;}\n"});
 // Keep the requested fixed manual zoom independent of the optional motion pack.
 const zoom=one(all.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name==='ⲣރࡆ'),'zoom');
 const assignment=one(nodes(zoom).filter(n=>n.type==='AssignmentExpression'&&n.left.name==='ܐ๒̝'),'zoom assignment');
 assert.equal(assignment.right.type,'CallExpression');
 const target=assignment.right.arguments[1];assert.ok(native.slice(target.start,target.end).includes('__responsiveMod.zoomOffset'));
 edits.push({original_offset:assignment.start,end:assignment.end,text:native.slice(assignment.left.start,assignment.left.end)+'=(__responsiveMod?__responsiveMod.zoomOffset(0):('+native.slice(target.start,target.end)+'))'});
 const file=name=>read(path.join(root,'standalone-aim',name));
 edits.push({original_offset:input.body.start+1,text:'\n'+file('native-input-hook.js')+'\n'});
 edits.push({original_offset:ret.start,text:'\n'+file('compat-0.9/native-camera-hook.js')+'\n'});
 edits.push({original_offset:tree.body[0].expression.callee.body.end-1,text:'\n/* Standalone numeric physics snapshot */\n'+file('compat-0.9/native-read.js')+'\n'});
 const observations=require('../standalone-aim/native-observations.cjs').patches(tree,native);
 const update=one(all.filter(n=>n.type==='CallExpression'&&n.callee.name==='ѕᄁᄇ'&&n.arguments.length===13&&n.arguments[1].name==='ոι５'&&n.arguments[2].name==='ᅟс̜'),'decoded position');
 const angle=native.slice(update.arguments[10].start,update.arguments[10].end);
 for(const p of observations){if(p.id==='packet-observation-tap'){assert.ok(p.text.endsWith(',true))'));p.text=p.text.slice(0,-7)+',true,'+angle+'))';}edits.push(p);}
 for(const e of edits.sort((a,b)=>b.original_offset-a.original_offset))native=native.slice(0,e.original_offset)+e.text+native.slice(e.end??e.original_offset);
 parse(native);return native;
}
function build({skipCompile=false}={}){
 const prepared=prepare(),snapshot=JSON.parse(read(path.join(base,'snapshot.json'))),patches=JSON.parse(read(path.join(base,'profile.json')));
 // This modified host requires all three reviewed signature operations.
 // 438578e8 removed them while retaining the host; local browser scenes still
 // passed, but the shipped client ended its session immediately after entry.
 assert.deepEqual(patches.operations.filter(op=>op.id.startsWith('native-integrity-signature-')).map(op=>op.id).sort(),
  ['native-integrity-signature-0','native-integrity-signature-1','native-integrity-signature-2'],
  'Incomplete reviewed signature compatibility; refusing to package a broken entry client');
 const native=zlib.gunzipSync(fs.readFileSync(path.join(base,'native.js.gz'))).toString();assert.equal(sha(native),snapshot.native_sha256);
 if(!skipCompile){run(process.env.CARGO||'cargo',['build','--manifest-path',path.join(profile,'Cargo.toml'),'--target','wasm32-unknown-unknown','--release','--locked','--offline']);run(process.env.WASM_BINDGEN||'wasm-bindgen',[path.join(profile,'target/wasm32-unknown-unknown/release/devast_owned_mod.wasm'),'--target','no-modules','--out-dir',path.join(profile,'pkg'),'--out-name','mod']);}
 const wasm=fs.readFileSync(path.join(profile,'pkg/mod_bg.wasm')),glue=read(path.join(profile,'pkg/mod.js')).replace('document.currentScript !== null','document.currentScript != null');
 const symbols=prepared.symbols,names=[...new Set([...Object.values(symbols),'__devastClientBuild','__devastIntegrityCompatibility'])];
 let bridge=read(path.join(profile,'bridge.js')).replaceAll('__RUST_ENTITY_GROUPS__',symbols['ᴎ̂２']).replaceAll('__RUST_BORDER_INDICES__',symbols['ⲣᴑᴏ']).replaceAll('__RUST_ENTITY_STATE__',symbols['е̝ހ']);
 const runtime=bridge+'\n'+glue+'\nconst __rustBytes=Uint8Array.from(atob('+JSON.stringify(wasm.toString('base64'))+'),c=>c.charCodeAt(0));wasm_bindgen.initSync({module:new WebAssembly.Module(__rustBytes)});__devastRustOps.attach(wasm_bindgen);\n'+
  'const __rustNativeBindings={'+names.map(name=>'get '+JSON.stringify(name)+'(){return '+name+';}').join(',')+'};\n'+
  'const __rustGlobals=new Proxy(globalThis,{has:(t,k)=>Object.hasOwn(__rustNativeBindings,k)||Reflect.has(t,k),get:(t,k)=>Object.hasOwn(__rustNativeBindings,k)?__rustNativeBindings[k]:Reflect.get(t,k,t),set:(t,k,v)=>Reflect.set(t,k,v,t)});\n'+
  'const __rustRoot=__devastRustOps.op("root",[__rustGlobals]);wasm_bindgen.run_program(0,__rustRoot);wasm_bindgen.run_program(1,__rustRoot);\n'+
  'function __installDevastMod(...args){return Reflect.apply(__devastRustOps.read(__rustRoot,"__installDevastMod"),undefined,args);}\nvar __responsiveView,__responsiveMod;\n'+
  '__devastRustOps.alias(__rustRoot,"__responsiveView",()=>__responsiveView,v=>{__responsiveView=v;});__devastRustOps.alias(__rustRoot,"__responsiveMod",()=>__responsiveMod,v=>{__responsiveMod=v;});wasm_bindgen.run_program(2,__rustRoot);\n'+
  'window.__devastRustInfo=Object.freeze({backend:"Rust/WebAssembly",profile:"non-aim-host",functions:'+prepared.manifest.functions.length+',wasmSha256:'+JSON.stringify(sha(wasm))+'});\n';
 // The display-name utility is independent of targeting, prediction and input.
 const display='function __modDisplayName(value,id){return typeof value==="string"?value+"#"+id:value;}\n';
 const assembled=require('../tools/build_client.cjs').assemble(Buffer.from(native),patches,symbols,'',runtime,read(path.join(root,'vendor/dat.gui.recovered.js')),display);
 const hooked=nativeHooks(assembled);
 const payload=read(path.join(__dirname,'aim-0.9.8.js'));
 assert.equal(sha(payload),'23edbf91312d704ea534fd65a5dccdd83471ea3f8d7e378531edccbe4270b375','Pinned 0.9.8 aim payload required');
 const prior=require('../standalone-aim/combine-motion.cjs').predictionParts(read(path.join(__dirname,'aim-0.9.5.js')));
 const current=require('../standalone-aim/combine-motion.cjs').predictionParts(payload);
 assert.equal(current.settings.bulletSpeedCoefficient,1,'Neutral default bullet multiplier');assert.equal(current.settings.distanceCoefficient,1,'Neutral default prediction multiplier');assert.equal(current.settings.predictionLatencyMs,0,'No invented delay');
 assert.notEqual(current.factory,prior.factory,'0.9.7 must include its updated velocity estimator');
 const integration='\n;(()=>{const host=window.__devastMod,api=globalThis.__standaloneVisualAim;if(host&&api){let key=host.settings.StandaloneAimKey;api.setKey(key);Object.defineProperty(host.settings,"StandaloneAimKey",{enumerable:true,configurable:true,get:()=>key,set(value){api.setKey(value);key=value;}});const mount=()=>api.attachMenu(host.menu);if(host.menu)mount();else window.addEventListener("DOMContentLoaded",mount,{once:true});const dispose=host.dispose.bind(host);host.dispose=()=>{globalThis.__standaloneVisualAim?.dispose();dispose();};}globalThis.__rustStandaloneAimBundle=Object.freeze({version:"0.9.8",host});})();\n';
 const baseClient=require('./spider.cjs').install(hooked+require('../standalone-aim/combine-motion.cjs').boundary+payload+integration)+require('./menu-theme.cjs').payload();
 const motion=require('./motion.cjs').buildMotion(baseClient,undefined,{skipZoom:true});
 const client=require('./clan-glow.cjs').install(motion.output+'\n;globalThis.__standaloneMotionInfo=Object.freeze({version:"galaxy-spiner-wall-animations-disabled",patches:36});\n');
 fs.writeFileSync(path.join(dist,'base-client.js'),baseClient);
 parse(client);const packed=packClient(Buffer.from(client),new URL(snapshot.source.script_url),1010,{isolated:true,clientPatch:true});packed.override.data[0].matchUrl='*';
 fs.writeFileSync(path.join(dist,'host-runtime.js'),runtime);fs.writeFileSync(path.join(dist,'client.js'),client);fs.writeFileSync(path.join(dist,'Devast-io-Rust-New-Aim-0.9.8.json'),JSON.stringify(packed.override,null,2)+'\n');
 const optional=require('./optional-motion.cjs').build(baseClient,dist);
 fs.writeFileSync(path.join(dist,'motion.json'),JSON.stringify(optional.manifest,null,2)+'\n');
 const report={version:'rust-host-aim-0.9.8',status:'built-not-verified',client_sha256:sha(client),wasm_sha256:sha(wasm),aim_payload_sha256:sha(payload),source_snapshot:snapshot.source,removed_native_hooks:snapshot.removed_native_hooks,removed_settings:prepared.cleaned.removedSettings,rust_functions:prepared.manifest.functions.length,script_rules:packed.rules.length,motion_patches:36,clan_glow:true,optional_motion_patches:optional.manifest.patches.length,bytes:Buffer.byteLength(client)};
 fs.writeFileSync(path.join(dist,'build.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));return report;
}
module.exports={prepare,build,nativeHooks};
if(require.main===module)build({skipCompile:process.argv.includes('--skip-compile')});

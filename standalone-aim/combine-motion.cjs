// Build-time composition: retain 0.9 prediction and native hooks; update its UI.
// This tool never executes game/loader code while reading an existing package.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),vm=require('node:vm');
const parser=require('./parser.cjs'),{packClient,sha}=require('./pack-override.cjs');
const {applyPatches}=require('../tools/motion_auto_loader.cjs');
const profile=require('../resource-override/motion-patches.json');
const boundary='\n;/* Standalone Visual Aim: embedded after the original game */\n';
function unpack(config){
 assert.equal(config.v,1);assert.equal(config.data.length,1);
 const rules=config.data[0].rules;assert.ok(rules.length>1&&rules.length<20);
 assert.ok(rules[0].file.includes('__standaloneAimPacked'));
 const chunks=rules.slice(1).map(rule=>{
  const match=rule.file.match(/^globalThis\.__standaloneAimPacked\.chunks\.push\(("[A-Za-z0-9+/=]+")\);/);
  assert.ok(match,'Expected the original bounded embedded package');return JSON.parse(match[1]);
 });
 const client=zlib.gunzipSync(Buffer.from(chunks.join(''),'base64'),{maxOutputLength:16*1024*1024}).toString();
 const key=sha(client).slice(0,16);
 for(let i=1;i<rules.length;i++)assert.equal(rules[i].match,'**://devast.io/js/standalone-aim-'+key+'.part'+(i-1)+'.js*');
 assert.equal(client.split(boundary).length,2);
 const [native,payload]=client.split(boundary);assert.ok(native.includes('/* Standalone numeric physics snapshot */'));
 return {client,native,payload};
}
function motionPatches(native){
 assert.ok(!native.includes('function resetMotionMapBuildings('),'Motion is already composed');
 const needsAst=profile.patches.some(p=>native.indexOf(p.before)<0),nodes=[];
 if(needsAst){
  function scan(n){if(!n?.type)return;nodes.push(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);}
  scan(parser.parse(native,{ecmaVersion:'latest'}));
 }
 const unique=(list,label)=>{assert.equal(list.length,1,'Unique standalone motion anchor required: '+label);return list[0];};
 const edits=[],review=[];
 for(let i=0;i<profile.patches.length;i++){
  const p=profile.patches[i],start=native.indexOf(p.before);
  if(start>=0){edits.push({...p});review.push({patch:i,mode:'exact'});continue;}
  let node,after;
  if(i===33){
   node=unique(nodes.filter(n=>n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&n.left.object.type==='MemberExpression'&&n.left.object.object.name==='І̄︆'&&n.left.object.property.name==='ⲅ̜ࡈ'&&n.right.type==='MemberExpression'&&n.right.object.name==='оᄆ٤'),'handshake');
   after='('+native.slice(node.start,node.end)+',resetMotionMapBuildings(І̄︆.ⲅ̜ࡈ[ㅤ๐︅]))';
  }else if(i===34){
   node=unique(nodes.filter(n=>n.type==='CallExpression'&&n.arguments.length===5&&n.arguments[0].name==='ոι５'&&n.arguments[1].name==='ᴉ︄ߊ'&&n.arguments[2].name==='ᅟс̜'),'removal');
   after='(о༨̇===οᚇᚃ&&forgetDestroyedMotionMapBuilding(ոι５,ᴉ︄ߊ,ᅟс̜,ⲟߋܜ),'+native.slice(node.start,node.end)+')';
  }else if(i===35){
   const decoder=unique(nodes.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name==='ᴑߌ͢'),'packet decoder');
   node=unique(nodes.filter(n=>n.start>decoder.start&&n.end<decoder.end&&n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name==='ᴘ３ࠅ'&&d.init?.type==='MemberExpression'&&d.init.object.type==='MemberExpression'&&d.init.object.object.name==='ρ︃︍')),'spawn');
   after='rememberMotionMapBuilding(ոι５,ᴉ︄ߊ,ᅟс̜,ⲟߋܜ);'+native.slice(node.start,node.end);
  }else throw Error('Unsupported motion anchor '+i);
  edits.push({before:native.slice(node.start,node.end),after});review.push({patch:i,mode:'rebased-with-aim-hooks-retained'});
 }
 return {patches:edits,review};
}
function compose(config){
 const {native:originalNative,payload:oldPayload,client:input}=unpack(config);
 const {native,enhancements}=enhanceNative(originalNative),{patches,review}=motionPatches(native);
 const {payload,factory,settings}=updateController(oldPayload);
 const motion=applyPatches(native,patches);
 // Reversibility proves that the original aim/game hooks were not removed.
 const reverse=patches.map(p=>({before:p.after,after:p.before}));assert.equal(applyPatches(motion,reverse),native);
 const info={version:'0.9.5-clan-allies',patches:patches.length,profile_sha256:sha(JSON.stringify(profile)),aim_payload_sha256:sha(payload)};
 const client=motion+'\n;globalThis.__standaloneMotionInfo=Object.freeze('+JSON.stringify(info)+');'+boundary+payload;
 new vm.Script(client);
 const script=require('./game/source.json').script_url,packed=packClient(Buffer.from(client),new URL(script),950,{isolated:true});
 // RO may still report about:blank as the tab URL during the first script
 // request. These are file-only rules with exact owned resource URLs; they
 // need no tab URL filter and never inject CSS or JS into unrelated pages.
 packed.override.data[0].matchUrl='*';
 return {client,payload,factory,override:packed.override,report:{version:info.version,input_client_sha256:sha(input),client_sha256:sha(client),aim_payload_sha256:sha(payload),original_aim_payload_sha256:sha(oldPayload),prediction_factory_sha256:sha(factory),prediction_factory_preserved_byte_identical:true,prediction_settings:settings,selection:'nearest visible actor to physical cursor every update',guides:'native client radius; predicted circle; movement trail/vector; cached geometry; dirty-area clearing; 30 Hz cap; 1.5 DPR cap; 10 Hz diagnostic HUD',accuracy:'Passive confirmed lateral projectile-ray calibration; no fabricated muzzle forward offset or RTT',native_enhancements:enhancements,motion_patches:patches.length,motion_reversible:true,review,isolated_loader:true,exact_resource_matches:true,document_write:false,parts:packed.rules.length-1}};
}
function enhanceNative(original){
 let native=original;const enhancements=[];
 for(const name of ['native-read.js','native-camera-hook.js']){
  const before=fs.readFileSync(path.join(__dirname,name),'utf8'),after=fs.readFileSync(path.join(__dirname,'compat-0.9',name),'utf8');
  assert.equal(native.split(before).length,2,'Reviewed native adapter '+name);native=native.replace(before,()=>after);enhancements.push(name);
 }
 const nodes=[];function scan(n){if(!n?.type)return;nodes.push(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);}
 scan(parser.parse(native,{ecmaVersion:'latest'}));
 const calls=nodes.filter(n=>n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='globalThis'&&n.callee.property.name==='__standaloneAimCapture'&&n.arguments.length===9&&n.arguments.at(-1).value===true);
 assert.equal(calls.length,1,'Decoded observation call');
 const updates=nodes.filter(n=>n.type==='CallExpression'&&n.callee.name==='ѕᄁᄇ'&&n.arguments.length===13&&n.arguments[1].name==='ոι５'&&n.arguments[2].name==='ᅟс̜');
 assert.equal(updates.length,1,'Decoded angle source');const argument=updates[0].arguments[10],call=calls[0],at=call.arguments.at(-1).end;
 native=native.slice(0,at)+','+native.slice(argument.start,argument.end)+native.slice(at);enhancements.push('decoded-angle-byte');
 return {native,enhancements};
}
function predictionParts(payload){
 const declarations=[];
 function scan(n){if(!n?.type)return;if(n.type==='VariableDeclarator')declarations.push(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);}
 scan(parser.parse(payload,{ecmaVersion:'latest'}));
 const one=name=>{const found=declarations.filter(n=>n.id.name===name);assert.equal(found.length,1,name);return found[0].init;};
 const factory=one('createPrediction'),settings=one('settings');assert.equal(factory.type,'FunctionExpression');assert.equal(factory.id.name,'__createBallisticAim');
 assert.equal(settings.type,'CallExpression');assert.equal(settings.arguments.length,1);
 return {factory:payload.slice(factory.start,factory.end),settings:JSON.parse(payload.slice(settings.arguments[0].start,settings.arguments[0].end))};
}
function updateController(oldPayload){
 const {factory,settings}=predictionParts(oldPayload);
 let payload=fs.readFileSync(path.join(__dirname,'compat-0.9/controller.js'),'utf8');
 for(const [marker,value] of [['/*__PREDICTION_FACTORY__*/',factory],['/*__PREDICTION_SETTINGS__*/',JSON.stringify(settings)],['/*__SHOT_CALIBRATION__*/',fs.readFileSync(path.join(__dirname,'compat-0.9/shot-calibration.js'),'utf8').trim()]]){assert.equal(payload.split(marker).length,2);payload=payload.replace(marker,()=>value);}
 const check=predictionParts(payload);assert.equal(check.factory,factory);assert.deepEqual(check.settings,settings);
 return {payload,factory,settings};
}
module.exports={unpack,motionPatches,compose,boundary,predictionParts};
if(require.main===module){
 const [input,output]=process.argv.slice(2);assert.ok(input&&output,'Usage: node combine-motion.cjs input.json output-directory');
 const result=compose(JSON.parse(fs.readFileSync(input)));fs.mkdirSync(output,{recursive:true});
 const file=path.join(output,'Devast-io-Aim-0.9-Motion-Compatible.json');fs.writeFileSync(file,JSON.stringify(result.override,null,2)+'\n');
 fs.writeFileSync(path.join(output,'client.js'),result.client);result.report.file_sha256=sha(fs.readFileSync(file));
 fs.writeFileSync(path.join(output,'aim-payload.js'),result.payload);fs.writeFileSync(path.join(output,'prediction-factory.js'),result.factory);
 fs.writeFileSync(path.join(output,'build.json'),JSON.stringify(result.report,null,2)+'\n');console.log(JSON.stringify({file,...result.report}));
}

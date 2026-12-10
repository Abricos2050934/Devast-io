const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {sha}=require('../standalone-aim/pack-override.cjs'),{boundary}=require('../standalone-aim/combine-motion.cjs');
const dir=path.join(__dirname,'dist'),read=f=>fs.readFileSync(f,'utf8');
function audit(){
 const client=read(path.join(dir,'client.js')),config=JSON.parse(read(path.join(dir,'Devast-io-Rust-New-Aim-0.9.8.json'))),payload=read(path.join(__dirname,'aim-0.9.8.js'));
 const pieces=client.split(boundary);assert.equal(pieces.length,2);assert.ok(pieces[1].startsWith(payload));
 const host=read(path.join(dir,'host.js')),rust=['generated.rs','lib.rs','frame.rs'].map(f=>read(path.join(__dirname,'profile/src',f))).join('\n'),manifest=JSON.parse(read(path.join(__dirname,'profile/function-manifest.json')));
 assert.deepEqual(manifest.programs.map(p=>p.name),['non-aim-host.js','empty.js','bootstrap.js']);
 for(const module of ['motion','tracking','targeting','latency'])assert.ok(!rust.includes('mod '+module+';'),'Old Rust module '+module);
 const forbidden=['__createMessage27Core','__createIlmAim','__createIlmAdapter','__createBallisticAim','__ilmAimDefaults','__ilmAimConstraints','__BBY','AimBotEnabled','AimbotSpearEnabled','AimbotKey','JitterEnabled','AntiAimbot','nativePacketAngle','controlsAimDirection','spearResolve'];
 for(const token of forbidden){assert.ok(!host.includes(token),token+' in clean host');assert.ok(!rust.includes(token),token+' in Rust');assert.ok(!pieces[0].includes(token),token+' in native/host section');}
 for(const hook of ['__responsiveMod.trackPacket','__responsiveMod.beforeFire','__responsiveMod.afterFire','__responsiveMod.afterRelease','__responsiveMod.onMove','__responsiveMod.onHandshake','__responsiveMod.onSessionStart','__devastAimTransport'])assert.ok(!pieces[0].includes(hook),hook);
 for(const helper of ['function playerInfo(','function clanInfo(','function samplePoints(','functionIds','functionParents'])assert.ok(!pieces[0].includes(helper),helper+' in bridge');
 for(const fn of manifest.functions)assert.ok(!['resolve','spearResolve','findNearestPlayerTo','isPlayerCandidate','aimSmooth','__createBallisticAim'].includes(fn.name),fn.name);
 const wasm=fs.readFileSync(path.join(__dirname,'profile/pkg/mod_bg.wasm'));
 for(const token of forbidden)assert.equal(wasm.indexOf(Buffer.from(token)),-1,'Old token in Wasm: '+token);
 const encoded=[...client.matchAll(/atob\(("AGFzbQ[A-Za-z0-9+/=]*")\)/g)];assert.equal(encoded.length,1);assert.deepEqual(Buffer.from(JSON.parse(encoded[0][1]),'base64'),wasm);
 assert.ok(client.includes('ܐ๒̝=(__responsiveMod?__responsiveMod.zoomOffset(0):('),'Native zone zoom must be bypassed while the host is installed');
 const chunks=config.data[0].rules.slice(1).map(r=>{const m=r.file.match(/\.chunks\.push\(("[A-Za-z0-9+/=]+")\);/);assert.ok(m);return JSON.parse(m[1]);});
 assert.equal(zlib.gunzipSync(Buffer.from(chunks.join(''),'base64'),{maxOutputLength:16*1024*1024}).toString(),client);
 assert.ok(config.data[0].rules.every(r=>r.type==='fileOverride'));assert.equal(config.data[0].matchUrl,'*');
 assert.equal(sha(payload),'9f3b622b47e746c3f36ec047578e4edb518fca3fee643d5998a42b75fc724f52');
 const parts=require('../standalone-aim/combine-motion.cjs').predictionParts(payload),prior=require('../standalone-aim/combine-motion.cjs').predictionParts(read(path.join(__dirname,'aim-0.9.6.js')));
 assert.equal(parts.settings.bulletSpeedCoefficient,1);assert.equal(parts.settings.distanceCoefficient,1);assert.notEqual(parts.factory,prior.factory);
 const result={status:'passed',client_sha256:sha(client),wasm_sha256:sha(wasm),json_sha256:sha(fs.readFileSync(path.join(dir,'Devast-io-Rust-New-Aim-0.9.8.json'))),aim_payload_sha256:sha(payload),exact_098_payload:true,checked_legacy_tokens:forbidden,legacy_tokens_absent_from_host_rust_wasm_native:true,legacy_rust_modules_excluded:true,legacy_native_hooks_absent:true,embedded_wasm_modules:1,rust_functions:manifest.functions.length,script_rules:config.data[0].rules.length,unpacked_client_identical:true};
 fs.writeFileSync(path.join(dir,'audit.json'),JSON.stringify(result,null,2)+'\n');return result;
}
module.exports={audit};if(require.main===module)console.log(JSON.stringify(audit()));

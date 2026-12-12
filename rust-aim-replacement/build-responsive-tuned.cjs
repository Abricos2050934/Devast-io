// Upgrade the aim module and seven reviewed native input/facing/fire/camera sites in the exact attachment.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {packClient,sha}=require('../standalone-aim/pack-override.cjs');
const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: build-responsive-tuned.cjs original-responsive.json output-directory');
const originalConfig=JSON.parse(fs.readFileSync(input,'utf8'));assert.equal(originalConfig.data.length,1);
const chunks=originalConfig.data[0].rules.map(r=>r.file?.match(/\.chunks\.push\(("[A-Za-z0-9+/=]+")\);/)).filter(Boolean).map(m=>JSON.parse(m[1]));
const base=zlib.gunzipSync(Buffer.from(chunks.join(''),'base64')).toString();
assert.equal(sha(base),'0e4a0c33f1c2f507672c610181af4ee96982bb9ce159f9bd4a9d177a67f1d0e4','Expected attached Responsive-Aim client');
const before=fs.readFileSync(path.join(__dirname,'aim-0.9.8-pre-precision.js'),'utf8'),after=fs.readFileSync(path.join(__dirname,'aim-responsive-tuned.js'),'utf8');assert.equal(base.split(before).length,2);assert.notEqual(after,before);
const moduleClient=base.replace(before,()=>after),patch=require('./native-snap-responsive.cjs'),native=patch.install(moduleClient),client=native.client;
assert.equal(patch.restore(client,native.changes).replace(after,()=>before),base,'All bytes outside aim and reviewed native sites must be preserved');
const config=packClient(Buffer.from(client),new URL(require('../standalone-aim/game/source.json').script_url),1800,{isolated:true,clientPatch:false}).override;config.data[0].matchUrl=originalConfig.data[0].matchUrl;
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'Devast-0.9.8-Responsive-Tuned.js'),client);fs.writeFileSync(path.join(out,'Devast-0.9.8-Responsive-Tuned.json'),JSON.stringify(config,null,2)+'\n');
console.log(JSON.stringify({inputClient:sha(base),client_sha256:sha(client),onlyAimAndReviewedNativeChanged:true,nativeSites:native.changes.length}));

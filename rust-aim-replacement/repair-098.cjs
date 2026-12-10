// Repackage the shipped 0.9.8 with the reviewed signature compatibility
// removed by 438578e8. Reuses its compiled host and exact aim payload.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const assert=require('node:assert/strict');
const {sha,packClient}=require('../standalone-aim/pack-override.cjs');
const parser=require('../tools/parser.cjs');
const root=path.resolve(__dirname,'..');
const input=path.resolve(process.argv[2]||path.join(root,'artifacts/aim-tuning-098-2026-12-10/Devast-io-0.9.8-No-Key.json'));
const output=path.resolve(process.argv[3]||path.join(__dirname,'dist/entry-fix'));
const bytes=fs.readFileSync(input);
assert.equal(sha(bytes),'57ef2b43108d93c5c601482206e3731212373508f96d9e2e289f9a1ce1731543','Only the reviewed broken 0.9.8 is supported');
function unpack(config){
 const chunks=config.data[0].rules.slice(1).map(rule=>{
  const match=rule.file.match(/\.chunks\.push\(("[A-Za-z0-9+/=]+")\);/);
  assert.ok(match,'Embedded client chunk');return JSON.parse(match[1]);
 });
 return zlib.gunzipSync(Buffer.from(chunks.join(''),'base64'),{maxOutputLength:16*1024*1024}).toString();
}
const profile=require('./native-base/profile.json');
const operations=profile.operations.filter(op=>op.id.startsWith('native-integrity-signature-'));
assert.equal(operations.length,3,'Complete reviewed signature contract required');
let client=unpack(JSON.parse(bytes));const original=client;
for(const op of operations){
 assert.equal(op.expected,1);assert.equal(client.split(op.before).length,2,op.id);
 client=client.replace(op.before,()=>op.after);
}
const stamp='var __devastIntegrityCompatibility=false;';
assert.equal(client.split(stamp).length,2,'Compatibility stamp');
client=client.replace(stamp,'var __devastIntegrityCompatibility=true;');
// Every byte outside these three reviewed operations and the stamp is kept.
let reversed=client.replace('var __devastIntegrityCompatibility=true;',stamp);
for(const op of [...operations].reverse()){
 assert.equal(reversed.split(op.after).length,2,op.id);
 reversed=reversed.replace(op.after,()=>op.before);
}
assert.equal(reversed,original,'Unrelated client code must remain byte-identical');
parser.parse(client,{ecmaVersion:'latest'});
const snapshot=require('./native-base/snapshot.json');
const packed=packClient(Buffer.from(client),new URL(snapshot.source.script_url),1010,{isolated:true,clientPatch:true});
packed.override.data[0].matchUrl='*';
assert.equal(unpack(packed.override),client,'Final import must reproduce the repaired client');
fs.mkdirSync(output,{recursive:true});
const file=path.join(output,'Devast-io-0.9.8-Entry-Fix.json');
fs.writeFileSync(file,JSON.stringify(packed.override,null,2)+'\n');
fs.writeFileSync(path.join(output,'client.js'),client);
const report={status:'local-checks-passed-live-not-yet-verified',version:'0.9.8',input_sha256:sha(bytes),json_sha256:sha(fs.readFileSync(file)),client_sha256:sha(client),restored_operations:operations.map(op=>op.id),unrelated_code_identical:true,unpacked_client_identical:true,websocket_code_unchanged:true,live_seconds:null};
fs.writeFileSync(path.join(output,'repair.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));

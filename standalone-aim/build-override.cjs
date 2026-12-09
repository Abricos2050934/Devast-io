const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict');
const parser=require('./parser.cjs'),{packClient,sha}=require('./pack-override.cjs');
const root=__dirname,boundary='\n;/* Standalone Visual Aim: embedded after the original game */\n';
function walk(node,fn){if(!node?.type)return;fn(node);for(const v of Object.values(node))if(Array.isArray(v))v.forEach(x=>{if(x?.type)walk(x,fn)});else if(v?.type)walk(v,fn);}
function build({compatibility=false}={}) {
  const source=JSON.parse(fs.readFileSync(path.join(root,'game/source.json')));
  const original=z.gunzipSync(fs.readFileSync(path.join(root,'game/original.js.gz'))),text=original.toString();
  assert.equal(sha(original),source.original_sha256);
  const tree=parser.parse(text,{ecmaVersion:'latest'}),insertion=tree.body[0].expression.callee.body.end-1;
  const headers=[...text.matchAll(/function\s+а９ߎ\s*\(\s*\)\s*\{/g)];assert.equal(headers.length,1);
  const cameras=[];walk(tree,n=>{if(n.type==='FunctionDeclaration'&&n.id.name==='ρᚃ︋')cameras.push(n)});assert.equal(cameras.length,1);
  const returns=[];walk(cameras[0].body,n=>{if(n.type==='ReturnStatement')returns.push(n)});assert.equal(returns.length,1);
  const patches=[{id:'input-direction',original_offset:headers[0].index+headers[0][0].length,text:'\n'+fs.readFileSync(path.join(root,'native-input-hook.js'),'utf8')+'\n'},
    {id:'camera-snapshot',original_offset:returns[0].start,text:'\n'+fs.readFileSync(path.join(root,'native-camera-hook.js'),'utf8')+'\n'},
    {id:'native-snapshot',original_offset:insertion,text:'\n/* Standalone numeric physics snapshot */\n'+fs.readFileSync(path.join(root,'native-read.js'),'utf8')+'\n'}];
  patches.push(...require("./native-observations.cjs").patches(tree,text));
  if(compatibility)patches.push(...require('./session-signatures.cjs').signaturePatches(text,tree));
  patches.sort((a,b)=>a.original_offset-b.original_offset);
  let native=text;for(const p of [...patches].reverse())native=native.slice(0,p.original_offset)+p.text+native.slice(p.original_offset);
  let recovered=native;for(const p of patches)recovered=recovered.slice(0,p.original_offset)+recovered.slice(p.original_offset+p.text.length);
  assert.equal(recovered,text);
  const payload=fs.readFileSync(path.join(root,'dist/standalone-visual-aim.user.js'),'utf8');
  const client=Buffer.from(native+boundary+payload);parser.parse(client.toString(),{ecmaVersion:'latest'});
  const {override,files,inflater}=packClient(client,new URL(source.script_url),compatibility?610:600);
  const out=path.join(root,compatibility?'dist/session-candidate':'dist/resource-override');fs.mkdirSync(out,{recursive:true});
  const name=compatibility?'Devast-io-Aim-Session-Candidate.json':'Devast-io-Aim-Restored.json';
  fs.writeFileSync(path.join(out,'client.js'),client);
  fs.writeFileSync(path.join(out,name),JSON.stringify(override,null,2)+'\n');
  const report={version:'0.9.0-rust-prediction-source',status:compatibility?'candidate; live survival not yet verified':'restored; live survival not yet verified',
    original_sha256:sha(original),client_sha256:sha(client),file_sha256:sha(fs.readFileSync(path.join(out,name))),client_bytes:client.length,
    original_recovered_byte_identical:true,native_patches:patches.map(p=>({id:p.id,original_offset:p.original_offset,inserted_chars:p.text.length,sha256:sha(p.text)})),
    prediction_core_sha256:sha(fs.readFileSync(path.join(root,'prediction-core.js'))),signature_compatibility:compatibility,
    packing:{parts:files.length-1,max_redirect_bytes:Math.max(...files.map(f=>4*Math.ceil(Buffer.byteLength(f)/3)+60)),inflater:'pako 1.0.11',inflater_sha256:sha(inflater)},
    restoration:'Pinned native game with recoverable insertions. Prediction source intentionally shared with the Rust build; input and observations are standalone.'};
  fs.writeFileSync(path.join(out,'build.json'),JSON.stringify(report,null,2)+'\n');
  return {out,name,report};
}
module.exports={build,boundary};
if(require.main===module)console.log(JSON.stringify(build({compatibility:process.argv.includes('--session-candidate')}),null,2));

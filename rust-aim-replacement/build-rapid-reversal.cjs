// Upgrade the previously delivered complete client without rebuilding its native hooks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {packClient,sha}=require('../standalone-aim/pack-override.cjs');
const [input,out]=process.argv.slice(2);if(!input||!out)throw Error('Usage: node build-rapid-reversal.cjs previous-full-client.js output-directory');
const next=fs.readFileSync(path.join(__dirname,'aim-0.9.8.js'),'utf8'),base=fs.readFileSync(path.resolve(input),'utf8');
const candidates=['aim-0.9.8-pre-reversal.js','aim-0.9.8-pre-precision.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).filter(before=>base.split(before).length===2);assert.equal(candidates.length,1,'Expected exactly one supported previous 0.9.8 aim');const before=candidates[0];
const client=require('./camera-independent.cjs').install(require('./zoom-extended.cjs').install(base.replace(before,()=>next)));require('../tools/parser.cjs').parse(client,{ecmaVersion:'latest'});assert(!client.includes('__devastAccessV2'),'This release must not include a key gate');
const config=packClient(Buffer.from(client),new URL(require('../standalone-aim/game/source.json').script_url),1800,{isolated:true,clientPatch:false}).override;config.data[0].matchUrl='*';fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'Devast-0.9.8-Rapid-Reversal.js'),client);fs.writeFileSync(path.join(out,'Devast-0.9.8-Rapid-Reversal.json'),JSON.stringify(config,null,2)+'\n');console.log(JSON.stringify({client_sha256:sha(client),keySystem:false}));

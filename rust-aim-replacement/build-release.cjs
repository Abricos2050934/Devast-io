// Reproducible current release; intermediate clients stay in ignored dist/.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const {sha,packClient}=require('../standalone-aim/pack-override.cjs');
const root=path.resolve(__dirname,'..'),dist=path.join(__dirname,'dist'),out=path.join(root,'assets/runtime/data/r098/7c42/segments');
const repair=spawnSync(process.execPath,[path.join(__dirname,'repair-098.cjs')],{cwd:root,encoding:'utf8'});assert.equal(repair.status,0,repair.stderr);
const repaired=fs.readFileSync(path.join(dist,'entry-fix/client.js'),'utf8'),read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const old=read('aim-0.9.8-pre-wall.js');assert.equal(repaired.split(old).length,2);
const base=require('./spider.cjs').install(repaired.replace(old,()=>read('aim-0.9.8.js')))+require('./menu-theme.cjs').payload('galaxy');
fs.writeFileSync(path.join(dist,'base-client.js'),base);
const companion=require('./optional-motion.cjs').build(base,dist);fs.writeFileSync(path.join(dist,'motion.json'),JSON.stringify(companion.manifest,null,2)+'\n');
const motion=require('./motion.cjs').buildMotion(base,undefined,{skipZoom:true});require('./motion.cjs').verifyMotion(base,motion.manifest,motion.output);
const disabled=motion.output+'\n;globalThis.__standaloneMotionInfo=Object.freeze({version:"galaxy-spiner-wall-animations-disabled",patches:36});\n';
const client=require('./clan-glow.cjs').install(disabled);
const packed=packClient(Buffer.from(client),new URL(require('./native-base/snapshot.json').source.script_url),1010,{isolated:true,clientPatch:false});packed.override.data[0].matchUrl='*';
fs.mkdirSync(out,{recursive:true});const file=path.join(out,'manifest.json');fs.writeFileSync(file,JSON.stringify(packed.override,null,2)+'\n');fs.writeFileSync(path.join(dist,'client.js'),client);
fs.writeFileSync(path.join(out,'checksums.json'),JSON.stringify({json_sha256:sha(fs.readFileSync(file)),client_sha256:sha(client),motionProfileEntries:36,exactMotionEdits:motion.review.length,clanColors:'existing-own-enemy'},null,2)+'\n');console.log(file);

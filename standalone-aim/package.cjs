const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),{sha}=require('./pack-override.cjs');
const root=__dirname,dist=path.join(root,'dist'),candidate=path.join(dist,'session-candidate/Devast-io-Aim-Session-Candidate.json');
const liveRoot=path.join(dist,'real-extension');
const reports=fs.readdirSync(liveRoot).flatMap(name=>{const file=path.join(liveRoot,name,'report.json');return fs.existsSync(file)?[{dir:path.dirname(file),report:JSON.parse(fs.readFileSync(file))}]:[]});
const verified=reports.findLast(({report:r})=>r.status==='passed'&&r.observedSeconds>=70&&r.sameSocket&&r.sameOwnId&&r.exactBootstrapVerified&&r.exactPartPathsVerified&&r.samples?.length>0&&r.samples.every(s=>s.aim?.enabled&&!s.aim.error)&&r.file_sha256===sha(fs.readFileSync(candidate)));
if(!verified)throw Error('No matching successful 70-second live session: verified distribution not produced');
const lockCheck=JSON.parse(fs.readFileSync(path.join(dist,'player-lock-verification-chromium.json')));
if(lockCheck.status!=='passed'||lockCheck.controller_sha256!==sha(fs.readFileSync(path.join(root,'controller.js')))||lockCheck.prediction_core_sha256!==sha(fs.readFileSync(path.join(root,'prediction-core.js'))))throw Error('Missing matching player-lock regression');
const predictionCheck=JSON.parse(fs.readFileSync(path.join(dist,'prediction-verification.json')));
if(predictionCheck.settings_sha256!==sha(fs.readFileSync(path.join(root,'prediction-settings.json')))||predictionCheck.status!=='passed'||predictionCheck.prediction_core_sha256!==sha(fs.readFileSync(path.join(root,'prediction-core.js'))))throw Error('Missing matching prediction regression');
const independenceCheck=JSON.parse(fs.readFileSync(path.join(dist,'comparison.json')));
if(independenceCheck.status!=='passed'||independenceCheck.reference_matches||independenceCheck.prediction_shared_intentionally||independenceCheck.prediction_core_sha256!==predictionCheck.prediction_core_sha256)throw Error('Missing independent-engine integration audit');
for(const browser of ['chromium','firefox']){
 const check=JSON.parse(fs.readFileSync(path.join(dist,'prediction-browser-'+browser+'.json')));
 if(check.status!=='passed'||check.payload_sha256!==sha(fs.readFileSync(path.join(dist,'standalone-visual-aim.user.js')))||check.controller_sha256!==lockCheck.controller_sha256||check.prediction_core_sha256!==lockCheck.prediction_core_sha256)throw Error('Missing matching prediction browser regression: '+browser);
}
const final=path.join(dist,'Devast-io-Aim-Restored.json');fs.copyFileSync(candidate,final);
fs.copyFileSync(final,path.join(dist,'Devast-io-Aim-Player-Lock.json'));
fs.copyFileSync(final,path.join(dist,'Devast-io-Aim-Prediction.json'));
const aliases=['Devast-io-Aim-Prediction.json','Devast-io-Aim-Player-Lock.json','Devast-io-Aim-Chunked-Load.json','Devast-io-Aim-Entry-Safe-Intercept.json','Devast-io-Visual-Aim-Space.json','Devast-io-Visual-Aim-Space-Lines.json'];
for(const name of aliases)fs.copyFileSync(final,path.join(dist,'resource-override',name));
const files=[];
function collect(dir){for(const item of fs.readdirSync(dir,{withFileTypes:true})){if(['dist','target','node_modules'].includes(item.name))continue;const full=path.join(dir,item.name);if(item.isDirectory())collect(full);else if(item.name!=='original.js'&&item.name!=='RESTORATION-MANIFEST.json')files.push({path:path.relative(root,full),bytes:fs.statSync(full).size,sha256:sha(fs.readFileSync(full))});}}
collect(root);
const manifest={version:'0.10.0-independent-engine',created_at:new Date().toISOString(),derivation:'Independent trajectory implementation checked against frozen Rust/WebAssembly results; standalone timestamped observation, selection and input integration.',
  source_files:files,distribution_sha256:sha(fs.readFileSync(final)),client_sha256:sha(fs.readFileSync(path.join(dist,'session-candidate/client.js'))),legacy_json_aliases:aliases,
  live:{report:path.relative(root,path.join(verified.dir,'report.json')),seconds:verified.report.observedSeconds,server:verified.report.sockets.find(s=>s.host.endsWith('.devast.io'))?.host,same_socket:true,same_own_id:true,exact_json_verified:true},
  limits:'Live test establishes connection lifetime and Space switching in one guest session, not hit accuracy or immunity to server restrictions.'};
fs.writeFileSync(path.join(root,'RESTORATION-MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(dist,'SHA256SUMS.txt'),manifest.distribution_sha256+'  Devast-io-Aim-Restored.json\n'+manifest.client_sha256+'  client.js\n');
const py=String.raw`
import pathlib,zipfile,sys,json
root=pathlib.Path(sys.argv[1]);dist=root/'dist';verified=pathlib.Path(sys.argv[2])
source=dist/'Devast-io-Standalone-Aim-Restored-source.zip'
with zipfile.ZipFile(source,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p in root.rglob('*'):
  if p.is_file() and not any(x in ['dist','target','node_modules'] for x in p.relative_to(root).parts) and p.name!='original.js':z.write(p,'standalone-aim/'+str(p.relative_to(root)))
 for name in ['standalone-visual-aim.user.js']:
  z.write(dist/name,'standalone-aim/dist/'+name)
bundle=dist/'Devast-io-Aim-Restored.zip'
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for p,name in [(dist/'Devast-io-Aim-Restored.json','Devast-io-Aim-Restored.json'),(dist/'session-candidate/client.js','client.js'),(source,source.name),(root/'README.md','README.md'),(root/'RESTORATION-MANIFEST.json','RESTORATION-MANIFEST.json'),(dist/'SHA256SUMS.txt','SHA256SUMS.txt'),(root/'vendor/pako/LICENSE','LICENSE-pako.txt'),(root/'vendor/resource-override/LICENSE','LICENSE-Resource-Override.txt')]:z.write(p,name)
 for p in verified.iterdir():
  if p.is_file():z.write(p,'verification/live/'+p.name)
 for p in [*dist.glob('player-lock-verification-*.json'),*dist.glob('player-lock-*-dpr*.png'),dist/'prediction-verification.json',*dist.glob('prediction-browser-*.json'),dist/'comparison.json',dist/'browser-verification.json',*dist.glob('browser-verification-*.json'),* (dist/'session-candidate').glob('signature-verification*.json')]:
  if p.exists():z.write(p,'verification/'+p.name)
print(json.dumps({'bundle':str(bundle),'source':str(source),'bundle_bytes':bundle.stat().st_size}))
`;
console.log(execFileSync('python3',['-c',py,root,verified.dir],{encoding:'utf8'}));
for(const name of['Devast-io-Aim-Prediction.zip','Devast-io-Aim-Player-Lock.zip','Devast-io-Aim-Chunked-Load.zip','Devast-io-Aim-Entry-Safe-Intercept.zip','Devast-io-Visual-Aim-Resource-Override-Lines.zip','Devast-io-Visual-Aim-Resource-Override.zip','Standalone-Visual-Aim-Space.zip','Standalone-Visual-Aim.zip'])fs.copyFileSync(path.join(dist,'Devast-io-Aim-Restored.zip'),path.join(dist,name));
console.log(JSON.stringify({final,sha256:manifest.distribution_sha256,seconds:manifest.live.seconds}));

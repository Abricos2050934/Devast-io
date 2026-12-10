"""Package the 0.9 compatibility release only after matching browser/live evidence."""
import argparse,hashlib,json,pathlib,shutil,zipfile
parser=argparse.ArgumentParser();parser.add_argument('evidence');parser.add_argument('--input',required=True);parser.add_argument('--exports',default='/workspace/exports');args=parser.parse_args()
root=pathlib.Path(__file__).resolve().parent;project=root.parent;dist=root/'dist/motion-compatible';evidence=pathlib.Path(args.evidence).resolve();original=pathlib.Path(args.input).resolve()
def read(p):return json.loads(p.read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
config=dist/'Devast-io-Aim-0.9-Motion-Compatible.json';build=read(dist/'build.json');live=read(evidence/'live-final/report.json');payload=sha(dist/'aim-payload.js')
assert sha(original)=='401aed0df08da085411b0dd5dcf97be5843bc78de76aae20ec2461a3479ffc59','Expected original verified 0.9 input'
assert sha(config)==build['file_sha256']==live['file_sha256']
assert payload==build['aim_payload_sha256'];assert sha(dist/'client.js')==build['client_sha256']
assert build['prediction_factory_preserved_byte_identical'] and build['motion_reversible'] and build['motion_patches']==37
assert sha(dist/'prediction-factory.js')==build['prediction_factory_sha256']=='7b4a9ba68fd473df3df1b0766612a98bd3d51e875c90529e0ace6b060066e9a6'
assert live['status']=='passed' and live['observedSeconds']>=70 and live['sameSocket'] and live['sameOwnId'] and live['exactBootstrapVerified'] and live['exactPartPathsVerified'] and not live['errors']
assert live['samples'] and all(s['aim']['enabled'] and not s['aim']['error'] and (not s['nativeFeed'] or not s['nativeFeed']['observerError']) for s in live['samples'])
assert live['composedFeatures']['motion']['aim_payload_sha256']==payload and live['composedFeatures']['loader']['state']=='loaded'
c=live['companionResources'];assert live['companionImportedBeforeAim'] and c['helperRuns']==1 and c['theme']=='skin-theme-ok' and c['texturePixel']==[209,43,137,255] and c['canvasRetained'] and c['bodyRetained']
for browser in ['chromium','firefox']:
 for prefix in ['compat-browser','prediction-browser']:
  report=read(evidence/(prefix+'-'+browser+'.json'));assert report['status']=='passed' and report['payload_sha256']==payload
 signature=read(evidence/('signature-verification-'+browser+'.json'));assert signature['status']=='passed' and signature['motion']==dict(added=1,wrongGeneration=1,removed=0,reset=0,levelHelper='function')
calibration=read(dist/'calibration-verification.json');assert calibration['status']=='passed' and calibration['calibration_source_sha256']==sha(root/'compat-0.9/shot-calibration.js')
for browser in ['chromium','firefox']:
 for case in read(evidence/('compat-browser-'+browser+'.json'))['cases']:assert case['calibratedGeometry']['side']==-39 and case['calibratedGeometry']['samples']>=3
assert build['native_enhancements']==['native-read.js','native-camera-hook.js','decoded-angle-byte']
assert len(read(config)['data'])==1 and len(read(config)['data'][0]['rules'])==8
exports=pathlib.Path(args.exports);exports.mkdir(exist_ok=True,parents=True);final=exports/'Devast-io-Aim-0.9.3-Hitbox.json';shutil.copy2(config,final);assert sha(final)==live['file_sha256'];read(final)
manifest={**build,'live_seconds':live['observedSeconds'],'companion_resources':c,'limits':'Representative texture/CSS/helper overrides verified; user-specific configurations were not supplied. Live connection lifetime verified, not live hit accuracy. Raster-work reductions are not FPS measurements.'}
(dist/'release.json').write_text(json.dumps(manifest,indent=2)+'\n')
source=dist/'Devast-io-Aim-0.9.3-Hitbox-source.zip'
files=['combine-motion.cjs','pack-override.cjs','parser.cjs','motion-compat.test.cjs','compat-browser.test.cjs','prediction-browser.test.cjs','signature-browser.test.cjs','real-extension-test.cjs','package-motion.py','shot-calibration.test.cjs','package.json','package-lock.json','native-read.js','native-input-hook.js','native-camera-hook.js','session-signatures.cjs','game/source.json','game/physics-contract.json','game/page.html.gz']
with zipfile.ZipFile(source,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for name in files:z.write(root/name,'standalone-aim/'+name)
 for folder in ['compat-0.9','vendor','tests']:
  for p in (root/folder).rglob('*'):
   if p.is_file():z.write(p,'standalone-aim/'+str(p.relative_to(root)))
 for name in ['tools/motion_auto_loader.cjs','resource-override/motion-patches.json']:z.write(project/name,name)
 z.write(original,'input/original-0.9.json')
bundle=exports/'Devast-io-Aim-0.9.3-Hitbox.zip'
with zipfile.ZipFile(bundle,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 z.write(final,final.name);z.write(dist/'client.js','client.js');z.write(dist/'release.json','release.json');z.write(root/'compat-0.9/README.md','README.md');z.write(source,source.name)
 for p in evidence.rglob('*'):
  if p.is_file() and p.name!=final.name:z.write(p,'verification/'+str(p.relative_to(evidence)))
for p in [source,bundle]:
 with zipfile.ZipFile(p) as z:assert z.testzip() is None
print(json.dumps({'file':str(final),'bytes':final.stat().st_size,'sha256':sha(final),'bundle':str(bundle),'live_seconds':live['observedSeconds']}))

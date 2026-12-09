import os,pathlib,subprocess,sys
browser=sys.argv[1];out=pathlib.Path(__file__).parent
env=dict(os.environ,NODE_PATH='/workspace/Devast-io-rust-fps/node_modules',AIM_BROWSER=browser)
for name in ('browser','player-lock-browser','prediction-browser','signature-browser'):
 with (out/(browser+'-'+name+'.log')).open('w') as f:r=subprocess.run(['node','standalone-aim/'+name+'.test.cjs'],env=env,stdout=f,stderr=subprocess.STDOUT,timeout=180)
 print(browser,name,r.returncode,flush=True)
 if r.returncode:raise SystemExit(r.returncode)

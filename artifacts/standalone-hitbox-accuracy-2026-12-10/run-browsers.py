import os,pathlib,subprocess,sys
browser=sys.argv[1];root=pathlib.Path.cwd();out=pathlib.Path(__file__).parent
base=root/'standalone-aim';dist=base/'dist/motion-compatible'
env=dict(os.environ,NODE_PATH='/workspace/Devast-io-rust-fps/node_modules',AIM_BROWSER=browser,AIM_TEST_OUT=str(root/out),AIM_PAYLOAD=str(dist/'aim-payload.js'),AIM_CONTROLLER=str(base/'compat-0.9/controller.js'),AIM_PREDICTION_FACTORY=str(dist/'prediction-factory.js'),AIM_CLIENT=str(dist/'client.js'),EXPECT_MOTION='1')
for name in ['compat-browser','prediction-browser','signature-browser']:
 with (out/(browser+'-'+name+'.log')).open('w') as f:r=subprocess.run(['node',str(base/(name+'.test.cjs'))],env=env,stdout=f,stderr=subprocess.STDOUT,timeout=240)
 print(browser,name,r.returncode,flush=True)
 if r.returncode:raise SystemExit(r.returncode)

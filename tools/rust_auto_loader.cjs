const fs=require('node:fs'),path=require('node:path');
const {applyPatches,checksum}=require('./motion_auto_loader.cjs');
const {createResourceOverride}=require('./build_rust_client.cjs');
const URL='https://raw.githubusercontent.com/Abricos2050934/Devast-io/updates/rust/client.js';
const MOTION_URL='https://raw.githubusercontent.com/Abricos2050934/Devast-io/updates/rust/motion.json';
function loader(url=URL,{motion=false,motionUrl=MOTION_URL}={}){return `(function(){
 var url=${JSON.stringify(url)},previous=window.__devastRustRemoteLoader;
 if(window.__devastClientLoaded||previous&&(previous.state==='loading'||previous.state==='loaded'))return;
 var state=window.__devastRustRemoteLoader={state:'loading',url:url};
 try{
  var request=new XMLHttpRequest();request.open('GET',url+'?t='+Date.now(),false);request.send(null);
  if(request.status<200||request.status>=300||!request.responseText)throw Error('Rust update HTTP '+request.status);
  var code=request.responseText;
  if(code.indexOf('window.__devastRustInfo=Object.freeze(')<0||code.indexOf('Rust/WebAssembly')<0)throw Error('Invalid Rust client');
  ${motion?`${checksum.toString()}
  ${applyPatches.toString()}
  try{
   var motionRequest=new XMLHttpRequest();motionRequest.open('GET',${JSON.stringify(motionUrl)}+'?t='+Date.now(),false);motionRequest.send(null);
   if(motionRequest.status!==200)throw Error('Motion update HTTP '+motionRequest.status);
   var motion=JSON.parse(motionRequest.responseText);
   if(motion.available===false||motion.schema!==1||motion.source_length!==code.length||motion.source_checksum!==checksum(code))throw Error('Motion update belongs to another Rust client');
   var combined=applyPatches(code,motion.patches);
   if(checksum(combined)!==motion.output_checksum)throw Error('Invalid combined checksum');
   code=combined;state.motion='applied';
  }catch(motionError){state.motion='unavailable';console.warn('[Devast Rust motion]',String(motionError));}
  `:''}(0,eval)(code);
  if(!window.__devastClientLoaded||!window.__devastMod||window.__devastRustInfo?.backend!=='Rust/WebAssembly')throw Error('Rust client installation failed');
  state.state='loaded';
 }catch(error){state.state='failed';state.error=String(error&&error.message||error);console.error('[Devast Rust auto-update]',state.error);}
})();`;}
function configuration(url=URL,options={}){return createResourceOverride(loader(url,options));}
module.exports={URL,MOTION_URL,loader,configuration};
if(require.main===module){const out=path.resolve(process.argv[2]||'resource-override/Devast-io-Rust-Auto-Update.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(configuration(URL,{motion:process.argv.includes('--motion')}),null,2)+'\n');console.log(out);}

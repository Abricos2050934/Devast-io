const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
function build(endpoint,{loopback=false}={}){const url=new URL(endpoint);if(url.protocol!=='https:'&&!(loopback&&url.protocol==='http:'&&['127.0.0.1','localhost'].includes(url.hostname)))throw Error('HTTPS required');if(url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('Expected service origin');
 const source=fs.readFileSync(path.join(__dirname,'loader.template.js'),'utf8').replace("/*__ENDPOINT__*/''",()=>JSON.stringify(url.origin));new vm.Script(source);
 const match='**://devast.io'+new URL(require('./client-contract.json').script_url).pathname;
 const config={v:1,data:[{id:'d1100',matchUrl:'*',on:true,rules:[{type:'fileOverride',match,on:true,fileId:'f1100',file:source}]}]};return {source,config,sha256:sha(source)};}
module.exports={build};if(require.main===module){const [endpoint,output]=process.argv.slice(2),r=build(endpoint);fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'Devast-io-Rust-Key-Loader.json'),JSON.stringify(r.config,null,2)+'\n');fs.writeFileSync(path.join(output,'loader.js'),r.source);console.log(JSON.stringify({sha256:r.sha256,rules:1,embedded_game_payload:false}));}

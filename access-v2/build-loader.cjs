const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const origin=process.argv[2],out=process.argv[3];const u=new URL(origin);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash||u.username||u.password)throw Error('HTTPS origin required');
const code=fs.readFileSync(path.join(__dirname,'loader.template.js'),'utf8').replace("/*SERVICE*/''",()=>JSON.stringify(u.origin));new vm.Script(code);
const config={v:1,data:[{id:'daccessv2',matchUrl:'*',on:true,rules:[{type:'fileOverride',match:'**://devast.io/js/*.js*',on:true,fileId:'faccessv2',file:code}]}]};fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'Devast-Access-V2.json'),JSON.stringify(config,null,2)+'\n');

const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function build(origin){
 const u=new URL(origin);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash||u.username||u.password)throw Error('HTTPS origin required');
 const code=fs.readFileSync(path.join(__dirname,'loader.template.js'),'utf8').replace("/*SERVICE*/''",()=>JSON.stringify(u.origin));new vm.Script(code);
 return {v:1,data:[{id:'d1300',matchUrl:'*',on:true,rules:[{type:'fileOverride',match:'**://devast.io/js/*.js*',on:true,fileId:'f1300',file:code}]}]};
}
module.exports={build};
if(require.main===module){const [origin,out]=process.argv.slice(2);const config=build(origin);fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'Devast-Access-V2.json'),JSON.stringify(config,null,2)+'\n');}

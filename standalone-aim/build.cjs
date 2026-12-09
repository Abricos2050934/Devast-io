const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=__dirname,out=path.join(root,'dist');fs.mkdirSync(out,{recursive:true});
const core=fs.readFileSync(path.join(root,'prediction-core.js'),'utf8').trim();
const upstream=path.join(root,'../mod/ballistic-model.js');
if(fs.existsSync(upstream))assert.equal(core,fs.readFileSync(upstream,'utf8').trim(),'Reviewed Rust prediction source changed');
const settings=JSON.parse(fs.readFileSync(path.join(root,'prediction-settings.json')));
let controller=fs.readFileSync(path.join(root,'controller.js'),'utf8');
for(const [marker,text]of [['/*__PREDICTION_FACTORY__*/',core],['/*__PREDICTION_SETTINGS__*/',JSON.stringify(settings)]]){
 assert.equal(controller.split(marker).length,2,marker);controller=controller.replace(marker,()=>text);
}
fs.writeFileSync(path.join(out,'standalone-visual-aim.user.js'),controller);
console.log(JSON.stringify({backend:'Rust prediction source',prediction_core_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'prediction-core.js'))).digest('hex'),settings}));

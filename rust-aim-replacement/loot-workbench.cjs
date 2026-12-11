const fs=require('node:fs'),path=require('node:path');
function install(client){return require('./fast-loot-sweep.cjs').install(client)+'\n'+fs.readFileSync(path.join(__dirname,'workbench-menu.js'),'utf8').replace('__WORKBENCH_CSS__',()=>JSON.stringify(['workbench.css','compact.css'].map(file=>fs.readFileSync(path.join(__dirname,'../menu-designs',file),'utf8')).join('\n')));}
module.exports={install};

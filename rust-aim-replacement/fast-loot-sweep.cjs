const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function install(client){const anchor='function makefn(id, env, name, arity, arrow, async, classOnly) {';assert.equal(client.split(anchor).length,2);return client.replace(anchor,fs.readFileSync(path.join(__dirname,'fast-loot-sweep.js'),'utf8')+'\n'+anchor+'\n    if(name===\'scanFastLoot\')return createFastLootSweep(env,read);');}
module.exports={install};

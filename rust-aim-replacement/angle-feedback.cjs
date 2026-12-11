const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function install(client){
 const sent='ι̡ࡄ(ⲟ४ᴎ.Ꮷᚈᴀ([6, ρܙ٢]));';assert.equal(client.split(sent).length,3);client=client.split(sent).join(sent+'\n            globalThis.__standaloneAimAngleSent?.(ρܙ٢,performance.now());');
 const observe='try{globalThis.__standaloneAimOnObservation?.(row,';assert.equal(client.split(observe).length,2);client=client.replace(observe,'try{globalThis.__devastAngleFeedback?.observe(row,І̄︆.ⲅ̜ࡈ.id);globalThis.__standaloneAimOnObservation?.(row,');
 const reset='__standaloneFeed.epoch++; __standaloneFeed.queue=[];';assert.equal(client.split(reset).length,2);client=client.replace(reset,'globalThis.__devastAngleFeedback?.reset();\n  '+reset);
 return client+'\n'+fs.readFileSync(path.join(__dirname,'angle-feedback.js'),'utf8')+`\n(()=>{const feedback=createAngleFeedback(()=>performance.now());globalThis.__devastAngleFeedback=feedback;globalThis.__standaloneAimAngleSent=(degrees,at)=>feedback.sent(degrees,at);})();\n`;
}
module.exports={install};

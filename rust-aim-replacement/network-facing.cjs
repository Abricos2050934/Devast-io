// Use the original encoder, socket, shared angle timestamp and opcode 6.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),parser=require('../tools/parser.cjs');
function install(client){
 const before=fs.readFileSync(path.join(__dirname,'spider-pre-smooth.js'),'utf8'),after=fs.readFileSync(path.join(__dirname,'spider.js'),'utf8');
 assert.equal(client.split(before).length,2,'Reviewed original Spiner');client=client.replace(before,()=>after);
 const tree=parser.parse(client,{ecmaVersion:'latest'}),queue=[tree],matches=[];
 while(queue.length){const n=queue.pop();if(n.type==='FunctionDeclaration'&&['іࡉᴉ','аᚆߎ'].includes(n.id?.name)&&client.slice(n.start,n.end).includes('αܕࡅ')&&client.slice(n.start,n.end).includes('[6, ρܙ٢]'))matches.push(n);for(const v of Object.values(n)){if(Array.isArray(v))queue.push(...v.filter(n=>n?.type));else if(v?.type)queue.push(v);}}
 assert.equal(matches.length,2,'Reviewed native angle senders');
 for(const n of matches.sort((a,b)=>b.start-a.start)){
  let body=client.slice(n.start,n.end);const threshold=n.id.name==='іࡉᴉ'?'ο٨ߎ':'р٩༩';
  body=body.replace(`> ${threshold})`, `> (globalThis.__standaloneAimVector ? 20 : globalThis.__devastSpiderVector ? 40 : ${threshold}))`);
  body=body.replace('if (ρܙ٢ > 2)',`if ((globalThis.__standaloneAimVector || globalThis.__devastSpiderVector) ? Math.floor(((ᴌсࡈ.angle * 180 / Math.PI) % 360 + 360) % 360) !== Math.floor(((ᴑ̍༠ * 180 / Math.PI) % 360 + 360) % 360) : ρܙ٢ > 2)`);
  client=client.slice(0,n.start)+body+client.slice(n.end);
 }
 const anchors=['  ᴌсࡈ.а９ߎ();\n  return ᴌсࡈ.angle;',' ᴌсࡈ.а９ߎ();\n return ᴌсࡈ.angle;'];
 for(const anchor of anchors){assert.equal(client.split(anchor).length,2,'Reviewed synchronous angle API');client=client.replace(anchor,anchor.replace('ᴌсࡈ.а９ߎ();','ᴌсࡈ.а９ߎ();\n if(е͏٠.state===1&&(globalThis.__standaloneAimVector||globalThis.__devastSpiderVector))е͏٠.іࡉᴉ();'));}
 parser.parse(client,{ecmaVersion:'latest'});return client;
}
module.exports={install};

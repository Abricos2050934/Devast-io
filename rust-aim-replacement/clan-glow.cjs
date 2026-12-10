const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),parser=require('../tools/parser.cjs');
function install(client){
 const tree=parser.parse(client,{ecmaVersion:'latest'}),calls=[];
 function scan(n){if(!n?.type)return;
  if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='сߏ٩'&&n.arguments.length===5&&n.arguments[0].name==='Ꮷᴀ̷')calls.push(n);
  for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);
 }
 scan(tree);assert.equal(calls.length,1,'Only the native clan label draw is extended');
 const call=calls[0],args=call.arguments.map(n=>client.slice(n.start,n.end));
 const original=client.slice(call.start,call.end),replacement='(globalThis.__devastDrawClanGlow?globalThis.__devastDrawClanGlow(сߏ٩,'+args[0]+',__responsiveMod.clanColor(ѕޅᚊ.ոι５),'+args.slice(1).join(',')+'):'+original+')';
 const output=client.slice(0,call.start)+replacement+client.slice(call.end)+'\n'+fs.readFileSync(path.join(__dirname,'clan-glow.js'),'utf8');
 parser.parse(output,{ecmaVersion:'latest'});return output;
}
module.exports={install};

// Restore a split declaration for the bounded data decoder; never eval the client.
const fs=require('node:fs');
const parser=require('./parser.cjs');
const {deobfuscate}=require('./updater/decoder.cjs');
const [input,output]=process.argv.slice(2);
if(!input||!output)throw Error('Usage: node tools/decode_uploaded_third.cjs input.js output.js');
let source=fs.readFileSync(input,'utf8');
const ast=parser.parse(source,{ecmaVersion:'latest'}),changes=[],queue=[ast];
while(queue.length){
 const node=queue.pop();
 if(Array.isArray(node.body)){
  const body=node.body;
  for(let i=0;i<body.length;i++){
   const first=body[i];
   if(first.type!=='VariableDeclaration'||first.kind!=='const'||first.declarations.length!==1)continue;
   const init=first.declarations[0].init;
   if(init?.type!=='MemberExpression'||init.object?.type!=='Identifier'||init.property?.type!=='Literal')continue;
   const name=init.object.name;let j=i+1;
   while(j<body.length){const next=body[j],d=next.declarations?.[0];if(next.type!=='VariableDeclaration'||next.kind!=='const'||next.declarations.length!==1||d.init?.type!=='MemberExpression'||d.init.object?.name!==name||d.init.property.type!=='Literal')break;j++;}
   if(j-i>100){for(let k=i+1;k<j;k++)changes.push({start:body[k-1].declarations[0].end,end:body[k].declarations[0].start,text:',\n  '});i=j-1;}
  }
 }
 for(const value of Object.values(node))if(Array.isArray(value))queue.push(...value.filter(v=>v?.type));else if(value?.type)queue.push(value);
}
for(const e of changes.sort((a,b)=>b.start-a.start))source=source.slice(0,e.start)+e.text+source.slice(e.end);
parser.parse(source,{ecmaVersion:'latest'});
const decoded=deobfuscate(source,{cacheDir:'.updater/native-decode-cache-v1'});
fs.writeFileSync(output,decoded.source);
console.log(JSON.stringify({restoredDeclarationSeparators:changes.length,decodedBlocks:decoded.evidence.length,bytes:Buffer.byteLength(decoded.source)}));

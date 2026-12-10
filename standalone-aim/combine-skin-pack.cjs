const fs=require('node:fs'),assert=require('node:assert/strict');

// Select resource-only groups explicitly. Legacy complete game replacements
// cannot be composed with the current embedded client.
function combine(aim,pack,indexes){
 assert.equal(aim.v,1);assert.equal(pack.v,1);
 assert.equal(aim.data.length,1);
 const selected=indexes.map(i=>{assert.ok(Number.isInteger(i)&&pack.data[i],`Unknown group ${i}`);return pack.data[i];});
 assert.ok(selected.length>0&&new Set(indexes).size===indexes.length);
 for(const group of selected)for(const rule of group.rules){
  assert.ok(['normalOverride','fileInject'].includes(rule.type),'Select skin/helper groups without complete game JS overrides');
 }
 const numbers=[aim,pack].flatMap(c=>c.data.flatMap(g=>g.rules.map(r=>Number(/^f(\d+)$/.exec(r.fileId||'')?.[1]||0))));
 let next=Math.max(...numbers)+1000;
 const rules=structuredClone([...aim.data[0].rules,...selected.flatMap(g=>g.rules)]);
 for(const rule of rules)if('fileId' in rule)rule.fileId='f'+next++;
 return {v:1,data:[{...structuredClone(aim.data[0]),id:'d'+next,matchUrl:'https://devast.io/*',on:true,rules}]};
}
if(require.main===module){
 const [aimFile,packFile,outFile,...groups]=process.argv.slice(2);
 if(!outFile||!groups.length)throw Error('Usage: node combine-skin-pack.cjs AIM.json PACK.json OUTPUT.json GROUP_INDEX ...');
 const result=combine(JSON.parse(fs.readFileSync(aimFile)),JSON.parse(fs.readFileSync(packFile)),groups.map(Number));
 fs.writeFileSync(outFile,JSON.stringify(result));
 console.log(JSON.stringify({file:outFile,groups:result.data.length,rules:result.data[0].rules.length,bytes:fs.statSync(outFile).size}));
}
module.exports={combine};

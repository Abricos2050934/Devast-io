// Build a motion patch set against the complete Rust client. Native mod hooks
// are retained; only six anchors touched by those hooks need AST rebasing.
const assert=require('node:assert/strict'),fs=require('node:fs');
const parser=require('../tools/parser.cjs'),{applyPatches,checksum}=require('../tools/motion_auto_loader.cjs');
const profile=require('../resource-override/motion-patches.json');
function walk(node,fn,parent){if(!node?.type)return;fn(node,parent);for(const v of Object.values(node))if(Array.isArray(v))v.forEach(n=>walk(n,fn,node));else if(v?.type)walk(v,fn,node);}
function buildMotion(client,patchList=profile.patches,{skipZoom=false}={}){
 assert.ok(client.includes('__responsiveMod'),'Mod client required');
 const tree=parser.parse(client,{ecmaVersion:'latest'}),nodes=[],parents=new Map();walk(tree,(n,p)=>{nodes.push(n);parents.set(n,p)});
 const unique=(list,label)=>{assert.equal(list.length,1,'Unique motion anchor required: '+label);return list[0]};
 const fn=name=>unique(nodes.filter(n=>n.type==='FunctionDeclaration'&&n.id?.name===name),name);
 const inside=(name,predicate)=>{const f=fn(name);return nodes.filter(n=>n.start>=f.start&&n.end<=f.end&&predicate(n));};
 const patches=[],review=[],edits=[];
 const add=(start,end,after,label)=>{
  // Retain a unique exact text anchor for the lightweight browser loader.
  const before=client.slice(start,end);assert.ok(before&&client.indexOf(before)===start&&client.indexOf(before,start+1)===-1,'Ambiguous '+label);
  patches.push({before,after});edits.push({start,end,text:after});review.push(label);
 };
 for(let i=0;i<patchList.length;i++){
  if(skipZoom&&i===16)continue;
  const p=patchList[i],start=client.indexOf(p.before);
  if(start>=0){add(start,start+p.before.length,p.after,'motion-'+i);continue;}
  if(i===15){
   const calls=inside('ρᚃ︋',n=>n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='аࡈࡂ'&&n.callee.property.name==='ο᠌ܛ'&&n.arguments.length===3&&n.arguments[2].name==='ㅤކ̃');
   assert.equal(calls.length,2,'Both camera interpolation calls required');
   for(const c of calls)add(c.start,c.end,client.slice(c.start,c.arguments[2].start)+'(1-(1-ㅤކ̃)**5)'+client.slice(c.arguments[2].end,c.end),'camera-follow');
  }else if(i===16){
   const assignment=unique(inside('ⲣރࡆ',n=>n.type==='AssignmentExpression'&&n.left.name==='ܐ๒̝'),'zoom');
   assert.equal(assignment.right.type,'CallExpression');assert.equal(assignment.right.arguments.length,3);
   const target=assignment.right.arguments[1];assert.ok(client.slice(target.start,target.end).includes('__responsiveMod.zoomOffset'),'Rust zoom must survive');
   // World rendering restores the native base scale at the end of each frame.
   // Apply only the chosen multiplier; biome/dungeon offsets and impulses must
   // not change it. Keep the unmodified calculation when no mod is installed.
   add(assignment.start,assignment.end,client.slice(assignment.left.start,assignment.left.end)+'=(__responsiveMod?__responsiveMod.zoomOffset(0):('+client.slice(target.start,target.end)+'))','instant-zoom-lock-user-scale');
  }else if(i===33){
   const f=fn('ԁࡇ༨'),statement=f.body.body[0];assert.equal(statement.type,'ExpressionStatement');
   assert.ok(client.slice(statement.start,statement.end).includes('__standaloneAimResetFeed'));
   add(statement.start,statement.end,client.slice(statement.start,statement.end)+'resetMotionMapBuildings(І̄︆.ⲅ̜ࡈ[ㅤ๐︅]);','handshake-keep-mod-hook');
  }else if(i===34){
   const c=unique(inside('ᴑߌ͢',n=>n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.object.name==='ᴌрމ'&&n.callee.property.name==='ϲ̂ߌ'&&n.arguments.length===5),'remove');
   add(c.start,c.end,'(о༨̇===οᚇᚃ&&forgetDestroyedMotionMapBuilding(ոι５,ᴉ︄ߊ,ᅟс̜,ⲟߋܜ),'+client.slice(c.start,c.end)+')','remove-keep-tracking');
  }else if(i===35){
   const d=unique(inside('ᴑߌ͢',n=>n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name==='ᴘ３ࠅ')),'remember-building');
   add(d.start,d.end,'rememberMotionMapBuilding(ոι５,ᴉ︄ߊ,ᅟс̜,ⲟߋܜ);'+client.slice(d.start,d.end),'spawn-keep-tracking');
  }else if(i===36){
   const f=fn('ⲥ̡ࠁ'),guard=f.body.body[0];assert.equal(guard.type,'IfStatement');
   const guardText=client.slice(guard.start,guard.end);assert.ok(guardText.includes('__responsiveMod.highlightMine'));
   const helper=p.after.slice(0,p.after.indexOf('function ⲥ̡ࠁ'));
   add(f.start,guard.end,helper+client.slice(f.start,guard.end)+'if(drawMotionLandmine(ᴀ́༡,ѕޅᚊ,с̉७,р༧ܔ,ᴉ̷̖,ⲣ̝ϲ))return;','mines-keep-rust-control');
  }else throw Error('Unsupported motion anchor '+i);
 }
 const output=applyPatches(client,patches);parser.parse(output,{ecmaVersion:'latest'});
 const manifest={schema:1,source_length:client.length,source_checksum:checksum(client),output_checksum:checksum(output),patches};
 return{output,manifest,review,edits};
}
function verifyMotion(client,manifest,expected){
 assert.equal(manifest.schema,1);assert.equal(manifest.source_length,client.length);assert.equal(manifest.source_checksum,checksum(client));
 const output=applyPatches(client,manifest.patches);assert.equal(checksum(output),manifest.output_checksum);assert.equal(output,expected);
}
module.exports={buildMotion,verifyMotion};
if(require.main===module&&process.argv[2]==='--verify'){const [, , ,input,manifest,output]=process.argv;verifyMotion(fs.readFileSync(input,'utf8'),JSON.parse(fs.readFileSync(manifest)),fs.readFileSync(output,'utf8'));}
else if(require.main===module){const [input,out]=process.argv.slice(2),r=buildMotion(fs.readFileSync(input,'utf8'));fs.writeFileSync(out,JSON.stringify(r.manifest,null,2)+'\n');console.log(JSON.stringify({patches:r.review}));}

// Offline, version-pinned patches for review. This tool does not publish or
// inject the client and does not change any network or currency operation.
const fs = require('node:fs');
const path = require('node:path');
const {analyze,hash} = require('./updater/static.cjs');
const EXPECTED_NATIVE = '6d2ed2575e07807a935259c6ca4d0decfde6817053ee3c1ffe41b6fb8101ce9a';
const EXPECTED_DECODED = '84e33c8f86e2834645d4f1c0396e3f4f091d6ccc731cb33313f7e9e62ae7f3b7';
const SHADOW_REPLACEMENT = `function ᴌ๐̊(с５ᴀ) {
  var image = с５ᴀ.ᅟѕᚃ;
  if (image.аᚆ︇ !== ᴑމ６) return null;
  if (а‌ᴌ.has(image)) return а‌ᴌ.get(image);
  var result = ࡀѕ७(image);
  а‌ᴌ.set(image, result);
  return result;
}`;

function patchCapsAnimation(source) {
  if(source.includes('__capsAnimationAccount'))throw Error('Already patched');
  const a=analyze(source),caps=a.functions[0];
  const step=a.functions.find(n=>n.start>caps?.start&&n.end<caps?.end&&n.id?.name==='ⲟߒ８');
  if(caps?.id?.name!=='ⲟ︍ߌ'||!step)throw Error('Caps animation layout changed');
  const edits=[
    {start:caps.body.start+1,text:'\n  var __capsAnimationAccount = օ９̂;\n'},
    {start:step.body.start+1,text:'\n    if (օ９̂ !== __capsAnimationAccount || օ９̂ === null || օ９̂["caps"] !== ᴀ̜̌) return;\n'}
  ];
  for(const e of edits.sort((x,y)=>y.start-x.start))source=source.slice(0,e.start)+e.text+source.slice(e.start);
  return source;
}

function prepare(source) {
  if(hash(source)!==EXPECTED_DECODED)throw Error('Unsupported decoded native SHA-256');
  const a = analyze(source);
  const fnAt = (start,name) => {
    const fn = a.functions.find(n=>n.start===start && n.id?.name===name);
    if (!fn) throw Error('Unsupported native version: '+name);
    return fn;
  };
  const shadow = fnAt(1921327,'ᴌ๐̊');
  const caps = fnAt(2686586,'ⲟ︍ߌ');
  const step = a.functions.find(n=>n.start>caps.start && n.end<caps.end && n.id?.name==='ⲟߒ８');
  if (!step) throw Error('Caps animation callback not found');
  const cacheDecl = a.nodes.find(n=>n.type==='VariableDeclarator' && n.start===1802788 && n.id.name==='а‌ᴌ');
  const valuesDecl = a.nodes.find(n=>n.type==='VariableDeclarator' && n.start===1802799 && n.id.name==='ϲ༥ᄈ');
  if (cacheDecl?.init?.type!=='ArrayExpression' || valuesDecl?.init?.type!=='ArrayExpression')
    throw Error('Shadow cache layout changed');
  for (const [name,count] of [['а‌ᴌ',4],['ϲ༥ᄈ',3]]) {
    if (a.nodes.filter(n=>n.type==='Identifier'&&n.name===name).length!==count)
      throw Error('Additional shadow-cache consumers require review');
  }
  if (source.includes('__capsAnimationAccount')) throw Error('Already patched');
  const originalShadow = source.slice(shadow.start,shadow.end);
  const patchedShadow = SHADOW_REPLACEMENT;
  const patchedCaps = patchCapsAnimation(source.slice(caps.start,caps.end));
  const valuesStatement=a.parent.get(valuesDecl);
  if(valuesStatement.type!=='VariableDeclaration'||valuesStatement.declarations.length!==1)
    throw Error('Shadow value declaration changed');
  const edits = [
    {start:cacheDecl.init.start,end:cacheDecl.init.end,text:'new WeakMap()'},
    {start:valuesStatement.start,end:valuesStatement.end,text:''},
    {start:shadow.start,end:shadow.end,text:patchedShadow},
    {start:caps.start,end:caps.end,text:patchedCaps}
  ];
  let output=source;
  for(const e of edits.sort((x,y)=>y.start-x.start))
    output=output.slice(0,e.start)+e.text+output.slice(e.end);
  require('./parser.cjs').parse(output,{ecmaVersion:'latest'});
  return {analysis:a,source:output,originalShadow,patchedShadow,
    originalCaps:source.slice(caps.start,caps.end),patchedCaps,
    edits:edits.map(e=>({...e,before:source.slice(e.start,e.end)}))};
}

function main() {
  const [input,directory]=process.argv.slice(2);
  if(!input||!directory)throw Error('Usage: node tools/native_performance_fixes.cjs decoded-game.js output-directory');
  const source=fs.readFileSync(input,'utf8');
  const result=prepare(source);
  fs.mkdirSync(directory,{recursive:true});
  fs.writeFileSync(path.join(directory,'native-reviewed.fixed.js'),result.source);
  fs.writeFileSync(path.join(directory,'reviewed-patches.json'),JSON.stringify({
    scope:'offline reviewed patch candidate, not installed or published; no currency transactions',
    nativeSha256:EXPECTED_NATIVE,inputDecodedSha256:hash(source),outputDecodedSha256:hash(result.source),
    patches:result.edits
  },null,2)+'\n');
  fs.writeFileSync(path.join(directory,'shadow-lookup.fixed.js'),result.patchedShadow+'\n');
  fs.writeFileSync(path.join(directory,'caps-animation.fixed.js'),result.patchedCaps+'\n');
  console.log(JSON.stringify({result:'offline-candidate-written',patches:result.edits.length,outputSha256:hash(result.source)}));
}
if(require.main===module)main();
module.exports={prepare,patchCapsAnimation,SHADOW_REPLACEMENT,EXPECTED_NATIVE,EXPECTED_DECODED};

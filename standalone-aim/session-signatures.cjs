const assert = require('node:assert/strict');
const signers = ['ϲ४̈', 'с̜१', 'ο︆ρ'], flag = 'οބࠁ';
const prefix = '((__visualSignatureState)=>{' + flag + '=0;try{return ';
const suffix = ';}finally{' + flag + '=__visualSignatureState;}})(' + flag + ')';
function signaturePatches(source, tree) {
  const found=[];
  function visit(n) {
    if(!n?.type)return;
    if(n.type==='CallExpression'&&n.callee.type==='Identifier'&&signers.includes(n.callee.name))found.push(n);
    for(const v of Object.values(n))if(Array.isArray(v))v.forEach(x=>{if(x?.type)visit(x)});else if(v?.type)visit(v);
  }
  visit(tree);assert.deepEqual(found.map(n=>n.callee.name),signers);
  return found.flatMap(call=>{
    assert.equal(call.arguments.length,1);assert.equal(call.arguments[0].type,'Identifier');
    return [{id:'signature-before-'+call.callee.name,original_offset:call.start,text:prefix},
      {id:'signature-after-'+call.callee.name,original_offset:call.end,text:suffix}];
  });
}
module.exports={signaturePatches,signers,flag,prefix,suffix};

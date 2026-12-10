// Separate opt-in RO module. The base client contains no motion patch implementation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {buildMotion,verifyMotion}=require('./motion.cjs');
const {applyPatches,checksum}=require('../tools/motion_auto_loader.cjs');
function build(client,out){
 const result=buildMotion(client,undefined,{skipZoom:true});verifyMotion(client,result.manifest,result.output);
 const source=`/* Devast Optional Animations: standalone Resource Override companion */
(()=>{'use strict';
 if(globalThis.__devastOptionalClientPatch)return;
 const manifest=${JSON.stringify(result.manifest)};
 ${checksum.toString()}
 ${applyPatches.toString()}
 const info={state:'ready',enabled:true,patches:0};
 globalThis.__devastOptionalMotionStatus=info;
 globalThis.__devastOptionalClientPatch=Object.freeze({apply(source){
  if(source.length!==manifest.source_length||checksum(source)!==manifest.source_checksum){info.state='incompatible';console.warn('[Devast Animations] This client version is not supported; keeping normal animations.');return source;}
  try{const output=applyPatches(source,manifest.patches);if(checksum(output)!==manifest.output_checksum)throw Error('Patch checksum mismatch');
   info.state='applied';info.patches=36;globalThis.__standaloneMotionInfo=Object.freeze({version:'optional-animations-1',patches:36});return output;
  }catch{info.state='incompatible';console.warn('[Devast Animations] Could not apply optional pack; keeping normal animations.');return source;}
 }});
})();\n`;
 assert.equal(result.manifest.patches.length,37,'Camera patch has two replacements; zoom patch is excluded');
 // The source profile has 36 selected entries; one camera entry produces two edits.
 const config={v:1,data:[{id:'d1200',matchUrl:'https://devast.io/*',on:true,rules:[{type:'fileInject',fileName:'Devast · отключение анимаций (отдельно)',fileId:'f1200',fileType:'js',injectLocation:'head',on:true,file:source}]}]};
 fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'optional-motion.js'),source);fs.writeFileSync(path.join(out,'Devast-io-Animations-Optional.json'),JSON.stringify(config,null,2)+'\n');
 return {...result,source,config};
}
module.exports={build};

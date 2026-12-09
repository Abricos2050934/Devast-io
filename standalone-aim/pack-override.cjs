const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const parser=require('./parser.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function packClient(client,url,firstFileId=600) {
  const packed=zlib.gzipSync(client,{level:9}).toString('base64');
  const chunks=packed.match(/.{1,650000}/g),key=sha(client).slice(0,16);
  const paths=chunks.map((_,i)=>'/js/standalone-aim-'+key+'.part'+i+'.js');
  const bootstrap='/* Standalone Visual Aim: embedded, bounded Resource Override parts */\nglobalThis.__standaloneAimPacked={chunks:[]};\ndocument.write('+JSON.stringify(paths.map(p=>'<script src="'+p+'"></script>').join(''))+');\n';
  const inflater=fs.readFileSync(path.join(__dirname,'vendor/pako/inflate.min.js'),'utf8');
  const runner='\n;(function(){\nconst module={exports:{}},exports=module.exports;\n'+inflater+
    '\nconst binary=atob(globalThis.__standaloneAimPacked.chunks.join(""));\n'+
    'const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));\n'+
    'const source=module.exports.ungzip(bytes,{to:"string"});\n'+
    'delete globalThis.__standaloneAimPacked;\n'+
    '(0,eval)(source+'+JSON.stringify('\n//# sourceURL='+url.href)+');\n})();\n';
  const files=[bootstrap,...chunks.map((s,i)=>'globalThis.__standaloneAimPacked.chunks.push('+JSON.stringify(s)+');\n'+(i===chunks.length-1?runner:''))];
  const targets=[url.pathname,...paths];
  const rules=files.map((file,i)=>({type:'fileOverride',match:'**://devast.io'+targets[i]+'*',on:true,fileId:'f'+(firstFileId+i),file}));
  for(const rule of rules){parser.parse(rule.file,{ecmaVersion:'latest'});assert.ok(4*Math.ceil(Buffer.byteLength(rule.file)/3)+60<1500000);}
  return {override:{v:1,data:[{id:'d'+firstFileId,matchUrl:'https://devast.io/*',on:true,rules}]},files,rules,inflater};
}
module.exports={packClient,sha};

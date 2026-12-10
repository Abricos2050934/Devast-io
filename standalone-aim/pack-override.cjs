const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const parser=require('./parser.cjs');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function packClient(client,url,firstFileId=600,{isolated=false,clientPatch=false}={}) {
  const packed=zlib.gzipSync(client,{level:9}).toString('base64');
  const chunks=packed.match(/.{1,650000}/g),key=sha(client).slice(0,16);
  const paths=chunks.map((_,i)=>isolated?'/__standalone_aim/'+key+'/part'+i+'.js':'/js/standalone-aim-'+key+'.part'+i+'.js');
  const storage=isolated?'globalThis['+JSON.stringify('__standaloneAimPacked_'+key)+']':'globalThis.__standaloneAimPacked';
  const bootstrap=isolated?`/* Standalone Visual Aim: isolated resource loader */
(function(){
  const existing=${storage};
  if(existing&&existing.state!=='failed')return;
  const buffer=${storage}={chunks:[],state:'loading',client:${JSON.stringify(key)}};
  globalThis.__standaloneAimLoadState=buffer;
  const paths=${JSON.stringify(paths)};
  let index=0;
  function next(){
    if(index>=paths.length)return;
    const script=document.createElement('script');
    script.src=paths[index++];script.async=false;
    script.onload=()=>{script.remove();next();};
    script.onerror=()=>{buffer.state='failed';buffer.error='Could not load '+script.src;console.error('[Standalone Aim]',buffer.error);script.remove();};
    (document.head||document.documentElement).appendChild(script);
  }
  next();
})();\n`:'/* Standalone Visual Aim: embedded, bounded Resource Override parts */\nglobalThis.__standaloneAimPacked={chunks:[]};\ndocument.write('+JSON.stringify(paths.map(p=>'<script src="'+p+'"></script>').join(''))+');\n';
  const inflater=fs.readFileSync(path.join(__dirname,'vendor/pako/inflate.min.js'),'utf8');
  const runner='\n;(function(){\nconst module={exports:{}},exports=module.exports;\n'+inflater+
    '\nconst binary=atob('+storage+'.chunks.join(""));\n'+
    'const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));\n'+
    (clientPatch?'let':'const')+' source=module.exports.ungzip(bytes,{to:"string"});\n'+
    (clientPatch?'const extension=globalThis.__devastOptionalClientPatch;if(extension&&typeof extension.apply==="function"){source=extension.apply(source);if(typeof source!=="string")throw Error("Invalid optional client module");}\n':'')+
    (isolated?storage+'.chunks=[];'+storage+'.state="executing";\n':'delete globalThis.__standaloneAimPacked;\n')+
    '(0,eval)(source+'+JSON.stringify('\n//# sourceURL='+url.href)+');\n})();\n';
  const complete=isolated?'\n'+storage+'.state="loaded";\n':'';
  const files=[bootstrap,...chunks.map((s,i)=>storage+'.chunks.push('+JSON.stringify(s)+');\n'+(i===chunks.length-1?runner+complete:''))];
  const targets=[url.pathname,...paths];
  const rules=files.map((file,i)=>({type:'fileOverride',match:'**://devast.io'+targets[i]+(isolated?'':'*'),on:true,fileId:'f'+(firstFileId+i),file}));
  for(const rule of rules){parser.parse(rule.file,{ecmaVersion:'latest'});assert.ok(4*Math.ceil(Buffer.byteLength(rule.file)/3)+60<1500000);}
  return {override:{v:1,data:[{id:'d'+firstFileId,matchUrl:'https://devast.io/*',on:true,rules}]},files,rules,inflater};
}
module.exports={packClient,sha};

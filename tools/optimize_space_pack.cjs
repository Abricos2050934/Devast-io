// Rebuild the user's Resource Override pack without changing texture pixels,
// sprite dimensions, the game's networking, or its executable JavaScript.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
const signature=Buffer.from('89504e470d0a1a0a','hex');
const crcTable=Array.from({length:256},(_,v)=>{for(let k=0;k<8;k++)v=v&1?0xedb88320^(v>>>1):v>>>1;return v>>>0;});
function crc(bytes){let v=0xffffffff;for(const n of bytes)v=crcTable[(v^n)&255]^(v>>>8);return (v^0xffffffff)>>>0;}
function chunk(type,data){const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length);out.write(type,4,'ascii');data.copy(out,8);out.writeUInt32BE(crc(out.subarray(4,-4)),out.length-4);return out;}
function chunks(bytes){
 if(!bytes.subarray(0,8).equals(signature))throw Error('Expected PNG');
 const rows=[];let at=8;
 while(at<bytes.length){
  if(at+12>bytes.length)throw Error('Truncated PNG');
  const length=bytes.readUInt32BE(at),end=at+12+length;if(end>bytes.length)throw Error('Truncated PNG chunk');
  const type=bytes.toString('ascii',at+4,at+8),data=bytes.subarray(at+8,end-4);
  if(crc(bytes.subarray(at+4,end-4))!==bytes.readUInt32BE(end-4))throw Error('PNG checksum mismatch: '+type);
  rows.push({type,data,encoded:bytes.subarray(at,end)});at=end;
 }
 if(rows[0]?.type!=='IHDR'||rows.at(-1)?.type!=='IEND')throw Error('Invalid PNG chunk sequence');
 return rows;
}
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function optimizePng(bytes){
 const parts=chunks(bytes),original=Buffer.concat(parts.filter(c=>c.type==='IDAT').map(c=>c.data));
 const raw=zlib.inflateSync(original,{maxOutputLength:64*1024*1024});
 const options=[zlib.constants.Z_DEFAULT_STRATEGY,zlib.constants.Z_FILTERED,zlib.constants.Z_RLE];
 let compressed=original;
 for(const strategy of options){const next=zlib.deflateSync(raw,{level:9,strategy});if(next.length<compressed.length)compressed=next;}
 const out=[signature];let inserted=false;
 for(const part of parts){
  if(['tEXt','zTXt','iTXt','tIME'].includes(part.type))continue;
  if(part.type==='IDAT'){if(!inserted){out.push(chunk('IDAT',compressed));inserted=true;}continue;}
  out.push(part.encoded);
 }
 const candidate=Buffer.concat(out),result=candidate.length<bytes.length?candidate:bytes;
 const verified=zlib.inflateSync(Buffer.concat(chunks(result).filter(c=>c.type==='IDAT').map(c=>c.data)));
 if(!verified.equals(raw))throw Error('Lossless PNG verification failed');
 return {bytes:result,filteredPixelSha256:hash(raw),width:parts[0].data.readUInt32BE(0),height:parts[0].data.readUInt32BE(4)};
}
function canonicalAssetUrl(value){
 if(!value.startsWith('https://github.com/'))return value;
 const url=new URL(value);if([...url.searchParams.keys()].some(k=>k!=='raw'))return value;
 const m=url.pathname.match(/^\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(?:refs\/heads\/)?(main|master)\/(.+)$/);
 return m?'https://raw.githubusercontent.com/'+m.slice(1).join('/'):value;
}
function optimizePack(input,skinSource){
 const source=JSON.parse(input),output=JSON.parse(input),memo=new Map(),images=[],links=[];let imageBefore=0,imageAfter=0;
 const report={scope:'resource pack and its own local-visual draw wrapper; no game protocol patches',inputSha256:hash(input),images,links};
 let ownScripts=0;
 for(const group of output.data||[])for(const rule of group.rules||[]){
  if(rule.fileName==='space_local_skins.js'&&rule.fileType==='js'){
   if(!/function enableLocalDraw\(/.test(rule.file)||!/function useSkin\(/.test(rule.file))throw Error('Unsupported local skin script');
   rule.file=skinSource;ownScripts++;
  }
  if(rule.type!=='normalOverride'||typeof rule.replace!=='string')continue;
  if(rule.replace.startsWith('data:image/png;base64,')){
   const bytes=Buffer.from(rule.replace.split(',')[1],'base64'),key=hash(bytes);
   if(!memo.has(key))memo.set(key,optimizePng(bytes));
   const next=memo.get(key);imageBefore+=bytes.length;imageAfter+=next.bytes.length;
   rule.replace='data:image/png;base64,'+next.bytes.toString('base64');
   images.push({match:rule.match,beforeBytes:bytes.length,afterBytes:next.bytes.length,width:next.width,height:next.height,filteredPixelSha256:next.filteredPixelSha256});
  }else{
   const next=canonicalAssetUrl(rule.replace);
   if(next!==rule.replace){links.push({match:rule.match,before:rule.replace,after:next});rule.replace=next;}
  }
 }
 if(ownScripts!==1)throw Error('Expected one local-visual skin script, got '+ownScripts);
 const result=JSON.stringify(output)+'\n';
 Object.assign(report,{rulesBefore:source.data.reduce((n,g)=>n+g.rules.length,0),rulesAfter:output.data.reduce((n,g)=>n+g.rules.length,0),
  inputBytes:Buffer.byteLength(input),outputBytes:Buffer.byteLength(result),embeddedPngBytesBefore:imageBefore,embeddedPngBytesAfter:imageAfter,
  uniqueEmbeddedPngs:memo.size,textureDimensionsUnchanged:true,filteredPixelDataUnchanged:true,outputSha256:hash(result)});
 return {json:result,report};
}
if(require.main===module){
 const [input,dir]=process.argv.slice(2);if(!input||!dir)throw Error('Usage: node tools/optimize_space_pack.cjs input.json output-directory');
 const skinSource=fs.readFileSync(path.join(__dirname,'../resource-packs/space-local-skins.js'),'utf8');
 require('./parser.cjs').parse(skinSource,{ecmaVersion:'latest'});
 const built=optimizePack(fs.readFileSync(input,'utf8'),skinSource);fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,'space_pack_v21_optimized.json'),built.json);
 fs.writeFileSync(path.join(dir,'pack-audit.json'),JSON.stringify(built.report,null,2)+'\n');
 console.log(JSON.stringify(Object.fromEntries(Object.entries(built.report).filter(([key])=>!['images','links'].includes(key))),null,2));
}
module.exports={chunks,chunk,optimizePng,canonicalAssetUrl,optimizePack};

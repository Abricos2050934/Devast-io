const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const {chunks,chunk,optimizePng,canonicalAssetUrl}=require('../tools/optimize_space_pack.cjs');
test('PNG optimization preserves the exact image scanlines, dimensions and colour metadata',()=>{
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(4,0);ihdr.writeUInt32BE(2,4);ihdr[8]=8;ihdr[9]=6;
 const pixels=Buffer.from(Array.from({length:34},(_,i)=>i%17===0?0:(i*7)%256));
 const gamma=Buffer.alloc(4);gamma.writeUInt32BE(45455);
 const original=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('gAMA',gamma),chunk('tEXt',Buffer.from('Comment\0metadata')),chunk('IDAT',zlib.deflateSync(pixels,{level:0})),chunk('IEND',Buffer.alloc(0))]);
 const optimized=optimizePng(original),parts=chunks(optimized.bytes);
 assert.equal(optimized.width,4);assert.equal(optimized.height,2);assert.ok(optimized.bytes.length<original.length);
 assert.deepEqual(parts.find(c=>c.type==='IHDR').data,ihdr);assert.deepEqual(parts.find(c=>c.type==='gAMA').data,gamma);
 assert.deepEqual(zlib.inflateSync(Buffer.concat(parts.filter(c=>c.type==='IDAT').map(c=>c.data))),pixels);
 assert.ok(!parts.some(c=>c.type==='tEXt'));
 const broken=Buffer.from(original);broken[broken.length-1]^=1;assert.throws(()=>optimizePng(broken),/checksum/);
});
test('only equivalent public GitHub asset URLs are canonicalized',()=>{
 assert.equal(canonicalAssetUrl('https://github.com/owner/repo/blob/main/a%20b.png?raw=true'),'https://raw.githubusercontent.com/owner/repo/main/a%20b.png');
 for(const url of ['https://example.com/a.png','https://github.com/a/b/blob/main/c.png?token=secret','https://github.com/a/b/blob/release/v2/c.png'])assert.equal(canonicalAssetUrl(url),url);
});

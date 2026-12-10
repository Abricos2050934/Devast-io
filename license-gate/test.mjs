import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';import {fixture} from './fixture.mjs';
const require=createRequire(import.meta.url),{build}=require('./build-loader.cjs');
test('loader contains only the key form and service endpoint, never a game payload or key list',()=>{
 const r=build('https://license.test');assert.equal(r.config.data[0].rules.length,1);assert.ok(r.source.length<10000);assert.ok(!r.source.includes('__standaloneAimPacked'));assert.ok(!r.source.includes('AGFzbQ'));assert.ok(!r.source.includes('DVK_'));assert.ok(r.source.includes("credentials:'omit'"));assert.throws(()=>build('http://evil.example'),/HTTPS/);
});
test('no bundle can be fetched without a valid license and one-time session',async()=>{
 const f=await fixture();try{
  await f.upload();for(const route of ['/api/bundle','/client.js','/releases/current.js','/.git/config']){const r=await f.request(route);assert.ok([401,404].includes(r.status));assert.ok(!(await r.text()).includes('__licenseFixtureBoots'));}assert.equal(f.storage.reads,0);
  for(const key of ['', 'not-a-key','DVK_'+ 'x'.repeat(43)]){const r=await f.session(key);assert.equal(r.status,403);}assert.equal(f.storage.reads,0);
  const license=await f.key(),auth=await(await f.session(license.key)).json();const results=await Promise.all([f.request('/api/bundle',{headers:{Authorization:'Bearer '+auth.token}}),f.request('/api/bundle',{headers:{Authorization:'Bearer '+auth.token}})]);assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);const good=results.find(r=>r.status===200);assert.ok((await good.text()).includes('__licenseFixtureBoots'));assert.match(good.headers.get('Cache-Control'),/no-store/);
 }finally{f.close();}
});
test('license secrets are stored only as keyed hashes; listing never returns plaintext keys',async()=>{
 const f=await fixture();try{const key=await f.key();const row=f.sqlite.prepare('SELECT * FROM licenses').get();assert.equal(row.key_hash.length,64);assert.ok(!JSON.stringify(row).includes(key.key));const r=await f.request('/api/admin/keys',{headers:f.adminHeaders});assert.ok(!(await r.text()).includes(key.key));assert.equal((await f.request('/api/admin/keys')).status,401);assert.equal((await f.key(new Date(f.time()-1000).toISOString())).error,'invalid_expiry');}finally{f.close();}
});
test('expired, revoked, cross-origin and expired-session grants cannot load a bundle',async()=>{
 const f=await fixture();try{await f.upload();const expiring=await f.key(new Date(f.time()+1000).toISOString());const old=await(await f.session(expiring.key)).json();f.advance(1001);assert.equal((await f.session(expiring.key)).status,403);assert.equal((await f.request('/api/bundle',{headers:{Authorization:'Bearer '+old.token}})).status,401);
  const active=await f.key(),auth=await(await f.session(active.key)).json();assert.equal((await f.request('/api/bundle',{headers:{Authorization:'Bearer '+auth.token,Origin:'https://evil.example'}})).status,403);
  await f.request('/api/admin/keys/'+active.license.id+'/revoke',{method:'POST',headers:f.adminHeaders});assert.equal((await f.request('/api/bundle',{headers:{Authorization:'Bearer '+auth.token}})).status,401);assert.equal((await f.session(active.key)).status,403);
  const fresh=await f.key(),session=await(await f.session(fresh.key)).json();f.advance(60001);assert.equal((await f.request('/api/bundle',{headers:{Authorization:'Bearer '+session.token}})).status,401);
 }finally{f.close();}
});
test('sessions stay pinned to a verified release during updates',async()=>{
 const f=await fixture();try{await f.upload('globalThis.releaseVersion="first";');const k=await f.key(),a=await(await f.session(k.key)).json();await f.upload('globalThis.releaseVersion="second";');const b=await(await f.session(k.key)).json();assert.notEqual(a.sha256,b.sha256);const first=await f.request('/api/bundle',{headers:{Authorization:'Bearer '+a.token}});assert.match(await first.text(),/first/);const second=await f.request('/api/bundle',{headers:{Authorization:'Bearer '+b.token}});assert.match(await second.text(),/second/);}finally{f.close();}
});
test('invalid attempts, oversized requests and malformed JSON fail closed',async()=>{
 const f=await fixture();try{for(let i=0;i<20;i++)assert.equal((await f.session('invalid')).status,403);assert.equal((await f.session('invalid')).status,429);f.advance(60001);const bad=await f.request('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'null'});assert.equal(bad.status,400);const large=await f.request('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'x'.repeat(3000)});assert.equal(large.status,413);assert.equal(f.storage.reads,0);}finally{f.close();}
});

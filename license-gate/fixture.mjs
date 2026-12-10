import {DatabaseSync} from 'node:sqlite';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createApp,sha256} from './worker.mjs';
export async function fixture(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec('PRAGMA foreign_keys=ON');const root=path.dirname(fileURLToPath(import.meta.url));for(const file of fs.readdirSync(path.join(root,'drizzle')).sort())sqlite.exec(fs.readFileSync(path.join(root,'drizzle',file),'utf8'));
 function statement(sql,params=[]){return {bind(...values){return statement(sql,values);},async first(){return sqlite.prepare(sql).get(...params)||null;},async all(){return {results:sqlite.prepare(sql).all(...params)};},async run(){return sqlite.prepare(sql).run(...params);}};}
 const objects=new Map(),storage={reads:0,async put(key,bytes,options){objects.set(key,{bytes:new Uint8Array(bytes),options});},async get(key){storage.reads++;const item=objects.get(key);return item?{body:new Blob([item.bytes]).stream()}:null;}};
 const admin='TEST_ADMIN_'+crypto.randomUUID(),env={DB:{prepare:sql=>statement(sql),async batch(statements){sqlite.exec('BEGIN');try{const result=[];for(const stmt of statements)result.push(await stmt.run());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}},BUNDLES:storage,KEY_PEPPER:'TEST_PEPPER_'+crypto.randomUUID(),ADMIN_TOKEN_HASH:await sha256(admin)};
 let clock=1800000000000;const app=createApp({now:()=>clock});
 async function request(route,options={}){const headers=new Headers({Origin:'https://devast.io',...options.headers});return app.fetch(new Request('https://license.test'+route,{...options,headers}),env,{waitUntil(p){p.catch(()=>{});}});}
 const adminHeaders={Authorization:'Bearer '+admin};
 async function key(expiresAt=null){const response=await request('/api/admin/keys',{method:'POST',headers:{...adminHeaders,'Content-Type':'application/json'},body:JSON.stringify({label:'Test player',expiresAt})});return response.json();}
 async function upload(source='globalThis.__licenseFixtureBoots=(globalThis.__licenseFixtureBoots||0)+1;'){return request('/api/admin/release',{method:'POST',headers:{...adminHeaders,'Content-Type':'application/javascript','X-Release-Version':'test'},body:source});}
 async function session(key){return request('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});}
 return {app,env,sqlite,storage,objects,request,key,upload,session,adminHeaders,time:()=>clock,advance:ms=>{clock+=ms;},close:()=>sqlite.close()};
}

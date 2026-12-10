const ADMIN_HTML=/*__ADMIN_HTML__*/'';
const MAX_BUNDLE=10*1024*1024;
const enc=new TextEncoder();
const random=()=>{const bytes=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');};
export const sha256=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof value==='string'?enc.encode(value):value)),b=>b.toString(16).padStart(2,'0')).join('');
async function fingerprint(env,value){
 if(!env.KEY_PEPPER)throw Error('missing_config');
 const key=await crypto.subtle.importKey('raw',enc.encode(env.KEY_PEPPER),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
}
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let mismatch=0;for(let i=0;i<a.length;i++)mismatch|=a.charCodeAt(i)^b.charCodeAt(i);return mismatch===0;}
class Failure extends Error {constructor(status,code){super(code);this.status=status;this.code=code;}}
const reject=(status,code)=>{throw new Failure(status,code);};
async function boundedBody(request,limit){
 const size=request.headers.get('Content-Length');if(size!==null&&Number(size)>limit)reject(413,'request_too_large');
 if(!request.body)return new Uint8Array();const reader=request.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();reject(413,'request_too_large');}chunks.push(value);}}
 finally{reader.releaseLock();}
 const data=new Uint8Array(total);let offset=0;for(const chunk of chunks){data.set(chunk,offset);offset+=chunk.length;}return data;
}
async function readJson(request,limit=2048){
 if(!request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))reject(415,'json_required');
 try{const value=JSON.parse(new TextDecoder().decode(await boundedBody(request,limit)));if(!value||typeof value!=='object'||Array.isArray(value))reject(400,'invalid_request');return value;}catch(e){if(e instanceof Failure)throw e;reject(400,'invalid_request');}
}
export function createApp({now=()=>Date.now()}={}){
 return {async fetch(request,env,ctx){
  const url=new URL(request.url),origin=request.headers.get('Origin');
  const allowed=origin===url.origin||origin==='https://devast.io'||origin==='https://www.devast.io';
  const headers={'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Origin'};
  if(allowed){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Headers']='Authorization, Content-Type, X-Release-Version';headers['Access-Control-Allow-Methods']='GET, POST, OPTIONS';}
  const json=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8',...extra}});
  try{
   if(origin&&!allowed)reject(403,'origin_denied');
   if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
   if(url.pathname==='/'&&request.method==='GET'){
    const nonce=random();return new Response(ADMIN_HTML.replaceAll('__NONCE__',nonce),{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`}});
   }
   if(url.pathname==='/api/health'&&request.method==='GET')return json({ok:true});
   if(!env.DB||!env.BUNDLES||!env.KEY_PEPPER||!env.ADMIN_TOKEN_HASH)reject(503,'service_unavailable');
   const time=now();
   async function throttle(prefix,limit=20){
    const address=request.headers.get('CF-Connecting-IP')||'unavailable';
    const bucket=prefix+':'+await fingerprint(env,'ip:'+address);
    const row=await env.DB.prepare('INSERT INTO rate_limits(bucket,window_start,attempts) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET attempts=CASE WHEN ?-window_start>=60000 THEN 1 ELSE attempts+1 END,window_start=CASE WHEN ?-window_start>=60000 THEN ? ELSE window_start END RETURNING attempts').bind(bucket,time,time,time,time).first();
    if(row.attempts>limit)reject(429,'too_many_attempts');
   }
   if(url.pathname.startsWith('/api/admin/')){
    const bearer=request.headers.get('Authorization')||'';
    if(!bearer.startsWith('Bearer ')||!equal(await sha256(bearer.slice(7)),env.ADMIN_TOKEN_HASH)){await throttle('admin',10);reject(401,'admin_required');}
    if(url.pathname==='/api/admin/keys'&&request.method==='GET'){
     const rows=await env.DB.prepare('SELECT id,label,hint,created_at,expires_at,revoked_at FROM licenses ORDER BY created_at DESC LIMIT 200').all();return json({keys:rows.results});
    }
    if(url.pathname==='/api/admin/keys'&&request.method==='POST'){
     const data=await readJson(request);const label=typeof data.label==='string'?data.label.trim().slice(0,80):'';
     const expiry=data.expiresAt===null||data.expiresAt===undefined?null:Date.parse(data.expiresAt);
     if(expiry!==null&&(!Number.isFinite(expiry)||expiry<=time||expiry>time+3650*86400000))reject(400,'invalid_expiry');
     const key='DVK_'+random(),id=crypto.randomUUID(),hint=key.slice(-6);
     await env.DB.prepare('INSERT INTO licenses(id,key_hash,label,hint,created_at,expires_at) VALUES(?,?,?,?,?,?)').bind(id,await fingerprint(env,'key:'+key),label,hint,time,expiry).run();
     return json({key,license:{id,label,hint,created_at:time,expires_at:expiry,revoked_at:null}},201);
    }
    const revoke=url.pathname.match(/^\/api\/admin\/keys\/([a-f0-9-]{36})\/revoke$/);
    if(revoke&&request.method==='POST'){
     const row=await env.DB.prepare('UPDATE licenses SET revoked_at=COALESCE(revoked_at,?) WHERE id=? RETURNING id').bind(time,revoke[1]).first();if(!row)reject(404,'not_found');return json({revoked:true});
    }
    if(url.pathname==='/api/admin/release'&&request.method==='GET')return json({release:await env.DB.prepare('SELECT sha,version,size,created_at FROM releases WHERE active=1').first()});
    if(url.pathname==='/api/admin/release'&&request.method==='POST'){
     if(!/^(application|text)\/javascript(?:;|$)/i.test(request.headers.get('Content-Type')||''))reject(415,'javascript_required');
     const version=request.headers.get('X-Release-Version')||'';if(!/^[A-Za-z0-9._-]{1,48}$/.test(version))reject(400,'invalid_version');
     const bytes=await boundedBody(request,MAX_BUNDLE);if(bytes.length<10)reject(400,'empty_bundle');const sha=await sha256(bytes);
     await env.BUNDLES.put('releases/'+sha+'.js',bytes,{httpMetadata:{contentType:'application/javascript; charset=utf-8'},customMetadata:{sha256:sha,version}});
     await env.DB.batch([env.DB.prepare('UPDATE releases SET active=0 WHERE active=1'),env.DB.prepare('INSERT INTO releases(sha,version,size,created_at,active) VALUES(?,?,?,?,1) ON CONFLICT(sha) DO UPDATE SET version=excluded.version,active=1').bind(sha,version,bytes.length,time)]);
     return json({sha,version,size:bytes.length},201);
    }
    reject(404,'not_found');
   }
   if(url.pathname==='/api/session'&&request.method==='POST'){
    if(!allowed)reject(403,'origin_required');await throttle('session');const data=await readJson(request);
    if(typeof data.key!=='string'||!/^DVK_[A-Za-z0-9_-]{43}$/.test(data.key))reject(403,'invalid_key');
    const license=await env.DB.prepare('SELECT id FROM licenses WHERE key_hash=? AND revoked_at IS NULL AND (expires_at IS NULL OR expires_at>?)').bind(await fingerprint(env,'key:'+data.key),time).first();if(!license)reject(403,'invalid_key');
    const release=await env.DB.prepare('SELECT sha,version,size FROM releases WHERE active=1').first();if(!release)reject(503,'release_unavailable');
    const token=random(),expiresAt=time+60000;
    await env.DB.prepare('INSERT INTO sessions(token_hash,license_id,release_sha,origin,expires_at) VALUES(?,?,?,?,?)').bind(await fingerprint(env,'session:'+token),license.id,release.sha,origin,expiresAt).run();
    const cleanup=env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE expires_at<?').bind(time-86400000),env.DB.prepare('DELETE FROM rate_limits WHERE window_start<?').bind(time-86400000)]).catch(()=>{});ctx?.waitUntil?.(cleanup);
    return json({token,expiresAt,sha256:release.sha,version:release.version,size:release.size});
   }
   if(url.pathname==='/api/bundle'&&request.method==='GET'){
    if(!allowed)reject(403,'origin_required');const auth=request.headers.get('Authorization')||'';
    if(!/^Bearer [A-Za-z0-9_-]{43}$/.test(auth))reject(401,'session_required');
    const row=await env.DB.prepare('UPDATE sessions SET used_at=? WHERE token_hash=? AND expires_at>? AND used_at IS NULL AND origin=? AND EXISTS(SELECT 1 FROM licenses l WHERE l.id=sessions.license_id AND l.revoked_at IS NULL AND (l.expires_at IS NULL OR l.expires_at>?)) RETURNING release_sha').bind(time,await fingerprint(env,'session:'+auth.slice(7)),time,origin,time).first();if(!row)reject(401,'session_required');
    const object=await env.BUNDLES.get('releases/'+row.release_sha+'.js');if(!object)reject(503,'release_unavailable');
    return new Response(object.body,{headers:{...headers,'Content-Type':'application/javascript; charset=utf-8'}});
   }
   reject(404,'not_found');
  }catch(e){if(e instanceof Failure)return json({error:e.code},e.status,e.status===429?{'Retry-After':'60'}:{});console.error('license_service_failure');return json({error:'service_unavailable'},503);}
 }};
}
export default createApp();

const PAGE=/*ADMIN_PAGE*/'';
const BRIDGE=/*BRIDGE_PAGE*/'';
const encoder=new TextEncoder();
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
export const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof value==='string'?encoder.encode(value):value)),v=>v.toString(16).padStart(2,'0')).join('');
async function keyed(env,value){const k=await crypto.subtle.importKey('raw',encoder.encode(env.GATE_PEPPER),{name:'HMAC',hash:'SHA-256'},false,['sign']);return Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',k,encoder.encode(value))),v=>v.toString(16).padStart(2,'0')).join('');}
function same(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
class Denied extends Error{constructor(status,code){super(code);this.status=status;}}
const deny=(status,code)=>{throw new Denied(status,code);};
async function body(req,limit){if(Number(req.headers.get('Content-Length'))>limit)deny(413,'too_large');const chunks=[];let total=0;const reader=req.body?.getReader();if(!reader)return new Uint8Array();try{for(;;){const r=await reader.read();if(r.done)break;total+=r.value.length;if(total>limit){await reader.cancel();deny(413,'too_large');}chunks.push(r.value);}}finally{reader.releaseLock();}const bytes=new Uint8Array(total);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}return bytes;}
async function object(req){if(!req.headers.get('Content-Type')?.startsWith('application/json'))deny(415,'json_required');let x;try{x=JSON.parse(new TextDecoder().decode(await body(req,2048)));}catch(e){if(e instanceof Denied)throw e;deny(400,'invalid_json');}if(!x||typeof x!=='object'||Array.isArray(x))deny(400,'invalid_json');return x;}
export function application({clock=()=>Date.now()}={}){return {async fetch(req,env,ctx){
 const url=new URL(req.url),origin=req.headers.get('Origin'),permitted=origin===url.origin||origin==='https://devast.io'||origin==='https://www.devast.io';
 const h={'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Vary':'Origin'};
 if(permitted)Object.assign(h,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization, X-Build-Version'});
 const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{...h,'Content-Type':'application/json; charset=utf-8'}});
 try{
  if(origin&&!permitted)deny(403,'origin_denied');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
  if(url.pathname==='/health'&&req.method==='GET')return json({ok:true,version:2});
  if(url.pathname==='/connect'&&req.method==='GET'){const nonce=token();return new Response(BRIDGE.replaceAll('__NONCE__',nonce),{headers:{...h,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors https://devast.io https://www.devast.io`}});}
  if(url.pathname==='/'&&req.method==='GET'){const nonce=token();return new Response(PAGE.replaceAll('__NONCE__',nonce),{headers:{...h,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`}});}
  if(!env.DB||!env.BUCKET||!env.GATE_PEPPER||!env.GATE_ADMIN_HASH)deny(503,'unavailable');
  const now=clock();
  async function limit(area,max){const ip=req.headers.get('CF-Connecting-IP')||'unknown';const key=await keyed(env,'limit:'+area+':'+ip);const row=await env.DB.prepare('INSERT INTO gate_limits(digest,started,attempts) VALUES(?,?,1) ON CONFLICT(digest) DO UPDATE SET attempts=CASE WHEN ?-started>=60000 THEN 1 ELSE attempts+1 END,started=CASE WHEN ?-started>=60000 THEN ? ELSE started END RETURNING attempts').bind(key,now,now,now,now).first();if(row.attempts>max)deny(429,'rate_limited');}
  if(url.pathname.startsWith('/manage/')){
   const auth=req.headers.get('Authorization')||'';
   if(!auth.startsWith('Bearer ')||!same(await digest(auth.slice(7)),env.GATE_ADMIN_HASH)){await limit('manage',8);deny(401,'admin_required');}
   if(url.pathname==='/manage/keys'&&req.method==='GET'){const r=await env.DB.prepare('SELECT id,label,hint,created,expires,revoked FROM gate_keys ORDER BY created DESC LIMIT 300').all();return json({keys:r.results});}
   if(url.pathname==='/manage/keys'&&req.method==='POST'){
    const data=await object(req);const label=typeof data.label==='string'?data.label.trim().slice(0,100):'';
    const expires=data.expires===null?null:Date.parse(data.expires);
    if(expires!==null&&(!Number.isFinite(expires)||expires<=now||expires>now+86400000*3650))deny(400,'invalid_expiry');
    const key='DV2_'+token(),id=crypto.randomUUID(),hint=key.slice(-8);
    await env.DB.prepare('INSERT INTO gate_keys(id,digest,label,hint,created,expires) VALUES(?,?,?,?,?,?)').bind(id,await keyed(env,'key:'+key),label,hint,now,expires).run();
    return json({key,entry:{id,label,hint,created:now,expires,revoked:null}},201);
   }
   const revoke=url.pathname.match(/^\/manage\/keys\/([a-f0-9-]{36})\/revoke$/);
   if(revoke&&req.method==='POST'){const row=await env.DB.prepare('UPDATE gate_keys SET revoked=COALESCE(revoked,?) WHERE id=? RETURNING id').bind(now,revoke[1]).first();if(!row)deny(404,'missing');return json({ok:true});}
   if(url.pathname==='/manage/build'&&req.method==='GET')return json({build:await env.DB.prepare('SELECT digest,version,bytes,created FROM gate_releases WHERE active=1').first()});
   if(url.pathname==='/manage/build'&&req.method==='POST'){
    if(!/^application\/javascript(?:;|$)/i.test(req.headers.get('Content-Type')||''))deny(415,'javascript_required');
    const version=req.headers.get('X-Build-Version');if(!/^[A-Za-z0-9._-]{1,60}$/.test(version||''))deny(400,'invalid_version');
    const bytes=await body(req,10*1024*1024);if(bytes.length<10)deny(400,'empty_build');const hash=await digest(bytes);
    await env.BUCKET.put('private/'+hash,bytes,{httpMetadata:{contentType:'application/javascript'},customMetadata:{sha256:hash}});
    await env.DB.batch([env.DB.prepare('UPDATE gate_releases SET active=0 WHERE active=1'),env.DB.prepare('INSERT INTO gate_releases(digest,version,bytes,created,active) VALUES(?,?,?,?,1) ON CONFLICT(digest) DO UPDATE SET active=1,version=excluded.version').bind(hash,version,bytes.length,now)]);return json({digest:hash,version,bytes:bytes.length},201);
   }
   deny(404,'missing');
  }
  if(url.pathname==='/unlock'&&req.method==='POST'){
   if(!permitted)deny(403,'origin_required');await limit('unlock',15);const data=await object(req);
   if(!/^DV2_[a-f0-9]{64}$/.test(data.key||''))deny(403,'key_denied');
   const key=await env.DB.prepare('SELECT id FROM gate_keys WHERE digest=? AND revoked IS NULL AND (expires IS NULL OR expires>?)').bind(await keyed(env,'key:'+data.key),now).first();if(!key)deny(403,'key_denied');
   const release=await env.DB.prepare('SELECT digest,version,bytes FROM gate_releases WHERE active=1').first();if(!release)deny(503,'build_unavailable');
   const ticket=token(),expires=now+30000;
   await env.DB.prepare('INSERT INTO gate_tickets(digest,key_id,release_digest,origin,expires) VALUES(?,?,?,?,?)').bind(await keyed(env,'ticket:'+ticket),key.id,release.digest,origin,expires).run();
   const cleanup=env.DB.batch([env.DB.prepare('DELETE FROM gate_tickets WHERE expires<?').bind(now-86400000),env.DB.prepare('DELETE FROM gate_limits WHERE started<?').bind(now-86400000)]).catch(()=>{});ctx?.waitUntil?.(cleanup);
   return json({ticket,expires,sha256:release.digest,version:release.version,bytes:release.bytes});
  }
  if(url.pathname==='/load'&&['GET','POST'].includes(req.method)){
   if(!permitted)deny(403,'origin_required');const auth=req.headers.get('Authorization')||'';if(!/^Bearer [a-f0-9]{64}$/.test(auth))deny(401,'ticket_required');
   const row=await env.DB.prepare('DELETE FROM gate_tickets WHERE digest=? AND origin=? AND expires>? AND EXISTS(SELECT 1 FROM gate_keys k WHERE k.id=gate_tickets.key_id AND k.revoked IS NULL AND (k.expires IS NULL OR k.expires>?)) RETURNING release_digest').bind(await keyed(env,'ticket:'+auth.slice(7)),origin,now,now).first();if(!row)deny(401,'ticket_denied');
   const data=await env.BUCKET.get('private/'+row.release_digest);if(!data)deny(503,'build_unavailable');
   return new Response(data.body,{headers:{...h,'Content-Type':'application/javascript; charset=utf-8'}});
  }
  deny(404,'missing');
 }catch(e){if(e instanceof Denied)return json({error:e.message},e.status);console.error('gate_internal_failure');return json({error:'unavailable'},503);}
}};}
export default application();

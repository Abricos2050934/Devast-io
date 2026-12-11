// A fixed upstream preserves the current keys, release, revocations and admin password.
const DEFAULT_UPSTREAM='https://devast-access-v2-abr205-20261211.beautifullilac128.chatgpt.site';
const GAME_ORIGINS=new Set(['https://devast.io','https://www.devast.io']);
const allowedPath=p=>['/','/health','/connect','/unlock','/load','/manage/keys','/manage/build'].includes(p)||/^\/manage\/keys\/[a-f0-9-]{36}\/revoke$/.test(p);
export function application(fetchUpstream=fetch){return {async fetch(request,env={}){
 const url=new URL(request.url),origin=request.headers.get('Origin');
 const failure=(status,error)=>Response.json({error},{status,headers:{'Cache-Control':'no-store',...(origin&&(origin===url.origin||GAME_ORIGINS.has(origin))?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}});
 if(!['GET','POST','OPTIONS'].includes(request.method))return failure(405,'method_denied');
 if(!allowedPath(url.pathname))return failure(404,'missing');
 if(origin&&origin!==url.origin&&!GAME_ORIGINS.has(origin))return failure(403,'origin_denied');
 const upstream=new URL(env.UPSTREAM_ORIGIN||DEFAULT_UPSTREAM);
 if(upstream.protocol!=='https:'||upstream.origin===url.origin||upstream.pathname!=='/'||upstream.search||upstream.hash||upstream.username||upstream.password)return failure(503,'invalid_upstream');
 const target=new URL(url.pathname,upstream),headers=new Headers(request.headers);
 // Do not forward browser cookies, client-supplied proxy identity or platform credentials.
 for(const name of ['host','cookie','oai-sites-authorization','cf-connecting-ip','x-forwarded-for','x-forwarded-host','x-real-ip','content-length','connection','sec-fetch-site','sec-fetch-mode','sec-fetch-dest'])headers.delete(name);
 headers.set('User-Agent','Mozilla/5.0 DevastAccessVerifier/2.0');
 if(origin===url.origin)headers.set('Origin',upstream.origin);
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
 try{
  const response=await fetchUpstream(target,{method:request.method,headers,body:request.method==='POST'?request.body:undefined,duplex:'half',redirect:'manual',signal:controller.signal});
  if(response.status>=300&&response.status<400)return failure(502,'upstream_redirect');
  const out=new Headers(response.headers);out.delete('Set-Cookie');out.delete('Content-Length');out.set('Cache-Control','private, no-store, max-age=0');
  if(out.get('Access-Control-Allow-Origin')===upstream.origin&&origin===url.origin)out.set('Access-Control-Allow-Origin',url.origin);
  return new Response(response.body,{status:response.status,headers:out});
 }catch{return failure(502,'upstream_unavailable');}finally{clearTimeout(timer);}
}};}
export default application();

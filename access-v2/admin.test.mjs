import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const html=fs.readFileSync(new URL('./admin.html',import.meta.url),'utf8'),code=html.match(/<script nonce="__NONCE__">([\s\S]*?)<\/script>/)[1];
function fixture(mode='session'){
 const nodes=new Map();const node=()=>({value:'',textContent:'',hidden:true,children:[],append(...x){this.children.push(...x);},replaceChildren(...x){this.children=x;}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};$('admin').value='owner-password';$('login').hidden=false;
 const requests=[];const context=vm.createContext({document:{getElementById:$,createElement:node},fetch:async(url,options)=>{requests.push({url,...options});
  if(mode==='platform'||options.credentials!=='same-origin')return new Response('<html>Sign in</html>',{status:401,headers:{'Content-Type':'text/html'}});
  if(mode==='bad-password')return Response.json({error:'admin_required'},{status:401});
  if(mode==='broken')return new Response('<html>Proxy failure</html>',{status:502,headers:{'Content-Type':'text/html'}});
  if(url==='/manage/keys')return Response.json({keys:[]});if(url==='/manage/build')return Response.json({build:null});throw Error('Unexpected request');
 },navigator:{clipboard:{writeText:async()=>{}}},confirm:()=>true});vm.runInContext(code,context);return {$,requests};
}
test('private-Sites admin login sends same-origin cookies and retains Bearer authorization',async()=>{const f=fixture();await f.$('loginForm').onsubmit({preventDefault(){}});assert.equal(f.$('dashboard').hidden,false);assert.equal(f.$('login').hidden,true);assert.equal(f.$('admin').value,'');assert.equal(f.requests.length,2);for(const r of f.requests){assert.equal(r.credentials,'same-origin');assert.equal(r.headers.Authorization,'Bearer owner-password');}f.$('logout').onclick();assert.equal(f.$('dashboard').hidden,true);assert.equal(f.$('login').hidden,false);});
test('platform HTML denial explains missing Sites session instead of blaming the admin password',async()=>{const f=fixture('platform');await f.$('loginForm').onsubmit({preventDefault(){}});assert.equal(f.$('dashboard').hidden,true);assert.match(f.$('status').textContent,/Sites/);assert.match(f.$('status').textContent,/ChatGPT/);});
test('JSON password rejection remains distinct from an HTML proxy failure',async()=>{for(const [mode,pattern]of [['bad-password',/Неверный пароль/],['broken',/HTTP 502/]]){const f=fixture(mode);await f.$('loginForm').onsubmit({preventDefault(){}});assert.match(f.$('status').textContent,pattern);assert.equal(f.$('dashboard').hidden,true);}});

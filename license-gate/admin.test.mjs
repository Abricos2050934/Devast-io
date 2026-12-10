// Component checks of the panel controller, backed by the real SQLite/API fixture.
// This minimal DOM fixture does not verify layout or native browser validation.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {fixture} from './fixture.mjs';
const html=fs.readFileSync(new URL('./admin.html',import.meta.url),'utf8');
async function panel(){
 const service=await fixture();await service.upload();const nodes=new Map(),requests=[];let copied='',pending=null;
 class Node{constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.value='';this.textContent='';this.disabled=false;this.type='password';this.listeners={};this.open=false;this.classes=new Set();this.classList={toggle:(c,force)=>{if(force??!this.classes.has(c))this.classes.add(c);else this.classes.delete(c);},contains:c=>this.classes.has(c)};}append(...nodes){this.children.push(...nodes);}replaceChildren(...nodes){this.children=[...nodes];}setAttribute(k,v){this.attributes[k]=v;}focus(){}select(){this.selected=true;}scrollIntoView(){}showModal(){this.open=true;}close(){this.open=false;this.listeners.close?.();}addEventListener(e,fn){this.listeners[e]=fn;}reset(){}get allText(){return this.textContent+' '+this.children.map(n=>n.allText).join(' ');}}
 for(const match of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){const n=new Node();if(/class="[^"]*hidden/.test(match[0]))n.classes.add('hidden');n.disabled=/\sdisabled/.test(match[0]);nodes.set(match[1],n);}
 nodes.get('filter').value='all';nodes.get('loginButton').textContent='Войти в панель';
 class ClockDate extends Date{constructor(...a){super(...(a.length?a:[service.time()]));}static now(){return service.time();}}
 vm.runInNewContext(html.match(/<script nonce="__NONCE__">([\s\S]*?)<\/script>/)[1],{document:{getElementById:id=>nodes.get(id),createElement:tag=>new Node(tag)},Date:ClockDate,setTimeout:()=>0,clearTimeout(){},navigator:{clipboard:{async writeText(v){copied=v;}}},fetch:async(url,options)=>{requests.push({url,options});if(pending)await pending;return service.request(url,options);}});
 const $=id=>nodes.get(id);const submit=id=>$(id).onsubmit({preventDefault(){}});
 const login=async()=>{$('adminToken').value=service.adminHeaders.Authorization.slice(7);await submit('loginForm');};
 return {service,$,submit,login,requests,get copied(){return copied;},hold(){let release;pending=new Promise(r=>release=r);return ()=>{pending=null;release();};},close:()=>service.close()};
}
test('panel login, password visibility, escaped player labels and search/filter work',async()=>{
 const p=await panel();try{p.$('adminToken').value='wrong';await p.submit('loginForm');assert.match(p.$('loginError').textContent,/Неверный пароль/);assert.ok(p.$('workspace').classList.contains('hidden'));await p.login();assert.equal(p.$('adminToken').value,'');assert.equal(p.$('workspace').classList.contains('hidden'),false);p.$('showPassword').onclick();assert.equal(p.$('adminToken').type,'text');p.$('label').value='<img src=x onerror=alert(1)>';p.$('duration').value='30';await p.submit('createForm');assert.equal(p.$('keys').children.length,1);assert.match(p.$('keys').allText,/<img src=x/);assert.equal(p.$('activeCount').textContent,1);p.$('search').value='missing';p.$('search').oninput();assert.match(p.$('keys').allText,/Ничего не найдено/);p.$('search').value='';p.$('filter').value='revoked';p.$('filter').onchange();assert.match(p.$('keys').allText,/Ничего не найдено/);assert.ok(p.requests.every(r=>r.options.credentials==='omit'));}finally{p.close();}
});
test('custom duration validation, key copy, cancellation and confirmed revoke reach real API',async()=>{
 const p=await panel();try{await p.login();p.$('duration').value='custom';p.$('duration').onchange();assert.equal(p.$('days').disabled,false);p.$('days').value='1.5';await p.submit('createForm');assert.match(p.$('createError').textContent,/целое число/);p.$('days').value='7';await p.submit('createForm');const key=p.$('keyText').value;assert.match(key,/^DVK_/);await p.$('copyKey').onclick();assert.equal(p.copied,key);const getButton=()=>p.$('keys').children[0].children.at(-1).children.at(-1);getButton().onclick();assert.equal(p.$('revokeDialog').open,true);p.$('cancelRevoke').onclick();assert.equal((await p.service.session(key)).status,200);getButton().onclick();await p.$('confirmRevoke').onclick();assert.equal((await p.service.session(key)).status,403);assert.equal(p.$('revokedCount').textContent,1);assert.equal(p.$('revokeDialog').open,false);}finally{p.close();}
});
test('logout clears key and ignores an in-flight create response',async()=>{
 const p=await panel();try{await p.login();p.$('duration').value='';await p.submit('createForm');const release=p.hold();const operation=p.submit('createForm');p.$('logout').onclick();release();await operation;assert.equal(p.$('keyText').value,'');assert.ok(p.$('newKey').classList.contains('hidden'));assert.ok(p.$('workspace').classList.contains('hidden'));assert.equal(p.$('keys').children.length,0);assert.equal(p.$('createButton').disabled,false);}finally{p.close();}
});

/* Devast licensed bootstrap. Contains no game/mod payload or license list. */
(()=>{'use strict';
 const endpoint=/*__ENDPOINT__*/'';
 if(globalThis.__licensedRustLoader)return;
 const state={state:'locked',version:null};globalThis.__licensedRustLoader=state;
 const container=document.createElement('div');container.id='devast-license-gate';
 Object.assign(container.style,{position:'fixed',inset:'0',zIndex:'2147483647',background:'#0b1019',display:'grid',placeItems:'center',padding:'20px'});
 const shadow=container.attachShadow({mode:'open'});
 shadow.innerHTML='<style>:host{font:16px/1.5 system-ui;color:#edf2fa}*{box-sizing:border-box}.card{width:420px;max-width:calc(100vw - 40px);padding:28px;background:#121c2c;border:1px solid #33425b;border-radius:14px}h1{font-size:25px;margin:0 0 12px}p{color:#b4c1d5}input,button{font:inherit;width:100%;padding:12px 14px;border:1px solid #52617a;border-radius:7px;margin:8px 0}input{background:#091322;color:#fff}button{background:#75e3ad;color:#06251a;font-weight:650;cursor:pointer}button:disabled{opacity:.5;cursor:wait}.status{min-height:24px;color:#ffbac1;overflow-wrap:anywhere}</style><main class="card"><h1>Доступ к сборке</h1><p>Введите ключ, чтобы загрузить и запустить скрипт.</p><form><label for="license">Ключ доступа</label><input id="license" name="license" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="128" required><button type="submit">Проверить и запустить</button></form><p class="status" role="status" aria-live="polite"></p></main>';
 const input=shadow.querySelector('input'),form=shadow.querySelector('form'),button=shadow.querySelector('button'),status=shadow.querySelector('.status');
 (document.documentElement||document).appendChild(container);
 async function request(path,options={}){const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),30000);try{return await fetch(endpoint+path,{...options,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:timeout.signal});}finally{clearTimeout(timer);}}
 function errorMessage(response,data){return response.status===403?'Ключ неверен, отозван или срок его действия истёк.':response.status===429?'Слишком много попыток. Повторите через минуту.':data?.error==='release_unavailable'?'Сборка временно недоступна. Повторите позже.':'Сервис недоступен. Попробуйте ещё раз.';}
 form.addEventListener('submit',async event=>{event.preventDefault();if(['checking','loading','executing','loaded'].includes(state.state))return;
  if(state.state==='failed'){location.reload();return;}
  const key=input.value.trim();if(!key){status.textContent='Введите ключ доступа.';return;}
  button.disabled=true;input.disabled=true;state.state='checking';status.textContent='Проверяем ключ…';
  try{
   const response=await request('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});let auth;try{auth=await response.json();}catch{throw Error('Сервис вернул неверный ответ.');}
   if(!response.ok)throw Error(errorMessage(response,auth));
   if(!/^[A-Za-z0-9_-]{43}$/.test(auth.token)||!/^[a-f0-9]{64}$/.test(auth.sha256)||!Number.isInteger(auth.size)||auth.size<10||auth.size>10*1024*1024)throw Error('Неверные данные загрузки.');
   state.state='loading';status.textContent='Ключ принят. Загружаем сборку…';
   const bundle=await request('/api/bundle',{headers:{Authorization:'Bearer '+auth.token}});if(!bundle.ok)throw Error('Не удалось получить сборку. Проверьте ключ ещё раз.');
   const bytes=await bundle.arrayBuffer();if(bytes.byteLength!==auth.size)throw Error('Сборка загружена не полностью.');
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(digest!==auth.sha256)throw Error('Проверка целостности сборки не пройдена.');
   let code=new TextDecoder().decode(bytes);
   // Optional, locally installed Resource Override modules run only after key and integrity checks.
   const extension=globalThis.__devastOptionalClientPatch;
   if(extension&&typeof extension.apply==='function'){code=await extension.apply(code);if(typeof code!=='string')throw Error('Отдельный модуль вернул неверный скрипт.');}
   input.value='';state.state='executing';status.textContent='Запускаем…';
   (0,eval)(code+'\n//# sourceURL=https://devast.io/js/licensed-'+auth.sha256.slice(0,16)+'.js');
   state.state='loaded';state.version=auth.version;container.remove();
  }catch(error){
   if(state.state==='executing'){state.state='failed';status.textContent='Не удалось запустить сборку. Перезагрузите страницу.';button.textContent='Перезагрузить';}
   else{state.state='locked';status.textContent=error?.name==='AbortError'?'Сервис не ответил вовремя. Повторите попытку.':error.message||'Ошибка загрузки.';}
  }finally{button.disabled=false;input.disabled=false;}
 });
})();

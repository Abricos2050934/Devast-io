// Access V2: a gate only. No game code, WebAssembly or valid keys are embedded.
(()=>{'use strict';
 const service=/*SERVICE*/'';
 // Devast serves HTTP without redirecting. Keys and Web Crypto require HTTPS.
 if(location.protocol==='http:'&&['devast.io','www.devast.io'].includes(location.hostname)){location.replace('https://'+location.host+location.pathname+location.search+location.hash);return;}
 if(globalThis.__devastAccessV2)return;const state={state:'locked'};globalThis.__devastAccessV2=state;
 const root=document.createElement('div');root.id='devast-access-v2';root.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:radial-gradient(ellipse at 10% 10%,#731357,#080c26 65%);padding:20px';
 const shadow=root.attachShadow({mode:'open'});shadow.innerHTML='<style>:host{font:16px/1.5 system-ui;color:#f2efff}*{box-sizing:border-box}.card{width:420px;max-width:calc(100vw - 40px);padding:28px;background:#10152cef;border:1px solid #7d48b4;border-radius:16px;box-shadow:0 0 35px #852bb633}h1{font-size:27px;margin:0 0 12px}p{color:#bfc9e8}label{display:block}input,button{font:inherit;width:100%;padding:12px;border:1px solid #626fa5;border-radius:8px;margin:9px 0}input{background:#060d24;color:#c0f7ff}button{background:#8eeaff;color:#071d2a;font-weight:700;cursor:pointer}button:disabled{opacity:.5}.status{min-height:26px;color:#ffb6d5}</style><main class="card"><h1>DEVAST · доступ</h1><p>Для запуска игры и скрипта введите ключ.</p><form><label for="key">Ключ доступа</label><input id="key" type="password" required maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false"><button>Проверить и запустить</button></form><p class="status" role="status" aria-live="polite"></p></main>';
 (document.documentElement||document).appendChild(root);
 const form=shadow.querySelector('form'),input=shadow.querySelector('input'),button=shadow.querySelector('button'),status=shadow.querySelector('.status');
 async function call(path,options={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);try{return await fetch(service+path,{...options,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});}finally{clearTimeout(timer);}}
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(['checking','loading','executing','loaded'].includes(state.state))return;
  if(state.state==='failed'){location.reload();return;}
  const key=input.value.trim();if(!key){status.textContent='Введите ключ';return;}
  state.state='checking';button.disabled=true;input.disabled=true;status.textContent='Проверяем ключ…';
  try{
   const response=await call('/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});
   if(!response.headers.get('Content-Type')?.toLowerCase().includes('application/json'))throw Error('Сервис ключей закрыт авторизацией ChatGPT или вернул неверный ответ. Обратитесь к владельцу сервиса.');
   if(!response.ok)throw Error(response.status===403?'Неверный ключ, срок истёк или доступ отозван.':response.status===429?'Слишком много попыток. Подождите минуту.':'Сервис недоступен. Повторите позже.');
   const grant=await response.json();
   if(!/^[a-f0-9]{64}$/.test(grant.ticket)||!/^[a-f0-9]{64}$/.test(grant.sha256)||!Number.isInteger(grant.bytes)||grant.bytes<10||grant.bytes>10*1024*1024)throw Error('Неверные данные загрузки.');
   state.state='loading';status.textContent='Загружаем сборку…';
   const download=await call('/load',{headers:{Authorization:'Bearer '+grant.ticket}});if(!download.ok)throw Error('Разрешение загрузки недействительно. Проверьте ключ повторно.');
   const bytes=await download.arrayBuffer();if(bytes.byteLength!==grant.bytes)throw Error('Сборка загружена не полностью.');
   const checksum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(checksum!==grant.sha256)throw Error('Сборка повреждена. Запуск отменён.');
   input.value='';state.state='executing';status.textContent='Запускаем…';
   (0,eval)(new TextDecoder().decode(bytes)+'\n//# sourceURL=https://devast.io/js/access-v2-'+grant.sha256.slice(0,12)+'.js');
   state.state='loaded';state.version=grant.version;root.remove();
  }catch(e){if(state.state==='executing'){state.state='failed';button.textContent='Перезагрузить';status.textContent='Ошибка запуска. Перезагрузите страницу.';}else{state.state='locked';status.textContent=e.name==='AbortError'?'Сервис не ответил вовремя. Повторите попытку.':['TypeError','NetworkError'].includes(e.name)?'Не удалось связаться с сервисом ключей. Возможны блокировка доступа, сети или CORS. Обратитесь к владельцу сервиса.':e.message||'Ошибка доступа.';}}
  finally{button.disabled=false;input.disabled=false;}
 });
})();

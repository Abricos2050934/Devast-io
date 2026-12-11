// Access V2: a gate only. No game code, WebAssembly or valid keys are embedded.
(()=>{'use strict';
 const service=/*SERVICE*/'';
 // Devast serves HTTP without redirecting. Keys and Web Crypto require HTTPS.
 if(location.protocol==='http:'&&['devast.io','www.devast.io'].includes(location.hostname)){location.replace('https://'+location.host+location.pathname+location.search+location.hash);return;}
 if(globalThis.__devastAccessV2)return;const state={state:'locked',build:'2.1-bridge'};globalThis.__devastAccessV2=state;
 const root=document.createElement('div');root.id='devast-access-v2';root.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:radial-gradient(ellipse at 10% 10%,#731357,#080c26 65%);padding:20px';
 const shadow=root.attachShadow({mode:'open'});shadow.innerHTML='<style>:host{font:16px/1.5 system-ui;color:#f2efff}*{box-sizing:border-box}.card{width:420px;max-width:calc(100vw - 40px);padding:28px;background:#10152cef;border:1px solid #7d48b4;border-radius:16px;box-shadow:0 0 35px #852bb633}h1{font-size:27px;margin:0 0 12px}p{color:#bfc9e8}label{display:block}input,button{font:inherit;width:100%;padding:12px;border:1px solid #626fa5;border-radius:8px;margin:9px 0}input{background:#060d24;color:#c0f7ff}button{background:#8eeaff;color:#071d2a;font-weight:700;cursor:pointer}button:disabled{opacity:.5}.status{min-height:26px;color:#ffb6d5}</style><main class="card"><h1>DEVAST · доступ</h1><p>Для запуска игры и скрипта введите ключ.</p><form><label for="key">Ключ доступа</label><input id="key" type="password" required maxlength="100" autocomplete="off" autocapitalize="off" spellcheck="false"><button>Проверить и запустить</button></form><p class="status" role="status" aria-live="polite"></p><p style="font-size:12px">Access 2.1 · <span class="origin"></span><br><a class="health" target="_blank" rel="noopener" style="color:#8eeaff">Проверить доступность сервиса</a></p></main>';
 (document.documentElement||document).appendChild(root);
 const form=shadow.querySelector('form'),input=shadow.querySelector('input'),button=shadow.querySelector('button'),status=shadow.querySelector('.status');
 shadow.querySelector('.origin').textContent=location.origin;shadow.querySelector('.health').href=service+'/health';
 async function call(path,options={}){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);try{return await fetch(service+path,{...options,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});}finally{clearTimeout(timer);}}
 function bridge(key){return new Promise((resolve,reject)=>{
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join(''),frame=document.createElement('iframe');let sent=false,timer;
  frame.hidden=true;frame.setAttribute('aria-hidden','true');frame.src=service+'/connect#'+nonce;
  function cleanup(){clearTimeout(timer);globalThis.removeEventListener('message',receive);frame.remove();}
  function fail(message){cleanup();const error=Error(message);error.code='bridge-unreachable';reject(error);}
  function receive(event){const d=event.data;if(event.origin!==service||event.source!==frame.contentWindow||d?.channel!=='devast-access-v2'||d.nonce!==nonce)return;
   if(d.type==='ready'&&!sent){sent=true;clearTimeout(timer);timer=setTimeout(()=>fail('Сервис не завершил загрузку [B02].'),60000);frame.contentWindow.postMessage({channel:'devast-access-v2',nonce,type:'key',key},service);}
   else if(d.type==='loaded'&&sent){cleanup();resolve({grant:d.grant,bytes:d.bytes});}
   else if(d.type==='error'&&sent){cleanup();reject(Error(typeof d.message==='string'?d.message.slice(0,200):'Ошибка проверки ключа [B03].'));}
  }
  globalThis.addEventListener('message',receive);timer=setTimeout(()=>fail('Сервис недоступен из этого браузера [B01]. Откройте ссылку проверки доступности ниже.'),15000);(document.documentElement||document).appendChild(frame);
 });}
 function validate(grant){if(!grant||!/^[a-f0-9]{64}$/.test(grant.sha256)||!Number.isInteger(grant.bytes)||grant.bytes<10||grant.bytes>10*1024*1024)throw Error('Неверные данные загрузки.');}
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(['checking','loading','executing','loaded'].includes(state.state))return;
  if(state.state==='failed'){location.reload();return;}
  const key=input.value.trim();if(!key){status.textContent='Введите ключ';return;}
  state.state='checking';button.disabled=true;input.disabled=true;status.textContent='Проверяем ключ…';
  try{
   let grant,bytes;
   try{
   const response=await call('/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key})});
   if(!response.headers.get('Content-Type')?.toLowerCase().includes('application/json')){const error=Error('Сервис вернул не ответ API.');error.code='service-response';throw error;}
   if(!response.ok)throw Error(response.status===403?'Неверный ключ, срок истёк или доступ отозван.':response.status===429?'Слишком много попыток. Подождите минуту.':'Сервис недоступен. Повторите позже.');
   grant=await response.json();
   if(!/^[a-f0-9]{64}$/.test(grant.ticket)||!/^[a-f0-9]{64}$/.test(grant.sha256)||!Number.isInteger(grant.bytes)||grant.bytes<10||grant.bytes>10*1024*1024)throw Error('Неверные данные загрузки.');
   state.state='loading';state.transport='direct';status.textContent='Загружаем сборку…';
   const download=await call('/load',{headers:{Authorization:'Bearer '+grant.ticket}});if(!download.ok)throw Error('Разрешение загрузки недействительно. Проверьте ключ повторно.');
   bytes=await download.arrayBuffer();
   }catch(error){if(!['TypeError','NetworkError','AbortError'].includes(error.name)&&error.code!=='service-response')throw error;state.state='loading';state.transport='bridge';status.textContent='Подключаемся через сервер проверки…';({grant,bytes}=await bridge(key));}
   validate(grant);if(!bytes||bytes.byteLength!==grant.bytes)throw Error('Сборка загружена не полностью.');
   const checksum=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(checksum!==grant.sha256)throw Error('Сборка повреждена. Запуск отменён.');
   input.value='';state.state='executing';status.textContent='Запускаем…';
   (0,eval)(new TextDecoder().decode(bytes)+'\n//# sourceURL=https://devast.io/js/access-v2-'+grant.sha256.slice(0,12)+'.js');
   state.state='loaded';state.version=grant.version;root.remove();
  }catch(e){if(state.state==='executing'){state.state='failed';button.textContent='Перезагрузить';status.textContent='Ошибка запуска. Перезагрузите страницу.';}else{state.state='locked';status.textContent=e.name==='AbortError'?'Сервис не ответил вовремя. Повторите попытку.':['TypeError','NetworkError'].includes(e.name)?'Не удалось связаться с сервисом ключей. Возможны блокировка доступа, сети или CORS. Обратитесь к владельцу сервиса.':e.message||'Ошибка доступа.';}}
  finally{button.disabled=false;input.disabled=false;}
 });
})();

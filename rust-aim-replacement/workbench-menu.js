// Keep the original dat.GUI folders/controllers and reorganize their display.
(()=>{
 let disposed=false,attempts=0;
 function mount(){const host=globalThis.__devastMod,gui=host?.menu;if(!gui)return false;
  const root=gui.domElement,subscriptions=new AbortController();root.classList.add('dv-workbench');
  root.querySelector('.close-button')?.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();root.style.display='none';},{capture:true,signal:subscriptions.signal});
  const style=document.createElement('style');style.dataset.devastWorkbench='1';style.textContent=__WORKBENCH_CSS__;document.head.appendChild(style);
  const nav=document.createElement('nav');nav.className='dv-pages';nav.setAttribute('aria-label','Разделы настроек');
  const heading=document.createElement('div');heading.className='dv-page-heading';
  const title=document.createElement('strong'),caption=document.createElement('span');caption.textContent='DEVAST · 0.9.8';heading.append(title,caption);root.append(nav,heading);
  const header=root.querySelector('.dv-caption');if(header)header.firstChild.textContent='Панель управления ';
  const buttons=new Map(),originalOpen=new Map();let active=null;
  const labels={Visuals:'Визуалы',Zoom:'Масштаб',Automation:'Автоматизация',Keyboard:'Клавиши',Players:'Игроки','Token changer':'Аккаунт',Chat:'Чат',Connection:'Соединение',Config:'Профили',AimBot:'Аимбот',Spiner:'Вращение'};
  const descriptions={AimBot:'Наведение и прогноз',Automation:'Подбор и автоматизация',Visuals:'Отображение мира',Keyboard:'Клавиши управления',Zoom:'Масштаб обзора',Spiner:'Вращение персонажа'};
  function select(name){if(!gui.__folders[name])return;active=name;try{localStorage.setItem('DevastMenu:page:v2',name);}catch{}
   for(const [key,folder]of Object.entries(gui.__folders)){const row=folder.domElement.parentElement;row.dataset.dvPage=key;row.dataset.dvActive=String(key===name);if(key===name)folder.open();buttons.get(key)?.setAttribute('aria-pressed',String(key===name));}
   title.textContent=labels[name]||name;caption.textContent=descriptions[name]||'Настройки раздела';
  }
  function sync(){for(const name of Object.keys(gui.__folders)){if(buttons.has(name))continue;const folder=gui.__folders[name],open=folder.open.bind(folder);originalOpen.set(folder,open);folder.open=function(){open();if(active!==name)select(name);return folder;};const button=document.createElement('button');button.type='button';button.textContent=({Automation:'Авто',Connection:'Сеть',Spiner:'Спин',Zoom:'Зум'})[name]||labels[name]||name;button.title=labels[name]||name;button.className='dv-page-button';button.addEventListener('click',()=>select(name));nav.append(button);buttons.set(name,button);}
   for(const [name,button]of buttons)if(!gui.__folders[name]){button.remove();buttons.delete(name);}
   if(!active||!gui.__folders[active]){let saved;try{saved=localStorage.getItem('DevastMenu:page:v2');}catch{}select(gui.__folders[saved]?saved:gui.__folders.AimBot?'AimBot':Object.keys(gui.__folders)[0]);}else select(active);
  }
  const observer=new MutationObserver(()=>{if(!disposed)sync();});observer.observe(root.querySelector(':scope > ul')||root,{childList:true});
  const automation=gui.__folders.Automation,state=globalThis.__devastFastLootState;
  if(automation&&state){for(const c of automation.__controllers){const label={SAutoLootEnabled:'Медленный подбор',FAutoLootEnabled:'Быстрый подбор',LootDataEnabled:'Фильтр предметов',AutoTakeEnabled:'Автозабор',AntiKickEnabled:'Антиотключение',OpenEverythingByClick:'Открывать по клику'}[c.property];if(label)c.name(label);}
   const control=automation.add(state,'allItems').name('Быстрый лут: всё').onChange(value=>{state.allItems=!!value;try{localStorage.setItem('DevastFastLoot:v2',JSON.stringify({allItems:state.allItems}));}catch{}});control.domElement.title='Брать все доступные предметы вокруг персонажа. Серверный радиус подбора сохраняется.';const fast=automation.__controllers.find(c=>c.property==='FAutoLootEnabled'),row=control.domElement.closest('li.cr'),fastRow=fast?.domElement.closest('li.cr');if(row&&fastRow)fastRow.after(row);}
  sync();const previousDispose=host.dispose.bind(host);host.dispose=()=>{disposed=true;subscriptions.abort();observer.disconnect();for(const [folder,open]of originalOpen)folder.open=open;style.remove();nav.remove();heading.remove();root.classList.remove('dv-workbench');for(const folder of Object.values(gui.__folders)){delete folder.domElement.parentElement.dataset.dvPage;delete folder.domElement.parentElement.dataset.dvActive;}if(globalThis.__devastMenuWorkbench?.root===root)delete globalThis.__devastMenuWorkbench;previousDispose();};
  globalThis.__devastMenuWorkbench={root,select,get active(){return active;},tabs:()=>[...buttons.keys()]};return true;
 }
 function attempt(){if(disposed||mount()||++attempts>180)return;requestAnimationFrame(attempt);}attempt();
})();

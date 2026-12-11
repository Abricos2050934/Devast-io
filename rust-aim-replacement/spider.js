// Idle rotation based on the original Rust host Jitter: degrees/second,
// Frame-synchronous local rotation; native rate-limited angle publication.
(()=>{
 globalThis.__devastSpider?.dispose();
 const subscriptions=new AbortController(),signal=subscriptions.signal,save='DevastSpider:v1';
 const state={enabled:false,speed:360};
 try{const speed=JSON.parse(localStorage.getItem(save)||'{}').speed;if(Number.isFinite(speed))state.speed=Math.max(1,Math.min(3600,speed));}catch{}
 let animation=null;
 let disposed=false,angle=0,last=null,own=null,epoch=null,pressed=false,fireUntil=-Infinity,folder=null,menu=null,control=null;
 const editable=el=>!!(el?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName||''));
 function clear(){last=null;if(globalThis.__devastSpiderVector)globalThis.__devastSpiderSyncAngle?.();}
 function enable(value){state.enabled=!!value;clear();if(!state.enabled&&animation!==null){cancelAnimationFrame(animation);animation=null;}if(state.enabled&&animation===null)animation=requestAnimationFrame(animate);control?.updateDisplay();}
 function animate(){animation=null;if(disposed||!state.enabled)return;tick();if(state.enabled)animation=requestAnimationFrame(animate);}
 function pause(){clear();}
 function tick(){
  if(disposed||!state.enabled)return;
  const now=performance.now(),session=globalThis.__standaloneAimSession?.(),frame=globalThis.__standaloneAimRead?.();
  if(!session?.active||!session.ownId){enable(false);own=null;epoch=null;return;}
  if(own!==session.ownId||frame&&epoch!==frame.feedEpoch){own=session.ownId;epoch=frame?.feedEpoch;last=null;angle=0;}
  if(document.hidden||editable(document.activeElement)||pressed||now<fireUntil||globalThis.__standaloneVisualAim?.enabled&&globalThis.__standaloneVisualAim.target||!frame||frame.ownId!==own||now-frame.at>250){pause();return;}
  if(last===null){last=now;return;}
  angle=(angle+Math.max(0,now-last)*state.speed/1000)%360;last=now;
  const radians=angle*Math.PI/180;
  globalThis.__devastSpiderSyncAngle?.(Math.cos(radians)*1000,Math.sin(radians)*1000);
 }
 function attach(){
  if(disposed||folder)return;
  const host=globalThis.__devastMod;if(!host?.menu)return;
  menu=host.menu;folder=menu.addFolder('Spiner');control=folder.add(state,'enabled').name('Вращение · J').onChange(enable);
  folder.add(state,'speed',1,3600,1).name('Скорость, °/с').onChange(value=>{state.speed=Math.max(1,Math.min(3600,Number(value)||360));try{localStorage.setItem(save,JSON.stringify({speed:state.speed}));}catch{}});
  const dispose=host.dispose.bind(host);host.dispose=()=>{api.dispose();dispose();};
 }
 document.addEventListener('keydown',event=>{
  if(event.code!=='KeyJ'||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||editable(event.target)||document.hidden)return;
  // Respect an explicitly assigned aim or host key instead of double-toggling.
  if(globalThis.__standaloneVisualAim?.key==='KeyJ'||Object.entries(globalThis.__devastMod?.settings||{}).some(([key,value])=>key.endsWith('Key')&&value==='KeyJ'))return;
  event.preventDefault();event.stopImmediatePropagation();
  const session=globalThis.__standaloneAimSession?.();if(state.enabled||session?.active&&session.ownId>0)enable(!state.enabled);
 },{capture:true,signal});
 document.addEventListener('pointerdown',event=>{if(event.button===0&&event.target?.id==='can'){pressed=true;fireUntil=performance.now()+150;pause();}},{capture:true,signal});
 document.addEventListener('pointerup',event=>{if(event.button===0){pressed=false;fireUntil=performance.now()+150;pause();}},{capture:true,signal});
 window.addEventListener('blur',()=>{pressed=false;enable(false);},{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){pressed=false;enable(false);}},{signal});
 const timer=setInterval(attach,50);
 const api={get enabled(){return state.enabled;},get speed(){return state.speed;},get angle(){return angle;},setEnabled:enable,
  dispose(){if(disposed)return;enable(false);disposed=true;clearInterval(timer);subscriptions.abort();if(folder&&menu?.removeFolder)menu.removeFolder(folder);if(globalThis.__devastSpider===api)delete globalThis.__devastSpider;}};
 globalThis.__devastSpider=api;attach();
})();

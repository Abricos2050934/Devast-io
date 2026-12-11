// Extended manual zoom: positive finite factors, with no preset .33–2 clamp.
(()=>{
  globalThis.__devastZoom?.dispose();
  let installed=false,attempts=0;
  function mount(){
    const host=globalThis.__devastMod,folder=host?.menu?.__folders?.Zoom;
    if(!host||!folder)return false;
    const subscriptions=new AbortController(),storage='DevastZoom:extended:v1';
    const previousSet=host.setSetting,previousOffset=host.zoomOffset,previousDispose=host.dispose;
    let disposed=false,frame=null,last=host.settings.zoomFactor||1;
    const ui={zoomFactor:String(last),resetZoom(){setFactor(1);}};
    let inputControl;
    function validate(value){
      if(typeof value!=='number'||!Number.isFinite(value)||value<=0)throw new RangeError('Масштаб должен быть положительным конечным числом');
      if(frame){const scale=frame.base*value;if(!(scale>0)||!Number.isFinite(scale)||!Number.isFinite(frame.width/scale)||!Number.isFinite(frame.height/scale))throw new RangeError('Масштаб превышает числовую точность движка');}
      return value;
    }
    function setFactor(value,persist=true){
      const valid=validate(value);last=valid;host.settings.zoomFactor=valid;ui.zoomFactor=String(valid);inputControl?.updateDisplay();
      if(persist)try{localStorage.setItem(storage,JSON.stringify({factor:valid}));}catch{}
      return valid;
    }
    try{const saved=JSON.parse(localStorage.getItem(storage)||'null');if(saved)setFactor(saved.factor,false);}catch{}
    const setSetting=(key,value)=>key==='zoomFactor'?setFactor(value):previousSet.call(host,key,value);
    const zoomOffset=()=>host.settings.zoomFactor-1;
    host.setSetting=setSetting;host.zoomOffset=zoomOffset;
    for(const controller of [...folder.__controllers])if(['zoomFactor','Reset','resetZoom'].includes(controller.property))folder.remove(controller);
    inputControl=folder.add(ui,'zoomFactor').name('Масштаб');
    inputControl.domElement.title='Число без прежних границ: 0.1 — дальше, 1 — обычный, 5 — ближе. Введите значение и нажмите Enter.';
    inputControl.onFinishChange(value=>{try{setFactor(Number(String(value).trim()));inputControl.domElement.title='Масштаб применён';}catch(error){ui.zoomFactor=String(last);inputControl.updateDisplay();inputControl.domElement.title=error.message;}});
    const resetControl=folder.add(ui,'resetZoom').name('Сбросить ×1');
    document.addEventListener('wheel',event=>{
      if(disposed||event.target?.id!=='can'||event.ctrlKey||!Number.isFinite(event.deltaY)||event.deltaY===0||!globalThis.__standaloneAimSession?.()?.active)return;
      event.preventDefault();event.stopImmediatePropagation();
      const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?event.target.getBoundingClientRect().height:1);
      try{setFactor(api.factor*Math.exp(-Math.max(-100,Math.min(100,delta))*.001));}catch{}
    },{capture:true,passive:false,signal:subscriptions.signal});
    function cleanup(){
      if(disposed)return;disposed=true;subscriptions.abort();host.settings.zoomFactor=1;
      if(host.setSetting===setSetting)host.setSetting=previousSet;if(host.zoomOffset===zoomOffset)host.zoomOffset=previousOffset;
      folder.remove(inputControl);folder.remove(resetControl);if(globalThis.__devastZoom===api)delete globalThis.__devastZoom;if(host.dispose===disposeHost)host.dispose=previousDispose;
    }
    function disposeHost(){cleanup();if(host.dispose===disposeHost)host.dispose=previousDispose;return previousDispose.call(host);}
    host.dispose=disposeHost;
    const api={get factor(){const value=host.settings.zoomFactor;return Number.isFinite(value)&&value>0?value:1;},setFactor,captureFrame(base,width,height){frame={base,width,height};},dispose:cleanup};
    globalThis.__devastZoom=api;installed=true;return true;
  }
  function tryMount(){if(installed||++attempts>180)return;if(!mount())requestAnimationFrame(tryMount);}
  tryMount();
})();

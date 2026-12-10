// Standalone input/selection with the exact prediction source used by the Rust build.
(async () => {
  'use strict';
  globalThis.__standaloneVisualAim?.dispose();
  const bootKey = Symbol.for('standalone.visual-aim.boot'), owner = {};
  globalThis[bootKey] = owner;
  const config = Object.freeze({key:'Space', interval:20, guideInterval:1000/30});
  const settings = Object.freeze(/*__PREDICTION_SETTINGS__*/);
  const createPrediction = /*__PREDICTION_FACTORY__*/;
  let predictionClock=0, afterSequence=0, feedEpoch=null, fallbackAt=-Infinity;
  const inactivePlayers=new Set(),serverObservedIds=new Set();
  const predictor=createPrediction(settings,()=>predictionClock);
  const makeCalibration=/*__SHOT_CALIBRATION__*/;
  const calibrator=makeCalibration(), motionTrails=new Map();
  function rememberMovement(row){
    const key=row.id+':'+row.entityId+':'+row.generation;
    if(!row.active){for(const [k,v]of motionTrails)if(v.id===row.id)motionTrails.delete(k);return;}
    if(![row.x,row.y,row.at].every(Number.isFinite))return;
    let record=motionTrails.get(key);if(!record){record={id:row.id,points:[]};motionTrails.set(key,record);}
    const last=record.points.at(-1);
    if(last&&(row.at<last.at||row.at-last.at>500||Math.hypot(row.x-last.x,row.y-last.y)>200))record.points=[];
    const previous=record.points.at(-1);
    if(!previous||Math.hypot(row.x-previous.x,row.y-previous.y)>=.75)record.points.push({x:row.x,y:row.y,at:row.at});
    while(record.points.length>16||record.points.length>1&&row.at-record.points[0].at>700)record.points.shift();
    while(motionTrails.size>64)motionTrails.delete(motionTrails.keys().next().value);
  }
  if (globalThis[bootKey] !== owner) return;
  function acceptObservation(row,meta){
    if(row.sequence<=afterSequence)return;
    if(feedEpoch!==meta.feedEpoch){predictor.reset();calibrator.reset();motionTrails.clear();inactivePlayers.clear();serverObservedIds.clear();feedEpoch=meta.feedEpoch;}
    const previousClock=predictionClock;predictionClock=row.at;
    try{
      if(row.type===0){
        if(row.active){inactivePlayers.delete(row.id);serverObservedIds.add(row.id);}else{inactivePlayers.add(row.id);serverObservedIds.delete(row.id);}
        predictor.track('p:'+row.id,row.x,row.y,row.active,{generation:row.generation,weapon:row.weapon});
        rememberMovement(row);
      }else if(row.type===2&&row.active&&row.id===meta.ownId){
        const self=predictor.motion('p:'+meta.ownId);
        if(self){const nominal=meta.profiles?.[self.weapon]?.speed||0;predictor.projectile(row.id+':'+row.generation+':'+row.entityId,self.weapon,(row.state>>>8)*10,nominal);if(Math.hypot(self.vx,self.vy)<=8)calibrator.sample(row,self.weapon,nominal);}
      }
      afterSequence=row.sequence;
    }finally{predictionClock=previousClock;}
  }
  const observationOwner=(row,meta)=>{if(globalThis[bootKey]===owner)acceptObservation(row,meta);};
  globalThis.__standaloneAimOnObservation=observationOwner;
  const subscriptions = new AbortController();
  const capture = {capture: true, signal: subscriptions.signal};
  let canvas = null, pointer = null, enabled = false, disposed = false;
  let frame = null, lastAt = -Infinity, status = 'idle', error = null, spaceClaimed = false;
  let locked = null, ownId = null, lastShot = null, commanding = false;
  let overlay = null, overlayContext = null, lastGuide = null, guideBounds = null;
  let guideAt = -Infinity, guideLayout = '', guideVisible = false;
  let hud=null,hudAt=-Infinity,hudKey='';
  const plainDash = [], targetDash = [4, 4], leadDash = [3, 3];
  function drawHud(data=null){
    const now=performance.now(),key=data?String(data.id):status;
    if(hud&&key===hudKey&&now-hudAt<100)return;
    if(!hud){hud=document.createElement('div');hud.dataset.visualAimTelemetry='';Object.assign(hud.style,{position:'fixed',right:'12px',bottom:'54px',padding:'7px 9px',color:'#e2e8f0',background:'rgba(6,14,22,.82)',border:'1px solid rgba(148,163,184,.35)',borderRadius:'4px',font:'11px/1.45 monospace',whiteSpace:'pre',pointerEvents:'none',zIndex:'2147483647',maxWidth:'calc(100vw - 24px)'});document.documentElement.appendChild(hud);}
    const f=(v,d=0)=>Number.isFinite(v)?v.toFixed(d):'—';
    const text=data?`Цель #${data.id} · ${data.model}\nMe (${f(data.ownX)}, ${f(data.ownY)})  dist ${f(data.distance)}\nTarget (${f(data.x)}, ${f(data.y)})\nv (${f(data.vx)}, ${f(data.vy)}) ед/с\nСнаряд ${f(data.speed)} ед/с · полёт ${f(data.flight*1000)} мс\nВозраст позиции ${f(data.age*1000)} мс\nСмещение ${data.geometry?f(data.geometry.side,1)+' ед · '+data.geometry.samples+' зам.':'не подтверждено'}`:`Аим включён · ${status==='waiting-target'?'нет цели':status}`;
    if(hud.textContent!==text)hud.textContent=text;
    hudAt=now;hudKey=key;
  }
  function clearGuides(destroy = false) {
    if (destroy) { overlay?.remove(); overlay = null; overlayContext = null; guideLayout = ''; }
    else if (overlay && guideVisible) overlay.style.display = 'none';
    guideVisible = false; lastGuide = null; guideAt = -Infinity;
    if (destroy) guideBounds = null;
  }
  function drawGuides(rect, target, aim, origin, launch, details={}) {
    const at = performance.now();
    if (guideVisible && at - guideAt < config.guideInterval) return;
    const ratio = Math.min(1.5, Math.max(1, window.devicePixelRatio || 1));
    const rx=details.radiusX||0,ry=details.radiusY||0,trail=details.trail||[],velocity=details.velocity||{x:0,y:0};
    const arrow={x:target.x+velocity.x,y:target.y+velocity.y};
    const points = [target.x,target.y,aim.x,aim.y,origin.x,origin.y,launch.x,launch.y,rx,ry,arrow.x,arrow.y,...trail.flatMap(p=>[p.x,p.y])];
    const layout = `${rect.left},${rect.top},${rect.width},${rect.height},${ratio}`;
    if (guideVisible && layout === guideLayout && lastGuide && lastGuide.length===points.length && points.every((v,i)=>Math.abs(v-lastGuide[i])<0.25)) return;
    if (!overlay) {
      overlay = document.createElement('canvas'); overlay.dataset.visualAimGuides = '';
      overlay.setAttribute('aria-hidden', 'true');
      Object.assign(overlay.style, {position:'fixed',pointerEvents:'none',background:'transparent',zIndex:'2147483647',margin:'0',padding:'0',border:'0'});
      // Skin packs may paint every canvas black with !important. Only the
      // guide layer must stay transparent; keep the game's black canvas intact.
      overlay.style.setProperty('background-color','transparent','important');
      overlay.style.setProperty('background-image','none','important');
      document.documentElement.appendChild(overlay); overlayContext = overlay.getContext('2d');
    }
    if (!overlayContext) { clearGuides(true); return; }
    const width = Math.round(rect.width*ratio), height = Math.round(rect.height*ratio);
    if (overlay.width !== width || overlay.height !== height) {
      overlay.width = width; overlay.height = height; guideBounds = null;
    }
    if (layout !== guideLayout) Object.assign(overlay.style,{left:`${rect.left}px`,top:`${rect.top}px`,width:`${rect.width}px`,height:`${rect.height}px`});
    if (!guideVisible) overlay.style.display = 'block';
    const ctx = overlayContext;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    if (guideBounds) ctx.clearRect(guideBounds.x,guideBounds.y,guideBounds.width,guideBounds.height);
    const xs=[target.x-rx,aim.x-rx,origin.x,launch.x,arrow.x,...trail.map(p=>p.x)],ys=[target.y-ry,aim.y-ry,origin.y,launch.y,arrow.y,...trail.map(p=>p.y)];
    const minX = Math.max(0,Math.min(...xs)-12),minY=Math.max(0,Math.min(...ys)-12);
    const maxX = Math.min(rect.width,Math.max(target.x+rx,aim.x+rx,...xs)+12),maxY=Math.min(rect.height,Math.max(target.y+ry,aim.y+ry,...ys)+12);
    guideBounds = {x:minX,y:minY,width:Math.max(0,maxX-minX),height:Math.max(0,maxY-minY)};
    ctx.lineWidth=1.5;ctx.lineCap='round';
    function segment(from,to,color,dash) {
      ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
    }
    segment(origin,target,'#38bdf8',targetDash);segment(launch,aim,'#4ade80',plainDash);segment(target,aim,'#fbbf24',leadDash);
    if(trail.length>1){ctx.strokeStyle='#94a3b8';ctx.globalAlpha=.6;ctx.setLineDash(plainDash);ctx.beginPath();ctx.moveTo(trail[0].x,trail[0].y);for(let i=1;i<trail.length;i++)ctx.lineTo(trail[i].x,trail[i].y);ctx.stroke();ctx.globalAlpha=1;}
    if(rx>0&&ry>0){
      ctx.strokeStyle='#fb7185';ctx.setLineDash(plainDash);ctx.beginPath();ctx.ellipse(target.x,target.y,rx,ry,0,0,Math.PI*2);ctx.stroke();
      if(Math.hypot(aim.x-target.x,aim.y-target.y)>2){ctx.strokeStyle='#e2e8f0';ctx.setLineDash(targetDash);ctx.beginPath();ctx.ellipse(aim.x,aim.y,rx,ry,0,0,Math.PI*2);ctx.stroke();}
    }
    if(Math.hypot(velocity.x,velocity.y)>3){segment(target,arrow,'#fb7185',plainDash);const a=Math.atan2(velocity.y,velocity.x);ctx.beginPath();ctx.moveTo(arrow.x-6*Math.cos(a-.5),arrow.y-6*Math.sin(a-.5));ctx.lineTo(arrow.x,arrow.y);ctx.lineTo(arrow.x-6*Math.cos(a+.5),arrow.y-6*Math.sin(a+.5));ctx.stroke();}
    ctx.setLineDash(plainDash);ctx.strokeStyle='#38bdf8';ctx.beginPath();ctx.arc(target.x,target.y,9,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#fbbf24';ctx.beginPath();ctx.moveTo(aim.x,aim.y-7);ctx.lineTo(aim.x+7,aim.y);ctx.lineTo(aim.x,aim.y+7);ctx.lineTo(aim.x-7,aim.y);ctx.closePath();ctx.stroke();
    ctx.strokeStyle='#4ade80';ctx.beginPath();ctx.moveTo(aim.x-3,aim.y);ctx.lineTo(aim.x+3,aim.y);ctx.moveTo(aim.x,aim.y-3);ctx.lineTo(aim.x,aim.y+3);ctx.stroke();
    lastGuide=points;guideLayout=layout;guideAt=at;guideVisible=true;
  }
  function cancelFrame() { if (frame !== null) cancelAnimationFrame(frame); frame = null; }
  function clearCommand() {
    const restoring = commanding;
    commanding = false; lastShot = null; globalThis.__standaloneAimSetVector?.();
    if (restoring && canvas && pointer) move(pointer.x, pointer.y);
  }
  function release(reason = 'idle') {
    enabled = false; locked = null; ownId = null; status = reason;
    cancelFrame(); clearCommand(); clearGuides(true);
    hud?.remove();hud=null;hudAt=-Infinity;hudKey='';
  }
  function dropTarget(reason = 'waiting-target') {
    locked = null; status = reason; clearCommand(); clearGuides();
    if(enabled)drawHud();
  }
  function move(clientX, clientY, direction) {
    if (typeof globalThis.__standaloneAimSyncAngle === 'function') return globalThis.__standaloneAimSyncAngle(direction?.x,direction?.y);
    globalThis.__standaloneAimSetVector?.(direction?.x, direction?.y);
    canvas.dispatchEvent(new MouseEvent('mousemove', {bubbles: true, clientX, clientY, buttons: pointer?.buttons || 0, view: window}));
    return globalThis.__standaloneAimSyncAngle?.(direction?.x, direction?.y);
  }
  function editable(target) {
    return !!(target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '')) && target.getClientRects().length > 0;
  }
  document.addEventListener('pointermove', event => {
    pointer = {x: event.clientX, y: event.clientY, buttons: event.buttons};
  }, capture);
  document.addEventListener('pointerout', event => {
    if (event.relatedTarget === null) { pointer = null; if (enabled) dropTarget('outside-canvas'); }
  }, capture);
  for (const type of ['pointerdown', 'pointerup']) document.addEventListener(type, event => {
    pointer = {x: event.clientX, y: event.clientY, buttons: event.buttons};
    // A thrown weapon may release on pointerup. Both native input edges must
    // see a freshly calculated direction; no click or throw is synthesized.
    if (event.button === 0 && enabled && locked) updateAim(performance.now());
  }, capture);
  function claim(event) { event.preventDefault(); event.stopImmediatePropagation(); }
  document.addEventListener('keydown', event => {
    if (event.code !== config.key || event.isComposing || editable(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.repeat) { if (spaceClaimed) claim(event); return; }
    if (enabled) { spaceClaimed = true; claim(event); release(); return; }
    if (document.hidden || document.pointerLockElement) return;
    let session; try { const state=globalThis.__standaloneAimSession?.();session=state?(state.active?state:null):globalThis.__standaloneAimRead?.(); } catch { return; }
    if (!session || !Number.isInteger(session.ownId) || session.ownId <= 0) return;
    // Use the native game canvas even when the physical cursor is over HUD.
    const under = document.getElementById('can');
    if (!(under instanceof HTMLCanvasElement) || !under.width || !under.height) return;
    spaceClaimed = true; claim(event);
    canvas = under; enabled = true; locked = null; ownId = session.ownId;
    lastAt = -Infinity; error = null; status = 'waiting-target';
    frame = requestAnimationFrame(tick);
  }, capture);
  document.addEventListener('keyup', event => { if (event.code === config.key && spaceClaimed) { claim(event); spaceClaimed = false; } }, capture);
  window.addEventListener('blur', () => { spaceClaimed = false; release(); }, {signal: subscriptions.signal});
  document.addEventListener('visibilitychange', () => { if (document.hidden) { spaceClaimed = false; release(); } }, capture);
  document.addEventListener('focusin', event => { if (editable(event.target)) release(); }, capture);
  function tick(at) {
    frame = null; if (disposed || !enabled) return;
    frame = requestAnimationFrame(tick);
    if (at - lastAt >= config.interval) updateAim(at);
  }
  function updateAim(at) {
    if (at <= lastAt) return; lastAt = at;
    if (document.hidden || document.pointerLockElement || !canvas?.isConnected || editable(document.activeElement)) { release(); return; }
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) { release('outside-canvas'); return; }
    try {
      const native = globalThis.__standaloneAimRead?.(afterSequence);
      const fields = ['ownX', 'ownY', 'cameraX', 'cameraY', 'scale', 'viewWidth', 'viewHeight', 'inputOriginX', 'inputOriginY', 'inputRatioX', 'inputRatioY'];
      if(!native||native.ownId!==ownId){
        const session=globalThis.__standaloneAimSession?.();
        if(session?.active&&session.ownId===ownId){status='waiting-frame';clearCommand();clearGuides();drawHud();return;}
        release('session-ended');return;
      }
      if (!fields.every(key => Number.isFinite(native[key])) || native.scale <= 0 || native.viewWidth <= 0 || native.viewHeight <= 0 || native.inputRatioX <= 0 || native.inputRatioY <= 0 || !Array.isArray(native.players)) { dropTarget('native-data-unavailable'); return; }
      if(native.observerError)throw Error(native.observerError);
      const solveAt=Math.max(at,performance.now());
      const serverFeed=Array.isArray(native.observations);
      if(serverFeed){
        if(feedEpoch!==native.feedEpoch){predictor.reset();calibrator.reset();motionTrails.clear();inactivePlayers.clear();serverObservedIds.clear();feedEpoch=native.feedEpoch;}
        for(const row of native.observations)acceptObservation(row,native);
        afterSequence=Math.max(afterSequence,native.packetSequence);
      }else{
        const observedAt=Number.isFinite(native.at)?Math.min(solveAt,native.at):solveAt;
        if(observedAt>fallbackAt){
          predictionClock=observedAt;fallbackAt=observedAt;
          predictor.track('p:'+ownId,native.ownX,native.ownY,true,{weapon:native.weapon});
          for(const p of native.players){predictor.track('p:'+p.id,p.x,p.y,true,{generation:p.generation});rememberMovement({...p,at:observedAt,active:true});}
        }
      }
      predictionClock=solveAt;
      const selfServer=native.serverPlayers?.find(p=>p.id===ownId);
      calibrator.observeSelf({id:ownId,generation:selfServer?.generation??0,weapon:native.weapon,x:native.ownX,y:native.ownY,at:solveAt});
      function retain(id,actor){
        if(inactivePlayers.has(id))return null;
        let motion=predictor.motion('p:'+id);
        if(!motion&&serverFeed&&solveAt-native.lastReceiveAt<=750){
          const last=native.serverPlayers?.find(p=>p.id===id);
          if(last&&(id===ownId||!actor||last.generation===actor.generation))predictor.track('p:'+id,last.x,last.y,true,{generation:last.generation,weapon:last.weapon});
          else if(!last&&actor)predictor.track('p:'+id,actor.x,actor.y,true,{generation:actor.generation,weapon:id===ownId?native.weapon:undefined});
          motion=predictor.motion('p:'+id);
        }
        return motion;
      }
      const scaleX = native.scale * rect.width / native.viewWidth, scaleY = native.scale * rect.height / native.viewHeight;
      const project = p => ({x: (p.x + native.cameraX) * scaleX, y: (p.y + native.cameraY) * scaleY});
      const players = native.players.filter(p => p.clanAlly !== true && Number.isInteger(p.id) && p.id > 0 && p.id !== ownId &&
        Number.isInteger(p.entityId) && Number.isInteger(p.generation) && Number.isFinite(p.x) && Number.isFinite(p.y));
      let target = null, nearest = Infinity;
      if (pointer) {
        const x=pointer.x-rect.left,y=pointer.y-rect.top;
        if(x>=0&&y>=0&&x<rect.width&&y<rect.height) for(const player of players) {
          if(inactivePlayers.has(player.id))continue;
          const screen=project(player);
          if(screen.x<0||screen.y<0||screen.x>=rect.width||screen.y>=rect.height)continue;
          const distance=(screen.x-x)**2+(screen.y-y)**2;
          const held=locked&&player.id===locked.id&&player.entityId===locked.entityId&&player.generation===locked.generation;
          if(distance<nearest||(distance===nearest&&held)){target=player;nearest=distance;}
        }
      }
      if (!target) { dropTarget('waiting-target'); return; }
      locked={id:target.id,entityId:target.entityId,generation:target.generation};
      const measured = project(target), origin = project({x: native.ownX, y: native.ownY});
      const selfMotion=retain(ownId,{x:native.ownX,y:native.ownY}),targetMotion=retain(target.id,target);
      const weapon=selfMotion?.weapon??native.weapon;
      const baseProfile=native.profiles?.[weapon]||{speed:native.speed,range:native.range};
      const geometry=calibrator.geometry(weapon,solveAt),profile=geometry?{...baseProfile,forward:geometry.forward,side:geometry.side}:baseProfile;
      const projectile=Number.isFinite(profile.speed)&&profile.speed>0&&Number.isFinite(profile.range)&&profile.range>0;
      const solution=projectile?predictor.resolve('p:'+ownId,'p:'+target.id,profile):null;
      const radius=Number.isFinite(native.playerRadius)&&native.playerRadius>0?native.playerRadius:0;
      const trail=motionTrails.get(target.id+':'+target.entityId+':'+target.generation)?.points.filter(p=>solveAt-p.at<=650).map(project)||[];
      const vx=solution?.targetVelocity?.x??targetMotion?.vx??0,vy=solution?.targetVelocity?.y??targetMotion?.vy??0;
      const arrowScale=Math.min(.18,120/Math.max(1,Math.hypot(vx,vy)));
      const details={radiusX:radius*scaleX,radiusY:radius*scaleY,trail,velocity:{x:vx*arrowScale*scaleX,y:vy*arrowScale*scaleY}};
      if(projectile&&!solution?.valid){
        status=solution?.status||'stale-position';clearCommand();drawGuides(rect,measured,measured,origin,origin,details);drawHud();return;
      }
      const impactWorld=solution?{x:solution.x,y:solution.y}:{x:target.x,y:target.y};
      const launchWorld=solution?{x:solution.ox,y:solution.oy}:{x:native.ownX,y:native.ownY};
      const impact = project(impactWorld), launch = project(launchWorld);
      if (![impact.x, impact.y, launch.x, launch.y].every(Number.isFinite)) { dropTarget('invalid-solution'); return; }
      const input = {x: (native.inputOriginX + impactWorld.x - launchWorld.x) * native.scale / native.inputRatioX,
        y: (native.inputOriginY + impactWorld.y - launchWorld.y) * native.scale / native.inputRatioY};
      const nativeAngle = move(rect.left + input.x, rect.top + input.y,
        {x: impactWorld.x - launchWorld.x, y: impactWorld.y - launchWorld.y});
      commanding = true; status = solution ? 'tracking' : 'tracking-direct';
      lastShot = {target: {...locked}, mode: solution ? 'projectile' : 'direct', origin, launch, impact, input,
        launchWorld, impactWorld, nativeAngle, flightSeconds:solution?solution.flight:null,
        weapon,speed:solution?solution.speed:null,at,hitbox:{radius,source:radius?'native-client':'unavailable'},geometry,
        prediction:{model:solution?.motionModel||'direct',vx:solution?.targetVelocity?.x??0,vy:solution?.targetVelocity?.y??0,
          delaySeconds:settings.VideoAimEnabled?(solution?.video?.totalDelayMs??0)/1000:settings.predictionLatencyMs/1000,
          snapshotAgeSeconds:targetMotion?.age??0,source:serverFeed&&serverObservedIds.has(ownId)&&serverObservedIds.has(target.id)?'native-packets':'render-fallback',speedSource:solution?.source}};
      drawGuides(rect, measured, impact, origin, launch,details);
      drawHud({id:target.id,model:solution?.motionModel||'direct',ownX:selfMotion?.x??native.ownX,ownY:selfMotion?.y??native.ownY,x:targetMotion?.x??target.x,y:targetMotion?.y??target.y,vx,vy,distance:solution?.distance??Math.hypot(target.x-native.ownX,target.y-native.ownY),speed:solution?.speed,flight:solution?.flight,age:targetMotion?.age,geometry});
    } catch (failure) { error = String(failure); release('aim-failed'); }
  }
  const api = {
    get enabled() { return enabled; }, get status() { return status; }, get error() { return error; },
    get target() { return locked ? {...locked} : null; },
    get shot() { return lastShot ? structuredClone(lastShot) : null; },
    dispose() {
      if (disposed) return; release('disposed'); disposed = true; subscriptions.abort();
      if (globalThis.__standaloneVisualAim === api) delete globalThis.__standaloneVisualAim;
      if (globalThis[bootKey] === owner) delete globalThis[bootKey];
      if (globalThis.__standaloneAimOnObservation===observationOwner)delete globalThis.__standaloneAimOnObservation;
    }
  };
  globalThis.__standaloneVisualAim = api;
})().catch(error => console.error('[Standalone Visual Aim]', error));

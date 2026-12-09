// Standalone input/selection with an independent, explicitly timestamped engine.
(async () => {
  'use strict';
  globalThis.__standaloneVisualAim?.dispose();
  const bootKey = Symbol.for('standalone.visual-aim.boot'), owner = {};
  globalThis[bootKey] = owner;
  const config = Object.freeze({key:'Space', interval:20, acquireRadius:36});
  const settings = Object.freeze(/*__PREDICTION_SETTINGS__*/);
  const createPrediction = /*__PREDICTION_FACTORY__*/;
  let afterSequence=0, feedEpoch=null, fallbackAt=-Infinity;
  const inactivePlayers=new Set(),serverObservedIds=new Set();
  const predictor=createPrediction(settings);
  if (globalThis[bootKey] !== owner) return;
  function acceptObservation(row,meta){
    if(row.sequence<=afterSequence)return;
    if(feedEpoch!==meta.feedEpoch){predictor.clearSession();inactivePlayers.clear();serverObservedIds.clear();feedEpoch=meta.feedEpoch;}
      if(row.type===0){
        if(row.active){inactivePlayers.delete(row.id);serverObservedIds.add(row.id);}else{inactivePlayers.add(row.id);serverObservedIds.delete(row.id);}
        predictor.observe('p:'+row.id,{x:row.x,y:row.y,time:row.at,alive:row.active,generation:row.generation,weapon:row.weapon});
      }else if(row.type===2&&row.active&&row.id===meta.ownId){
        const self=predictor.snapshot('p:'+meta.ownId,row.at);
        if(self)predictor.calibrate({key:row.id+':'+row.generation+':'+row.entityId,weapon:self.weapon,speed:(row.state>>>8)*10,nominal:meta.profiles?.[self.weapon]?.speed||0,time:row.at});
      }
      afterSequence=row.sequence;
  }
  const observationOwner=(row,meta)=>{if(globalThis[bootKey]===owner)acceptObservation(row,meta);};
  globalThis.__standaloneAimOnObservation=observationOwner;
  const subscriptions = new AbortController();
  const capture = {capture: true, signal: subscriptions.signal};
  let canvas = null, pointer = null, enabled = false, disposed = false;
  let frame = null, lastAt = -Infinity, status = 'idle', error = null, spaceClaimed = false;
  let locked = null, ownId = null, lastShot = null, commanding = false;
  let pointerRevision = 0, selectedRevision = -1;
  let overlay = null, overlayContext = null;
  function clearGuides() { overlay?.remove(); overlay = null; overlayContext = null; }
  function drawGuides(rect, target, aim, origin, launch) {
    if (!overlay) {
      overlay = document.createElement('canvas'); overlay.dataset.visualAimGuides = '';
      overlay.setAttribute('aria-hidden', 'true');
      Object.assign(overlay.style, {position: 'fixed', pointerEvents: 'none', background: 'transparent', zIndex: '2147483647', margin: '0', padding: '0', border: '0'});
      document.documentElement.appendChild(overlay); overlayContext = overlay.getContext('2d');
    }
    if (!overlayContext) { clearGuides(); return; }
    const ratio = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
    if (overlay.width !== width || overlay.height !== height) { overlay.width = width; overlay.height = height; }
    Object.assign(overlay.style, {left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`});
    const ctx = overlayContext;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    function segment(from, to, color, dash = []) {
      ctx.strokeStyle = color; ctx.setLineDash(dash); ctx.beginPath();
      ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
    }
    segment(origin, target, '#38bdf8', [4, 4]); segment(launch, aim, '#4ade80'); segment(target, aim, '#fbbf24', [3, 3]);
    ctx.setLineDash([]); ctx.strokeStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(target.x, target.y, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fbbf24'; ctx.beginPath();
    ctx.moveTo(aim.x, aim.y - 7); ctx.lineTo(aim.x + 7, aim.y);
    ctx.lineTo(aim.x, aim.y + 7); ctx.lineTo(aim.x - 7, aim.y); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#4ade80'; ctx.beginPath();
    ctx.moveTo(aim.x - 3, aim.y); ctx.lineTo(aim.x + 3, aim.y);
    ctx.moveTo(aim.x, aim.y - 3); ctx.lineTo(aim.x, aim.y + 3); ctx.stroke();
  }
  function cancelFrame() { if (frame !== null) cancelAnimationFrame(frame); frame = null; }
  function clearCommand() {
    const restoring = commanding;
    commanding = false; lastShot = null; globalThis.__standaloneAimSetVector?.();
    if (restoring && canvas && pointer) move(pointer.x, pointer.y);
  }
  function release(reason = 'idle') {
    enabled = false; locked = null; ownId = null; status = reason;
    cancelFrame(); clearCommand(); clearGuides();
  }
  function dropTarget(reason = 'waiting-target') {
    locked = null; status = reason; clearCommand(); clearGuides();
  }
  function move(clientX, clientY, direction) {
    globalThis.__standaloneAimSetVector?.(direction?.x, direction?.y);
    canvas.dispatchEvent(new MouseEvent('mousemove', {bubbles: true, clientX, clientY, buttons: pointer?.buttons || 0, view: window}));
    return globalThis.__standaloneAimSyncAngle?.(direction?.x, direction?.y);
  }
  function editable(target) { return target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || ''); }
  document.addEventListener('pointermove', event => {
    pointer = {x: event.clientX, y: event.clientY, buttons: event.buttons}; pointerRevision++;
  }, capture);
  for (const type of ['pointerdown', 'pointerup']) document.addEventListener(type, event => {
    if (!pointer || pointer.x !== event.clientX || pointer.y !== event.clientY) pointerRevision++;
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
    const under = (pointer && document.elementFromPoint(pointer.x, pointer.y)) || document.getElementById('can');
    if (!(under instanceof HTMLCanvasElement) || !under.width || !under.height) return;
    spaceClaimed = true; claim(event);
    canvas = under; enabled = true; locked = null; ownId = session.ownId; selectedRevision = -1;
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
        if(session?.active&&session.ownId===ownId){status='waiting-frame';clearCommand();clearGuides();return;}
        release('session-ended');return;
      }
      if (!fields.every(key => Number.isFinite(native[key])) || native.scale <= 0 || native.viewWidth <= 0 || native.viewHeight <= 0 || native.inputRatioX <= 0 || native.inputRatioY <= 0 || !Array.isArray(native.players)) { dropTarget('native-data-unavailable'); return; }
      if(native.observerError)throw Error(native.observerError);
      const solveAt=Math.max(at,performance.now());
      const serverFeed=Array.isArray(native.observations);
      if(serverFeed){
        if(feedEpoch!==native.feedEpoch){predictor.clearSession();inactivePlayers.clear();serverObservedIds.clear();feedEpoch=native.feedEpoch;}
        for(const row of native.observations)acceptObservation(row,native);
        afterSequence=Math.max(afterSequence,native.packetSequence);
      }else{
        const observedAt=Number.isFinite(native.at)?Math.min(solveAt,native.at):solveAt;
        if(observedAt>fallbackAt){
          fallbackAt=observedAt;
          predictor.observe('p:'+ownId,{x:native.ownX,y:native.ownY,time:observedAt,alive:true,weapon:native.weapon});
          for(const p of native.players)predictor.observe('p:'+p.id,{x:p.x,y:p.y,time:observedAt,alive:true,generation:p.generation});
        }
      }
      function retain(id,actor){
        if(inactivePlayers.has(id))return null;
        let motion=predictor.snapshot('p:'+id,solveAt);
        if(!motion&&serverFeed&&solveAt-native.lastReceiveAt<=750){
          const last=native.serverPlayers?.find(p=>p.id===id);
          if(last&&(id===ownId||!actor||last.generation===actor.generation))predictor.observe('p:'+id,{x:last.x,y:last.y,time:solveAt,alive:true,generation:last.generation,weapon:last.weapon});
          else if(!last&&actor)predictor.observe('p:'+id,{x:actor.x,y:actor.y,time:solveAt,alive:true,generation:actor.generation,weapon:id===ownId?native.weapon:undefined});
          motion=predictor.snapshot('p:'+id,solveAt);
        }
        return motion;
      }
      const scaleX = native.scale * rect.width / native.viewWidth, scaleY = native.scale * rect.height / native.viewHeight;
      const project = p => ({x: (p.x + native.cameraX) * scaleX, y: (p.y + native.cameraY) * scaleY});
      const players = native.players.filter(p => Number.isInteger(p.id) && p.id > 0 && p.id !== ownId &&
        Number.isInteger(p.entityId) && Number.isInteger(p.generation) && Number.isFinite(p.x) && Number.isFinite(p.y));
      let target = locked && players.find(p => p.id === locked.id && p.entityId === locked.entityId && p.generation === locked.generation);
      if (locked && !target) { dropTarget('target-lost'); }
      if (pointer && (!locked || selectedRevision !== pointerRevision)) {
        const point = {x: pointer.x - rect.left, y: pointer.y - rect.top};
        let hovered = null;
        if (point.x >= 0 && point.y >= 0 && point.x < rect.width && point.y < rect.height) {
          let distance = config.acquireRadius;
          for (const player of players) {
            const screen = project(player), gap = Math.hypot(screen.x - point.x, screen.y - point.y);
            if (screen.x >= 0 && screen.y >= 0 && screen.x < rect.width && screen.y < rect.height && gap <= distance) { hovered = player; distance = gap; }
          }
        }
        if (hovered) {
          locked = {id: hovered.id, entityId: hovered.entityId, generation: hovered.generation}; target = hovered;
        }
        selectedRevision = pointerRevision;
      }
      if (!target) { status = 'waiting-target'; return; }
      const measured = project(target), origin = project({x: native.ownX, y: native.ownY});
      const selfMotion=retain(ownId,{x:native.ownX,y:native.ownY}),targetMotion=retain(target.id,target);
      const weapon=selfMotion?.weapon??native.weapon;
      const profile=native.profiles?.[weapon]||{speed:native.speed,range:native.range};
      const projectile=Number.isFinite(profile.speed)&&profile.speed>0&&Number.isFinite(profile.range)&&profile.range>0;
      const solution=projectile?predictor.aim({shooter:'p:'+ownId,target:'p:'+target.id,profile,time:solveAt}):null;
      if(projectile&&!solution?.valid){
        status=solution?.status||'stale-position';clearCommand();drawGuides(rect,measured,measured,origin,origin);return;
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
        weapon,speed:solution?solution.speed:null,at,
        prediction:{model:solution?.motionModel||'direct',vx:solution?.targetVelocity?.x??0,vy:solution?.targetVelocity?.y??0,
          delaySeconds:settings.VideoAimEnabled?(solution?.video?.totalDelayMs??0)/1000:settings.predictionLatencyMs/1000,
          snapshotAgeSeconds:targetMotion?.age??0,source:serverFeed&&serverObservedIds.has(ownId)&&serverObservedIds.has(target.id)?'native-packets':'render-fallback',speedSource:solution?.source}};
      drawGuides(rect, measured, impact, origin, launch);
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

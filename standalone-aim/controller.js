// Image tracking plus numeric native physics; no old aim runtime is used.
(async () => {
  'use strict';
  globalThis.__standaloneVisualAim?.dispose();
  const bootKey = Symbol.for('standalone.visual-aim.boot'), owner = {};
  globalThis[bootKey] = owner;
  const config = Object.freeze({key: 'Space', interval: 40, radius: 48, delaySeconds: 0.08});
  const bytes = Uint8Array.from(atob('/*__WASM__*/'), c => c.charCodeAt(0));
  const {instance} = await WebAssembly.instantiate(bytes, {});
  if (globalThis[bootKey] !== owner) return;
  const core = instance.exports;
  const scratch = document.createElement('canvas');
  const context = scratch.getContext('2d', {willReadFrequently: true});
  if (!context) throw Error('A 2D pixel reader is required');
  const subscriptions = new AbortController();
  const capture = {capture: true, signal: subscriptions.signal};
  let canvas = null, pointer = null, enabled = false, acquired = false, disposed = false;
  let frame = null, lastAt = -Infinity, size = '', status = 'idle', error = null, spaceClaimed = false;
  let measured = null, lastShot = null, commanding = false;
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
    ctx.beginPath(); ctx.arc(target.x, target.y, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#fbbf24'; ctx.beginPath();
    ctx.moveTo(aim.x, aim.y - 7); ctx.lineTo(aim.x + 7, aim.y);
    ctx.lineTo(aim.x, aim.y + 7); ctx.lineTo(aim.x - 7, aim.y); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = '#4ade80'; ctx.beginPath();
    ctx.moveTo(aim.x - 3, aim.y); ctx.lineTo(aim.x + 3, aim.y);
    ctx.moveTo(aim.x, aim.y - 3); ctx.lineTo(aim.x, aim.y + 3); ctx.stroke();
  }
  function cancelFrame() { if (frame !== null) cancelAnimationFrame(frame); frame = null; }
  function release(reason = 'idle', disable = true) {
    if (disable) enabled = false;
    const restoring = commanding;
    acquired = false; measured = null; status = reason; core.reset(); cancelFrame();
    commanding = false; lastShot = null; globalThis.__standaloneAimSetVector?.(); clearGuides();
    if (restoring && canvas && pointer) move(pointer.x, pointer.y);
  }
  function move(clientX, clientY, direction) {
    globalThis.__standaloneAimSetVector?.(direction?.x, direction?.y);
    canvas.dispatchEvent(new MouseEvent('mousemove', {bubbles: true, clientX, clientY, buttons: pointer?.buttons || 0, view: window}));
    return globalThis.__standaloneAimSyncAngle?.(direction?.x, direction?.y);
  }
  function editable(target) { return target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || ''); }
  document.addEventListener('pointermove', event => { pointer = {x: event.clientX, y: event.clientY, buttons: event.buttons}; }, capture);
  for (const type of ['pointerdown', 'pointerup']) document.addEventListener(type, event => {
    pointer = {x: event.clientX, y: event.clientY, buttons: event.buttons};
    if (type === 'pointerdown' && event.button === 0 && enabled && acquired) updateAim(performance.now());
  }, capture);
  function claim(event) { event.preventDefault(); event.stopImmediatePropagation(); }
  document.addEventListener('keydown', event => {
    if (event.code !== config.key || event.isComposing || editable(event.target) || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.repeat) { if (spaceClaimed) claim(event); return; }
    if (enabled) { spaceClaimed = true; claim(event); release(); return; }
    if (!pointer || document.hidden || document.pointerLockElement) return;
    let session; try { session = globalThis.__standaloneAimRead?.(); } catch { return; }
    if (!session || !Number.isInteger(session.ownId) || session.ownId <= 0) return;
    const under = document.elementFromPoint(pointer.x, pointer.y);
    if (!(under instanceof HTMLCanvasElement) || !under.width || !under.height) return;
    spaceClaimed = true; claim(event);
    canvas = under; enabled = true; acquired = false; lastAt = -Infinity; error = null; status = 'acquiring';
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
    const dimensions = `${canvas.width}:${canvas.height}:${rect.width}:${rect.height}`;
    if (rect.width <= 0 || rect.height <= 0 || acquired && size !== dimensions) { release('resized'); return; }
    size = dimensions;
    const point = measured || {x: pointer.x - rect.left, y: pointer.y - rect.top};
    const left = Math.max(0, Math.floor(point.x - config.radius)), top = Math.max(0, Math.floor(point.y - config.radius));
    const width = Math.min(config.radius * 2 + 1, Math.floor(rect.width) - left), height = Math.min(config.radius * 2 + 1, Math.floor(rect.height) - top);
    if (width < 9 || height < 9) { release('outside-canvas'); return; }
    try {
      scratch.width = width; scratch.height = height;
      context.drawImage(canvas, left * canvas.width / rect.width, top * canvas.height / rect.height, width * canvas.width / rect.width, height * canvas.height / rect.height, 0, 0, width, height);
      const pixels = context.getImageData(0, 0, width, height).data, address = core.frame_buffer(pixels.length);
      if (!address) throw Error('Frame buffer rejected');
      new Uint8Array(core.memory.buffer, address, pixels.length).set(pixels);
      const valid = core.process_frame(width, height, left, top, at, acquired ? 0 : 1, point.x, point.y);
      if (!valid) { release('target-lost', false); return; }
      acquired = true; measured = {x: core.target_x(), y: core.target_y()};
      const native = globalThis.__standaloneAimRead?.();
      const fields = ['ownX', 'ownY', 'cameraX', 'cameraY', 'scale', 'viewWidth', 'viewHeight', 'inputOriginX', 'inputOriginY', 'inputRatioX', 'inputRatioY'];
      if (!native || !fields.every(key => Number.isFinite(native[key])) || native.scale <= 0 || native.viewWidth <= 0 || native.viewHeight <= 0 || native.inputRatioX <= 0 || native.inputRatioY <= 0) { release('native-data-unavailable'); return; }
      const scaleX = native.scale * rect.width / native.viewWidth, scaleY = native.scale * rect.height / native.viewHeight;
      const targetWorld = {x: measured.x / scaleX - native.cameraX, y: measured.y / scaleY - native.cameraY};
      const solved = core.process_world(at, native.ownId, native.ownX, native.ownY, targetWorld.x, targetWorld.y, native.speed, native.range, config.delaySeconds);
      if (!solved) {
        status = native.speed > 0 && native.range > 0 ? 'unreachable' : 'unsupported-weapon'; clearGuides(); lastShot = null;
        if (commanding && pointer) move(pointer.x, pointer.y); commanding = false; return;
      }
      const impactWorld = {x: core.aim_x(), y: core.aim_y()}, launchWorld = {x: core.launch_x(), y: core.launch_y()};
      const project = p => ({x: (p.x + native.cameraX) * scaleX, y: (p.y + native.cameraY) * scaleY});
      const impact = project(impactWorld), launch = project(launchWorld), origin = project({x: native.ownX, y: native.ownY});
      if (![impact.x, impact.y, launch.x, launch.y].every(Number.isFinite) || impact.x < 0 || impact.y < 0 || impact.x >= rect.width || impact.y >= rect.height) { release('outside-canvas'); return; }
      const input = {x: (native.inputOriginX + impactWorld.x - launchWorld.x) * native.scale / native.inputRatioX,
        y: (native.inputOriginY + impactWorld.y - launchWorld.y) * native.scale / native.inputRatioY};
      status = 'tracking';
      const nativeAngle = move(rect.left + input.x, rect.top + input.y, {x: impactWorld.x - launchWorld.x, y: impactWorld.y - launchWorld.y});
      commanding = true;
      lastShot = {origin, launch, impact, input, launchWorld, impactWorld, nativeAngle, flightSeconds: core.flight_seconds(), weapon: native.weapon, speed: native.speed, at};
      drawGuides(rect, measured, impact, origin, launch);
    } catch (failure) { error = String(failure); release('pixel-read-failed'); }
  }
  const api = {
    get enabled() { return enabled; }, get status() { return status; }, get error() { return error; },
    get shot() { return lastShot ? structuredClone(lastShot) : null; },
    dispose() {
      if (disposed) return; release('disposed'); disposed = true; subscriptions.abort();
      if (globalThis.__standaloneVisualAim === api) delete globalThis.__standaloneVisualAim;
      if (globalThis[bootKey] === owner) delete globalThis[bootKey];
    }
  };
  globalThis.__standaloneVisualAim = api;
})().catch(error => console.error('[Standalone Visual Aim]', error));

// Port the third uploaded client module onto a reviewed current native client.
// Uploaded code is parsed and rewritten only; it is never executed in Node.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const acorn = require('./parser.cjs');

const [oldPath, currentPath, profilePath, exportPath, outputDir] = process.argv.slice(2);
if (!oldPath || !currentPath || !profilePath || !exportPath || !outputDir) {
  throw Error('Usage: node tools/port_uploaded_third.cjs old-decoded.js current-decoded.js profile.json export.json output-dir');
}

const oldSource = fs.readFileSync(oldPath, 'utf8');
let currentSource = fs.readFileSync(currentPath, 'utf8');
const profile = JSON.parse(fs.readFileSync(profilePath, 'utf8'));
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');
if (sha256(currentSource) !== profile.baseline_sha256) throw Error('Current decoded client/profile checksum mismatch');

function section(startMarker, endMarker) {
  const start = oldSource.indexOf(startMarker);
  const end = oldSource.indexOf(endMarker, start);
  if (start < 0 || end < start) throw Error('Missing third-client module marker: ' + startMarker);
  return oldSource.slice(start, end + endMarker.length);
}

let moduleSource = section('// ========== GROK MOD:', '// ========== END GROK MOD ==========') + '\n' +
  section('/* ===================== MOD BLOCK (ported) ===================== */', '/* =================== MOD BLOCK end =================== */');

const names = {
  'World': 'Іߍ️',
  'Entitie': 'ᴀࠄࡂ',
  'ϲ̎७': 'ⲥᄅⲥ',
  'ε͏Ꮷ': 'window',
  'р͢５': 'ܐܒ٢',
  'ᅠᄀ８': 'ᅟ๗५',
  'ρ༠ᄂ': 'ⲅ٣ࡄ',
  'а̂๖': 'ԁ２ހ',
  'і͡ᚆ': 'Іᴉᄈ',
  'ԁ̌ߍ': 'ܐ᠍१',
  'օ١ވ': 'ᴉܓ८',
  'ܐܚε': 'ᴀࡆࠃ',
  'ܐоࡉ': 'ᅟ๗ܘ',
  'ᴘ︀ܔ': 'Ꮷ̗︅'
};
const literals = {
  'ᴏρα': 'scale',
  'р︅６': 'р̸ᄃ',
  'ⲅᴘ̣': 'stringify',
  'ι४ᄀ': 'stringify',
  'ρ‍ނ': 'stringify',
  'оᴉ༤': 'stringify',
  'аޅ༤': 'name',
  'ᴑࠃ๗': 'angle',
  'і̄̄': 'floor',
  'ᴉіⲟ': 'cos',
  'ᴀ̴̄': 'floor',
  'ᴑ̅ނ': 'sin'
};

const edits = [];
for (const token of acorn.tokenizer(moduleSource, {ecmaVersion: 'latest'})) {
  if (token.type.label === 'name') {
    if (Object.hasOwn(names, token.value)) edits.push({start: token.start, end: token.end, text: names[token.value]});
    if (Object.hasOwn(literals, token.value)) edits.push({start: token.start, end: token.end, text: JSON.stringify(literals[token.value])});
  } else if (token.type.label === 'string' && token.value === 'ԁ̌ߍ') {
    edits.push({start: token.start, end: token.end, text: JSON.stringify(names['ԁ̌ߍ'])});
  }
}
for (const edit of edits.sort((a, b) => b.start - a.start)) {
  moduleSource = moduleSource.slice(0, edit.start) + edit.text + moduleSource.slice(edit.end);
}

// Public namespaces were renamed in the current client.
moduleSource = moduleSource
  .replaceAll('.PLAYER', '.ࡀܓ̌')
  .replaceAll('.players', '.ιރ︅')
  .replaceAll('.State', '.ⲟ３४')
  .replaceAll('.__CONNECTED__', '.ϲࠅࡆ')
  .replaceAll('[state]', '.state')
  .replaceAll('[PLAYER]', '.ᅟ๗ܘ')
  .replaceAll('typeof ᴀᚉс === "number"', 'true')
  .replaceAll('typeId = ᴀᚉс', 'typeId = 1');

// Keep the original class and settings, but make the pre-spawn check total.
moduleSource = moduleSource.replace(
  'return GetAllTargets.getPlayerById(this.myId()).active === false;',
  'const self = GetAllTargets.getPlayerById(this.myId()); return !self || self.active === false;'
);

function replaceModule(pattern, replacement, label) {
  const next = moduleSource.replace(pattern, replacement);
  if (next === moduleSource) throw Error('Third-client module adaptation changed: ' + label);
  moduleSource = next;
}

// The uploaded helper called a method name that belonged to the old client.
// Route every owned feature through the reviewed current codec/transport.
replaceModule(/  function grokNetSend\(arr\) \{[\s\S]*?\n  \}\n\n  \/\* block attack packet/, `  function grokNetSend(arr) {
    try {
      if (!GROK_MOD.hit && arr && arr.length === 1 && (arr[0] === 4 || arr[0] === "4")) return false;
      var transport = globalThis.__autoPortAimbotPacketTransport;
      if (typeof transport !== "function" || !Array.isArray(arr)) return false;
      transport(arr);
      return true;
    } catch (e) { return false; }
  }

  /* block attack packet`, 'GROK transport');
replaceModule(/  function grokHookAttackBlock\(\) \{[\s\S]*?\n  grokHookAttackBlock\(\);/, `  function grokHookAttackBlock() {
    // Owned sends are filtered in grokNetSend. Native input remains untouched.
  }
  grokHookAttackBlock();`, 'GROK attack guard');
replaceModule(/  function grokSendChat\(msg\) \{[\s\S]*?\n  \}\n\n  function grokSpamChat/, `  function grokSendChat(msg) {
    try {
      msg = String(msg || "").replace(/[\\r\\n]+/g, " ").trim().slice(0, 100);
      if (!msg) return false;
      return grokNetSend([1, msg]);
    } catch (e) { return false; }
  }

  function grokSpamChat`, 'GROK chat');
replaceModule(/  function grokIsConnected\(\) \{[\s\S]*?\n  \}\n\n  function grokGetCanvas/, `  function grokIsConnected() {
    try {
      if (typeof ⲥᄅⲥ === "undefined" || !ⲥᄅⲥ.ⲟ３४) return false;
      return !!(ⲥᄅⲥ[ᅠ１ι] & ⲥᄅⲥ.ⲟ３४.ϲࠅࡆ);
    } catch (e) { return false; }
  }

  function grokGetCanvas`, 'GROK connection state');
moduleSource = moduleSource
  .replaceAll('.ᴎ༣٧', '.ⲣ̇๔')
  .replaceAll('clan["name"]', 'clan["ⲣі８"]');
replaceModule(/  function grokGetPos\(obj\) \{[\s\S]*?\n  \}\n\n  function grokGetNick/, `  function grokGetPos(obj) {
    if (!obj) return null;
    var px = Number(obj.x), py = Number(obj.y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) return null;
    return {x: px, y: py};
  }

  function grokGetNick`, 'GROK position');

// Use the current entity descriptor and the exact native camera projection.
replaceModule(`      var zoom = 0;
      try { if (typeof ܐܒ٢ !== "undefined") zoom = ܐܒ٢["scale"] || 0; } catch (e) {}
      var base = 1800;
      var scaleby = Math.max(ch / (base * 11 / 16), cw / base);
      scaleby = scaleby * (1 + (typeof zoom === "number" ? zoom * 0.5 : 0));
      if (!isFinite(scaleby) || scaleby < 0.05) scaleby = 1;`, `      var camera = globalThis.__d4Camera;
      if (!camera || !camera.read()) return null;`, 'GROK camera input');
replaceModule('try { packetId = item.ᴘߏܜ; } catch (e) {}', 'try { packetId = item.ㅤⲟࠅ; } catch (e) {}', 'GROK action opcode');
replaceModule(`        var eid = undefined;
        try { eid = ent.ᅟ๗ܘ; } catch (e) {}
        try { if (eid === undefined) eid = ent[id]; } catch (e) {}
        try { if (eid === undefined) eid = ent.id; } catch (e) {}
        if (eid === undefined || eid === null || eid < 0) continue;
        var epid = 0;
        try { epid = ent.ᅟ๗ܘ; } catch (e) {}
        try { if (epid === undefined || epid === null) epid = 0; } catch (e) {}`, `        var eid = ent.id;
        var epid = ent.ᅟ๗ܘ;
        if (!Number.isInteger(eid) || eid < 0) continue;
        if (!Number.isInteger(epid) || epid < 0) epid = 0;`, 'GROK entity identity');
replaceModule(`        var entScreenX = cw / 2 + dx * scaleby;
        var entScreenY = ch / 2 + dy * scaleby;
        var cursorDx = entScreenX - sx;
        var cursorDy = entScreenY - sy;`, `        var screenPoint = camera.toClient(pos);
        if (!screenPoint) continue;
        var cursorDx = screenPoint.x - _grok_mouse.x;
        var cursorDy = screenPoint.y - _grok_mouse.y;`, 'GROK entity projection');
replaceModule(/  document\.addEventListener\("mousedown", function \(ev\) \{[\s\S]*?\n  \}, true\);\n\n  \/\* ===== SpamChat/, `  function grokEventOnCanvas(ev) {
    var canvas = grokGetCanvas();
    return !!(canvas && (ev.target === canvas || canvas.contains(ev.target)));
  }

  document.addEventListener("mousedown", function (ev) {
    if (ev.button === 2 && GROK_MOD.OpenEverythingByClick && grokIsConnected() && grokEventOnCanvas(ev)) {
      GROK_MOD.hit = false;
      if (grokIsConnected()) grokHandleActionOpen();
    }
  }, true);

  document.addEventListener("mouseup", function (ev) {
    if (ev.button === 2) GROK_MOD.hit = true;
  }, true);

  document.addEventListener("contextmenu", function (ev) {
    if (GROK_MOD.OpenEverythingByClick && grokIsConnected() && grokEventOnCanvas(ev)) ev.preventDefault();
  }, true);

  /* ===== SpamChat`, 'GROK pointer scope');

replaceModule(/  function grokMouseAngle\(\) \{[\s\S]*?\n  function grokBuildAngle\(\) \{/, `  function grokMouseAngle() {
    try {
      var camera = globalThis.__d4Camera;
      var view = camera && camera.read();
      var me = Іߍ️ && Іߍ️.ࡀܓ̌;
      var mePos = grokGetPos(me);
      var cursor = view && camera.toWorld(_grok_mouse, view);
      if (!mePos || !cursor) return null;
      return Math.atan2(cursor.y - mePos.y, cursor.x - mePos.x);
    } catch (e) { return null; }
  }

  function grokClientAngle() {
    try {
      var a = ⲅ٣ࡄ[ο̢ᄂ];
      if (typeof a === "number" && isFinite(a)) return a;
    } catch (e) {}
    return null;
  }

  function grokBuildAngle() {`, 'GROK build camera angle');

// Bound automation and use current entity/player fields.
replaceModule(/  function grokFAutoLootTick\(\) \{[\s\S]*?\n  \}\n\n  \/\* ===== build angle hook/, `  function grokFAutoLootTick() {
    if (!GROK_MOD.FAutoLootEnabled || !grokIsConnected()) return;
    try {
      var now = Date.now();
      if (now - GROK_MOD._lastLoot < 100) return;
      GROK_MOD._lastLoot = now;
      var me = Іߍ️ && Іߍ️.ࡀܓ̌;
      var units = ᴀࠄࡂ && ᴀࠄࡂ["ܐ᠍१"] && ᴀࠄࡂ["ܐ᠍१"][1];
      if (!me || !units) return;
      var sent = 0;
      for (var i = 0; i < units.length && sent < 2; i++) {
        var ent = units[i];
        if (!ent || !Number.isInteger(ent.id) || ent.id < 0) continue;
        var pos = grokGetPos(ent);
        if (!pos) continue;
        var dx = me.x - pos.x, dy = me.y - pos.y;
        if (dx * dx + dy * dy >= 50000 || ent.id === me.р٤᠋) continue;
        if (grokNetSend([12, ent.id])) sent++;
      }
    } catch (err) {}
  }

  /* ===== build angle hook`, 'GROK fast loot');
replaceModule(/  function grokAutoBuildTick\(\) \{[\s\S]*?\n  \}\n\n\n  \/\* ===== ZOOM/, `  function grokAutoBuildTick() {
    if (!GROK_MOD.AutoBuildEnabled || !grokIsConnected()) return;
    try {
      var now = Date.now();
      if (now - GROK_MOD._lastBuild < 150) return;
      var me = Іߍ️ && Іߍ️.ࡀܓ̌;
      if (!me || me.ࡀ︂᠍ !== 1 || me.о᠌๑ !== 1) return;
      var rot = me.р̜༧, bi = me.ᴉܚ５, bj = me.еࡄ५;
      if (GROK_MOD.AutoBuildAngleHook && GROK_MOD.AutoBuildAngleMode !== "client") {
        var cell = grokBuildCell();
        if (!cell) return;
        bi = cell.j;
        bj = cell.i;
        if (GROK_MOD.AutoBuildSyncPlayer) {
          me.ᴉܚ５ = bi;
          me.еࡄ५ = bj;
        }
      }
      if (![rot, bi, bj].every(Number.isFinite) || bi < 0 || bj < 0) return;
      if (grokNetSend([14, rot, bi, bj])) GROK_MOD._lastBuild = now;
    } catch (err) {}
  }


  /* ===== ZOOM`, 'GROK auto build');

replaceModule(/  function grokApplyZoom\(dir, steps\) \{[\s\S]*?\n  \}\n\n  function grokZoomTick/, `  function grokSetZoom(value) {
    try {
      if (typeof ܐܒ٢ === "undefined") return false;
      value = Math.max(-1, Math.min(1, Number(value)));
      if (!Number.isFinite(value)) return false;
      ܐܒ٢["scale"] = value;
      GROK_MOD.zoom = value;
      return true;
    } catch (e) { return false; }
  }

  function grokApplyZoom(dir, steps) {
    try {
      if (typeof ܐܒ٢ === "undefined") return;
      var current = Number(ܐܒ٢["scale"]);
      if (!Number.isFinite(current)) current = 0;
      grokSetZoom(current + (dir > 0 ? 1 : -1) * 0.1 * (steps || 1));
    } catch (e) {}
  }

  function grokZoomTick`, 'GROK zoom setter');
replaceModule(`  }, 25);`, `  }, 100);`, 'GROK automation interval');
replaceModule(`  window.addEventListener("keydown", function (ev) {
    if (ev.code === "Equal" || ev.code === "NumpadAdd") {`, `  window.addEventListener("keydown", function (ev) {
    if (grokIsConnected() && (ev.code === "Equal" || ev.code === "NumpadAdd")) {`, 'GROK zoom keyboard scope');
replaceModule(`    if (ev.code === "Minus" || ev.code === "NumpadSubtract") {`, `    if (grokIsConnected() && (ev.code === "Minus" || ev.code === "NumpadSubtract")) {`, 'GROK zoom keyboard minus scope');
replaceModule(`  window.addEventListener("wheel", function (ev) {
    try {
      ev.preventDefault();`, `  window.addEventListener("wheel", function (ev) {
    try {
      if (!grokIsConnected()) return;
      var canvas = grokGetCanvas();
      if (!canvas || (ev.target !== canvas && !canvas.contains(ev.target))) return;
      ev.preventDefault();`, 'GROK zoom wheel scope');
replaceModule(`      fZoom.add(GROK_MOD, "zoom", -1, 1).step(0.05).name("Zoom").listen();`, `      fZoom.add(GROK_MOD, "zoom", -1, 1).step(0.05).name("Zoom").listen().onChange(grokSetZoom);`, 'GROK zoom menu');

// Coalesce target refreshes, keep angles finite/canonical and remove the old
// duplicate direction send from resolve().
replaceModule(`    scheduleRefresh() {
        if (this.isDead())
            return;
        this.refresh();
    }`, `    scheduleRefresh() {
        if (this.isDead() || this._refreshQueued) return;
        this._refreshQueued = true;
        var self = this;
        requestAnimationFrame(function() {
            self._refreshQueued = false;
            if (!self.isDead()) self.refresh();
        });
    }`, 'aim refresh coalescing');
replaceModule(`    isDead() {
        if (this.dead || !Іߍ️.ࡀܓ̌ || this.myId() === 0)
            return true;
        const self = GetAllTargets.getPlayerById(this.myId()); return !self || self.active === false;
    }`, `    isDead() {
        var id = this.myId();
        if (this.dead || !Іߍ️.ࡀܓ̌ || !Number.isInteger(id) || id <= 0)
            return true;
        var self = GetAllTargets.getPlayerById(id);
        return !self || self.active === false;
    }`, 'aim death state');
replaceModule(/        var angleResolverLinear = Math\.floor\(Math\.atan\([\s\S]*?\n        this\.lastAngle = angleResolverLinear;/, `        var angleResolverLinear = Math.atan2(targetYResolverLinear - myPlayerResolverLinear.y, targetXResolverLinear - myPlayerResolverLinear.x) * 180 / Math.PI;
        angleResolverLinear = ((angleResolverLinear % 360) + 360) % 360;
        this.lastAngle = angleResolverLinear;`, 'aim angle');
replaceModule(`    findNearestPlayerTo(cords, Fov) {
        let fov = Fov;`, `    findNearestPlayerTo(cords, Fov) {
        if (!cords || !Number.isFinite(cords.x) || !Number.isFinite(cords.y)) return null;
        let fov = Number.isFinite(+Fov) && +Fov > 0 ? +Fov : 2500;`, 'aim target input');

replaceModule(`                if (MOD.autoFire && this.wannaFire()) {
                    this.send([4]);
                    this.send([5]);
                }`, `                if (MOD.autoFire && this.wannaFire() && Date.now() - (this._lastAutoFire || 0) >= 150) {
                    this._lastAutoFire = Date.now();
                    this.send([4]);
                    this.send([5]);
                }`, 'aim autofire throttle');
replaceModule(`    if (key !== undefined && o[key] !== undefined)
        return o[key] === my;`, `    if (key !== undefined && o[key] === my)
        return true;`, 'player id cache');
replaceModule(`      var rows = [
        [{label:"SAutoLoot", color:"#8a851b", source:"grok", key:"SAutoLootEnabled"}, {label:"FAutoLoot", color:"#ff3030", source:"grok", key:"FAutoLootEnabled"}],
        [{label:"AimBot", color:"#7d861c", source:"mod", key:"AimBotEnabled"}, {label:"Xray", color:"#5b5b5b", source:"grok", key:"XrayEnabled"}],
        [{label:"AutoBuild", color:"#22b637", source:"grok", key:"AutoBuildEnabled"}, {label:"AutoAttack", color:"#165f74", source:"mod", key:"autoFire"}],
        [{label:"AntiKick", color:"#ffff00", source:"grok", key:"AntiKickEnabled"}, {label:"AutoTake", color:"#34477d", source:"grok", key:"AutoTakeEnabled"}],
        [{label:"AutoEat", color:"#52674d", source:"grok", key:"AutoEatEnabled"}, null]
      ];`, `      var rows = [
        [{label:"AimBot", color:"#7d861c", source:"mod", key:"AimBotEnabled"}, {label:"FAutoLoot", color:"#ff3030", source:"grok", key:"FAutoLootEnabled"}],
        [{label:"AutoBuild", color:"#22b637", source:"grok", key:"AutoBuildEnabled"}, {label:"AutoAttack", color:"#165f74", source:"mod", key:"autoFire"}]
      ];`, 'GROK status functions');
replaceModule(/function AimbotMenuSetupKey\(folder, keyName, displayName\) \{[\s\S]*?\n\}\nfunction AimbotHookSave/, `function AimbotMenuSetupKey(folder, keyName, displayName) {
    const input = folder.add(MOD, keyName).name(displayName);
    const element = input.domElement.querySelector("input");
    element.readOnly = true;
    element.style.textAlign = "center";
    element.style.cursor = "pointer";
    element.addEventListener("click", () => {
        if (AimbotMenuSetupKey.cancelActive) AimbotMenuSetupKey.cancelActive();
        const previous = MOD[keyName];
        element.blur();
        MOD[keyName] = "...";
        input.updateDisplay();
        function cleanup() {
            document.removeEventListener("keydown", KeyHandler, true);
            if (AimbotMenuSetupKey.cancelActive === cancel) AimbotMenuSetupKey.cancelActive = null;
        }
        function cancel() {
            MOD[keyName] = previous;
            input.updateDisplay();
            cleanup();
        }
        function KeyHandler(event) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (event.code === "Escape") return cancel();
            MOD[keyName] = event.code;
            input.updateDisplay();
            AimbotSaveConfig();
            cleanup();
        }
        AimbotMenuSetupKey.cancelActive = cancel;
        document.addEventListener("keydown", KeyHandler, true);
    });
}
function AimbotHookSave`, 'aim key capture');

function operation(id) {
  const value = profile.operations.find(entry => entry.id === id);
  if (!value) throw Error('Missing reviewed current-native anchor: ' + id);
  return value;
}
function replaceOnce(before, after, id) {
  const first = currentSource.indexOf(before);
  if (first < 0 || currentSource.indexOf(before, first + before.length) >= 0) throw Error('Current-native anchor is not unique: ' + id);
  currentSource = currentSource.slice(0, first) + after + currentSource.slice(first + before.length);
}

const position = operation('packet-position-history');
replaceOnce(position.before, position.before + `;if(typeof GetAllTargets!=="undefined"){
if(ι️ⲣ===0&&ᅟ๗ܘ!==0){GetAllTargets.getPlayerById(ᅟ๗ܘ).update(ᴇεܚ[ࡀ͡ο+6],ᴇεܚ[ࡀ͡ο+7]);if(Aimbot.dead&&ᅟ๗ܘ===Іߍ️.ࡀܓ̌.р̸ᄃ)Aimbot.dead=false;}
if(ι️ⲣ===13&&оᚁᚁ!==0)GetAllTargets.getGhoulByUid(оᚁᚁ).update(ᴇεܚ[ࡀ͡ο+6],ᴇεܚ[ࡀ͡ο+7]);}`, position.id);

const removal = operation('packet-removal-history');
replaceOnce(removal.before, `((typeof GetAllTargets!=="undefined"&&ι️ⲣ===0&&ᅟ๗ܘ!==0)&&(GetAllTargets.getPlayerById(ᅟ๗ܘ).setInactive(),ᅟ๗ܘ===Іߍ️.ࡀܓ̌.р̸ᄃ&&Aimbot.onDeath()),
(typeof GetAllTargets!=="undefined"&&ι️ⲣ===13&&оᚁᚁ!==0)&&GetAllTargets.getGhoulByUid(оᚁᚁ).setInactive(),${removal.before})`, removal.id);

const transport = operation('message15-native-aim-transport');
replaceOnce(transport.before, transport.before + '\n' +
  'globalThis.__autoPortAimbotPacketTransport=function(packet){о०٠(ᴘ٥٧.ﾠᏧ̘(packet));};', transport.id);

for (const id of ['ilm-native-angle-bookkeeping-primary', 'ilm-native-angle-bookkeeping-secondary']) {
  const angle = operation(id);
  const needle = id.endsWith('primary') ? '[ոᚃ٦,і९ܒ]' : '[ϲᚊܐ,і९ܒ]';
  const replacement = id.endsWith('primary')
    ? '[ոᚃ٦,(typeof Aimbot!=="undefined"?Aimbot.packetAngle(і९ܒ):і९ܒ)]'
    : '[ϲᚊܐ,(typeof Aimbot!=="undefined"?Aimbot.packetAngle(і९ܒ):і९ܒ)]';
  const after = angle.before.replace(needle, replacement);
  if (after === angle.before) throw Error('Angle packet expression changed: ' + id);
  replaceOnce(angle.before, after, id);
}

const selfAngle = operation('ilm-native-self-server-angle');
replaceOnce(selfAngle.before,
  'іᄇ︀[ο̢ᄂ]=(typeof MOD!=="undefined"&&(MOD.ShowRealAngles==="always"||(MOD.ShowRealAngles==="withAim"&&MOD.AimBotEnabled)))?І̙ࠂ.еᏧ０(іᄇ︀[ο̢ᄂ],іᄇ︀.օᚄށ,іᄇ︀.еᏧ０*2):ⲅ٣ࡄ[ο̢ᄂ]',
  selfAngle.id);

const clan = operation('ilm-native-clan-colors');
let clanAfter = clan.before.replace(
  'function օ̂๕ (ܐᴎ४ ) {var ࡀܓ̌=Іߍ️.ιރ︅[ ܐᴎ४.ᅟ๗ܘ ];',
  'function օ̂๕ (ܐᴎ४ ) {var ࡀܓ̌=Іߍ️.ιރ︅[ ܐᴎ४.ᅟ๗ܘ ];if(typeof MOD!=="undefined"&&!MOD.ShowNamesOnMap)return;'
).replace(
  '"\\x23\\x46\\106\\106\\x46\\x46\\x46"',
  '(typeof MOD!=="undefined"?(Іߍ️.ࡀܓ̌.Іᴉᄈ!==-1&&ࡀܓ̌.Іᴉᄈ===Іߍ️.ࡀܓ̌.Іᴉᄈ?MOD.EnemyClanColor:MOD.TeamClanColor):"#FFFFFF")'
);
if (clanAfter === clan.before || !clanAfter.includes('MOD.EnemyClanColor')) throw Error('Clan-label adaptation changed');
replaceOnce(clan.before, clanAfter, clan.id);

const fire = operation('jitter-native-fire-priority');
const fireEnd = fire.before.lastIndexOf('}');
if (fireEnd < 0) throw Error('Fire function shape changed');
replaceOnce(fire.before, fire.before.slice(0, fireEnd) +
  'if(typeof Aimbot!=="undefined"){if(MOD.jitterActive&&MOD.AimBotEnabled)Aimbot.send([6,Aimbot.resolve()]);Aimbot.mouseDown=true;Aimbot.scheduleRefresh();}' +
  fire.before.slice(fireEnd), fire.id);

const release = operation('message15-native-afterRelease');
replaceOnce(release.before, `(${release.before},typeof Aimbot!=="undefined"&&(Aimbot.mouseDown=false,Aimbot.scheduleRefresh()))`, release.id);

const adapter = `
/* Third-client adapter for the current native camera and render loop. */
(function __d4InstallCurrentAdapter(){
  if(globalThis.__d4Camera)return;
  var overlay=document.createElement("canvas"),ctx=overlay.getContext("2d"),activeTouchId=null;
  overlay.id="d4-aim-overlay";
  overlay.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;display:none";
  (document.body||document.documentElement).appendChild(overlay);

  function readCamera(){
    try{
      var canvas=document.getElementById("can");
      if(!canvas||typeof ⲣ‌ᄈ==="undefined"||typeof ῑ๙̀==="undefined"||typeof ᴉ६‍==="undefined")return null;
      var rect=canvas.getBoundingClientRect(),scale=+ⲣ‌ᄈ,offsetX=+ῑ๙̀,offsetY=+ᴉ६‍;
      if(!(scale>0)||!Number.isFinite(scale)||!Number.isFinite(offsetX)||!Number.isFinite(offsetY)||!(rect.width>0)||!(rect.height>0)||!(canvas.width>0)||!(canvas.height>0))return null;
      return {canvas:canvas,rect:rect,scale:scale,offsetX:offsetX,offsetY:offsetY};
    }catch(_){return null;}
  }
  function toWorld(point,view){
    view=view||readCamera();
    if(!view||!point||!Number.isFinite(+point.x)||!Number.isFinite(+point.y))return null;
    var backingX=(+point.x-view.rect.left)*view.canvas.width/view.rect.width;
    var backingY=(+point.y-view.rect.top)*view.canvas.height/view.rect.height;
    return {x:backingX/view.scale-view.offsetX,y:backingY/view.scale-view.offsetY};
  }
  function toClient(point,view){
    view=view||readCamera();
    if(!view||!point||!Number.isFinite(+point.x)||!Number.isFinite(+point.y))return null;
    var backingX=(view.offsetX+(+point.x))*view.scale;
    var backingY=(view.offsetY+(+point.y))*view.scale;
    return {x:view.rect.left+backingX*view.rect.width/view.canvas.width,y:view.rect.top+backingY*view.rect.height/view.canvas.height};
  }
  globalThis.__d4Camera={read:readCamera,toWorld:toWorld,toClient:toClient};

  function setPointer(clientX,clientY){
    if(typeof GetAllTargets==="undefined"||!Number.isFinite(clientX)||!Number.isFinite(clientY))return;
    GetAllTargets.mousePosition.x=clientX;
    GetAllTargets.mousePosition.y=clientY;
  }
  addEventListener("pointermove",function(event){setPointer(event.clientX,event.clientY);},{passive:true,capture:true});
  addEventListener("touchstart",function(event){
    if(activeTouchId!==null||!event.changedTouches||!event.changedTouches.length)return;
    var canvas=document.getElementById("can"),touch=event.changedTouches[0];
    if(canvas&&event.target!==canvas&&!canvas.contains(event.target))return;
    activeTouchId=touch.identifier;setPointer(touch.clientX,touch.clientY);
  },{passive:true,capture:true});
  addEventListener("touchmove",function(event){
    if(activeTouchId===null)return;
    for(var i=0;i<event.changedTouches.length;i++)if(event.changedTouches[i].identifier===activeTouchId){var touch=event.changedTouches[i];setPointer(touch.clientX,touch.clientY);break;}
  },{passive:true,capture:true});
  function releaseTouch(event){
    if(activeTouchId===null)return;
    for(var i=0;i<event.changedTouches.length;i++)if(event.changedTouches[i].identifier===activeTouchId){activeTouchId=null;break;}
  }
  addEventListener("touchend",releaseTouch,{passive:true,capture:true});
  addEventListener("touchcancel",releaseTouch,{passive:true,capture:true});

  function frame(){
    try{
      var view=readCamera(),mouseWorld=view&&toWorld(GetAllTargets.mousePosition,view);
      if(mouseWorld){GetAllTargets.mouseMapCords.x=mouseWorld.x;GetAllTargets.mouseMapCords.y=mouseWorld.y;}
      var visible=!!(ctx&&view&&MOD.visualizeResolving);
      overlay.style.display=visible?"block":"none";
      if(visible){
        var ratio=window.devicePixelRatio||1,w=innerWidth,h=innerHeight,targetWidth=Math.round(w*ratio),targetHeight=Math.round(h*ratio);
        if(overlay.width!==targetWidth||overlay.height!==targetHeight){overlay.width=targetWidth;overlay.height=targetHeight;}
        ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
        for(var i=0;i<GetAllTargets.lines.length;i++){
          var line=GetAllTargets.lines[i];
          if(!line||![line.x1,line.y1,line.x2,line.y2].every(Number.isFinite)||line.x1<0||line.y1<0||line.x2<0||line.y2<0)continue;
          var from=toClient({x:line.x1,y:line.y1},view),to=toClient({x:line.x2,y:line.y2},view);
          if(!from||!to)continue;
          ctx.beginPath();ctx.strokeStyle=line.color||"#FFF200";ctx.lineWidth=1.5;ctx.moveTo(from.x,from.y);ctx.lineTo(to.x,to.y);ctx.stroke();
        }
      }
    }catch(_){}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
`;
moduleSource += adapter;
acorn.parse(moduleSource, {ecmaVersion: 'latest'});

function injectBeforeBootstrap(source, payload) {
  const tree = acorn.parse(source, {ecmaVersion: 'latest'});
  const root = tree.body[0]?.expression?.callee?.body;
  const last = root?.body?.at(-1);
  if (!last || last.type !== 'ExpressionStatement' || last.expression.type !== 'CallExpression') throw Error('Unsupported current-native bootstrap shape');
  // The native bootstrap must always run. A stale saved menu value, a browser
  // extension collision or an optional overlay failure must not strand the
  // game on its plain green pre-bootstrap background.
  const guarded = `try{\n${payload}\n}catch(__d4StartupError){globalThis.__d4StartupError=String(__d4StartupError&&(__d4StartupError.stack||__d4StartupError.message)||__d4StartupError);try{console.error("D4 startup isolated",__d4StartupError);}catch(_){}}`;
  return source.slice(0, last.start) + '\n' + guarded + '\n' + source.slice(last.start);
}
currentSource = injectBeforeBootstrap(currentSource, moduleSource);
acorn.parse(currentSource, {ecmaVersion: 'latest'});

fs.mkdirSync(outputDir, {recursive: true});
const clientPath = path.join(outputDir, 'client.js');
fs.writeFileSync(clientPath, currentSource);

const resource = JSON.parse(fs.readFileSync(exportPath, 'utf8'));
let replaced = 0;
for (const group of resource.data || []) for (const rule of group.rules || []) {
  if (group.id === 'd4' && rule.fileId === 'f276') {
    rule.file = currentSource;
    rule.match = '*://devast.io/js/u86nYlvtmJS6lWntVKCCO.js*';
    rule.on = true;
    group.on = true;
    replaced++;
  }
}
if (replaced !== 1) throw Error('Expected exactly one d4/f276 Resource Override rule');
// Deliver the requested third variant as its own importable Resource Override file.
resource.data = resource.data.filter(group => group.id === 'd4');
const resourcePath = path.join(outputDir, 'Devast-io-Third-Updated.json');
fs.writeFileSync(resourcePath, JSON.stringify(resource));

const report = {
  source: 'third uploaded d4/f276 client module',
  currentNativeSha256: profile.baseline_sha256,
  outputClientSha256: sha256(currentSource),
  outputBytes: Buffer.byteLength(currentSource),
  resourceOverrideBytes: fs.statSync(resourcePath).size,
  nativeAnchors: [position.id, removal.id, transport.id, fire.id, release.id,
    'ilm-native-angle-bookkeeping-primary', 'ilm-native-angle-bookkeeping-secondary',
    selfAngle.id, clan.id],
  preservedSettings: ['GROK_MOD', 'MOD'],
  output: {clientPath, resourcePath}
};
fs.writeFileSync(path.join(outputDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));

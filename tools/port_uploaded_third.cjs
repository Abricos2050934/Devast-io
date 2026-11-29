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
  'World': 'ԁιࡁ',
  'Entitie': 'ոރᴉ',
  'ϲ̎७': 'оܜ̟',
  'ε͏Ꮷ': 'window',
  'р͢５': 'оࠀα',
  'ᅠᄀ８': 'ѕρᚆ',
  'ρ༠ᄂ': 'с‍̃',
  'а̂๖': 'ᴏ︇ᴇ',
  'і͡ᚆ': 'εܔ४',
  'ԁ̌ߍ': 'ⲣ̵९',
  'օ١ވ': 'ο７͢',
  'ܐܚε': 'ρܔ︇',
  'ܐоࡉ': 'ᴉܛᚄ',
  'ᴘ︀ܔ': 'ѕ༨ⲟ'
};
const literals = {
  'ᴏρα': 'scale',
  'р︅６': 'іߎ５',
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
  if (token.type.label !== 'name') continue;
  if (Object.hasOwn(names, token.value)) edits.push({start: token.start, end: token.end, text: names[token.value]});
  if (Object.hasOwn(literals, token.value)) edits.push({start: token.start, end: token.end, text: JSON.stringify(literals[token.value])});
}
for (const edit of edits.sort((a, b) => b.start - a.start)) {
  moduleSource = moduleSource.slice(0, edit.start) + edit.text + moduleSource.slice(edit.end);
}

// Public namespaces were renamed in the current client.
moduleSource = moduleSource
  .replaceAll('.PLAYER', '.ᴀ７е')
  .replaceAll('.players', '.αᴏ︇')
  .replaceAll('.State', '.ᴘ̡︉')
  .replaceAll('.__CONNECTED__', '.ɑ̍ⲟ')
  .replaceAll('[state]', '.ϲ༩ᴄ')
  .replaceAll('[PLAYER]', '.ᴉܛᚄ')
  .replaceAll('typeof ᴀᚉс === "number"', 'true')
  .replaceAll('typeId = ᴀᚉс', 'typeId = 1');

// Keep the original class and settings, but make the pre-spawn check total.
moduleSource = moduleSource.replace(
  'return GetAllTargets.getPlayerById(this.myId()).active === false;',
  'const self = GetAllTargets.getPlayerById(this.myId()); return !self || self.active === false;'
);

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
if(ﾠсᄁ===0&&ᴉܛᚄ!==0){GetAllTargets.getPlayerById(ᴉܛᚄ).update(ⲅܒ४[ⲣ̴̎+6],ⲅܒ४[ⲣ̴̎+7]);if(Aimbot.dead&&ᴉܛᚄ===ԁιࡁ.ᴀ７е.іߎ５)Aimbot.dead=false;}
if(ﾠсᄁ===13&&ⲣ︎ࡆ!==0)GetAllTargets.getGhoulByUid(ⲣ︎ࡆ).update(ⲅܒ४[ⲣ̴̎+6],ⲅܒ४[ⲣ̴̎+7]);}`, position.id);

const removal = operation('packet-removal-history');
replaceOnce(removal.before, `((typeof GetAllTargets!=="undefined"&&ﾠсᄁ===0&&ᴉܛᚄ!==0)&&(GetAllTargets.getPlayerById(ᴉܛᚄ).setInactive(),ᴉܛᚄ===ԁιࡁ.ᴀ７е.іߎ５&&Aimbot.onDeath()),
(typeof GetAllTargets!=="undefined"&&ﾠсᄁ===13&&ⲣ︎ࡆ!==0)&&GetAllTargets.getGhoulByUid(ⲣ︎ࡆ).setInactive(),${removal.before})`, removal.id);

const transport = operation('message15-native-aim-transport');
replaceOnce(transport.before, transport.before + '\n' +
  'globalThis.__autoPortAimbotPacketTransport=function(packet){ᴘ̴️(ϲᴎ͏.ﾠ２̶(packet));};', transport.id);

for (const id of ['ilm-native-angle-bookkeeping-primary', 'ilm-native-angle-bookkeeping-secondary']) {
  const angle = operation(id);
  const needle = id.endsWith('primary') ? '[ᴎᴘ̸,ⲣιІ] )' : '[6,ⲣιІ ] )';
  const replacement = id.endsWith('primary')
    ? '[ᴎᴘ̸,(typeof Aimbot!=="undefined"?Aimbot.packetAngle(ⲣιІ):ⲣιІ)] )'
    : '[6,(typeof Aimbot!=="undefined"?Aimbot.packetAngle(ⲣιІ):ⲣιІ) ] )';
  const after = angle.before.replace(needle, replacement);
  if (after === angle.before) throw Error('Angle packet expression changed: ' + id);
  replaceOnce(angle.before, after, id);
}

const selfAngle = operation('ilm-native-self-server-angle');
replaceOnce(selfAngle.before,
  'ρᚉɑ[ᴇ๙٢]=(typeof MOD!=="undefined"&&(MOD.ShowRealAngles==="always"||(MOD.ShowRealAngles==="withAim"&&MOD.AimBotEnabled)))?ᅠߋᚃ.οߍ༢(ρᚉɑ[ᴇ๙٢],ρᚉɑ.ᴄᴌο,ρᚉɑ.οߍ༢*2):с‍̃[ᴇ๙٢]',
  selfAngle.id);

const clan = operation('ilm-native-clan-colors');
let clanAfter = clan.before.replace(
  'function ᴄоᚆ(ࡀа̎ ){var ᴀ７е=ԁιࡁ.αᴏ︇[ࡀа̎.ᴉܛᚄ];',
  'function ᴄоᚆ(ࡀа̎ ){var ᴀ７е=ԁιࡁ.αᴏ︇[ࡀа̎.ᴉܛᚄ];if(typeof MOD!=="undefined"&&!MOD.ShowNamesOnMap)return;'
).replace(
  '"\\43\\106\\x46\\x46\\x46\\106\\x46"',
  '(typeof MOD!=="undefined"?(ԁιࡁ.ᴀ７е.εܔ४!==-1&&ᴀ７е.εܔ४===ԁιࡁ.ᴀ７е.εܔ४?MOD.EnemyClanColor:MOD.TeamClanColor):"#FFFFFF")'
);
if (clanAfter === clan.before || !clanAfter.includes('MOD.EnemyClanColor')) throw Error('Clan-label adaptation changed');
replaceOnce(clan.before, clanAfter, clan.id);

const fire = operation('jitter-native-fire-priority');
replaceOnce(fire.before, fire.before.replace(
  'ᴘ̴️(ϲᴎ͏.ﾠ２̶( [0x4 ]) );',
  'ᴘ̴️(ϲᴎ͏.ﾠ２̶( [0x4 ]) );if(typeof Aimbot!=="undefined"){if(MOD.jitterActive&&MOD.AimBotEnabled)Aimbot.send([6,Aimbot.resolve()]);Aimbot.mouseDown=true;Aimbot.scheduleRefresh();}'
), fire.id);

const release = operation('message15-native-afterRelease');
replaceOnce(release.before, `(${release.before},typeof Aimbot!=="undefined"&&(Aimbot.mouseDown=false,Aimbot.scheduleRefresh()))`, release.id);

const adapter = `
/* Third-client adapter for the current native camera and render loop. */
(function __d4InstallCurrentAdapter(){
  var overlay=document.createElement("canvas"),ctx=overlay.getContext("2d");
  overlay.id="d4-aim-overlay";overlay.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000";
  (document.body||document.documentElement).appendChild(overlay);
  function frame(){
    try{
      var ratio=window.devicePixelRatio||1,w=innerWidth,h=innerHeight;
      if(overlay.width!==Math.round(w*ratio)||overlay.height!==Math.round(h*ratio)){overlay.width=Math.round(w*ratio);overlay.height=Math.round(h*ratio);}
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
      var id=Aimbot.myId(),me=GetAllTargets.getPlayerById(id),zoom=оࠀα.scale||0;
      if(me&&me.active){
        var scale=Math.max(h/(1800*11/16),w/1800)*(1+zoom*.5);if(!isFinite(scale)||scale<.05)scale=1;
        GetAllTargets.mouseMapCords.x=me.x+(GetAllTargets.mousePosition.x-w/2)/scale;
        GetAllTargets.mouseMapCords.y=me.y+(GetAllTargets.mousePosition.y-h/2)/scale;
        if(MOD.visualizeResolving)for(var i=0;i<GetAllTargets.lines.length;i++){var line=GetAllTargets.lines[i];if(line.x1<0||line.y1<0||line.x2<0||line.y2<0)continue;ctx.beginPath();ctx.strokeStyle=line.color||"#FFF200";ctx.lineWidth=1.5;ctx.moveTo(w/2+(line.x1-me.x)*scale,h/2+(line.y1-me.y)*scale);ctx.lineTo(w/2+(line.x2-me.x)*scale,h/2+(line.y2-me.y)*scale);ctx.stroke();}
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
  return source.slice(0, last.start) + '\n' + payload + '\n' + source.slice(last.start);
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
    rule.match = '*://devast.io/js/*.js*';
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

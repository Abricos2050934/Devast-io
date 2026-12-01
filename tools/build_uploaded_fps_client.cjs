// Build the uploaded Script.io-style client on the reviewed current Devast native.
// The old uploaded client is retained as evidence; it is never executed here.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const acorn = require('./parser.cjs');

const [baseClientPath, baseResourcePath, uploadedPath, outputDir] = process.argv.slice(2);
if (!baseClientPath || !baseResourcePath || !uploadedPath || !outputDir) {
  throw Error('Usage: node tools/build_uploaded_fps_client.cjs base-client.js base-resource.json uploaded.txt output-dir');
}

let source = fs.readFileSync(baseClientPath, 'utf8');
const uploaded = fs.readFileSync(uploadedPath, 'utf8');
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

const compatibilityModule = String.raw`
/* Script.io uploaded-client compatibility layer, ported to u86. */
(function installScriptIoCompatibility(){
  if(globalThis.__scriptIoCompatibility)return;
  var STORAGE_KEY="ScriptlegacyCompatConfig";
  var defaults={ShowFps:true,ShowFrameTime:true,FpsUpdateMs:250};
  var settings=Object.assign({},defaults);
  try{var saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||"null");if(saved&&typeof saved==="object")Object.assign(settings,saved);}catch(_){}
  function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(settings));}catch(_){}}
  function finite(value,fallback){value=Number(value);return Number.isFinite(value)?value:fallback;}
  function alias(name,read,write){
    try{Object.defineProperty(settings,name,{enumerable:true,configurable:true,get:read,set:function(value){write(value);save();}});}catch(_){}
  }
  function mod(){return globalThis.MOD||null;}
  function grok(){return globalThis.GROK_MOD||null;}
  alias("AimBotEnable",function(){var x=mod();return !!(x&&x.AimBotEnabled);},function(v){var x=mod();if(x)x.AimBotEnabled=!!v;});
  alias("AutoFire",function(){var x=mod();return !!(x&&x.autoFire);},function(v){var x=mod();if(x)x.autoFire=!!v;});
  alias("VisualizeResolving",function(){var x=mod();return !!(x&&x.visualizeResolving);},function(v){var x=mod();if(x)x.visualizeResolving=!!v;});
  alias("DistanceCoefficient",function(){var x=mod();return x?x.distanceCoefficient:300;},function(v){var x=mod();if(x)x.distanceCoefficient=Math.max(10,finite(v,300));});
  alias("OffsetCoefficient",function(){var x=mod();return x?x.offsetCoefficient:0.1;},function(v){var x=mod();if(x)x.offsetCoefficient=Math.max(0,finite(v,0.1));});
  alias("MouseFovEnable",function(){var x=mod();return !!(x&&x.mouseFovEnable);},function(v){var x=mod();if(x)x.mouseFovEnable=!!v;});
  alias("MouseFov",function(){var x=mod();return x?x.mouseFov:2500;},function(v){var x=mod();if(x)x.mouseFov=Math.max(0,finite(v,2500));});
  alias("LockId",function(){var x=mod();return x?x.lockId:-1;},function(v){var x=mod();if(x)x.lockId=Math.max(-1,Math.min(120,Math.round(finite(v,-1))));});
  alias("JitterActive",function(){var x=mod();return !!(x&&x.jitterActive);},function(v){var x=mod();if(x)x.jitterActive=!!v;});
  alias("JitterOffset",function(){var x=mod();return x?x.jitterOffset:50;},function(v){var x=mod();if(x)x.jitterOffset=Math.max(0,Math.min(360,finite(v,50)));});
  alias("ShowGauges",function(){var x=mod();return !x||x.ShowGauges!==false;},function(v){var x=mod();if(x)x.ShowGauges=!!v;});
  alias("DrawNamesOnMap",function(){var x=mod();return !x||x.ShowNamesOnMap!==false;},function(v){var x=mod();if(x)x.ShowNamesOnMap=!!v;});
  alias("ShowBuildId",function(){var x=mod();return !!(x&&x.ShowBuildingOwner);},function(v){var x=mod();if(x)x.ShowBuildingOwner=!!v;});
  alias("OpenEverythingByClick",function(){var x=grok();return !!(x&&x.OpenEverythingByClick);},function(v){var x=grok();if(x)x.OpenEverythingByClick=!!v;});
  alias("AutoBuild",function(){var x=grok();return !!(x&&x.AutoBuildEnabled);},function(v){var x=grok();if(x)x.AutoBuildEnabled=!!v;});
  alias("FAutoLoot",function(){var x=grok();return !!(x&&x.FAutoLootEnabled);},function(v){var x=grok();if(x)x.FAutoLootEnabled=!!v;});

  var hud=document.createElement("div");
  hud.id="scriptio-performance-hud";
  hud.style.cssText="position:fixed;left:8px;top:8px;z-index:2147483646;pointer-events:none;color:#fff;background:rgba(0,0,0,.48);padding:4px 7px;border-radius:4px;font:12px/1.35 monospace;text-shadow:0 1px 2px #000;display:none";
  (document.body||document.documentElement).appendChild(hud);
  var frames=0,last=performance.now(),fps=0,frameMs=0,rafId=0,timerId=0;
  function frame(now){
    frames++;
    var elapsed=now-last;
    if(elapsed>=Math.max(100,finite(settings.FpsUpdateMs,250))){fps=frames*1000/elapsed;frameMs=elapsed/frames;frames=0;last=now;}
    rafId=requestAnimationFrame(frame);
  }
  function paint(){
    hud.style.display=settings.ShowFps?"block":"none";
    if(settings.ShowFps)hud.textContent="FPS: "+fps.toFixed(0)+(settings.ShowFrameTime?"  "+frameMs.toFixed(1)+" ms":"");
  }
  rafId=requestAnimationFrame(frame);
  timerId=setInterval(paint,250);
  paint();

  function installMenu(){
    var menu=globalThis.AimbotMenu;
    if(!menu||!menu.addFolder||menu.__scriptIoPerformanceFolder)return false;
    menu.__scriptIoPerformanceFolder=true;
    var folder=menu.addFolder("⚡ Performance");
    folder.add(settings,"ShowFps").name("ShowFps").onChange(function(){save();paint();});
    folder.add(settings,"ShowFrameTime").name("Frame time").onChange(function(){save();paint();});
    folder.add(settings,"FpsUpdateMs",100,1000,50).name("HUD interval").onChange(save);
    return true;
  }
  var attempts=0,menuTimer=setInterval(function(){if(installMenu()||++attempts>40)clearInterval(menuTimer);},250);
  globalThis.ScriptLegacySettings=settings;
  globalThis.__scriptIoCompatibility={settings:settings,save:save,destroy:function(){cancelAnimationFrame(rafId);clearInterval(timerId);clearInterval(menuTimer);hud.remove();delete globalThis.__scriptIoCompatibility;}};
})();
`;

function injectBeforeBootstrap(input, payload) {
  const tree = acorn.parse(input, {ecmaVersion: 'latest'});
  const root = tree.body[0]?.expression?.callee?.body;
  const last = root?.body?.at(-1);
  if (!last || last.type !== 'ExpressionStatement' || last.expression.type !== 'CallExpression') {
    throw Error('Unsupported current client bootstrap shape');
  }
  const guarded = `try{${payload}}catch(__scriptIoCompatError){globalThis.__scriptIoCompatError=String(__scriptIoCompatError&&(__scriptIoCompatError.stack||__scriptIoCompatError.message)||__scriptIoCompatError);}`;
  return input.slice(0,last.start)+'\n'+guarded+'\n'+input.slice(last.start);
}

source = injectBeforeBootstrap(source, compatibilityModule);
acorn.parse(source, {ecmaVersion:'latest'});
fs.mkdirSync(outputDir,{recursive:true});
const clientPath=path.join(outputDir,'client.js');
fs.writeFileSync(clientPath,source);

const resource=JSON.parse(fs.readFileSync(baseResourcePath,'utf8'));
let rules=0;
for(const group of resource.data||[])for(const rule of group.rules||[]){
  if(rule.fileId==='f276'){
    group.id='scriptio-u86';group.name='Script.io u86 updated';group.on=true;
    rule.file=source;rule.match='*://devast.io/js/u86nYlvtmJS6lWntVKCCO.js*';rule.on=true;rules++;
  }
}
if(rules!==1)throw Error('Expected exactly one client override rule');
const resourcePath=path.join(outputDir,'Devast-io-ScriptIO-u86-Updated.json');
fs.writeFileSync(resourcePath,JSON.stringify(resource));
const report={
  sourceUpload:{path:uploadedPath,sha256:sha256(uploaded),bytes:Buffer.byteLength(uploaded)},
  currentGameScript:'https://devast.io/js/u86nYlvtmJS6lWntVKCCO.js',
  inheritedPort:'reviewed d4 current-native transport/camera/aim compatibility',
  output:{clientPath,clientSha256:sha256(source),clientBytes:Buffer.byteLength(source),resourcePath,resourceBytes:fs.statSync(resourcePath).size},
  compatibility:['FPS and frame-time HUD','legacy setting aliases','current camera adapter','current packet codec/transport','coalesced target refresh','bounded automation timers'],
  verification:['ECMAScript parse passed','single Resource Override rule emitted']
};
fs.writeFileSync(path.join(outputDir,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));

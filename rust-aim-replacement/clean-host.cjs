const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const parser=require('../tools/parser.cjs');
const root=path.resolve(__dirname,'..');
const parse=s=>{try{return parser.parse(s,{ecmaVersion:'latest'});}catch(e){fs.writeFileSync('/tmp/rust-host-invalid.js',s);throw e;}};
function nodes(tree){const result=[];function scan(n){if(!n?.type)return;result.push(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);}scan(tree);return result;}
function clean(){
 let source=fs.readFileSync(path.join(root,'mod/responsive.js'),'utf8');const audit=[];
 function cut(start,end,text=''){source=source.slice(0,start)+text+source.slice(end);}
 function once(before,after=''){assert.equal(source.split(before).length,2,before.slice(0,100));source=source.replace(before,()=>after);audit.push({kind:'replace',anchor:before.slice(0,90)});}
 function range(start,end,replacement=''){const a=source.indexOf(start),b=source.indexOf(end,a);assert.ok(a>=0&&b>a,start);cut(a,b,replacement);audit.push({kind:'remove-range',start,end});}
 function remove(selected){const list=selected.sort((a,b)=>a.start-b.start).filter((n,i,a)=>!a.slice(0,i).some(p=>p.start<=n.start&&p.end>=n.end));for(const n of list.reverse())cut(n.start,n.end);}
 const defaults=parse(fs.readFileSync(path.join(root,'mod/ilm-aim.js'),'utf8')).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='__ilmAimDefaults');
 const keys=new Set(defaults.body.body[0].argument.properties.map(p=>p.key.value||p.key.name));keys.delete('ModMenuKey');
 for(const key of ['AdaptiveAimEnabled','predictionAutoSpeed','predictionLatencyMs','VideoAimEnabled','VideoAimHudEnabled','videoPingMs','videoPingSteps','videoAimSteps','videoDelayMs','videoDelaySendMs','bulletSpeedCoefficient','JitterEnabled','JitterSpeed'])keys.add(key);
 range('  const ballistic=','  const _players_list');
 range('  Object.assign(MOD, {zoomFactor:','  const defaults =',"  Object.assign(MOD,{zoomFactor:1,showFunctionList:true});\n");
 range('  Object.assign(MOD,aimDefaults);','  const usedKeys =');
 range('    const aimControls=','    const zoom =');
 const gone=new Set(['invalidAimState','resetAimForSession','restoreNativeMovement','gunAimActive','jitterAiming','stopJitter','updateJitter','beforeFire','trackPacket','updateMouse','drawVideoAimHud']);
 remove(nodes(parse(source)).filter(n=>n.type==='FunctionDeclaration'&&gone.has(n.id.name)));
 once('  const choices = __ilmAimConstraints().choices;','  const choices = {};');
 once('...__ilmAimConstraints().limits','');
 once('Aimbot.mouseDown &&','leftPointerDown &&');
 once('  let previousPlayer = 0, records = [], mouse = null;','  let previousPlayer = 0, records = [], mouse = null, leftPointerDown=false;');
 once("  function observePlayerLeave(id) { aimModule.onOtherDie(id);departedPlayers.set(id,playerMeta(id)); }","  function observePlayerLeave(id) { departedPlayers.set(id,playerMeta(id)); }");
 // Keep other automation on its original sender. No direction/fire transport.
 const sender=nodes(parse(source)).find(n=>n.type==='FunctionDeclaration'&&n.id.name==='__send');assert.ok(sender);
 cut(sender.start,sender.end,`function __send(value) {
    if(!playing()||reconnect.sessionEnded||connectionSocket&&connectionSocket.readyState!==1)return false;
    const packet=typeof value==='string'?JSON.parse(value):value;
    if(!Array.isArray(packet)||!packet.length||packet.some(x=>typeof x!=='number'||!Number.isFinite(x)))return false;
    originalSender(JSON.stringify(packet));recordCommand(packet[0]);return true;
  }`);
 const cursor=nodes(parse(source)).find(n=>n.type==='FunctionDeclaration'&&n.id.name==='cursorWorld');assert.ok(cursor);
 cut(cursor.start,cursor.end,`function cursorWorld(cursor=mouse) {
    if(!cursor)return null;const v=view(),can=v.ctx?.canvas||document.getElementById('can');
    if(!can||!(v.scale>0))return null;const r=can.getBoundingClientRect();if(!r.width||!r.height)return null;
    return {x:(cursor.x-r.left)*can.width/r.width/v.scale-v.x,y:(cursor.y-r.top)*can.height/r.height/v.scale-v.y};
  }`);
 range("      localStorage.setItem(AIM_SAVE,","      localStorage.setItem(SAVE,");
 range('      const aimView=B.view();','      ctx.globalAlpha = 1;');
 once("    if(aimModule.waitingForKey){e.preventDefault?.();return;}\n",'');
 // Drop old runtime exports, diagnostic fields, setting keys and callbacks.
 const oldNames=new Set(['Aimbot','GetAllTargets','aimModule','ballistic','ballisticPrediction','lastAdaptiveDirection','lastAdaptiveTarget','lastSentAngle','lastSentPlayer','automaticDirection','strafeOwnsMovement','appliedToggles','aimTransport','aimCycleDepth','aimCycleWritable','jitter','aimKeys','aimDefaults','AIM_SAVE']);
 const oldExports=new Set(['sampleAimRtt','aimTiming','beforeFire','afterFire','afterRelease','onMove','onHandshake','onSessionStart','nativePacketAngle','controlsAimDirection','jitterAngle','jitterTick','aimRenderAngle','targets','trackPacket','aim','aimModule','aimTransport','aimSettings','adaptiveAim','jitter','strafe','spear','aimHighWaterBytes']);
 function identifiers(n){const result=[];function scan(x){if(!x?.type||/Function/.test(x.type))return;if(x.type==='Identifier')result.push(x.name);for(const v of Object.values(x))if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);}scan(n);return result;}
 for(let pass=0;pass<4;pass++){
  const tree=parse(source),edits=[];
  for(const n of nodes(tree)){
   if(n.type==='VariableDeclaration'){
    const kept=n.declarations.filter(d=>!oldNames.has(d.id.name));
    if(kept.length!==n.declarations.length)edits.push({start:n.start,end:n.end,text:kept.length?n.kind+' '+kept.map(d=>source.slice(d.start,d.end)).join(',')+';':''});
   }
   if(n.type==='ExpressionStatement'&&identifiers(n).some(id=>oldNames.has(id)||gone.has(id)))edits.push({...n,text:';'});
   if(n.type==='ExpressionStatement'&&n.expression.type==='AssignmentExpression'&&keys.has(n.expression.left.property?.name))edits.push({...n,text:';'});
   if(n.type==='IfStatement'&&(identifiers(n.test).some(id=>oldNames.has(id))||nodes(n.test).some(x=>x.type==='MemberExpression'&&x.object.name==='MOD'&&keys.has(x.property.name)||x.type==='Literal'&&keys.has(x.value))))edits.push({...n,text:''});
   if(n.type==='ArrayExpression'){
    const kept=n.elements.filter(e=>!(e?.type==='Literal'&&keys.has(e.value))&&!(e?.type==='ArrayExpression'&&keys.has(e.elements[0]?.value)));
    if(kept.length!==n.elements.length)edits.push({...n,text:'['+kept.map(e=>source.slice(e.start,e.end)).join(',')+']'});
   }
   if(n.type==='ObjectExpression'){
    const kept=n.properties.filter(p=>!keys.has(p.key?.name||p.key?.value)&&!oldExports.has(p.key?.name||p.key?.value));
    if(kept.length!==n.properties.length)edits.push({...n,text:'{'+kept.map(p=>source.slice(p.start,p.end)).join(',')+'}'});
   }
  }
  const selected=edits.sort((a,b)=>a.start-b.start||b.end-a.end).filter((n,i,a)=>!a.slice(0,i).some(p=>p.start<=n.start&&p.end>=n.end));
  for(const n of selected.reverse())cut(n.start,n.end,n.text);
 }
 once("    mouse = {\n      x: e.clientX,\n      y: e.clientY\n    };","    if(e.button===0)leftPointerDown=true;\n    mouse = {x:e.clientX,y:e.clientY};");
 // Mouse release remains a generic input for AutoTake, independent of aim.
 for(const [event,callback]of [['mouseup','e=>{if(e.button===0)leftPointerDown=false;}'],['blur','()=>{leftPointerDown=false;}']]){
  const n=nodes(parse(source)).find(n=>n.type==='ExpressionStatement'&&n.expression.type==='CallExpression'&&n.expression.callee.name==='listen'&&n.expression.arguments[0]?.name==='window'&&n.expression.arguments[1]?.value===event);assert.ok(n,event);
  cut(n.start,n.end,`listen(window,${JSON.stringify(event)},${callback},true);`);
 }
 once('      this.ModMenuKey = "KeyH";','      this.ModMenuKey = "KeyH";\n      this.StandaloneAimKey = "Space";');
 const keyDecl=nodes(parse(source)).find(n=>n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name==='keySettings'));assert.ok(keyDecl);cut(keyDecl.end,keyDecl.end,"\n  keySettings.push('StandaloneAimKey');");
 once('  const usedKeys = new Set();',"  MOD.ModMenuKey='KeyH';\n  for(const key of keySettings)if(key!=='ModMenuKey'&&MOD[key]==='KeyH')MOD[key]=defaults[key];\n  const usedKeys = new Set();");
 const labels=nodes(parse(source)).find(n=>n.type==='VariableDeclaration'&&n.declarations.some(d=>d.id.name==='functionLabels'));assert.ok(labels);cut(labels.end,labels.end,"\n  functionLabels.splice(1,0,['StandaloneAim','AimBot']);");
 once('const on = key !== null && MOD[key] === true;',"const on = key==='StandaloneAim' ? globalThis.__standaloneVisualAim?.enabled===true : key !== null && MOD[key] === true;");
 once('      row.dataset.enabled = String(on);',"      row.dataset.enabled = String(on);\n      if(key==='StandaloneAim')row.textContent='• AimBot — '+(on?'ВКЛ':'ВЫКЛ');");
 once("for (const key of ['AutoBuiledKey', 'SAutoLootKey', 'FAutoLootKey', 'AutoTakeKey', 'XrayKey', 'PlayersListKey'])", "for (const key of ['StandaloneAimKey','AutoBuiledKey', 'SAutoLootKey', 'FAutoLootKey', 'AutoTakeKey', 'XrayKey', 'PlayersListKey'])");
 once("const c = keys.add(MOD, key), input = c.domElement.querySelector('input');", "const c = keys.add(MOD, key).name(key==='StandaloneAimKey'?'AimBot':key), input = c.domElement.querySelector('input');");
 once("return me.І๔︊ === 0 && me.ιᄁ८ === e.id && (!MOD.LootDataEnabled || allowedLootIds.has(e.Іࡈ５));","return !MOD.LootDataEnabled || allowedLootIds.has(e.Іࡈ５);");
 once('  const AIM_BUFFER_HIGH_WATER=4096;','');
 once("kind==='aim'?bytes>=AIM_BUFFER_HIGH_WATER:bytes>0",'bytes>0');
 const comments=[];parser.parse(source,{ecmaVersion:'latest',onComment:comments});
 for(const c of comments.reverse())if(/aim|jitter|strafe/i.test(c.value))cut(c.start,c.end,'');
 parse(source);
 return {source,audit,removedSettings:[...keys].sort()};
}
module.exports={clean,nodes};
if(require.main===module){const dir=path.join(__dirname,'dist');fs.mkdirSync(dir,{recursive:true});const result=clean();fs.writeFileSync(path.join(dir,'host.js'),result.source);fs.writeFileSync(path.join(dir,'cleaning.json'),JSON.stringify({...result,source:undefined},null,2));console.log(JSON.stringify({bytes:Buffer.byteLength(result.source),removedSettings:result.removedSettings.length}));}

const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),z=require('node:zlib');
const root=__dirname,original=z.gunzipSync(fs.readFileSync(path.join(root,'game/original.js.gz'))).toString();
const importer=fs.readFileSync(path.join(root,'vendor/resource-override/importExport.js'),'utf8');
function imported(config){const messages=[],toasts=[],app={util:{showToast:s=>toasts.push(s)}};vm.runInNewContext(importer,{window:{app},$:{isArray:Array.isArray},chrome:{runtime:{sendMessage:m=>messages.push(m)}}});app.import(config.data,config.v);return {messages,toasts};}
for(const [folder,name]of[['resource-override','Devast-io-Aim-Restored.json'],['session-candidate','Devast-io-Aim-Session-Candidate.json']]){
  const dir=path.join(root,'dist',folder),config=JSON.parse(fs.readFileSync(path.join(dir,name))),client=fs.readFileSync(path.join(dir,'client.js'),'utf8'),build=JSON.parse(fs.readFileSync(path.join(dir,'build.json')));
  test(folder+': real upstream importer accepts the complete package',()=>{
    const r=imported(config);assert.deepEqual(r.toasts,['Load Succeeded!']);assert.equal(r.messages.length,1);
    assert.equal(r.messages[0].data[0].rules.length,config.data[0].rules.length);
    const invalid=structuredClone(config);invalid.data[0].rules[0].fileId='wrong';assert.equal(imported(invalid).messages.length,0);
  });
  test(folder+': bounded redirects reconstruct exact full JS with embedded prediction source',()=>{
    let written='',code='';const scope=vm.createContext({document:{write:s=>written+=s},atob:s=>Buffer.from(s,'base64').toString('binary'),eval:s=>code=s});
    vm.runInContext(config.data[0].rules[0].file,scope);
    for(const rule of config.data[0].rules.slice(1)){
      assert.ok(written.includes(rule.match.replace('**://devast.io','').slice(0,-1)));
      assert.ok(4*Math.ceil(Buffer.byteLength(rule.file)/3)+60<1500000);vm.runInContext(rule.file,scope);
    }
    const source=JSON.parse(fs.readFileSync(path.join(root,'game/source.json')));
    assert.equal(code,client+'\n//# sourceURL='+source.script_url);assert.equal(scope.__standaloneAimPacked,undefined);assert.equal(scope.pako,undefined);
    assert.ok(client.includes('function createStandaloneTrajectoryEngine'));assert.ok(!client.includes('function __createBallisticAim'));assert.ok(!client.includes('/*__PREDICTION_FACTORY__*/'));
  });
  test(folder+': every byte of native game can be recovered after removing insertions',()=>{
    let recovered=client.slice(0,original.length+build.native_patches.reduce((s,p)=>s+p.inserted_chars,0));
    for(const p of build.native_patches)recovered=recovered.slice(0,p.original_offset)+recovered.slice(p.original_offset+p.inserted_chars);
    assert.equal(recovered,original);
  });
}
test('native read adapter is session-bound, fresh and does not invent weapon physics',()=>{
  let now=1000;const scope=vm.createContext({performance:{now:()=>now},'е͏٠':{state:1},'ρ︃︍':[{ 'ﾠࡂс':[] }],'ᴎ٣‌':0,__standaloneAimView:{at:1000,ownId:7,speed:1400,range:900},'ɑεߍ':200,'ⲅࡀ༠':300,'аࡈࡂ':{options:{'рނ︆':1,'ܐ̣ࠄ':1}},'ᴌсࡈ':{'а９ߎ'(){},angle:0}});
  vm.runInContext(fs.readFileSync(path.join(root,'native-read.js'),'utf8'),scope);
  assert.equal(scope.__standaloneAimRead().speed,1400);now=1251;assert.equal(scope.__standaloneAimRead(),null);
  now=1000;scope['е͏٠'].state=0;assert.equal(scope.__standaloneAimRead(),null);
});
test('native observation tap copies server coordinates and preserves the original call once',()=>{
 const parser=require('./parser.cjs'),patches=require('./native-observations.cjs').patches(parser.parse(original,{ecmaVersion:'latest'}),original);
 const start=patches.find(p=>p.id==='packet-observation-open'),end=patches.find(p=>p.id==='packet-observation-tap');
 const nativeArgs=[],copies=[],u16=new Uint16Array(20);u16[4]=1000;u16[5]=1200;u16[6]=1050;u16[7]=1250;
 const scope=vm.createContext({'ѕᄁᄇ':(...args)=>nativeArgs.push(args),'ﾠܙ︅':{},'ոι５':7,'ᅟс̜':2,'ᴉ︄ߊ':33,'ⲟߋܜ':0,'іᴇ२':u16,'ᴎ᠋०':0,'ᴇ２３':4,'ㅤܛᴏ':7,'о༨̇':10<<8,'оᄆ٤':new Uint8Array(20),'ᴇ３ѕ':0,'Ꮷ١︃':1,'ⲣ̶̗':0,__standaloneAimCapture:(...args)=>copies.push(args)});
 vm.runInContext(start.text+original.slice(start.original_offset,end.original_offset)+end.text,scope);
 assert.equal(nativeArgs.length,1);assert.deepEqual(copies,[[0,7,2,33,1000,1200,1,2560,true]]);
 assert.equal(nativeArgs[0][7],1050,'native interpolation destination remains unchanged');
});
test('native numeric feed is bounded, cursor-independent and reset on handshake',()=>{
 let now=1000;const scope=vm.createContext({performance:{now:()=>now},'е͏٠':{state:1},'ρ︃︍':[{ 'ﾠࡂс':[] }],'ᴎ٣‌':0,__standaloneAimView:{at:1000,ownId:7},'ɑεߍ':200,'ⲅࡀ༠':300,'аࡈࡂ':{options:{'рނ︆':1,'ܐ̣ࠄ':1}},'ᴌсࡈ':{'а９ߎ'(){},angle:0}});
 vm.runInContext(fs.readFileSync(path.join(root,'native-read.js'),'utf8'),scope);
 for(let i=0;i<2200;i++)scope.__standaloneAimCapture(0,7,1,3,i,100,1,2560,true);
 const read=scope.__standaloneAimRead();assert.ok(read.observations.length<=2048);assert.equal(read.serverPlayers.length,1);assert.equal(read.serverPlayers[0].x,2199);assert.equal(scope.__standaloneAimRead(read.packetSequence).observations.length,0);
 scope.__standaloneAimResetFeed();const reset=scope.__standaloneAimRead();assert.equal(reset.feedEpoch,read.feedEpoch+1);assert.equal(reset.observations.length,0);assert.equal(reset.serverPlayers.length,0);
});
test('an observer exception is recorded without interrupting native decoding',()=>{
 const scope=vm.createContext({performance:{now:()=>1000},'е͏٠':{state:1},'ρ︃︍':[{ 'ﾠࡂс':[] }],'ᴎ٣‌':0,'І̄︆':{'ⲅ̜ࡈ':{id:7}},__standaloneAimView:{at:1000,ownId:7},'ɑεߍ':200,'ⲅࡀ༠':300,'аࡈࡂ':{options:{'рނ︆':1,'ܐ̣ࠄ':1}},'ᴌсࡈ':{'а９ߎ'(){},angle:0},__standaloneAimOnObservation(){throw Error('fixture observer failure');}});
 vm.runInContext(fs.readFileSync(path.join(root,'native-read.js'),'utf8'),scope);
 assert.doesNotThrow(()=>scope.__standaloneAimCapture(0,7,1,1,100,200,1,2560,true));assert.match(scope.__standaloneAimRead().observerError,/fixture observer failure/);
});

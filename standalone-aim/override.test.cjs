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
  test(folder+': bounded redirects reconstruct exact full JS with embedded Wasm',()=>{
    let written='',code='';const scope=vm.createContext({document:{write:s=>written+=s},atob:s=>Buffer.from(s,'base64').toString('binary'),eval:s=>code=s});
    vm.runInContext(config.data[0].rules[0].file,scope);
    for(const rule of config.data[0].rules.slice(1)){
      assert.ok(written.includes(rule.match.replace('**://devast.io','').slice(0,-1)));
      assert.ok(4*Math.ceil(Buffer.byteLength(rule.file)/3)+60<1500000);vm.runInContext(rule.file,scope);
    }
    const source=JSON.parse(fs.readFileSync(path.join(root,'game/source.json')));
    assert.equal(code,client+'\n//# sourceURL='+source.script_url);assert.equal(scope.__standaloneAimPacked,undefined);assert.equal(scope.pako,undefined);
    assert.ok(client.includes('WebAssembly.instantiate'));assert.ok(!client.includes('/*__WASM__*/'));
  });
  test(folder+': every byte of native game can be recovered after removing insertions',()=>{
    let recovered=client.slice(0,original.length+build.native_patches.reduce((s,p)=>s+p.inserted_chars,0));
    for(const p of build.native_patches)recovered=recovered.slice(0,p.original_offset)+recovered.slice(p.original_offset+p.inserted_chars);
    assert.equal(recovered,original);
  });
}
test('native read adapter is session-bound, fresh and does not invent weapon physics',()=>{
  let now=1000;const scope=vm.createContext({performance:{now:()=>now},'е͏٠':{state:1},__standaloneAimView:{at:1000,ownId:7,speed:1400,range:900},'ɑεߍ':200,'ⲅࡀ༠':300,'аࡈࡂ':{options:{'рނ︆':1,'ܐ̣ࠄ':1}},'ᴌсࡈ':{'а９ߎ'(){},angle:0}});
  vm.runInContext(fs.readFileSync(path.join(root,'native-read.js'),'utf8'),scope);
  assert.equal(scope.__standaloneAimRead().speed,1400);now=1251;assert.equal(scope.__standaloneAimRead(),null);
  now=1000;scope['е͏٠'].state=0;assert.equal(scope.__standaloneAimRead(),null);
});

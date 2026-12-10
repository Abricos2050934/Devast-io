const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
process.env.DEVAST_RUST_MOD=path.join(__dirname,'profile');process.env.DEVAST_TEST_CANDIDATE=path.join(__dirname,'dist/fixture');process.env.DEVAST_RUST_NONAIM='1';
const {fixture}=require('../tests/mod-fixture.cjs'),{nodes}=require('./clean-host.cjs'),parser=require('../tools/parser.cjs');
const client=fs.readFileSync(path.join(__dirname,'dist/client.js'),'utf8'),fn=nodes(parser.parse(client,{ecmaVersion:'latest'})).find(n=>n.type==='FunctionDeclaration'&&n.id.name==='ⲣރࡆ');assert.ok(fn);
function camera(mod){const context=vm.createContext({__responsiveMod:mod,'օρ̢':{scale:0},'օܓ̣':'scale','ρܒߎ':[0,0,0,0],'ﾠ٩ᄇ':1,'օ︉Ꮷ':3,'ԁࡄރ':2,'ܐ๒̝':0,'ᴌ̵̗':2,'α１ࡉ':1280,'ⲣބᚂ':800,'ᴎ́๓':640,'ᴏⲣᴘ':400});vm.runInContext(client.slice(fn.start,fn.end)+';globalThis.update=ⲣރࡆ;',context);return context;}
test('native zoom ignores environment changes and keeps the selected scale across frames',()=>{
 const f=fixture(),c=camera(f.mod),report={frames:0,projectionErrors:0};try{
  for(const zoom of [.5,1,1.75])for(const base of [1,2]){
   f.mod.setSetting('zoomFactor',zoom);
   for(let i=0;i<24;i++){
    c['ԁࡄރ']=base;c['օρ̢'].scale=[0,.35,-.2,1.2][i%4];c['ρܒߎ']=[.01*i,-.002*i,.03,-.01];c.update();report.frames++;
    if(Math.abs(c['ԁࡄރ']-base*zoom)>1e-10)report.projectionErrors++;
    assert.equal(c['ᴌ̵̗'],base,'native base scale is restored after the frame');
    assert.equal(c['ᴎ́๓'],1280/c['ԁࡄރ']);assert.equal(c['ᴏⲣᴘ'],800/c['ԁࡄރ']);
   }
  }
  fs.writeFileSync(process.env.ZOOM_REPORT||path.join(__dirname,'dist/zoom.json'),JSON.stringify(report,null,2)+'\n');assert.equal(report.projectionErrors,0,'zone transitions must not alter manual zoom');
 }finally{f.mod.dispose();}
});
test('native zoom fallback still applies when the mod is absent',()=>{
 const c=camera(null);c['օρ̢'].scale=.2;c['ρܒߎ']=[.01,.02,.03,.04];c.update();assert.ok(Math.abs(c['ԁࡄރ']-2.6)<1e-10);
});

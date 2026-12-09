const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {loader,URL,MOTION_URL,configuration}=require('../tools/rust_auto_loader.cjs');
const {checksum,applyPatches}=require('../tools/motion_auto_loader.cjs');
const base='window.__devastRustInfo=Object.freeze({backend:"Rust/WebAssembly"});window.__devastMod={};window.animation="обычно";window.__devastClientLoaded=true;';
const patches=[{before:'"обычно"',after:'"без анимаций"'}];
const manifest={schema:1,source_length:base.length,source_checksum:checksum(base),output_checksum:checksum(applyPatches(base,patches)),patches};
function run(update=manifest){
 const calls=[],scope=vm.createContext({window:{},console:{warn(){},error(){}},XMLHttpRequest:class{
  open(method,url,async){assert.equal(async,false);calls.push(url);this.url=url;}
  send(){this.status=this.url.startsWith(MOTION_URL)&&!update?404:200;this.responseText=this.url.startsWith(URL)?base:JSON.stringify(update);}
 }});
 const source=loader(URL,{motion:true});vm.runInContext(source,scope);vm.runInContext(source,scope);return {window:scope.window,calls};
}
test('one override composes Rust and animations before running the game exactly once',()=>{
 const f=run();assert.equal(f.window.animation,'без анимаций');assert.equal(f.window.__devastRustRemoteLoader.motion,'applied');assert.equal(f.calls.length,2);
 const config=configuration(URL,{motion:true});assert.equal(config.data[0].rules.length,1);
});
test('stale or broken motion updates retain a working Rust client',()=>{
 for(const update of [null,{...manifest,available:false},{...manifest,source_checksum:0},{...manifest,source_length:0},{...manifest,output_checksum:0},{...manifest,patches:[{before:'missing',after:''}]}]){
  const f=run(update);assert.equal(f.window.__devastClientLoaded,true);assert.equal(f.window.animation,'обычно');assert.equal(f.window.__devastRustRemoteLoader.motion,'unavailable');
 }
});

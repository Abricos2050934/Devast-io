import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {createRequire} from 'node:module';import {fixture} from './fixture.mjs';
const require=createRequire(import.meta.url),{build}=require('./build-loader.cjs');
async function browserFixture({tamper=false,offline=false}={}){
 const service=await fixture();await service.upload();const key=await service.key(),nodes={input:{value:'',disabled:false},button:{textContent:'',disabled:false},status:{textContent:''},form:{listener:null,addEventListener(name,fn){this.listener=fn;}}};
 let removed=false,reloaded=0;const requests=[];
 const shadow={innerHTML:'',querySelector(selector){return selector==='input'?nodes.input:selector==='button'?nodes.button:selector==='form'?nodes.form:nodes.status;}};
 const container={style:{},attachShadow(){return shadow;},remove(){removed=true;}};
 const context=vm.createContext({document:{createElement(){return container;},documentElement:{appendChild(){}}},AbortController,TextDecoder,crypto,setTimeout,clearTimeout,location:{reload(){reloaded++;}},fetch:async(url,options)=>{requests.push({path:new URL(url).pathname,credentials:options.credentials});if(offline)throw TypeError('Network unavailable');const response=await service.request(new URL(url).pathname,options);if(tamper&&new URL(url).pathname==='/api/bundle'&&response.ok){const bytes=new Uint8Array(await response.arrayBuffer());bytes[0]^=1;return new Response(bytes,{headers:response.headers});}return response;}});
 vm.runInContext(build('https://license.test').source,context);
 return {service,key,nodes,context,requests,submit:()=>nodes.form.listener({preventDefault(){}}),removed:()=>removed,reloaded:()=>reloaded,close:()=>service.close()};
}
test('locked and invalid-key loader never requests or executes the script',async()=>{
 const f=await browserFixture();try{assert.equal(f.requests.length,0);assert.equal(f.context.__licensedRustLoader.state,'locked');f.nodes.input.value='wrong';await f.submit();assert.deepEqual(f.requests.map(r=>r.path),['/api/session']);assert.equal(f.context.__licenseFixtureBoots,undefined);assert.equal(f.context.__licensedRustLoader.state,'locked');assert.equal(f.removed(),false);}finally{f.close();}
});
test('valid key requests the private bundle once, verifies it and clears the key',async()=>{
 const f=await browserFixture();try{f.nodes.input.value=f.key.key;await Promise.all([f.submit(),f.submit()]);assert.deepEqual(f.requests.map(r=>r.path),['/api/session','/api/bundle']);assert.ok(f.requests.every(r=>r.credentials==='omit'));assert.equal(f.context.__licenseFixtureBoots,1);assert.equal(f.context.__licensedRustLoader.state,'loaded');assert.equal(f.nodes.input.value,'');assert.equal(f.removed(),true);assert.ok(!JSON.stringify(f.context.__licensedRustLoader).includes(f.key.key));}finally{f.close();}
});
test('changed payload and unavailable service fail closed without executing anything',async()=>{
 for(const config of [{tamper:true},{offline:true}]){const f=await browserFixture(config);try{f.nodes.input.value=f.key.key;await f.submit();assert.equal(f.context.__licenseFixtureBoots,undefined);assert.equal(f.context.__licensedRustLoader.state,'locked');assert.equal(f.removed(),false);assert.equal(f.nodes.button.disabled,false);}finally{f.close();}}
});
test('optional local module runs only after a valid key and verified payload',async()=>{
 for(const tamper of [false,true]){const f=await browserFixture({tamper});try{let calls=0;f.context.__devastOptionalClientPatch={apply(code){calls++;return code+'\nglobalThis.__optionalFixtureBoots=1;';}};
  f.nodes.input.value='wrong';await f.submit();assert.equal(calls,0);
  f.nodes.input.value=f.key.key;await f.submit();assert.equal(calls,tamper?0:1);assert.equal(f.context.__optionalFixtureBoots,tamper?undefined:1);
 }finally{f.close();}}
});

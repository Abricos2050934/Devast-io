const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const hook=fs.readFileSync(__dirname+'/compat-0.9/native-camera-hook.js','utf8');
function fixture(){
 const scope={
  performance:{now:()=>1000},
  І̄︆:{ⲅ̜ࡈ:{id:7,ᴎ̆๘:3},ⲥܘ３:{9:{ᴎ̆๘:3,іࡅࠅ:11},10:{ᴎ̆๘:4,іࡅࠅ:11}},а︂๐:{3:{ᅟс̜:11}}},
  ⲅ̜ࡈ:{x:1000,y:1000,о༨̇:10<<8},ρ︃︍:[{ﾠࡂс:Array.from({length:11},()=>({і༩ܖ:1.4,path:900})),ᴌߓі:38}],ᴎ٣‌:0,
  ᴄߓ३:{border:3,ⲥᄅߓ:[0,1,2]},ᴌࡀ๖:'border',
  ⲥܘ３:[{ոι５:7,id:0,ᅟс̜:1,x:1000,y:1000},{ոι５:9,id:0,ᅟс̜:2,x:1130,y:960},{ոι５:10,id:0,ᅟс̜:3,x:1170,y:1040},{ոι５:99,id:0,ᅟс̜:1,x:1131,y:960}],
  ԁ̝ᴑ:-680,ࡀᴌ̈:-800,ԁࡄރ:1,ᅟ͏ᄇ:320,οᚆ̵:200,
 };
 const context=vm.createContext(scope);
 return {scope,read:()=>{vm.runInContext(hook,context);return structuredClone(scope.__standaloneAimView);}};
}
test('native snapshot copies current clan membership and never mutates actors or metadata',()=>{
 const {scope,read}=fixture();for(const obj of [...scope.ⲥܘ３,...Object.values(scope.І̄︆.ⲥܘ３),...Object.values(scope.І̄︆.а︂๐)])Object.freeze(obj);
 const frame=read();assert.deepEqual(frame.players.map(p=>[p.id,p.clanAlly]),[[9,true],[10,false]]);
 assert.equal(frame.players[0].generation,2);assert.equal(frame.playerRadius,38);
});
test('clan join, leave, dissolution and reused membership slots update the next frame',()=>{
 const {scope,read}=fixture(),world=scope.І̄︆;
 const ally=()=>read().players.find(p=>p.id===9).clanAlly;
 assert.equal(ally(),true);
 world.ⲥܘ３[9].ᴎ̆๘=-1;assert.equal(ally(),false);
 world.ⲥܘ３[9].ᴎ̆๘=3;assert.equal(ally(),true);
 world.а︂๐[3].ᅟс̜=12;assert.equal(ally(),false,'old incarnation of the same clan ID is not a current ally');
 world.ⲥܘ３[9].іࡅࠅ=12;assert.equal(ally(),true);
 world.ⲅ̜ࡈ.ᴎ̆๘=-1;assert.equal(ally(),false,'solo players are not allies just because both have no clan');
 world.ⲥܘ３[9].ᴎ̆๘=-1;assert.equal(ally(),false);
 world.ⲅ̜ࡈ.ᴎ̆๘=0;world.ⲥܘ３[9].ᴎ̆๘=0;world.а︂๐[0]={ᅟс̜:12};assert.equal(ally(),true,'clan ID zero is valid');
});
test('incomplete same-clan metadata stays excluded until membership is known',()=>{
 const {scope,read}=fixture(),world=scope.І̄︆;
 delete world.а︂๐[3];assert.equal(read().players[0].clanAlly,true);
 world.а︂๐[3]={ᅟс̜:12};delete world.ⲥܘ３[9].іࡅࠅ;assert.equal(read().players[0].clanAlly,true);
 delete world.ⲥܘ３[9];assert.equal(read().players[0].clanAlly,false);
});

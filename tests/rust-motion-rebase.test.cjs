const test=require('node:test'),assert=require('node:assert/strict');
const {buildMotion}=require('../tools/rust_motion.cjs');
const profile=require('../resource-override/motion-patches.json');
const special=new Set([15,16,33,34,35,36]);
const patches=profile.patches.map((p,i)=>special.has(i)?p:{before:`/* motion-${i} */`,after:`/* applied-${i} */`});
const source=`var __responsiveMod;
${patches.filter((p,i)=>!special.has(i)).map(p=>p.before).join('\n')}
function ρᚃ︋(){рߓ︃=аࡈࡂ.ο᠌ܛ(рߓ︃,с̉७,ㅤކ̃);ᴇ︈̇=аࡈࡂ.ο᠌ܛ(ᴇ︈̇,р༧ܔ,ㅤކ̃);}
function ⲣރࡆ(){ܐ๒̝=аࡈࡂ.ο᠌ܛ(ܐ๒̝,__responsiveMod.zoomOffset(1)+2,0.1);}
function ԁࡇ༨(){(own.id=7,__responsiveMod&&__responsiveMod.onHandshake());}
function ᴑߌ͢(){(__responsiveMod.trackPacket(0),ᴌрމ[ϲ̂ߌ](ոι５,ᴉ︄ߊ,ᅟс̜,ⲟߋܜ,о༨̇));var ᴘ３ࠅ=ρ︃︍[ⲟߋܜ].ᴘ３ࠅ;}
function ⲥ̡ࠁ(){if(__responsiveMod.settings.ShowMines){__responsiveMod.highlightMine(mine);return;}nativeMine();}
`;
test('rebased motion preserves Rust handshake, packet tracking, mine control and configured zoom',()=>{
 const result=buildMotion(source,patches),s=result.output;
 for(const retained of ['__responsiveMod.onHandshake()','__responsiveMod.trackPacket(0)','__responsiveMod.highlightMine(mine)','__responsiveMod.zoomOffset(1)+2'])assert.ok(s.includes(retained),retained);
 assert.ok(s.includes('(1-(1-ㅤކ̃)**5)'));assert.ok(s.includes('rememberMotionMapBuilding'));assert.ok(s.includes('forgetDestroyedMotionMapBuilding'));
 assert.ok(s.indexOf('drawMotionLandmine(ᴀ́༡')>s.indexOf('__responsiveMod.highlightMine(mine)'),'Rust mine control retains priority');
 assert.equal(result.review.length,38);
});
test('an unsupported native layout stops composition instead of dropping a Rust hook',()=>{
 assert.throws(()=>buildMotion(source.replace('__responsiveMod.zoomOffset(1)','otherZoom(1)'),patches),/Rust zoom/);
 assert.throws(()=>buildMotion(source.replace('function ρᚃ︋','function changedCamera'),patches),/Unique motion anchor/);
});

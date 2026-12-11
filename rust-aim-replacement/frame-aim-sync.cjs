const fs=require('node:fs'),assert=require('node:assert/strict');
function install(client){
 const frame='      ρᚃ︋();\n      ᅟ︌ߊ();';assert.equal(client.split(frame).length,2,'Reviewed camera-before-draw phase');
 client=client.replace(frame,'      ρᚃ︋();\n      globalThis.__standaloneAimBeforeRender?.();\n      ᅟ︌ߊ();');
 const anchor='globalThis.__standaloneAimSetVector = (dx, dy) => {';assert.equal(client.split(anchor).length,2);
 const commit=`// Commit only our own rendered pose; keep authoritative position untouched.
function __standaloneCommitPose(){
 if(!globalThis.__standaloneAimVector&&!globalThis.__devastSpiderVector)return;
 const ownId=І̄︆.ⲅ̜ࡈ.id,actors=ᴌрމ.ԁᚄ̆[ᴎ٣‌],active=ᴌрމ.border[ᴎ٣‌];
 if(!actors||!active||!Number.isFinite(ᴌсࡈ.angle))return;
 for(let i=0;i<active.border;i++){const actor=actors[active.ⲥᄅߓ[i]];if(actor&&actor.ոι５===ownId&&actor.id===օࠃр){actor.angle=ᴌсࡈ.angle;break;}}
}
`;
 client=client.replace(anchor,commit+anchor);
 for(const prefix of ['  ᴌсࡈ.а９ߎ();\n if(е͏٠.state===1',' ᴌсࡈ.а９ߎ();\n if(е͏٠.state===1']){
  assert.equal(client.split(prefix).length,2,'Reviewed aim/Spiner synchronous input');client=client.replace(prefix,prefix.replace('ᴌсࡈ.а９ߎ();','ᴌсࡈ.а９ߎ();\n __standaloneCommitPose();'));
 }
 require('../tools/parser.cjs').parse(client,{ecmaVersion:'latest'});return client;
}
module.exports={install};

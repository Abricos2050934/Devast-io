// Reviewed native-only edits for the pinned Responsive-Aim attachment.
const assert=require('node:assert/strict'),parser=require('../tools/parser.cjs');
function install(input){let client=input;const changes=[];
 function replace(before,after,label){assert.equal(client.split(before).length,2,label);client=client.replace(before,()=>after);changes.push({before,after,label});}
 const tree=parser.parse(client,{ecmaVersion:'latest'}),queue=[tree],functions={};
 while(queue.length){const n=queue.pop();if(n.type==='FunctionDeclaration'&&['іࡉᴉ','аᚆߎ','ᴎ︇๖','а９ߎ'].includes(n.id?.name)){
  const body=client.slice(n.start,n.end);if(body.includes('[6, ρܙ٢]')||body.includes('Ꮷᚈᴀ([4])')||body.includes('__spinerManualInput'))functions[n.id.name]=body;
 }for(const v of Object.values(n)){if(Array.isArray(v))queue.push(...v.filter(n=>n?.type));else if(v?.type)queue.push(v);}}
 assert.equal(Object.keys(functions).length,4,'native angle/input/fire sites');
 const degree=a=>`(Math.round(((${a} * 180 / Math.PI) % 360 + 360) % 360) % 360)`;
 for(const name of ['іࡉᴉ','аᚆߎ']){
  const body=functions[name],threshold=name==='іࡉᴉ'?'ο٨ߎ':'р٩༩';
  let after=body.replace(`function ${name}()`,`function ${name}(__aimForce = false)`).replace('{','{\n        if(globalThis.__standaloneAimVector&&(!ᴑ༤̙||ᴑ༤̙.readyState!==1))return;');
  after=after.replace(`if ((ᅟᚈᚁ - αܕࡅ) > ${threshold})`, `if ((globalThis.__standaloneAimVector && __aimForce === true) || (ᅟᚈᚁ - αܕࡅ) > (globalThis.__standaloneAimVector ? 20 : ${threshold}))`);
  after=after.replace('if (ρܙ٢ > 2)',`if (globalThis.__standaloneAimVector ? !Number.isFinite(globalThis.__standaloneAimWireAngle) || ${degree('ᴌсࡈ.angle')} !== ${degree('ᴑ̍༠')} : ρܙ٢ > 2)`);
  const encoded='ρܙ٢ = Math[("floor")](((((ᴌсࡈ[("angle")] * 180) / Math[("PI")]) % 360) + 360) % 360);';
  assert.ok(after.includes(encoded));after=after.replace(encoded,`ρܙ٢ = globalThis.__standaloneAimVector ? ${degree('ᴌсࡈ.angle')} : Math.floor((((ᴌсࡈ.angle * 180 / Math.PI) % 360) + 360) % 360);`);
  after=after.replace('ι̡ࡄ(ⲟ४ᴎ.Ꮷᚈᴀ([6, ρܙ٢]));', 'ι̡ࡄ(ⲟ४ᴎ.Ꮷᚈᴀ([6, ρܙ٢]));\n            if(globalThis.__standaloneAimVector)globalThis.__standaloneAimWireAngle=ρܙ٢*Math.PI/180;');
  replace(body,after,'native facing '+name);
 }
 const mouse=functions['а９ߎ'];let mouseAfter=mouse.replace('!globalThis.__standaloneAimVector && globalThis.__devastSpiderVector ?','(globalThis.__standaloneAimVector || globalThis.__devastSpiderVector) ?');
 const restore='      if (__spinerManualInput) {';assert.ok(mouseAfter.includes(restore));mouseAfter=mouseAfter.replace(restore,`      if(globalThis.__standaloneAimVector)ᴌсࡈ.angle=${degree('ᴌсࡈ.angle')}*Math.PI/180;\n`+restore);
 replace(mouse,mouseAfter,'preserve physical pointer and quantize native aim');
 const fire=functions['ᴎ︇๖'];replace(fire,fire.replace('{','{\n        if(globalThis.__standaloneAimVector){ᴌсࡈ.а９ߎ();е͏٠.аᚆߎ(true);}'),'publish facing before fire start');
 const setBefore=`globalThis.__standaloneAimSetVector = (dx, dy) => {
  globalThis.__standaloneAimVector = Number.isFinite(dx) && Number.isFinite(dy) ? {x: dx, y: dy} : null;
};`;
 replace(setBefore,setBefore.replace('\n};','\n  if(!globalThis.__standaloneAimVector)delete globalThis.__standaloneAimWireAngle;\n};'),'reset published direction on release');
 const before=`globalThis.__standaloneAimSyncAngle = (dx, dy) => {
  globalThis.__standaloneAimSetVector(dx, dy);
  ᴌсࡈ.а９ߎ();
  return ᴌсࡈ.angle;
};`;
 const after=`globalThis.__standaloneAimSyncAngle = (dx, dy) => {
  globalThis.__standaloneAimSetVector(dx, dy);
  ᴌсࡈ.а９ߎ();
  if(е͏٠.state===1&&globalThis.__standaloneAimVector){
    е͏٠.іࡉᴉ(!Number.isFinite(globalThis.__standaloneAimWireAngle));
    if(Number.isFinite(globalThis.__standaloneAimWireAngle)){
      ᴌсࡈ.angle=globalThis.__standaloneAimWireAngle;
      const length=Math.hypot(dx,dy);
      globalThis.__standaloneAimSetVector(Math.cos(ᴌсࡈ.angle)*length,Math.sin(ᴌсࡈ.angle)*length);
    }
    const group=ᴌрމ.ԁᚄ̆[ᴎ٣‌],active=ᴌрމ.border[ᴎ٣‌];
    for(let i=0;i<(active?.border??0);i++){
      const actor=group[active.ⲥᄅߓ[i]];
      if(actor?.ոι５===І̄︆.ⲅ̜ࡈ.id&&actor.id===0){actor.angle=ᴌсࡈ.angle;break;}
    }
  }
  return ᴌсࡈ.angle;
};`;
 replace(before,after,'local facing uses last published direction');
 const cameraBefore=`var с̉७ = аܝ٧ * Math[("cos")](ᴌсࡈ[("angle")]);
          var р༧ܔ = Math[("sin")](ᴌсࡈ[("angle")]) * аܝ٧;`;
 const cameraAfter=`var __manualCameraAngle = (globalThis.__standaloneAimVector || globalThis.__devastSpiderVector) ?
            ԁᴏ︉.angle(І༢२, ﾠࡈ٩, ᴌсࡈ.x - ɑεߍ, ᴌсࡈ.y - ⲅࡀ༠) : ᴌсࡈ.angle;
          var с̉७ = аܝ٧ * Math.cos(__manualCameraAngle);
          var р༧ܔ = Math.sin(__manualCameraAngle) * аܝ٧;`;
 replace(cameraBefore,cameraAfter,'physical-pointer camera with original smooth offsets');
 parser.parse(client,{ecmaVersion:'latest'});return {client,changes};
}
function restore(client,changes){for(const {before,after}of [...changes].reverse()){assert.equal(client.split(after).length,2);client=client.replace(after,()=>before);}return client;}
module.exports={install,restore};

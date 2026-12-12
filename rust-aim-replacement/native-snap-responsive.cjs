// Reviewed native-only edits for the pinned Responsive-Aim attachment.
const assert=require('node:assert/strict'),parser=require('../tools/parser.cjs');
function install(input){let client=input;const changes=[];
 function replace(before,after,label){assert.equal(client.split(before).length,2,label);client=client.replace(before,()=>after);changes.push({before,after,label});}
 const tree=parser.parse(client,{ecmaVersion:'latest'}),queue=[tree],senders=[];
 while(queue.length){const n=queue.pop();if(n.type==='FunctionDeclaration'&&['іࡉᴉ','аᚆߎ'].includes(n.id?.name)&&client.slice(n.start,n.end).includes('[6, ρܙ٢]'))senders.push({name:n.id.name,body:client.slice(n.start,n.end)});for(const v of Object.values(n)){if(Array.isArray(v))queue.push(...v.filter(n=>n?.type));else if(v?.type)queue.push(v);}}
 assert.equal(senders.length,2,'two reviewed native facing publishers');
 for(const {name,body}of senders){const threshold=name==='іࡉᴉ'?'ο٨ߎ':'р٩༩';let after=body.replace('{','{\n        if(globalThis.__standaloneAimVector&&(!ᴑ༤̙||ᴑ༤̙.readyState!==1))return;').replace(`> ${threshold})`,`> (globalThis.__standaloneAimVector ? 20 : ${threshold}))`);after=after.replace('if (ρܙ٢ > 2)','if (globalThis.__standaloneAimVector ? Math.floor(((ᴌсࡈ.angle * 180 / Math.PI) % 360 + 360) % 360) !== Math.floor(((ᴑ̍༠ * 180 / Math.PI) % 360 + 360) % 360) : ρܙ٢ > 2)');assert.notEqual(after,body);replace(body,after,'native facing '+name);}
 const before=`globalThis.__standaloneAimSyncAngle = (dx, dy) => {
  globalThis.__standaloneAimSetVector(dx, dy);
  ᴌсࡈ.а９ߎ();
  return ᴌсࡈ.angle;
};`;
 const after=`globalThis.__standaloneAimSyncAngle = (dx, dy) => {
  globalThis.__standaloneAimSetVector(dx, dy);
  ᴌсࡈ.а９ߎ();
  if(е͏٠.state===1&&globalThis.__standaloneAimVector){
    const group=ᴌрމ.ԁᚄ̆[ᴎ٣‌],active=ᴌрމ.border[ᴎ٣‌];
    for(let i=0;i<(active?.border??0);i++){
      const actor=group[active.ⲥᄅߓ[i]];
      if(actor?.ոι５===І̄︆.ⲅ̜ࡈ.id&&actor.id===0){actor.angle=ᴌсࡈ.angle;break;}
    }
    е͏٠.іࡉᴉ();
  }
  return ᴌсࡈ.angle;
};`;
 replace(before,after,'synchronous local facing and bounded native publish');
 for(const [variable,target]of [['рߓ︃','с̉७'],['ᴇ︈̇','р༧ܔ']]){
  const before=`${variable} = аࡈࡂ.ο᠌ܛ(${variable}, ${target}, (1 - (1 - ㅤކ̃) ** 5));`;
  replace(before,`${variable} = globalThis.__standaloneAimVector ? ${target} : аࡈࡂ.ο᠌ܛ(${variable}, ${target}, (1 - (1 - ㅤކ̃) ** 5));`,'aim-only camera offset '+variable);
 }
 parser.parse(client,{ecmaVersion:'latest'});return {client,changes};
}
function restore(client,changes){for(const {before,after}of [...changes].reverse()){assert.equal(client.split(after).length,2);client=client.replace(after,()=>before);}return client;}
module.exports={install,restore};

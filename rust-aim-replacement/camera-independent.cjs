// Keep camera look-ahead on physical mouse input while automation owns facing.
const assert=require('node:assert/strict');
function install(client){
 const input='!globalThis.__standaloneAimVector && globalThis.__devastSpiderVector ? {';
 assert.equal(client.split(input).length,2,'Reviewed saved native input');
 client=client.replace(input,'(globalThis.__standaloneAimVector || globalThis.__devastSpiderVector) ? {');
 const distance='var аܝ٧ = Math[("min")](ѕ९︁, ⲟ༠ބ);';
 const threshold='if (ᴌсࡈ.ᅠ१ࠃ > аܝ٧) аܝ٧ = ᴌߋ１ * Math[("min")]((ᴌсࡈ.ᅠ१ࠃ - аܝ٧) / аܝ٧, ι︀ᚊ);';
 const x='var с̉७ = аܝ٧ * Math[("cos")](ᴌсࡈ[("angle")]);';
 const y='var р༧ܔ = Math[("sin")](ᴌсࡈ[("angle")]) * аܝ٧;';
 for(const anchor of [distance,threshold,x,y])assert.equal(client.split(anchor).length,2,'Reviewed camera look-ahead');
 client=client.replace(distance,`// Physical mouse coordinates are never replaced by aim or Spiner vectors.
          const __automatedFacing=globalThis.__standaloneAimVector||globalThis.__devastSpiderVector;
          const __cameraMouseX=ᴌсࡈ.ᴇіߌ/ԁࡄރ, __cameraMouseY=ᴌсࡈ.ⲥ̜́/ԁࡄރ;
          const __cameraAngle=__automatedFacing?ԁᴏ︉.angle(І༢२,ﾠࡈ٩,__cameraMouseX-ɑεߍ,__cameraMouseY-ⲅࡀ༠):ᴌсࡈ.angle;
          const __cameraDistance=__automatedFacing?Math.hypot(__cameraMouseX-ɑεߍ,__cameraMouseY-ⲅࡀ༠):ᴌсࡈ.ᅠ१ࠃ;
          ${distance}`).replace(threshold,threshold.replaceAll('ᴌсࡈ.ᅠ१ࠃ','__cameraDistance')).replace(x,x.replace('ᴌсࡈ[("angle")]','__cameraAngle')).replace(y,y.replace('ᴌсࡈ[("angle")]','__cameraAngle'));
 require('../tools/parser.cjs').parse(client,{ecmaVersion:'latest'});return client;
}
module.exports={install};

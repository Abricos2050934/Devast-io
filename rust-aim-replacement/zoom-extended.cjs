const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),parser=require('../tools/parser.cjs');
function install(client){const tree=parser.parse(client,{ecmaVersion:'latest'}),queue=[tree],matches=[];while(queue.length){const n=queue.pop();if(n.type==='FunctionDeclaration'&&n.id?.name==='ⲣރࡆ')matches.push(n);for(const v of Object.values(n)){if(Array.isArray(v))queue.push(...v.filter(n=>n?.type));else if(v?.type)queue.push(v);}}assert.equal(matches.length,1,'Reviewed native zoom function');const body=matches[0].body,original=client.slice(body.start+1,body.end-1);const replacement=`{
    const zoom=globalThis.__devastZoom;
    if(zoom||typeof __responsiveMod!=='undefined'&&__responsiveMod){
      const base=ԁࡄރ,factor=zoom?.factor??__responsiveMod.settings.zoomFactor;
      zoom?.captureFrame(base,α１ࡉ,ⲣބᚂ);
      const scaled=base*factor;
      ᴌ̵̗=base;
      if(scaled>0&&Number.isFinite(scaled)&&Number.isFinite(α１ࡉ/scaled)&&Number.isFinite(ⲣބᚂ/scaled)){ԁࡄރ=scaled;ܐ๒̝=factor-1;}
      else{ԁࡄރ=base;ܐ๒̝=0;}
      ᴎ́๓=α１ࡉ/ԁࡄރ;ᴏⲣᴘ=ⲣބᚂ/ԁࡄރ;
    }else{${original}}
  }`;const output=client.slice(0,body.start)+replacement+client.slice(body.end)+'\n'+fs.readFileSync(path.join(__dirname,'zoom-extended.js'),'utf8');parser.parse(output,{ecmaVersion:'latest'});return output;}
module.exports={install};

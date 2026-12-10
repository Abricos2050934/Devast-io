const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
function install(client){
 const anchor='const __visualDirection = globalThis.__standaloneAimVector;';
 assert.equal(client.split(anchor).length,2,'Reviewed native input hook');
 const hook='globalThis.__standaloneAimSyncAngle = (dx, dy) => {';
 assert.equal(client.split(hook).length,2,'Reviewed native angle API');
 let output=client.replace(anchor,'const __visualDirection = globalThis.__standaloneAimVector || globalThis.__devastSpiderVector;').replace(hook,()=>fs.readFileSync(path.join(__dirname,'spider-native.js'),'utf8')+'\n'+hook)+'\n'+fs.readFileSync(path.join(__dirname,'spider.js'),'utf8');
 const tree=require('../tools/parser.cjs').parse(output,{ecmaVersion:'latest'}),functions=[];
 function scan(n){if(!n?.type)return;if(n.type==='FunctionDeclaration'&&n.id?.name==='а９ߎ')functions.push(n);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(scan);else if(v?.type)scan(v);}
 scan(tree);assert.equal(functions.length,1,'Reviewed native mouse-to-angle function');
 const body=functions[0].body;
 const save='\nconst __spinerManualInput=!globalThis.__standaloneAimVector&&globalThis.__devastSpiderVector?{x:ᴌсࡈ.x,y:ᴌсࡈ.y}:null;\n';
 const restore='\nif(__spinerManualInput){ᴌсࡈ.x=__spinerManualInput.x;ᴌсࡈ.y=__spinerManualInput.y;}\n';
 output=output.slice(0,body.end-1)+restore+output.slice(body.end-1);
 output=output.slice(0,body.start+1)+save+output.slice(body.start+1);
 return output;
}

module.exports={install};

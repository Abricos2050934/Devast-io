// Insert numeric observation taps after native decoding. Original calls and
// their ordering are retained; no transport is replaced or created.
function patches(tree,text,walk){
 const nodes=[],parents=new Map();
 function scan(n,p){if(!n?.type)return;nodes.push(n);parents.set(n,p);for(const v of Object.values(n))if(Array.isArray(v))v.forEach(x=>{if(x?.type)scan(x,n)});else if(v?.type)scan(v,n);}
 scan(tree);
 const unique=(list,label)=>{if(list.length!==1)throw Error('Native '+label+' anchor changed: '+list.length);return list[0];};
 const position=unique(nodes.filter(n=>n.type==='CallExpression'&&n.callee.type==='Identifier'&&n.callee.name==='ѕᄁᄇ'&&n.arguments.length===13&&n.arguments[1].name==='ոι５'&&n.arguments[2].name==='ᅟс̜'),'position');
 const removal=unique(nodes.filter(n=>n.type==='CallExpression'&&n.arguments.length===5&&n.arguments[0].name==='ոι５'&&n.arguments[1].name==='ᴉ︄ߊ'&&n.arguments[2].name==='ᅟс̜'),'removal');
 const session=unique(nodes.filter(n=>n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&n.left.object.type==='MemberExpression'&&n.left.object.object.name==='І̄︆'&&n.left.object.property.name==='ⲅ̜ࡈ'&&n.right.type==='MemberExpression'&&n.right.object.name==='оᄆ٤'),'handshake');
 for(const n of [position,removal,session])if(parents.get(n)?.type!=='ExpressionStatement')throw Error('Native observation must preserve an ignored expression result');
 let packet=parents.get(position);while(packet&&!/Function/.test(packet.type))packet=parents.get(packet);
 if(packet?.type!=='FunctionDeclaration'||packet.params.length!==3)throw Error('Native packet decoder changed');
 const out=[],fragment=(n,i)=>text.slice(n.arguments[i].start,n.arguments[i].end);
 function wrap(n,id,after){out.push({id:id+'-open',original_offset:n.start,text:'('},{id:id+'-tap',original_offset:n.end,text:','+after+')'});}
 wrap(position,'packet-observation',`globalThis.__standaloneAimCapture?.(${[4,1,2,3,5,6,11,9].map(i=>fragment(position,i)).join(',')},true)`);
 wrap(removal,'packet-removal',`globalThis.__standaloneAimCapture?.(${[3,0,2,1].map(i=>fragment(removal,i)).join(',')},0,0,0,0,false)`);
 wrap(session,'session-observation','globalThis.__standaloneAimResetFeed?.()');
 out.push({id:'packet-traffic',original_offset:packet.body.start+1,text:'\nglobalThis.__standaloneAimTraffic?.();\n'});
 return out;
}
module.exports={patches};

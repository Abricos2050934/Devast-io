// Installed in the existing Rust/JS bridge, using the host's checked sender.
function createFastLootSweep(env,read){
 const state={allItems:true,scans:0,sent:0,lastEligible:0};
 try{const saved=JSON.parse(globalThis.localStorage?.getItem('DevastFastLoot:v2')||'null');if(typeof saved?.allItems==='boolean')state.allItems=saved.allItems;}catch{}
 globalThis.__devastFastLootState=state;
 const attempted=new WeakMap();let last=-Infinity,previousOwn=null;
 function ready(){const socket=read(env,'connectionSocket',true);if(!socket)return true;return socket.readyState===1&&socket.bufferedAmount<4096;}
 return function scanFastLoot(now=performance.now()){
  const settings=read(env,'MOD');if(read(env,'stopped',true)||!read(env,'playing')()||!settings.FAutoLootEnabled)return;
  if(!Number.isFinite(now)||now-last<25||!ready())return;last=now;
  const B=read(env,'B'),me=B.world.ⲅ̜ࡈ,type=B.categories.loot,group=B.entities.ԁᚄ̆[type],border=B.entities.border[type];
  if(!me||!Number.isFinite(me.x)||!Number.isFinite(me.y)||!group||!border)return;
  const identity=me.id+':'+(me.ᅟс̜??0);if(identity!==previousOwn){previousOwn=identity;}
  const filter=read(env,'allowedLootIds'),candidates=[],seen=new Set();state.scans++;
  for(let i=0;i<border.border;i++){
   const e=group[border.ⲥᄅߓ[i]];if(!e||e.о̙︁!==0||!Number.isInteger(e.id)||!Number.isFinite(e.x)||!Number.isFinite(e.y))continue;
   const distance=(e.x-me.x)**2+(e.y-me.y)**2;if(distance>=41000||!state.allItems&&settings.LootDataEnabled&&!filter.has(e.о༨̇))continue;
   const key=identity+':'+e.id+':'+(e.ᅟс̜??0),prior=attempted.get(e),at=prior?.key===key?prior.at:-Infinity;
   if(seen.has(key))continue;seen.add(key);
   if(now-at<600)continue;candidates.push({e,key,at,distance});
  }
  state.lastEligible=candidates.length;candidates.sort((a,b)=>a.at-b.at||a.distance-b.distance||a.e.id-b.e.id);
  let sent=0;for(const {e,key}of candidates){if(sent>=8||!ready())break;if(read(env,'__send')([12,e.id])){attempted.set(e,{key,at:now});read(env,'recordPickupRequest')(e);state.sent++;sent++;}}
 };
}

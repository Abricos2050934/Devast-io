// Injected into the pinned native game's closure. Read-only numeric snapshot;
// no old mod runtime, outgoing packet hook or weapon mutation is installed.
// Copies only decoded numbers. No game entity, socket or packet payload is retained.
const __standaloneFeed = {sequence:0, epoch:0, queue:[], players:new Map(), lastReceiveAt:-Infinity, observerError:null};
globalThis.__standaloneAimTraffic = () => { __standaloneFeed.lastReceiveAt=performance.now(); };
globalThis.__standaloneAimResetFeed = () => {
  __standaloneFeed.epoch++; __standaloneFeed.queue=[]; __standaloneFeed.players.clear();
  __standaloneFeed.lastReceiveAt=performance.now(); __standaloneFeed.observerError=null;
};
globalThis.__standaloneAimCapture = (type,id,generation,entityId,x,y,state,packed,active,angleByte) => {
  if(type!==0&&type!==2)return;
  if(![type,id,generation,entityId,x,y,state,packed].every(Number.isFinite))return;
  const row={sequence:++__standaloneFeed.sequence,at:performance.now(),type,id,generation,entityId,x,y,state,weapon:(packed>>>8)&255,active,angle:Number.isFinite(angleByte)?angleByte*Math.PI*2/255:null};
  __standaloneFeed.queue.push(row);
  if(__standaloneFeed.queue.length>2048)__standaloneFeed.queue=__standaloneFeed.queue.slice(-1024);
  if(type===0){if(active)__standaloneFeed.players.set(id,row);else __standaloneFeed.players.delete(id);}
  try{globalThis.__standaloneAimOnObservation?.(row,{ownId:І̄︆.ⲅ̜ࡈ.id,profiles:__standaloneProfiles,feedEpoch:__standaloneFeed.epoch});}
  catch(error){__standaloneFeed.observerError=String(error);}
};
const __standaloneProfiles=ρ︃︍[ᴎ٣‌].ﾠࡂс.map(p=>({speed:Number(p?.і༩ܖ)*1000,range:Number(p?.path)}));
globalThis.__standaloneAimSession = () => ({active:е͏٠.state===1,ownId:І̄︆.ⲅ̜ࡈ.id});
globalThis.__standaloneAimRead = (afterSequence=0) => {
  if (е͏٠.state !== 1) return null;
  const frame = globalThis.__standaloneAimView;
  if (!frame || performance.now() - frame.at > 250 || !Number.isInteger(frame.ownId) || frame.ownId <= 0) return null;
  return {
    ...frame,
    feedEpoch:__standaloneFeed.epoch, packetSequence:__standaloneFeed.sequence,
    observations:__standaloneFeed.queue.filter(row=>row.sequence>afterSequence&&performance.now()-row.at<=1250),
    serverPlayers:Array.from(__standaloneFeed.players.values()),observerError:__standaloneFeed.observerError,lastReceiveAt:__standaloneFeed.lastReceiveAt,
    profiles:__standaloneProfiles,
    inputOriginX: ɑεߍ + 1, inputOriginY: ⲅࡀ༠,
    inputRatioX: аࡈࡂ.options.рނ︆, inputRatioY: аࡈࡂ.options.ܐ̣ࠄ
  };
};
globalThis.__standaloneAimSetVector = (dx, dy) => {
  globalThis.__standaloneAimVector = Number.isFinite(dx) && Number.isFinite(dy) ? {x: dx, y: dy} : null;
};
globalThis.__standaloneAimSyncAngle = (dx, dy) => {
  globalThis.__standaloneAimSetVector(dx, dy);
  ᴌсࡈ.а９ߎ();
  return ᴌсࡈ.angle;
};

// Passive lateral-ray calibration. A projectile's forward travel is unknown at
// receipt, but its perpendicular distance from a stationary shooter is not.
// Never infer a forward muzzle offset or a network RTT from these samples.
function createShotCalibration(){
 const self=[],learned=new Map(),seen=new Set();let identity=null;
 const median=v=>{const s=v.slice().sort((a,b)=>a-b);return s[Math.floor(s.length/2)];};
 function observeSelf(row){
  if(![row.x,row.y,row.at].every(Number.isFinite))return;
  const key=row.id+':'+row.generation+':'+row.weapon;
  if(identity!==key||self.length&&row.at<self.at(-1).at){self.length=0;identity=key;}
  const prior=self.at(-1);
  if(!prior||row.at-prior.at>=15)self.push({...row});else self[self.length-1]={...row};
  while(self.length>32||self.length>2&&row.at-self[0].at>600)self.shift();
 }
 function sample(row,weapon,nominal){
  const key=row.id+':'+row.generation+':'+row.entityId;
  if(seen.has(key)||row.type!==2||!row.active||!Number.isFinite(row.angle)||!Number.isFinite(row.at))return;
  seen.add(key);while(seen.size>256)seen.delete(seen.values().next().value);
  const own=self.at(-1),speed=(row.state>>>8)*10;
  if(!own||own.id!==row.id||own.weapon!==weapon||row.at-own.at>80||row.at<own.at||self.length<6||row.at-self[0].at<300)return;
  if(!(nominal>0)||Math.abs(speed-nominal)>.3*nominal)return;
  // Stable rendered/server own positions are required over the whole window.
  if(self.some(p=>Math.hypot(p.x-own.x,p.y-own.y)>2))return;
  const dx=row.x-own.x,dy=row.y-own.y,distance=Math.hypot(dx,dy);
  if(distance<4||distance>180)return;
  const side=-Math.sin(row.angle)*dx+Math.cos(row.angle)*dy;
  if(!Number.isFinite(side)||Math.abs(side)>80)return;
  const list=learned.get(weapon)||[],last=list.at(-1);
  // Several pellets in one receive burst are one observation, not independent
  // confirmation. Preserve up to nine bursts, with bounded pellet storage.
  if(last&&row.at>=last.at&&row.at-last.at<45){if(last.sides.length<16)last.sides.push(side);}
  else list.push({at:row.at,sides:[side]});
  if(list.length>9)list.shift();learned.set(weapon,list);
 }
 function geometry(weapon,at){
  const list=(learned.get(weapon)||[]).filter(p=>at-p.at>=0&&at-p.at<120000).map(p=>({at:p.at,side:median(p.sides),rays:p.sides.length}));
  if(list.length<3||list.at(-1).at-list[0].at<120)return null;
  const center=median(list.map(p=>p.side)),spread=median(list.map(p=>Math.abs(p.side-center)));
  if(spread>6)return null;
  const kept=list.filter(p=>Math.abs(p.side-center)<=Math.max(4,3*spread));
  if(kept.length<3)return null;
  const measured=median(kept.map(p=>p.side));
  return {side:Math.abs(measured)<2?0:measured,forward:0,samples:kept.length,projectiles:kept.reduce((n,p)=>n+p.rays,0),spread,source:'observed-projectile-rays'};
 }
 return {observeSelf,sample,geometry,reset(){self.length=0;learned.clear();seen.clear();identity=null;}};
}

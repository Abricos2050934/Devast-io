// Passive estimate of command -> authoritative angle observation delay.
// This includes server scheduling/replication and is not an ICMP or exact RTT.
function createAngleFeedback(clock){
 const pending=[],samples=[];let identity=null,lastAngle=null;
 const difference=(a,b)=>Math.abs((a-b+540)%360-180);
 const median=v=>{const s=v.slice().sort((a,b)=>a-b);return s[Math.floor(s.length/2)];};
 function reset(){pending.length=0;samples.length=0;identity=null;lastAngle=null;}
 function sent(degrees,at=clock()){
  if(!Number.isFinite(degrees)||!Number.isFinite(at))return;
  pending.push({degrees:(degrees%360+360)%360,at});
  while(pending.length>256||pending.length&&at-pending[0].at>2000)pending.shift();
 }
 function observe(row,ownId){
  if(row.type!==0||row.id!==ownId||!row.active||!Number.isFinite(row.angle)||!Number.isFinite(row.at))return;
  const key=ownId+':'+row.generation;if(identity!==key){reset();identity=key;lastAngle=row.angle*180/Math.PI;return;}
  const degrees=row.angle*180/Math.PI,changed=lastAngle===null||difference(degrees,lastAngle)>.7;lastAngle=degrees;if(!changed)return;
  while(pending.length&&row.at-pending[0].at>1500)pending.shift();
  const candidates=pending.map((p,index)=>({...p,index})).filter(p=>row.at-p.at>=10&&row.at-p.at<=1500&&difference(p.degrees,degrees)<=1.5);
  if(!candidates.length)return;
  const first=candidates[0],last=candidates.at(-1),ambiguity=last.at-first.at;
  // Repeated rotations must not match two different revolutions. Small
  // quantization ambiguity is retained explicitly in the estimate.
  if(ambiguity>80)return;
  const delay=row.at-(first.at+last.at)/2;pending.splice(0,last.index+1);
  samples.push({delay,uncertainty:ambiguity/2+5,at:row.at});while(samples.length>25)samples.shift();
 }
 function info(){
  const now=clock();while(samples.length&&(now-samples[0].at>10000||now<samples[0].at))samples.shift();
  if(samples.length<8||samples.at(-1).at-samples[0].at<200)return {source:'unavailable',samples:samples.length,delayMs:null};
  const center=median(samples.map(p=>p.delay)),mad=median(samples.map(p=>Math.abs(p.delay-center)));
  if(mad>Math.max(20,center*.15))return {source:'unstable-angle-echo',samples:samples.length,delayMs:null};
  return {source:'angle-echo-estimate',samples:samples.length,delayMs:Math.min(750,center),uncertaintyMs:mad+median(samples.map(p=>p.uncertainty))};
 }
 return {sent,observe,info,reset};
}

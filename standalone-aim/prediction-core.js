// Standalone trajectory engine: explicit timestamped input, independent fitting
// and flight planning. This module has no game or Rust runtime dependencies.
function createStandaloneTrajectoryEngine(options) {
  'use strict';
  const policy={fresh:350,gap:500,history:1250,capacity:32};
  const inner=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), squared=a=>inner(a,a);
  const length=v=>Math.hypot(...v), newest=a=>a[a.length-1];
  const clamp=(n,f,lo,hi)=>Number.isFinite(n)?Math.min(hi,Math.max(lo,n)):f;

  // Modified Gram-Schmidt: one general least-squares solver for clock,
  // circular geometry and oscillations instead of dedicated normal equations.
  function leastSquares(columns,values) {
    const basis=[],upper=[],projected=[];
    for(let col=0;col<columns.length;col++) {
      let vector=columns[col].slice();upper[col]=[];
      for(let prev=0;prev<col;prev++) {
        const weight=inner(basis[prev],vector);upper[prev][col]=weight;
        vector=vector.map((v,row)=>v-weight*basis[prev][row]);
      }
      const norm=Math.sqrt(squared(vector));if(!(norm>1e-12))return null;
      upper[col][col]=norm;basis.push(vector.map(v=>v/norm));projected.push(inner(basis[col],values));
    }
    const result=[];
    for(let row=columns.length-1;row>=0;row--) {
      let value=projected[row];
      for(let col=row+1;col<columns.length;col++)value-=upper[row][col]*result[col];
      result[row]=value/upper[row][row];
    }
    return result;
  }
  function regression(times,values) {
    const mt=times.reduce((a,b)=>a+b,0)/times.length,mv=values.reduce((a,b)=>a+b,0)/values.length;
    const t=times.map(v=>v-mt),variance=squared(t);
    const slope=variance>1e-14?inner(t,values.map(v=>v-mv))/variance:0;
    return {slope,base:mv-slope*mt};
  }
  const residuals=(columns,fit,values)=>values.map((v,row)=>v-columns.reduce((s,c,i)=>s+c[row]*fit[i],0));
  function observationTimeline(points) {
    if(points.length<7)return points;
    const end=newest(points).at,gaps=points.slice(1).map((p,i)=>p.at-points[i].at);
    const ordered=gaps.slice().sort((a,b)=>a-b),median=ordered[Math.floor((ordered.length-1)/2)];
    if(median<25||median>150)return points;
    const slots=Array(points.length).fill(0);
    for(let i=gaps.length-1;i>=0;i--) {
      const step=Math.round(gaps[i]/median);if(step<1||step>4)return points;slots[i]=slots[i+1]-step;
    }
    const offsets=points.map(p=>p.at-end),line=regression(slots,offsets);
    const errors=offsets.map((t,i)=>t-line.base-line.slope*slots[i]),rms=Math.sqrt(squared(errors)/points.length);
    if(rms<.001||line.slope<median*.85||line.slope>median*1.15||rms>Math.min(10,.17*line.slope)||errors.some(e=>Math.abs(e)>.32*line.slope))return points;
    return points.map((p,i)=>({x:p.x,y:p.y,at:end+slots[i]*line.slope}));
  }
  function circularArc(points) {
    if(points.length<5||newest(points).at-points[0].at<250-1e-6)return null;
    const anchor=newest(points),x=points.map(p=>p.x-anchor.x),y=points.map(p=>p.y-anchor.y);
    const mx=x.reduce((s,v)=>s+v,0)/x.length,my=y.reduce((s,v)=>s+v,0)/y.length;
    const cx=x.map(v=>v-mx),cy=y.map(v=>v-my),xx=squared(cx),yy=squared(cy),xy=inner(cx,cy);
    if(xx*yy-xy*xy<1e-7*(xx+yy)**2||Math.sqrt(Math.max(0,(xx+yy-Math.hypot(xx-yy,2*xy))/(2*x.length)))<.55)return null;
    const rr=x.map((v,i)=>v*v+y[i]*y[i]),mr=rr.reduce((s,v)=>s+v,0)/x.length;
    const fit=leastSquares([cx,cy],rr.map(v=>(v-mr)/2));if(!fit)return null;
    const [centerX,centerY]=fit,radius=Math.sqrt(centerX**2+centerY**2+mr-2*centerX*mx-2*centerY*my);
    const tolerance=Math.min(3,Math.max(1.5,radius*.01));
    if(!Number.isFinite(radius)||radius+tolerance<50||radius>5000)return null;
    const times=points.map(p=>(p.at-anchor.at)/1000),angles=[],rates=[];let previous;
    for(let i=0;i<points.length;i++) {
      if(Math.abs(Math.hypot(x[i]-centerX,y[i]-centerY)-radius)>tolerance)return null;
      const angle=Math.atan2(y[i]-centerY,x[i]-centerX);
      if(!i)angles.push(angle);
      else {
        const delta=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous)),dt=times[i]-times[i-1];
        if(dt<=0)return null;angles.push(newest(angles)+delta);rates.push(delta/dt);
      }
      previous=angle;
    }
    const angular=regression(times,angles),sweep=Math.abs(newest(angles)-angles[0]),speed=Math.abs(angular.slope)*radius;
    const timing=Math.sqrt(squared(angles.map((a,i)=>radius*(a-angular.base-angular.slope*times[i])))/points.length);
    if(speed<30||speed>1200||sweep<.08||sweep>Math.PI||radius*(1-Math.cos(sweep/2))<1.5||timing>2.5||rates.some(v=>v*angular.slope<=0))return null;
    return {cx:anchor.x+centerX,cy:anchor.y+centerY,radius,omega:angular.slope,angle:newest(angles)};
  }
  function findArc(points) {
    for(let start=0;start<=points.length-5;start++){const fit=circularArc(points.slice(start));if(fit)return fit;}
    return null;
  }
  function twoLegError(times,positions,split) {
    let error=0;
    for(const [lo,hi] of [[0,split],[split,times.length]]) {
      const t=times.slice(lo,hi),z=positions.slice(lo,hi),fit=regression(t,z);
      error+=squared(z.map((v,i)=>v-fit.base-fit.slope*t[i]));
    }
    return error;
  }
  class MotionEstimator {
    static velocity(points) {
      const last=newest(points),prev=points[points.length-2];
      if(!prev||last.at<=prev.at||(last.x===prev.x&&last.y===prev.y))return [0,0];
      let start=Math.max(0,points.length-4);
      for(let i=points.length-2;i>start;i--) {
        const a=[points[i].x-points[i-1].x,points[i].y-points[i-1].y],b=[points[i+1].x-points[i].x,points[i+1].y-points[i].y];
        if(inner(a,b)<=0||Math.abs(a[0]*b[1]-a[1]*b[0])>.5*length(a)*length(b)){start=i;break;}
      }
      const leg=points.slice(start),t=leg.map(p=>(p.at-last.at)/1000);
      return [regression(t,leg.map(p=>p.x)).slope,regression(t,leg.map(p=>p.y)).slope];
    }
    static periodic(points) {
      const last=newest(points),prev=points[points.length-2];
      if(points.length<6||last.at-points[0].at<420||(last.x===prev.x&&last.y===prev.y))return null;
      let axis=null,extent=0;
      for(const p of points){const v=[p.x-last.x,p.y-last.y],d=length(v);if(d>extent){extent=d;axis=v;}}
      if(extent<13)return null;axis=axis.map(v=>v/extent);
      const offsets=points.slice(0,-1).map(p=>[p.x-last.x,p.y-last.y]);
      if(offsets.some(v=>Math.abs(v[1]*axis[0]-v[0]*axis[1])>2.5))return null;
      const time=points.slice(0,-1).map(p=>(p.at-last.at)/1000),z=offsets.map(v=>inner(v,axis));
      const baseline=leastSquares([time],z)[0],lineError=squared(z.map((v,i)=>v-baseline*time[i]));
      if(lineError/points.length<2.1)return null;
      let winner=null;
      for(let frequency=3;frequency<=24;frequency++) {
        const omega=frequency/4,columns=[time.map(t=>Math.cos(omega*t)-1),time.map(t=>Math.sin(omega*t))];
        if(squared(columns[0])*squared(columns[1])-inner(...columns)**2<1e-9)continue;
        const fit=leastSquares(columns,z);if(!fit)continue;const amplitude=length(fit);
        if(amplitude<10||amplitude>240||amplitude*omega>700)continue;
        const errors=residuals(columns,fit,z),error=squared(errors);
        if(Math.max(...errors.map(Math.abs))>3.25||error/points.length>1.9**2||error>lineError*.24)continue;
        const score=error/points.length+.1*(amplitude/110)**2;
        if(!winner||score<winner.score)winner={fit,amplitude,omega,error,score};
      }
      if(!winner)return null;
      for(let split=3;split+3<=points.length;split++)if(twoLegError([...time,0],[...z,0],split)<winner.error*.6)return null;
      const {fit:[a,b],amplitude,omega}=winner;
      return {name:'strafe',speed:amplitude*omega,vx:axis[0]*b*omega,vy:axis[1]*b*omega,
        offset(t){const d=a*(Math.cos(omega*t)-1)+b*Math.sin(omega*t);return {x:axis[0]*d,y:axis[1]*d};}};
    }
    static drifting(points) {
      if(points.length<10)return null;
      const last=newest(points),prev=points[points.length-2],span=(last.at-points[0].at)/1000;
      if(span<.65||(last.x===prev.x&&last.y===prev.y))return null;
      const rows=points.slice(0,-1),time=rows.map(p=>(p.at-last.at)/1000),coordinates=[rows.map(p=>p.x-last.x),rows.map(p=>p.y-last.y)];
      const baseline=coordinates.map(z=>leastSquares([time],z)[0]);
      const straight=coordinates.reduce((sum,z,axis)=>sum+squared(z.map((v,i)=>v-baseline[axis]*time[i])),0);
      if(straight<time.length*9)return null;let winner=null;
      for(let frequency=8;frequency<=36;frequency++) {
        const omega=frequency/4;if(omega*span<4)continue;
        const cos=time.map(t=>Math.cos(omega*t)-1),sin=time.map(t=>Math.sin(omega*t));
        const projection=[cos,sin].map(v=>inner(v,time)/squared(time));
        const perpendicular=[cos,sin].map((c,axis)=>c.map((v,i)=>v-projection[axis]*time[i]));
        if(squared(perpendicular[0])*squared(perpendicular[1])-inner(...perpendicular)**2<=1e-6)continue;
        const fits=coordinates.map(z=>leastSquares([time,cos,sin],z));if(fits.some(f=>!f))continue;
        const drift=fits.map(f=>f[0]),a=fits.map(f=>f[1]),b=fits.map(f=>f[2]),ra=length(a),rb=length(b),amplitude=Math.hypot(ra,rb);
        if(amplitude<12||amplitude*omega>700||Math.abs(a[0]*b[1]-a[1]*b[0])>amplitude*1.8)continue;
        const axis=(ra>rb?a:b).map(v=>v/(ra>rb?ra:rb));
        if(Math.abs(drift[0]*axis[1]-drift[1]*axis[0])<20||length(drift)>600)continue;
        const errors=coordinates.map((z,i)=>residuals([time,cos,sin],fits[i],z));
        const distances=time.map((_,i)=>Math.hypot(errors[0][i],errors[1][i])),error=squared(distances);
        if(Math.max(...distances)>4||error>Math.min(4*time.length,.15*straight))continue;
        if(!winner||error<winner.error)winner={a,b,drift,amplitude,omega,error};
      }
      if(!winner)return null;const {a,b,drift,amplitude,omega}=winner;
      return {name:'drifting-strafe',speed:length(drift)+amplitude*omega,vx:drift[0]+b[0]*omega,vy:drift[1]+b[1]*omega,
        offset(t){const c=Math.cos(omega*t)-1,s=Math.sin(omega*t);return {x:drift[0]*t+a[0]*c+b[0]*s,y:drift[1]*t+a[1]*c+b[1]*s};}};
    }
  }
  class ActorHistory {
    constructor(generation){this.generation=generation;this.weapon=-1;this.points=[];}
    append(event) {
      let prev=newest(this.points);const delta=prev?event.time-prev.at:Infinity,travel=prev?Math.hypot(event.x-prev.x,event.y-prev.y):0;
      if(travel>200||(delta>=8&&travel/delta>1.8)){this.points=[];this.arc=null;prev=null;}
      if(event.weapon!==undefined)this.weapon=event.weapon;if(event.generation!==undefined)this.generation=event.generation;
      const separate=!prev||event.time-this.lastObservation>=8,point={x:event.x,y:event.y,at:event.time};
      if(separate){this.points.push(point);this.lastObservation=event.time;}else this.points[this.points.length-1]=point;
      while(this.points.length>policy.capacity||(this.points.length>2&&event.time-this.points[0].at>policy.history+1e-6))this.points.shift();
      const fit=findArc(this.points.slice(-8).filter(p=>event.time-p.at<=600+1e-6));
      if(fit) {
        const old=this.arc,continuous=old&&old.omega*fit.omega>0&&Math.abs(old.radius-fit.radius)<.15*fit.radius&&Math.hypot(old.cx-fit.cx,old.cy-fit.cy)<Math.max(8,.15*fit.radius);
        fit.streak=continuous?old.streak+Number(separate):1;
      }
      this.arc=fit;this.timeline=null;this.oscillation=undefined;
    }
    read(time) {
      const last=newest(this.points);if(!last||time<last.at||time-last.at>policy.fresh)return null;
      this.timeline??=observationTimeline(this.points);let [vx,vy]=MotionEstimator.velocity(this.timeline);
      const curve=this.arc?.streak>=2?this.arc:null;
      if(curve){vx=-curve.radius*curve.omega*Math.sin(curve.angle);vy=curve.radius*curve.omega*Math.cos(curve.angle);}
      return {x:last.x,y:last.y,vx,vy,age:(time-last.at)/1000,weapon:this.weapon,samples:this.timeline.length,curve};
    }
    wave(motion) {
      if(motion.curve)return null;
      if(this.oscillation===undefined)this.oscillation=MotionEstimator.periodic(this.timeline)??MotionEstimator.drifting(this.timeline);
      return this.oscillation;
    }
  }
  function path(motion,wave) {
    return seconds=>{
      if(wave){const d=wave.offset(seconds);return {x:motion.x+d.x,y:motion.y+d.y};}
      if(motion.curve){const c=motion.curve,a=c.angle+c.omega*seconds;return {x:c.cx+c.radius*Math.cos(a),y:c.cy+c.radius*Math.sin(a)};}
      return {x:motion.x+motion.vx*seconds,y:motion.y+motion.vy*seconds};
    };
  }
  class FlightSearch {
    static straight(displacement,velocity,speed,forward,side) {
      const constant=squared(displacement)-forward**2-side**2;if(constant<=0)return 0;
      const quadratic=squared(velocity)-speed**2,linear=2*(inner(displacement,velocity)-speed*forward);
      if(Math.abs(quadratic)<1e-8*Math.max(speed**2,1))return Math.abs(linear)>1e-9&&-constant/linear>=0?-constant/linear:null;
      const discriminant=linear**2-4*quadratic*constant;if(discriminant<0)return null;
      const stable=-(linear+Math.sign(linear||1)*Math.sqrt(discriminant))/2;
      const roots=(stable===0?[-linear/(2*quadratic)]:[stable/quadratic,constant/stable]).filter(v=>Number.isFinite(v)&&v>=0);
      return roots.length?Math.min(...roots):null;
    }
    static curved(gap,cap,bulletSpeed,targetSpeed,radialSpeed) {
      let elapsed=0,residual=gap(0);if(residual<=0)return 0;
      if(radialSpeed>=targetSpeed) {
        let upper=cap;if(gap(upper)>0)return null;
        // Preserve the reference contract's 32-step first-root rounding.
        for(let budget=32;budget>0;budget--){const middle=(elapsed+upper)/2;if(gap(middle)>0)elapsed=middle;else upper=middle;}
        return upper;
      }
      for(let budget=512;budget>0;budget--) {
        if(residual<=.005)return elapsed;if(elapsed>=cap)return null;
        elapsed=Math.min(cap,elapsed+residual/(bulletSpeed+targetSpeed));residual=gap(elapsed);
      }
      return null;
    }
    static refine(gap,estimate,cap,count) {
      let steps=0;
      while(steps<count) {
        steps++;const low=Math.max(0,estimate-.0001),high=estimate+.0001,slope=(gap(high)-gap(low))/(high-low);
        if(!Number.isFinite(slope)||slope>=-1e-6)break;
        const update=estimate-gap(estimate)/slope;if(!Number.isFinite(update)||update<0||update>cap)break;estimate=update;
      }
      return {flight:Math.abs(gap(estimate))<=.01?estimate:null,steps};
    }
  }
  class TrajectoryEngine {
    constructor(){this.actors=new Map();this.shots=new Map();this.speeds=new Map();this.roundTrips=[];}
    observe(actor,event) {
      if(!event.alive){this.actors.delete(actor);return;}
      if(![event.x,event.y,event.time].every(Number.isFinite))return;
      let record=this.actors.get(actor),last=record&&newest(record.points);
      if(!last||event.time<last.at||event.time-last.at>policy.gap||event.generation!==undefined&&record.generation!==undefined&&event.generation!==record.generation){record=new ActorHistory(event.generation);this.actors.set(actor,record);}
      record.append(event);
    }
    snapshot(actor,time){return this.actors.get(actor)?.read(time)??null;}
    calibrate({key,weapon,speed,nominal,time}) {
      if(this.shots.has(key)||!Number.isInteger(weapon)||weapon<0||!Number.isFinite(speed)||speed<100||speed>20000)return;
      this.shots.set(key,time);if(this.shots.size>256)this.shots.delete(this.shots.keys().next().value);
      if(nominal>0&&Math.abs(speed-nominal)>.3*nominal)return;
      const history=this.speeds.get(weapon)??[];history.push({speed,time});if(history.length>9)history.shift();this.speeds.set(weapon,history);
      if(this.speeds.size>128)this.speeds.delete(this.speeds.keys().next().value);
    }
    ammunition(weapon,profile,time) {
      const measurements=(this.speeds.get(weapon)??[]).filter(s=>time-s.time<300000);
      if(options.predictionAutoSpeed&&measurements.length) {
        const ordered=measurements.map(s=>s.speed).sort((a,b)=>a-b),values=ordered.length>=5?ordered.slice(1,-1):ordered;
        return {speed:values.reduce((a,b)=>a+b,0)/values.length,source:'server-projectiles',samples:measurements.length};
      }
      return options.predictionAutoSpeed&&profile.speed>0?{speed:profile.speed,source:'native-weapon',samples:0}:{speed:options.bulletSpeedCoefficient*1000,source:'configured',samples:0};
    }
    recordRoundTrip(value,time) {
      if(!Number.isFinite(value)||value<0||value>2000||!Number.isFinite(time))return false;
      if(this.roundTrips.length&&time<newest(this.roundTrips).time)this.roundTrips=[];
      this.roundTrips.push({value,time});if(this.roundTrips.length>250)this.roundTrips.shift();return true;
    }
    timing(time) {
      const count=Math.round(clamp(options.videoPingSteps,125,1,250));
      while(this.roundTrips.length&&(this.roundTrips.length>count||time-this.roundTrips[0].time>10000||time<this.roundTrips[0].time))this.roundTrips.shift();
      let estimate=null;
      try{const api=typeof navigator==='undefined'?null:navigator.connection||navigator.mozConnection||navigator.webkitConnection;if(Number.isFinite(api?.rtt)&&api.rtt>0&&api.rtt<=2000)estimate=api.rtt;}catch(_){}
      const currentPing=newest(this.roundTrips)?.value??estimate;
      const avgPing=this.roundTrips.length?this.roundTrips.reduce((sum,s)=>sum+s.value,0)/this.roundTrips.length:estimate??clamp(options.videoPingMs,90,0,500);
      const leadMs=clamp(avgPing,90,0,500);
      return {enabled:!!options.VideoAimEnabled,avgPing,currentPing,deltaPing:currentPing===null?null:currentPing-avgPing,samples:this.roundTrips.length,source:this.roundTrips.length?'measured':estimate!==null?'network-estimate':'configured',leadMs,
        totalDelayMs:Math.min(750,leadMs+clamp(options.videoDelayMs,1,0,100)+clamp(options.videoDelaySendMs,20,0,100)+clamp(options.predictionLatencyMs,0,0,500)),aimSteps:Math.round(clamp(options.videoAimSteps,2,1,8))};
    }
    aim({shooter,target,profile={},time}) {
      const own=this.snapshot(shooter,time),other=this.snapshot(target,time);if(!own||!other)return {valid:false,status:'stale-position'};
      const timing=options.VideoAimEnabled?this.timing(time):null,delay=(timing?.totalDelayMs??options.predictionLatencyMs??0)/1000;
      const ownWave=this.actors.get(shooter).wave(own),otherWave=this.actors.get(target).wave(other);
      const origin=path(own,ownWave)(own.age+delay),trajectory=path(other,otherWave),position=s=>trajectory(other.age+delay+s),initial=position(0);
      const displacement=[initial.x-origin.x,initial.y-origin.y],distance=length(displacement),ammo=this.ammunition(own.weapon,profile,time);
      const forward=profile.forward??profile.muzzle??0,side=profile.side??0,motionModel=other.curve?'circle':otherWave?.name??'linear';
      const unavailable={valid:false,status:'unreachable',distance,...ammo};
      if(!(ammo.speed>0)||!Number.isFinite(ammo.speed)||!Number.isFinite(forward)||profile.forward===undefined&&forward<0||!Number.isFinite(side))return unavailable;
      const cap=Math.min(3,profile.range>0?profile.range/ammo.speed:3),targetSpeed=otherWave?.speed??Math.hypot(other.vx,other.vy);
      const radialSpeed=side===0?ammo.speed:ammo.speed*forward/Math.hypot(forward,side);
      const gap=s=>{const p=position(s);return Math.hypot(p.x-origin.x,p.y-origin.y)-Math.hypot(ammo.speed*s+forward,side);};
      let flight=null,iterations=0,exactFallback=false;
      if(timing) {
        const estimate=Math.max(0,(distance-forward)/ammo.speed);
        if(targetSpeed<(motionModel==='linear'?ammo.speed:radialSpeed)&&estimate<=cap){const refined=FlightSearch.refine(gap,estimate,cap,timing.aimSteps);flight=refined.flight;iterations=refined.steps;}
        exactFallback=flight===null;
      }
      if(flight===null)flight=motionModel==='linear'?FlightSearch.straight(displacement,[other.vx,other.vy],ammo.speed,forward,side):FlightSearch.curved(gap,cap,ammo.speed,targetSpeed,radialSpeed);
      if(flight===null||flight>cap)return unavailable;
      const impact=position(flight),radians=Math.atan2(impact.y-origin.y,impact.x-origin.x)-Math.atan2(side,ammo.speed*flight+forward),offset=profile.side!==undefined||profile.forward!==undefined;
      return {valid:true,status:'tracking',angle:radians*180/Math.PI,x:impact.x,y:impact.y,ox:origin.x+(offset?Math.cos(radians)*forward-Math.sin(radians)*side:0),oy:origin.y+(offset?Math.sin(radians)*forward+Math.cos(radians)*side:0),distance,flight,motionModel,...ammo,
        selfVelocity:{x:ownWave?.vx??own.vx,y:ownWave?.vy??own.vy},targetVelocity:{x:otherWave?.vx??other.vx,y:otherWave?.vy??other.vy},...(timing?{video:{...timing,iterations,exactFallback}}:{})};
    }
    clearSession(){this.actors.clear();this.shots.clear();this.roundTrips=[];}
  }
  return new TrajectoryEngine();
}

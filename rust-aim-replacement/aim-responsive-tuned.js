// Standalone aim 0.9.8: one line, persistent manual tuning, native projectile profiles.
(async () => {
  'use strict';
  globalThis.__standaloneVisualAim?.dispose();
  const bootKey = Symbol.for('standalone.visual-aim.boot'), owner = {};
  globalThis[bootKey] = owner;
  let toggleKey='Space';
  const config = Object.freeze({get key(){return toggleKey;}, interval:0, guideInterval:0});
  const settings = Object.seal({"rapidReversalEnabled":true,"rapidReversalKey":"NoKey","predictionAutoSpeed":true,"predictionLatencyMs":0,"bulletSpeedCoefficient":1,"manualBulletSpeed":1500,"distanceCoefficient":1,"maxDistance":0,"VideoAimEnabled":false,"videoPingMs":90,"videoPingSteps":125,"videoAimSteps":2,"videoDelayMs":1,"videoDelaySendMs":20});
  const defaults=Object.freeze({...settings}),storageKey='DevastAim:tuning:v1';
  const limits={predictionLatencyMs:[0,300],bulletSpeedCoefficient:[.25,3],manualBulletSpeed:[100,20000],distanceCoefficient:[0,2],maxDistance:[0,5000]};
  let refreshMenu=()=>{},resetReversals=()=>{},tuningRevision=0;
  function configure(values,save=true){
    if(!values||typeof values!=='object'||Array.isArray(values))throw new TypeError('Expected aim settings');
    const next={};for(const [key,value]of Object.entries(values)){
      if(key==='rapidReversalKey'){if(typeof value!=='string'||value!=='NoKey'&&!/^(Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2]))$/.test(value))throw new TypeError('Invalid reversal key');if(value!=='NoKey'&&keyConflict(value))throw new RangeError('Клавиша уже используется');next[key]=value;}
      else if(key==='predictionAutoSpeed'||key==='rapidReversalEnabled'){if(typeof value!=='boolean')throw new TypeError('Invalid automatic speed');next[key]=value;}
      else if(Object.hasOwn(limits,key)){const [lo,hi]=limits[key];if(typeof value!=='number'||!Number.isFinite(value)||value<lo||value>hi)throw new RangeError('Invalid aim setting: '+key);next[key]=value;}
      else throw new TypeError('Unknown aim setting: '+key);
    }
    if(Object.hasOwn(next,'rapidReversalEnabled')&&next.rapidReversalEnabled!==settings.rapidReversalEnabled)resetReversals();
    Object.assign(settings,next);tuningRevision++;if(save)try{localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(['rapidReversalEnabled','rapidReversalKey','predictionAutoSpeed',...Object.keys(limits)].map(k=>[k,settings[k]]))));}catch{}
    refreshMenu();return {...settings};
  }
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');for(const [k,v]of Object.entries(saved)){try{configure({[k]:v},false);}catch{}}}catch{}

  const createPrediction = function __createBallisticAim(settings, clock) {
  const tracks=new Map(), speeds=new Map(), projectiles=new Map();
  const maxAge=350, maxGap=500, maxSpeed=1800;
  const maxHistory=1250, maxObservations=32, circleHistory=600;
  // Experimental interpretation of the screenshot, not its recovered formula.
  // Verified RTT samples take priority. Network Information supplies only a
  // browser network estimate; keep its source distinct from server measurements.
  const rttSamples=[];
  function bounded(value, fallback, minimum, maximum) {
    return Number.isFinite(value)?Math.max(minimum,Math.min(maximum,value)):fallback;
  }
  function sampleRtt(milliseconds) {
    const at=clock();
    if(!Number.isFinite(milliseconds)||milliseconds<0||milliseconds>2000||!Number.isFinite(at))return false;
    if(rttSamples.length&&at<rttSamples.at(-1).at)rttSamples.length=0;
    rttSamples.push({value:milliseconds,at});
    while(rttSamples.length>250)rttSamples.shift();
    return true;
  }
  function timingInfo() {
    const at=clock(),window=Math.round(bounded(settings.videoPingSteps,125,1,250));
    while(rttSamples.length&&(rttSamples.length>window||at-rttSamples[0].at>10000||at<rttSamples[0].at))rttSamples.shift();
    let networkPing=null;
    try {
      const connection=typeof navigator==='undefined'?null:navigator.connection||navigator.mozConnection||navigator.webkitConnection;
      const rtt=connection?.rtt;
      if(typeof rtt==='number'&&Number.isFinite(rtt)&&rtt>0&&rtt<=2000)networkPing=rtt;
    }catch(_){} // Unsupported or denied APIs leave the configured fallback intact.
    const currentPing=rttSamples.at(-1)?.value??networkPing;
    const avgPing=rttSamples.length?rttSamples.reduce((sum,item)=>sum+item.value,0)/rttSamples.length:networkPing??bounded(settings.videoPingMs,90,0,500);
    const leadMs=bounded(avgPing,90,0,500);
    const totalDelayMs=Math.min(750,leadMs+bounded(settings.videoDelayMs,1,0,100)+bounded(settings.videoDelaySendMs,20,0,100)+bounded(settings.predictionLatencyMs,0,0,500));
    return {enabled:!!settings.VideoAimEnabled,avgPing,currentPing,deltaPing:currentPing===null?null:currentPing-avgPing,samples:rttSamples.length,
      source:rttSamples.length?'measured':networkPing!==null?'network-estimate':'configured',leadMs,totalDelayMs,aimSteps:Math.round(bounded(settings.videoAimSteps,2,1,8))};
  }
  // Use an evenly spaced observation clock only when packet arrivals support
  // one. Whole-slot gaps preserve the timing of a missing observation.
  function sampleTimes(samples) {
    if (samples.length < 7) return samples;
    const intervals = [];
    for (let i = 1; i < samples.length; i++) intervals.push(samples[i].at - samples[i - 1].at);
    const typical = intervals.slice().sort((a, b) => a - b)[Math.floor((intervals.length - 1) / 2)];
    if (typical < 25 || typical > 150) return samples;

    const last = samples.at(-1).at;
    const slots = new Array(samples.length);
    slots[intervals.length] = 0;
    for (let i = intervals.length - 1; i >= 0; i--) {
      const steps = Math.round(intervals[i] / typical);
      if (steps < 1 || steps > 4) return samples;
      slots[i] = slots[i + 1] - steps;
    }

    let sumSlot = 0, sumTime = 0, sumSlot2 = 0, sumSlotTime = 0;
    for (let i = 0; i < samples.length; i++) {
      const slot = slots[i], time = samples[i].at - last;
      sumSlot += slot;
      sumTime += time;
      sumSlot2 += slot * slot;
      sumSlotTime += slot * time;
    }
    const count = samples.length;
    const period = (count * sumSlotTime - sumSlot * sumTime) / (count * sumSlot2 - sumSlot ** 2);
    const offset = (sumTime - period * sumSlot) / count;
    const residuals = samples.map((point, i) => point.at - last - offset - slots[i] * period);
    const rms = Math.sqrt(residuals.reduce((sum, value) => sum + value ** 2, 0) / count);
    if (rms < .001 || period < typical * .85 || period > typical * 1.15 ||
        rms > Math.min(10, .17 * period) || residuals.some(r => Math.abs(r) > .32 * period)) {
      return samples;
    }

    // Keep the receipt time of the newest position as the age reference.
    return samples.map(({ x, y }, i) => ({ x, y, at: last + slots[i] * period }));
  }
  function circle(samples){
    if (samples.length < 5) return null;
    const first = samples[0], last = samples.at(-1), previous = samples.at(-2);
    if (last.at - first.at < 250 - 1e-6) return null;
    const dx = previous.x - last.x, dy = previous.y - last.y;
    if (dx === 0 && dy === 0) return null;
    const collinear = samples.every(point =>
      (point.x - last.x) * dy === (point.y - last.y) * dx);
    if (collinear) return null;
    for (let count = samples.length; count >= 5; count--) {
      const fit = fitCircle(samples.slice(-count));
      if (fit) return fit;
    }
    return null;
  }
  function fitCircle(samples){
    if(samples.length<5||samples.at(-1).at-samples[0].at<250-1e-6)return null;
    const last=samples.at(-1),points=samples.map(p=>({x:p.x-last.x,y:p.y-last.y,t:(p.at-last.at)/1000})),n=points.length;
    let mx=0,my=0,mz=0;for(const p of points){mx+=p.x/n;my+=p.y/n;mz+=(p.x*p.x+p.y*p.y)/n;}
    let xx=0,xy=0,yy=0,xz=0,yz=0;
    for(const p of points){const x=p.x-mx,y=p.y-my,z=p.x*p.x+p.y*p.y-mz;xx+=x*x;xy+=x*y;yy+=y*y;xz+=x*z;yz+=y*z;}
    const det=xx*yy-xy*xy,orthogonalRms=Math.sqrt(Math.max(0,(xx+yy-Math.hypot(xx-yy,2*xy))/(2*n)));
    if(det<1e-7*(xx+yy)**2||orthogonalRms<.55)return null;
    const cx=(xz*yy-yz*xy)/(2*det),cy=(yz*xx-xz*xy)/(2*det),radius=Math.sqrt(cx*cx+cy*cy+mz-2*cx*mx-2*cy*my);
    const residualTolerance=Math.min(3,Math.max(1.5,radius*.01));
    if(!Number.isFinite(radius)||radius+residualTolerance<50||radius>5000)return null;
    let previous=null,angle=0,first=0,st=0,sa=0,stt=0,sta=0;const rates=[],angles=[];
    for(let i=0;i<n;i++){
      const p=points[i];if(Math.abs(Math.hypot(p.x-cx,p.y-cy)-radius)>residualTolerance)return null;
      const a=Math.atan2(p.y-cy,p.x-cx);
      if(previous===null)first=angle=a;
      else {const delta=Math.atan2(Math.sin(a-previous),Math.cos(a-previous)),dt=p.t-points[i-1].t;if(dt<=0)return null;angle+=delta;rates.push(delta/dt);}
      previous=a;angles.push(angle);st+=p.t;sa+=angle;stt+=p.t*p.t;sta+=p.t*angle;
    }
    const omega=(n*sta-st*sa)/(n*stt-st*st),speed=Math.abs(omega)*radius,sweep=Math.abs(angle-first);
    // Curvature must be larger than quantization noise. Nearly straight noisy
    // samples otherwise fit a large circle and produce false curved leads.
    const sagitta=radius*(1-Math.cos(sweep/2)),intercept=(sa-omega*st)/n;
    const timingError=Math.sqrt(points.reduce((sum,p,i)=>sum+(radius*(angles[i]-intercept-omega*p.t))**2,0)/n);
    if(speed<30||speed>1200||sweep<.08||sweep>Math.PI||sagitta<1.5||timingError>2.5||rates.some(r=>r*omega<=0))return null;
    return {cx:last.x+cx,cy:last.y+cy,radius,omega,angle,at:last.at};
  }
  function segmentError(rows, start, end) {
    const count = end - start;
    let sumT = 0, sumZ = 0, sumTT = 0, sumTZ = 0, sumZZ = 0;
    for (let i = start; i < end; i++) {
      const { t, z } = rows[i];
      sumT += t;
      sumZ += z;
      sumTT += t * t;
      sumTZ += t * z;
      sumZZ += z * z;
    }
    const variance = sumTT - sumT * sumT / count;
    const covariance = sumTZ - sumT * sumZ / count;
    return Math.max(0, sumZZ - sumZ * sumZ / count - (variance > 0 ? covariance ** 2 / variance : 0));
  }
  // A periodic strafe has a nearly fixed travel axis, but its velocity
  // changes sign. Anchor its displacement to the newest packet and fit
  // frequency and phase from the history, rather than extrapolating speed.
  function fitStrafe(samples) {
    const first = samples[0], last = samples.at(-1), count = samples.length;
    if (count < 6 || last.at - first.at < 420) return null;
    const previous = samples.at(-2);
    if (last.x === previous.x && last.y === previous.y) return null;

    let axisX = 0, axisY = 0, extent = 0;
    for (const point of samples) {
      const x = point.x - last.x, y = point.y - last.y, distance = Math.hypot(x, y);
      if (distance > extent) {
        axisX = x;
        axisY = y;
        extent = distance;
      }
    }
    if (extent < 13) return null;
    axisX /= extent;
    axisY /= extent;
    const rows = samples.slice(0, -1).map(point => {
      const x = point.x - last.x, y = point.y - last.y;
      return { t: (point.at - last.at) / 1000, z: x * axisX + y * axisY, orthogonal: y * axisX - x * axisY };
    });
    if (rows.some(row => Math.abs(row.orthogonal) > 2.5)) return null;

    // Compare with a linear lead through the same latest sample.
    let tt = 0, tz = 0;
    for (const { t, z } of rows) {
      tt += t * t;
      tz += t * z;
    }
    const slope = tz / tt;
    const lineError = rows.reduce((error, { t, z }) => error + (z - slope * t) ** 2, 0);
    if (lineError / count < 2.1) return null;

    let best = null;
    for (let omega = .75; omega <= 6; omega += .25) {
      const terms = rows.map(({ t, z }) => [Math.cos(omega * t) - 1, Math.sin(omega * t), z]);
      let cc = 0, cs = 0, ss = 0, cz = 0, sz = 0;
      for (const [cos, sin, z] of terms) {
        cc += cos * cos;
        cs += cos * sin;
        ss += sin * sin;
        cz += cos * z;
        sz += sin * z;
      }
      const determinant = cc * ss - cs * cs;
      if (determinant < 1e-9) continue;
      const a = (cz * ss - sz * cs) / determinant;
      const b = (sz * cc - cz * cs) / determinant;
      const amplitude = Math.hypot(a, b);
      if (amplitude < 10 || amplitude > 240 || amplitude * omega > 700) continue;

      let error = 0, peakError = 0;
      for (const [cos, sin, z] of terms) {
        const residual = Math.abs(z - a * cos - b * sin);
        error += residual * residual;
        peakError = Math.max(peakError, residual);
      }
      if (peakError > 3.25 || error / count > 1.9 ** 2 || error > lineError * .24) continue;
      // When several fits explain the observations, penalize wide swings.
      const score = error / count + .1 * (amplitude / 110) ** 2;
      if (!best || score < best.score) best = { a, b, omega, amplitude, error, score };
    }
    if (!best) return null;

    // Two straight legs with an observed change can mimic a partial wave.
    // Prefer the latest leg when this explains the history much better.
    const observed = rows.concat({ t: 0, z: 0 });
    for (let split = 3; split + 3 <= observed.length; split++) {
      const legsError = segmentError(observed, 0, split) + segmentError(observed, split, observed.length);
      if (legsError < best.error * .6) return null;
    }
    const { a, b, omega, amplitude } = best;
    return {
      name: 'strafe', speed: amplitude * omega,
      vx: axisX * b * omega, vy: axisY * b * omega,
      offset(t) {
        const distance = a * (Math.cos(omega * t) - 1) + b * Math.sin(omega * t);
        return { x: axisX * distance, y: axisY * distance };
      },
    };
  }
  // Fit forward drift plus one oscillating axis. Subtract the projection
  // onto time before solving for the sine and cosine coefficients.
  function fitDriftingStrafe(samples) {
    if (samples.length < 10) return null;
    const last = samples.at(-1);
    const previous = samples.at(-2);
    const span = (last.at - samples[0].at) / 1000;
    if (span < .65 || (last.x === previous.x && last.y === previous.y)) return null;
    const rows = samples.slice(0, -1).map(point => ({
      t: (point.at - last.at) / 1000, x: point.x - last.x, y: point.y - last.y,
    }));
    const tt = rows.reduce((sum, row) => sum + row.t ** 2, 0);
    const slopeX = rows.reduce((sum, row) => sum + row.t * row.x, 0) / tt;
    const slopeY = rows.reduce((sum, row) => sum + row.t * row.y, 0) / tt;
    const straightError = rows.reduce((sum, { t, x, y }) => sum + (x - slopeX * t) ** 2 + (y - slopeY * t) ** 2, 0);
    if (straightError < rows.length * 9) return null;

    let best = null;
    for (let omega = 2; omega <= 9; omega += .25) {
      if (omega * span < 4) continue;
      const basis = rows.map(({ t }) => ({ c: Math.cos(omega * t) - 1, s: Math.sin(omega * t) }));
      const slopeC = basis.reduce((sum, { c }, i) => sum + c * rows[i].t, 0) / tt;
      const slopeS = basis.reduce((sum, { s }, i) => sum + s * rows[i].t, 0) / tt;
      let cc = 0, cs = 0, ss = 0, cx = 0, sx = 0, cy = 0, sy = 0;
      for (let i = 0; i < rows.length; i++) {
        const { t, x, y } = rows[i];
        const c = basis[i].c - slopeC * t, s = basis[i].s - slopeS * t;
        cc += c * c; cs += c * s; ss += s * s;
        cx += c * x; sx += s * x; cy += c * y; sy += s * y;
      }
      const determinant = cc * ss - cs * cs;
      if (determinant <= 1e-6) continue;
      const ax = (cx * ss - sx * cs) / determinant, ay = (cy * ss - sy * cs) / determinant;
      const bx = (sx * cc - cx * cs) / determinant, by = (sy * cc - cy * cs) / determinant;

      const radiusA = Math.hypot(ax, ay), radiusB = Math.hypot(bx, by);
      const amplitude = Math.hypot(radiusA, radiusB);
      // A transverse strafe has a single oscillation axis. For instance,
      // an orbit has two distinct axes and should stay in the circle model.
      if (amplitude < 12 || amplitude * omega > 700 ||
          Math.abs(ax * by - ay * bx) > amplitude * 1.8) continue;
      const driftX = slopeX - slopeC * ax - slopeS * bx;
      const driftY = slopeY - slopeC * ay - slopeS * by;
      const [axisX, axisY] = radiusA > radiusB ? [ax / radiusA, ay / radiusA] : [bx / radiusB, by / radiusB];
      const transverseDrift = Math.abs(driftX * axisY - driftY * axisX);
      if (transverseDrift < 20 || Math.hypot(driftX, driftY) > 600) continue;

      let error = 0, peakError = 0;
      for (let i = 0; i < rows.length; i++) {
        const { t, x, y } = rows[i], { c, s } = basis[i];
        const residual = Math.hypot(x - driftX * t - ax * c - bx * s, y - driftY * t - ay * c - by * s);
        error += residual ** 2;
        peakError = Math.max(peakError, residual);
      }
      if (peakError > 4 || error > Math.min(4 * rows.length, .15 * straightError)) continue;
      if (!best || error < best.error) best = { ax, ay, bx, by, omega, driftX, driftY, amplitude, error };
    }
    if (!best) return null;
    const { ax, ay, bx, by, omega, driftX, driftY, amplitude } = best;
    return {
      name: 'drifting-strafe',
      speed: Math.hypot(driftX, driftY) + amplitude * omega,
      vx: driftX + bx * omega, vy: driftY + by * omega,
      offset(t) {
        const c = Math.cos(omega * t) - 1, s = Math.sin(omega * t);
        return { x: driftX * t + ax * c + bx * s, y: driftY * t + ay * c + by * s };
      },
    };
  }
  function strafe(key, motion) {
    if(motion.stationary||motion.abruptTurn)return null;
    if (motion.curve) return null;
    const track = tracks.get(key);
    if (track.strafe === undefined) {
      const samples = track.timedSamples ??= sampleTimes(track.samples);
      track.strafe = fitStrafe(samples) ?? fitDriftingStrafe(samples);
    }
    return track.strafe;
  }
  function observeReversal(t,last,x,y,at) {
    const dt=last?at-last.at:0;
    if(dt<16)return;
    if(dt>200){t.reversal=null;return;}
    const dx=x-last.x,dy=y-last.y,length=Math.hypot(dx,dy);
    let r=t.reversal;
    if(!r)r=t.reversal={flips:[],turns:[],direction:null,lastMoveAt:-Infinity,until:-Infinity,vx:0,vy:0,legStart:{...last}};
    if(length<1.5){
      r.vx=0;r.vy=0;r.stoppedAt??=at;
      if(at-r.stoppedAt>=80){r.until=-Infinity;r.flips=[];r.turns=[];r.direction=null;r.legStart={x,y,at};}
      return;
    }
    r.stoppedAt=null;
    const direction={x:dx/length,y:dy/length};let flipped=false;
    if(r.direction&&at-r.lastMoveAt<=220){
      const dot=direction.x*r.direction.x+direction.y*r.direction.y;
      const cross=Math.abs(direction.x*r.direction.y-direction.y*r.direction.x);
      if(dot<-.85&&cross<.3){
        flipped=true;
        if(r.flips.length&&at-r.flips.at(-1)>220){r.flips=[];r.turns=[];}
        r.flips.push(at);r.flips=r.flips.filter(time=>at-time<=500);
        r.turns.push({...last});r.turns=r.turns.filter(p=>at-p.at<=500).slice(-4);
        const shortLeg=at-r.legStart.at<=160;
        if(r.flips.length>=2||shortLeg){
          r.until=at+350;r.axis=direction;
          const endpoints=r.turns.length>=2?r.turns.slice(-2):[r.legStart,last];
          r.envelope={origin:{x,y},axis:direction,
            min:Math.min(0,...endpoints.map(p=>(p.x-x)*direction.x+(p.y-y)*direction.y))-2,
            max:Math.max(0,...endpoints.map(p=>(p.x-x)*direction.x+(p.y-y)*direction.y))+2};
        }
        r.legStart={...last};
      }
    }
    // A real breakout must never leave the aim point behind the moving body.
    const e=r.envelope,along=e?(x-e.origin.x)*e.axis.x+(y-e.origin.y)*e.axis.y:0;
    if(!flipped&&(at-r.legStart.at>=150||e&&(along<e.min||along>e.max))){r.until=-Infinity;r.envelope=null;r.flips=[];r.turns=[];}
    r.direction=direction;r.lastMoveAt=at;r.vx=dx*1000/dt;r.vy=dy*1000/dt;
  }
  function rapidReversal(key,at=clock()) {
    const r=tracks.get(key)?.reversal;
    return settings.rapidReversalEnabled&&r&&at<=r.until?{active:true,vx:r.vx,vy:r.vy,until:r.until,envelope:r.envelope}:null;
  }
  function track(key,x,y,active,meta={}) {
    if(!active){tracks.delete(key);return;}
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    const at=clock();let t=tracks.get(key),last=t?.samples.at(-1);
    if(!t || at<last.at || at-last.at>maxGap || meta.generation!==undefined&&t.generation!==undefined&&meta.generation!==t.generation){
      t={samples:[],weapon:-1,generation:meta.generation};tracks.set(key,t);last=null;
    }
    if(last && (Math.hypot(x-last.x,y-last.y)>200 || at-last.at>=8&&Math.hypot(x-last.x,y-last.y)/(at-last.at)*1000>maxSpeed)){t.samples=[];last=null;t.curve=null;t.stopAnchor=null;t.reversal=null;t.abruptUntil=-Infinity;}
    if(meta.weapon!==undefined)t.weapon=meta.weapon;
    if(meta.generation!==undefined)t.generation=meta.generation;
    let breakTrajectory=false;
    // A turn out of a confirmed straight leg must not blend old headings or
    // later become a circle fitted across the corner. Require a long, very
    // straight history so quantized/noisy curves keep their existing models.
    const leg=t.samples.slice(-6),start=leg[0],end=leg.at(-1);
    let straightLeg=false;
    if(leg.length>=6&&end.at-start.at>=80){
      const ux=end.x-start.x,uy=end.y-start.y,length=Math.hypot(ux,uy);
      straightLeg=length>=10&&leg.every((p,i)=>{
        if(Math.abs(ux*(p.y-start.y)-uy*(p.x-start.x))/length>.25)return false;
        if(!i)return true;
        const q=leg[i-1],dx=p.x-q.x,dy=p.y-q.y;
        return dx*ux+dy*uy>0&&Math.abs(ux*dy-uy*dx)<=.02*length*Math.hypot(dx,dy);
      });
    }
    const older=t.samples.at(-2),turnDt=last?at-last.at:0;
    if(older&&turnDt>=16&&turnDt<=200){
      const ax=last.x-older.x,ay=last.y-older.y,bx=x-last.x,by=y-last.y;
      const priorLength=Math.hypot(ax,ay),nextLength=Math.hypot(bx,by);
      const corner=straightLeg&&Math.abs(ax*by-ay*bx)/priorLength>1.5;
      if(priorLength>=2&&nextLength>=2&&((ax*bx+ay*by)<Math.cos(Math.PI/9)*priorLength*nextLength||corner)){
        let expected=null;
        if(t.curve?.streak>=2){const c=t.curve,angle=c.angle+c.omega*turnDt/1000;expected={x:c.cx+c.radius*Math.cos(angle)-last.x,y:c.cy+c.radius*Math.sin(angle)-last.y};}
        else{const timed=t.timedSamples??sampleTimes(t.samples),fit=fitStrafe(timed)??fitDriftingStrafe(timed);if(fit)expected=fit.offset(turnDt/1000);}
        if(!expected||Math.hypot(bx-expected.x,by-expected.y)>2){breakTrajectory=!!expected||straightLeg;t.abruptUntil=at+100;t.curve=null;}
      }
    }
    // Server displacement, not held movement keys, establishes a stop.
    // Freeze lead on the first stopped sample; discard old trajectory fits
    // only after a second stable observation, so quantized strafe extrema
    // do not destroy otherwise continuous motion history.
    if(last&&settings.rapidReversalEnabled)observeReversal(t,last,x,y,at);
    const previous=t.samples.at(-2),dt=last?at-last.at:0;
    if(last&&dt>=16&&dt<=250){
      if(t.stopAnchor){
        if(Math.hypot(x-t.stopAnchor.x,y-t.stopAnchor.y)>1){
          if(t.stopPackets>=2){t.samples=[last];t.curve=null;}
          t.stopAnchor=null;t.stopPackets=0;
        }else{
          t.stopPackets++;
          if(t.stopPackets===2){t.samples=[last];t.curve=null;}
        }
      }else if(previous&&Math.hypot(last.x-previous.x,last.y-previous.y)>=2&&Math.hypot(x-last.x,y-last.y)<=.5){
        let expected=null;
        if(t.curve?.streak>=2){const c=t.curve,a=c.angle+c.omega*dt/1000;expected={x:c.cx+c.radius*Math.cos(a)-last.x,y:c.cy+c.radius*Math.sin(a)-last.y};}
        else{const samples=t.timedSamples??sampleTimes(t.samples),period=fitStrafe(samples)??fitDriftingStrafe(samples);if(period)expected=period.offset(dt/1000);}
        // A predictable strafe/circle extremum is not a new collision.
        if(!expected||Math.hypot(x-last.x-expected.x,y-last.y-expected.y)>2){t.stopAnchor={x,y};t.stopPackets=1;}
      }
    }
    // A genuinely unexpected turn starts a new motion leg immediately.
    // Keeping a fitted pre-turn path would let it regain control later.
    if(breakTrajectory&&last){t.samples=[last];t.curve=null;t.strafe=null;}
    const newObservation=!last||at-t.observationAt>=8;
    if(!newObservation)t.samples[t.samples.length-1]={x,y,at};
    else {t.samples.push({x,y,at});t.observationAt=at;}
    while(t.samples.length>maxObservations||t.samples.length>2&&at-t.samples[0].at>maxHistory+1e-6)t.samples.shift();
    t.timedSamples=undefined;
    const window=t.samples.slice(-8).filter(p=>at-p.at<=circleHistory+1e-6);
    const curve=circle(window),before=t.curve;
    t.strafe=undefined;
    // Coalesced packets refine one observation; they cannot confirm a new window.
    if(curve){curve.streak=before&&before.omega*curve.omega>0&&Math.abs(before.radius-curve.radius)<.15*curve.radius&&Math.hypot(before.cx-curve.cx,before.cy-curve.cy)<Math.max(8,.15*curve.radius)?before.streak+(newObservation?1:0):1;}
    t.curve=curve;
    // Invalidate lazily: unselected players do not need a velocity fit.
    t.recentVelocity=undefined;
    t.motionCache=null;
  }
  function recentVelocity(samples) {
    // Detect a sustained straight acceleration/braking trend. The derivative
    // is evaluated at the newest sample; a four-point mean lags that velocity.
    // Do not continue acceleration into the future or fit a sharp turn.
    const rows=samples.slice(-5),last=rows.at(-1);
    if(rows.length<5||last.at-rows[0].at<120||last.at-rows[0].at>400)return null;
    for(let i=1;i<rows.length-1;i++){
      const a=rows[i-1],b=rows[i],c=rows[i+1],ax=b.x-a.x,ay=b.y-a.y,bx=c.x-b.x,by=c.y-b.y;
      if(ax*bx+ay*by<=0||Math.abs(ax*by-ay*bx)>.35*Math.hypot(ax,ay)*Math.hypot(bx,by))return null;
    }
    const terms=rows.map(p=>({t:(p.at-last.at)/1000,x:p.x-last.x,y:p.y-last.y}));
    const matrix=Array.from({length:3},()=>[0,0,0]),rhsX=[0,0,0],rhsY=[0,0,0];
    for(const p of terms){const v=[1,p.t,p.t*p.t];for(let i=0;i<3;i++){rhsX[i]+=v[i]*p.x;rhsY[i]+=v[i]*p.y;for(let j=0;j<3;j++)matrix[i][j]+=v[i]*v[j];}}
    const a=matrix.map((row,i)=>[...row,rhsX[i],rhsY[i]]);
    for(let i=0;i<3;i++){
      let pivot=i;for(let j=i+1;j<3;j++)if(Math.abs(a[j][i])>Math.abs(a[pivot][i]))pivot=j;
      if(Math.abs(a[pivot][i])<1e-10)return null;[a[i],a[pivot]]=[a[pivot],a[i]];
      const divisor=a[i][i];for(let j=i;j<5;j++)a[i][j]/=divisor;
      for(let k=0;k<3;k++)if(k!==i){const factor=a[k][i];for(let j=i;j<5;j++)a[k][j]-=factor*a[i][j];}
    }
    const vx=a[1][3],vy=a[1][4],ax=2*a[2][3],ay=2*a[2][4],acceleration=Math.hypot(ax,ay),speed=Math.hypot(vx,vy);
    if(acceleration<80||acceleration>1600||speed>maxSpeed||Math.abs(vx*ay-vy*ax)>.1*Math.max(1,speed*acceleration))return null;
    const error=terms.reduce((sum,p)=>sum+(p.x-a[0][3]-vx*p.t-a[2][3]*p.t*p.t)**2+(p.y-a[0][4]-vy*p.t-a[2][4]*p.t*p.t)**2,0)/terms.length;
    let st=0,stt=0,sx=0,sy=0,stx=0,sty=0;for(const p of terms){st+=p.t;stt+=p.t*p.t;sx+=p.x;sy+=p.y;stx+=p.t*p.x;sty+=p.t*p.y;}
    const n=terms.length,d=n*stt-st*st,lx=(n*stx-st*sx)/d,ly=(n*sty-st*sy)/d,ox=(sx-lx*st)/n,oy=(sy-ly*st)/n;
    const linearError=terms.reduce((sum,p)=>sum+(p.x-ox-lx*p.t)**2+(p.y-oy-ly*p.t)**2,0)/n;
    if(error>1.5**2||linearError<.8**2||error*4>=linearError)return null;
    return {vx,vy};
  }
  function motion(key,at=clock()) {
    const t=tracks.get(key),last=t?.samples.at(-1);
    if(!last || at<last.at || at-last.at>maxAge)return null;
    if(t.motionCache?.at===at)return {...t.motionCache.value};
    const s=t.timedSamples ??= sampleTimes(t.samples);let vx=0,vy=0;
    if(s.length>1){
      const p=s.at(-2),dt=(last.at-p.at)/1000;
      if(dt>0){
        const dx=last.x-p.x,dy=last.y-p.y;
        // A stop or turn should not drag an older velocity into the next shot.
        let first=Math.max(0,s.length-4);
        // Retain the latest uninterrupted leg. Checking only the newest pair
        // let pre-turn samples back into the fit one packet after a turn.
        for(let i=s.length-2;i>first;i--){
          const a=s[i-1],b=s[i],c=s[i+1],ax=b.x-a.x,ay=b.y-a.y,bx=c.x-b.x,by=c.y-b.y;
          if(ax*bx+ay*by<=0 || Math.abs(ax*by-ay*bx)>Math.sin(Math.PI/9)*Math.hypot(ax,ay)*Math.hypot(bx,by)){first=i;break;}
        }
        if(dx!==0||dy!==0){
          let st=0,sx=0,sy=0,stt=0,stx=0,sty=0,n=0;
          for(let i=first;i<s.length;i++){const p=s[i],t=(p.at-last.at)/1000;st+=t;sx+=p.x;sy+=p.y;stt+=t*t;stx+=t*p.x;sty+=t*p.y;n++;}
          const d=n*stt-st*st;
          if(d>1e-10){vx=(n*stx-st*sx)/d;vy=(n*sty-st*sy)/d;}
          if(t.recentVelocity===undefined)t.recentVelocity=recentVelocity(s);
          const trend=t.recentVelocity;if(trend){vx=trend.vx;vy=trend.vy;}
        }
      }
    }
    // A newly received unchanged position stops lead immediately, even when
    // a historical strafe/circle fit still predicts continued movement.
    // Keep that history for a genuine strafe extremum followed by movement.
    const prior=s.at(-2),earlier=s.at(-3),latestDistance=prior?Math.hypot(last.x-prior.x,last.y-prior.y):Infinity;
    const suddenNearStop=latestDistance<=1&&!!earlier&&Math.hypot(prior.x-earlier.x,prior.y-earlier.y)>=8;
    const latestStop=!!prior&&last.at-prior.at>=16&&last.at-prior.at<=maxGap&&(latestDistance<=.5||suddenNearStop);
    const tail=s.filter(p=>last.at-p.at<=400),stationary=latestStop||!!t.stopAnchor&&Math.hypot(last.x-t.stopAnchor.x,last.y-t.stopAnchor.y)<=1||tail.length>=4&&last.at-tail[0].at>=250&&tail.every(p=>Math.hypot(p.x-last.x,p.y-last.y)<=1);
    if(stationary){vx=0;vy=0;}
    const abruptTurn=at<=(t.abruptUntil??-Infinity);
    const curve=!stationary&&!abruptTurn&&t.curve?.streak>=2?t.curve:null;
    if(curve){vx=-curve.radius*curve.omega*Math.sin(curve.angle);vy=curve.radius*curve.omega*Math.cos(curve.angle);}
    const value={x:last.x,y:last.y,observationAt:last.at,vx,vy,age:(at-last.at)/1000,weapon:t.weapon,generation:t.generation,samples:s.length,curve,stationary,abruptTurn};
    t.motionCache={at,value};return {...value};
  }
  function projectile(key,weapon,speed,nominal) {
    const at=clock();
    if(projectiles.has(key)||!Number.isInteger(weapon)||weapon<0||!Number.isFinite(speed)||speed<100||speed>20000)return;
    projectiles.set(key,at);
    while(projectiles.size>256)projectiles.delete(projectiles.keys().next().value);
    // A packet for a projectile fired before a weapon switch must not teach the
    // newly equipped weapon a radically different speed.
    if(nominal>0&&Math.abs(speed-nominal)>Math.max(10,.02*nominal))return;
    let sample=speeds.get(weapon);if(!sample){sample=[];speeds.set(weapon,sample);}
    sample.push({speed,at});if(sample.length>9)sample.shift();
    if(speeds.size>128)speeds.delete(speeds.keys().next().value);
  }
  function speedFor(weapon,profile={}) {
    const factor=bounded(settings.bulletSpeedCoefficient,1,.25,3);
    const samples=(speeds.get(weapon)||[]).filter(s=>clock()-s.at<300000);
    if(settings.predictionAutoSpeed&&samples.length){
      const values=samples.map(s=>s.speed).sort((a,b)=>a-b),trim=values.length>=5?1:0,kept=values.slice(trim,values.length-trim);
      return {speed:factor*kept.reduce((a,b)=>a+b,0)/kept.length,source:'server-projectiles',samples:samples.length};
    }
    if(settings.predictionAutoSpeed&&profile.speed>0)return {speed:profile.speed*factor,source:'native-weapon',samples:0};
    return {speed:bounded(settings.manualBulletSpeed,1500,100,20000)*factor,source:'configured',samples:0};
  }
  function intercept(rx,ry,vx,vy,speed,muzzle=0,side=0) {
    if(![rx,ry,vx,vy,speed,muzzle,side].every(Number.isFinite)||speed<=0||muzzle<0)return null;
    return offsetIntercept(rx,ry,vx,vy,speed,muzzle,side);
  }
  function offsetIntercept(rx,ry,vx,vy,speed,muzzle,side) {
    if(![rx,ry,vx,vy,speed,muzzle,side].every(Number.isFinite)||speed<=0)return null;
    const c=rx*rx+ry*ry-muzzle*muzzle-side*side;if(c<=0)return 0;
    const a=vx*vx+vy*vy-speed*speed,b=2*(rx*vx+ry*vy-speed*muzzle);
    let roots;
    if(Math.abs(a)<1e-8*Math.max(speed*speed,1))roots=Math.abs(b)>1e-9?[-c/b]:[];
    else {const d=b*b-4*a*c;if(d<0)return null;const q=-.5*(b+(b>=0?1:-1)*Math.sqrt(d));roots=q===0?[-b/(2*a)]:[q/a,c/q];}
    const positive=roots.filter(t=>Number.isFinite(t)&&t>=0);return positive.length?Math.min(...positive):null;
  }
  function nonlinearFlight(gap, speed, targetSpeed, limit, radialMinimum=speed) {
    let lo=0, remaining=gap(0);
    if (remaining<=0) return 0;
    if (radialMinimum>=targetSpeed) {
      // The expanding reach of the bullet overtakes every position along
      // the predicted path at most once when the gap can only decrease.
      let hi=limit, upper=gap(hi);
      if (upper>0) return null;
      // Safeguarded interpolation keeps a bracket while converging quickly
      // on smooth paths. Stop on spatial residual, not an arbitrary frame count.
      for (let i=0;i<48;i++) {
        const span=hi-lo;
        const fraction=Math.min(.9,Math.max(.1,remaining/(remaining-upper)));
        const mid=lo+span*fraction, residual=gap(mid);
        if(Math.abs(residual)<=1e-8)return mid;
        if (residual>0) {lo=mid;remaining=residual;}
        else {hi=mid;upper=residual;}
      }
      return hi;
    }
    // A slower bullet may have more than one intercept. Advance only as
    // far as the maximum rate of approach permits, so an earlier crossing
    // cannot be skipped by a coarse scan or a tangent extrapolation.
    const maxClosingSpeed=speed+targetSpeed;
    for (let i=0;i<512;i++) {
      if (remaining<=.005) return lo;
      if (lo>=limit) return null;
      lo=Math.min(limit,lo+remaining/maxClosingSpeed);
      remaining=gap(lo);
    }
    return null;
  }
  function resolve(selfKey,targetKey,profile={}) {
    const now=clock(),self=motion(selfKey,now),target=motion(targetKey,now);
    if(!self||!target)return {valid:false,status:'stale-position'};
    const reversal=rapidReversal(targetKey,now);
    const timing=settings.VideoAimEnabled?timingInfo():null;
    const delay=timing?timing.totalDelayMs/1000:(settings.predictionLatencyMs||0)/1000;
    const selfStrafe=strafe(selfKey,self), targetStrafe=reversal?null:strafe(targetKey,target);
    function future(m,model,t) {
      if (model) {
        const offset = model.offset(t);
        return { x: m.x + offset.x, y: m.y + offset.y };
      }
      if (m.curve) {
        const c=m.curve,a=c.angle+c.omega*t;
        return {x:c.cx+c.radius*Math.cos(a),y:c.cy+c.radius*Math.sin(a)};
      }
      return {x:m.x+m.vx*t,y:m.y+m.vy*t};
    }
    const origin=future(self,selfStrafe,self.age+delay),ox=origin.x,oy=origin.y;
    const lead=bounded(settings.distanceCoefficient,1,0,2);
    // Short alternating legs must not extrapolate a full flight beyond their
    // observed turn endpoints. Keep ordinary prediction unchanged outside this mode.
    const reversalLeadLimit=Math.min(16,(profile.contactRadius>0?profile.contactRadius:32)/2);
    const position=t=>{
      if(!reversal)return future(target,targetStrafe,target.age+delay+t*lead);
      const horizon=target.age+delay+t*lead,p={x:target.x+reversal.vx*horizon,y:target.y+reversal.vy*horizon},e=reversal.envelope;
      if(e){const along=(p.x-e.origin.x)*e.axis.x+(p.y-e.origin.y)*e.axis.y;
        const correction=Math.max(e.min,Math.min(e.max,along))-along;
        p.x+=e.axis.x*correction;p.y+=e.axis.y*correction;
      }
      const dx=p.x-target.x,dy=p.y-target.y,distance=Math.hypot(dx,dy);
      if(distance>reversalLeadLimit){p.x=target.x+dx*reversalLeadLimit/distance;p.y=target.y+dy*reversalLeadLimit/distance;}
      return p;
    };
    const initial=position(0),distance=Math.hypot(initial.x-ox,initial.y-oy);
    const weapon=Number.isInteger(profile.weapon)&&profile.weapon>=0?profile.weapon:self.weapon;
    const model=speedFor(weapon,profile),muzzle=profile.forward??profile.muzzle??0,side=profile.side??0;
    const contactRadius=bounded(profile.contactRadius,0,0,100);
    const motionModel=reversal?'rapid-reversal':target.curve?'circle':targetStrafe?.name??'linear';
    const unavailable={valid:false,status:'unreachable',distance,...model};
    if(!Number.isFinite(model.speed)||model.speed<=0||!Number.isFinite(muzzle)||profile.forward===undefined&&muzzle<0||!Number.isFinite(side))return unavailable;
    const limit=Math.min(3,profile.range>0?profile.range/model.speed:3);
    const exactFlight=()=>{
      if((motionModel==='linear'||reversal&&!reversal.envelope)&&(contactRadius===0||side===0)){const v=reversal??target;return offsetIntercept(initial.x-ox,initial.y-oy,v.vx*lead,v.vy*lead,model.speed,muzzle+contactRadius,side);}
      const speedBound=(reversal?Math.hypot(reversal.vx,reversal.vy):(targetStrafe?.speed??Math.hypot(target.vx,target.vy)))*lead;
      const gap=t=>{
        const p=position(t);
        return Math.hypot(p.x-ox,p.y-oy)-Math.hypot(model.speed*t+muzzle,side)-contactRadius;
      };
      const radialMinimum=side===0?model.speed:model.speed*muzzle/Math.hypot(muzzle,side);
      return nonlinearFlight(gap,model.speed,speedBound,limit,radialMinimum);
    };
    let flight,iterations=0,exactFallback=false;
    if(timing){
      // Start with stationary-target flight time, then refine the predicted
      // point. A bounded Newton step avoids unbounded fixed-point oscillation.
      let candidate=Math.max(0,(distance-muzzle-contactRadius)/model.speed);
      const gap=(t)=>{const p=position(t);return Math.hypot(p.x-ox,p.y-oy)-Math.hypot(model.speed*t+muzzle,side)-contactRadius;};
      const speedBound=(reversal?Math.hypot(reversal.vx,reversal.vy):(targetStrafe?.speed??Math.hypot(target.vx,target.vy)))*lead;
      const radialMinimum=side===0?model.speed:model.speed*muzzle/Math.hypot(muzzle,side);
      if(speedBound<(motionModel==='linear'?model.speed:radialMinimum)&&candidate<=limit){
        for(let step=1;step<=timing.aimSteps;step++){
          iterations++;
          const residual=gap(candidate),h=.0001;
          const lo=Math.max(0,candidate-h),hi=candidate+h;
          const derivative=(gap(hi)-gap(lo))/(hi-lo);
          if(!Number.isFinite(derivative)||derivative>=-1e-6)break;
          const next=candidate-residual/derivative;
          if(!Number.isFinite(next)||next<0||next>limit)break;
          candidate=next;
        }
        // A tiny residual certifies accuracy on the predicted path, not a
        // server hit. Fall back to the existing solver for ambiguous roots.
        flight=Math.abs(gap(candidate))<=.01?candidate:null;
      }else flight=null;
      if(flight===null){exactFallback=true;flight=exactFlight();}
    }else flight=exactFlight();
    if(flight===null || flight>limit)return unavailable;
    const {x,y}=position(flight),radians=Math.atan2(y-oy,x-ox)-Math.atan2(side,model.speed*flight+muzzle),angle=radians*180/Math.PI;
    // A lateral hand offset changes both the launch point and the direction.
    // Keep the legacy origin convention unless the new side profile is used.
    const launch=profile.side===undefined&&profile.forward===undefined&&contactRadius===0?{x:ox,y:oy}:{x:ox+Math.cos(radians)*muzzle-Math.sin(radians)*side,y:oy+Math.sin(radians)*muzzle+Math.cos(radians)*side};
    const contact=contactRadius>0?{x:launch.x+Math.cos(radians)*model.speed*flight,y:launch.y+Math.sin(radians)*model.speed*flight}:{x,y};
    const velocity=(m,strafe)=>({x:strafe?.vx??m.vx,y:strafe?.vy??m.vy});
    return {valid:true,status:'tracking',angle,x:contact.x,y:contact.y,targetX:x,targetY:y,contactRadius,ox:launch.x,oy:launch.y,distance,flight,motionModel,...model,
      selfVelocity:velocity(self,selfStrafe),targetVelocity:reversal?{x:reversal.vx,y:reversal.vy}:velocity(target,targetStrafe),rapidReversal:!!reversal,rapidEnvelope:reversal?.envelope??null,rapidLeadLimit:reversal?reversalLeadLimit:null,...(timing?{video:{...timing,iterations,exactFallback}}:{})};
  }
  return {track,motion,projectile,speedFor,resolve,intercept,reversalInfo:rapidReversal,sampleRtt,timingInfo,resetTiming(){rttSamples.length=0;},resetReversals(){for(const t of tracks.values())t.reversal=null;},reset(){tracks.clear();projectiles.clear();rttSamples.length=0;}};
};
  let predictionClock=0, afterSequence=0, feedEpoch=null, fallbackAt=-Infinity;
  let shooterFrameAt=-Infinity,shooterFrameEpoch=null,shooterFrameOwn=null;
  const inactivePlayers=new Set(),serverObservedIds=new Set();
  const predictor=createPrediction(settings,()=>predictionClock);
  resetReversals=()=>predictor.resetReversals();
  const makeCalibration=// Passive lateral-ray calibration. A projectile's forward travel is unknown at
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
  if(!(nominal>0)||Math.abs(speed-nominal)>Math.max(10,.02*nominal))return;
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
};
  function alignShotRay(solution,profile,angle){
    const desired=solution.angle*Math.PI/180;
    const offset=!(profile.side===undefined&&profile.forward===undefined&&solution.contactRadius===0);
    const forward=offset?(profile.forward??profile.muzzle??0):0,side=offset?(profile.side??0):0;
    const cx=solution.ox-Math.cos(desired)*forward+Math.sin(desired)*side;
    const cy=solution.oy-Math.sin(desired)*forward-Math.cos(desired)*side;
    const launch={x:cx+Math.cos(angle)*forward-Math.sin(angle)*side,y:cy+Math.sin(angle)*forward+Math.cos(angle)*side};
    const distance=solution.speed*solution.flight;
    return {launch,impact:{x:launch.x+Math.cos(angle)*distance,y:launch.y+Math.sin(angle)*distance}};
  }
  function createAimSteps(interval=50){
    let committed=null;
    return {
      resolve(input,calculate){
        const reuse=input.packetDriven&&!input.force&&committed?.key===input.key&&input.at>=committed.at&&
          (Math.hypot(input.ownX-committed.ownX,input.ownY-committed.ownY)<=.5||input.at-committed.at<interval);
        if(reuse){
          const dx=input.ownX-committed.ownX,dy=input.ownY-committed.ownY,s=committed.solution;
          // Move the held ray with the local body without rotating it between
          // commits. The same ray drives native facing and the guide.
          return {solution:{...s,x:s.x+dx,y:s.y+dy,ox:s.ox+dx,oy:s.oy+dy},at:committed.at,held:true};
        }
        const solution=calculate();
        committed=solution?.valid?{...input,solution}:null;
        return {solution,at:input.at,held:false};
      },
      reset(){committed=null;}
    };
  }
  const aimSteps=createAimSteps();
  const calibrator=makeCalibration();
  if (globalThis[bootKey] !== owner) return;
  function acceptObservation(row,meta){
    if(feedEpoch!==meta.feedEpoch){predictor.reset();calibrator.reset();inactivePlayers.clear();serverObservedIds.clear();afterSequence=0;feedEpoch=meta.feedEpoch;}
    if(row.sequence<=afterSequence)return false;
    const previousClock=predictionClock;predictionClock=row.at;
    try{
      if(row.type===0){
        if(row.active){inactivePlayers.delete(row.id);serverObservedIds.add(row.id);}else{inactivePlayers.add(row.id);serverObservedIds.delete(row.id);}
        predictor.track('p:'+row.id,row.x,row.y,row.active,{generation:row.generation,weapon:row.weapon});
      }else if(row.type===2&&row.active&&row.id===meta.ownId){
        const self=predictor.motion('p:'+meta.ownId);
        if(self){const nominal=meta.profiles?.[self.weapon]?.speed||0;predictor.projectile(row.id+':'+row.generation+':'+row.entityId,self.weapon,(row.state>>>8)*10,nominal);if(Math.hypot(self.vx,self.vy)<=8)calibrator.sample(row,self.weapon,nominal);}
      }
      afterSequence=row.sequence;
    }finally{predictionClock=previousClock;}
    return true;
  }
  const observationOwner=(row,meta)=>{if(globalThis[bootKey]!==owner)return;const accepted=acceptObservation(row,meta);if(accepted&&row.type===0&&(row.active||row.id===ownId||row.id===locked?.id))requestFreshUpdate(false);};
  globalThis.__standaloneAimOnObservation=observationOwner;
  const subscriptions = new AbortController();
  const capture = {capture: true, signal: subscriptions.signal};
  let canvas = null, pointer = null, enabled = false, disposed = false;
  let freshUpdatePending=false,forceStepPending=false;
  function requestFreshUpdate(forceStep=true){
    if(!enabled||disposed)return;forceStepPending ||= forceStep;
    if(freshUpdatePending)return;freshUpdatePending=true;
    queueMicrotask(()=>{const force=forceStepPending;freshUpdatePending=false;forceStepPending=false;if(enabled&&!disposed&&globalThis[bootKey]===owner)updateAim(performance.now(),true,force);});
  }
  let frame = null, lastAt = -Infinity, status = 'idle', error = null, spaceClaimed = false;
  let locked = null, ownId = null, lastShot = null, commanding = false;
  let overlay = null, overlayContext = null, lastGuide = null, guideBounds = null;
  let guideAt = -Infinity, guideLayout = '', guideVisible = false;
  function clearGuides(destroy = false) {
    if (destroy) { overlay?.remove(); overlay = null; overlayContext = null; guideLayout = ''; }
    else if (overlay && guideVisible) overlay.style.display = 'none';
    guideVisible = false; lastGuide = null; guideAt = -Infinity;
    if (destroy) guideBounds = null;
  }
  function drawGuides(rect, aim, launch) {
    const at=performance.now();
    const ratio=Math.min(1.5,Math.max(1,window.devicePixelRatio||1)),points=[launch.x,launch.y,aim.x,aim.y];
    const layout=`${rect.left},${rect.top},${rect.width},${rect.height},${ratio}`;
    if(guideVisible&&layout===guideLayout&&lastGuide&&points.every((v,i)=>Math.abs(v-lastGuide[i])<.25))return;
    if(!overlay){
      overlay=document.createElement('canvas');overlay.dataset.visualAimGuides='';overlay.setAttribute('aria-hidden','true');
      Object.assign(overlay.style,{position:'fixed',pointerEvents:'none',background:'transparent',zIndex:'2147483647',margin:'0',padding:'0',border:'0'});
      overlay.style.setProperty('background-color','transparent','important');overlay.style.setProperty('background-image','none','important');
      document.documentElement.appendChild(overlay);overlayContext=overlay.getContext('2d');
    }
    if(!overlayContext){clearGuides(true);return;}
    const width=Math.round(rect.width*ratio),height=Math.round(rect.height*ratio);
    if(overlay.width!==width||overlay.height!==height){overlay.width=width;overlay.height=height;guideBounds=null;}
    if(layout!==guideLayout)Object.assign(overlay.style,{left:`${rect.left}px`,top:`${rect.top}px`,width:`${rect.width}px`,height:`${rect.height}px`});
    overlay.style.display='block';const ctx=overlayContext;ctx.setTransform(ratio,0,0,ratio,0,0);
    if(guideBounds)ctx.clearRect(guideBounds.x,guideBounds.y,guideBounds.width,guideBounds.height);
    const x=Math.max(0,Math.min(launch.x,aim.x)-3),y=Math.max(0,Math.min(launch.y,aim.y)-3);
    guideBounds={x,y,width:Math.max(0,Math.min(rect.width,Math.max(launch.x,aim.x)+3)-x),height:Math.max(0,Math.min(rect.height,Math.max(launch.y,aim.y)+3)-y)};
    ctx.lineWidth=1;ctx.lineCap='butt';ctx.strokeStyle='#4ade80';ctx.setLineDash([]);
    ctx.beginPath();ctx.moveTo(launch.x,launch.y);ctx.lineTo(aim.x,aim.y);ctx.stroke();
    lastGuide=points;guideLayout=layout;guideAt=at;guideVisible=true;
  }
  function cancelFrame() { if (frame !== null) cancelAnimationFrame(frame); frame = null; }
  function clearCommand() {
    const restoring = commanding;
    commanding = false; lastShot = null; aimSteps.reset(); globalThis.__standaloneAimSetVector?.();
    if (restoring && canvas && pointer) move(pointer.x, pointer.y);
  }
  function release(reason = 'idle') {
    enabled = false; locked = null; ownId = null; status = reason;
    cancelFrame(); clearCommand(); clearGuides(true);
  }
  function dropTarget(reason = 'waiting-target') {
    locked = null; status = reason; clearCommand(); clearGuides();
  }
  function move(clientX, clientY, direction) {
    if (typeof globalThis.__standaloneAimSyncAngle === 'function') return globalThis.__standaloneAimSyncAngle(direction?.x,direction?.y);
    globalThis.__standaloneAimSetVector?.(direction?.x, direction?.y);
    canvas.dispatchEvent(new MouseEvent('mousemove', {bubbles: true, clientX, clientY, buttons: pointer?.buttons || 0, view: window}));
    return globalThis.__standaloneAimSyncAngle?.(direction?.x, direction?.y);
  }
  function editable(target) {
    return !!(target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '')) && target.getClientRects().length > 0;
  }
  document.addEventListener('pointermove', event => {
    pointer = {x: event.clientX, y: event.clientY, buttons: event.buttons};
    requestFreshUpdate();
  }, capture);
  document.addEventListener('pointerout', event => {
    if (event.relatedTarget === null) { pointer = null; if (enabled) dropTarget('outside-canvas'); }
  }, capture);
  for (const type of ['pointerdown', 'pointerup']) document.addEventListener(type, event => {
    pointer = {x: event.clientX, y: event.clientY, buttons: event.buttons};
    // A thrown weapon may release on pointerup. Both native input edges must
    // see a freshly calculated direction; no click or throw is synthesized.
    if (event.button === 0 && enabled && locked) updateAim(performance.now(),true);
  }, capture);
  function keyConflict(code){return ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyJ'].includes(code)||code===toggleKey||Object.entries(globalThis.__devastMod?.settings||{}).some(([key,value])=>key.endsWith('Key')&&value===code);}
  let reversalKeyInput=null,reversalKeyController=null,reversalKeyboard=null,capturingReversalKey=false;
  function claim(event) { event.preventDefault(); event.stopImmediatePropagation(); }
  document.addEventListener('keydown', event => {
    if(capturingReversalKey){
      if(document.activeElement!==reversalKeyInput){capturingReversalKey=false;refreshMenu();}
      else{claim(event);if(event.repeat)return;if(event.code==='Escape'){capturingReversalKey=false;refreshMenu();reversalKeyInput.blur();return;}try{configure({rapidReversalKey:['Backspace','Delete'].includes(event.code)?'NoKey':event.code});capturingReversalKey=false;reversalKeyInput.blur();}catch(failure){reversalKeyInput.value=failure.message;}return;}
    }
    if(event.code===settings.rapidReversalKey&&settings.rapidReversalKey!=='NoKey'&&!event.isComposing&&!editable(event.target)&&!document.hidden&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!keyConflict(event.code)){
      claim(event);if(!event.repeat){configure({rapidReversalEnabled:!settings.rapidReversalEnabled});requestFreshUpdate();}return;
    }
    if (event.code !== config.key || event.isComposing || editable(event.target) || event.ctrlKey && !config.key.startsWith('Control') || event.altKey && !config.key.startsWith('Alt') || event.metaKey && !config.key.startsWith('Meta')) return;
    if (event.repeat) { if (spaceClaimed) claim(event); return; }
    if (enabled) { spaceClaimed = true; claim(event); release(); return; }
    if (document.hidden || document.pointerLockElement) return;
    let session; try { const state=globalThis.__standaloneAimSession?.();session=state?(state.active?state:null):globalThis.__standaloneAimRead?.(); } catch { return; }
    if (!session || !Number.isInteger(session.ownId) || session.ownId <= 0) return;
    // Use the native game canvas even when the physical cursor is over HUD.
    const under = document.getElementById('can');
    if (!(under instanceof HTMLCanvasElement) || !under.width || !under.height) return;
    spaceClaimed = true; claim(event);
    canvas = under; enabled = true; locked = null; ownId = session.ownId;
    lastAt = -Infinity; error = null; status = 'waiting-target';
    frame = requestAnimationFrame(tick);
  }, capture);
  document.addEventListener('keyup', event => { if (event.code === config.key && spaceClaimed) { claim(event); spaceClaimed = false; } }, capture);
  window.addEventListener('blur', () => { spaceClaimed = false; release(); }, {signal: subscriptions.signal});
  document.addEventListener('visibilitychange', () => { if (document.hidden) { spaceClaimed = false; release(); } }, capture);
  document.addEventListener('focusin', event => { if (editable(event.target)) release(); }, capture);
  function tick(at) {
    frame = null; if (disposed || !enabled) return;
    frame = requestAnimationFrame(tick);
    if (at - lastAt >= config.interval) updateAim(at);
  }
  function updateAim(at,fresh=false,forceStep=false) {
    if (at < lastAt || !fresh&&at===lastAt) return; lastAt = at;
    if (document.hidden || document.pointerLockElement || !canvas?.isConnected || editable(document.activeElement)) { release(); return; }
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) { release('outside-canvas'); return; }
    try {
      let native = globalThis.__standaloneAimRead?.(afterSequence);
      // A new feed may restart sequence numbering. Read its history from zero
      // before advancing the cursor, rather than losing the first motion leg.
      if(native&&Array.isArray(native.observations)&&feedEpoch!==native.feedEpoch&&afterSequence>0)
        native=globalThis.__standaloneAimRead?.(0)??native;
      const fields = ['ownX', 'ownY', 'cameraX', 'cameraY', 'scale', 'viewWidth', 'viewHeight', 'inputOriginX', 'inputOriginY', 'inputRatioX', 'inputRatioY'];
      if(!native||native.ownId!==ownId){
        const session=globalThis.__standaloneAimSession?.();
        if(session?.active&&session.ownId===ownId){status='waiting-frame';clearCommand();clearGuides();return;}
        release('session-ended');return;
      }
      if (!fields.every(key => Number.isFinite(native[key])) || native.scale <= 0 || native.viewWidth <= 0 || native.viewHeight <= 0 || native.inputRatioX <= 0 || native.inputRatioY <= 0 || !Array.isArray(native.players)) { dropTarget('native-data-unavailable'); return; }
      if(native.observerError)throw Error(native.observerError);
      const solveAt=Math.max(at,performance.now());
      const serverFeed=Array.isArray(native.observations);
      if(serverFeed){
        if(feedEpoch!==native.feedEpoch){predictor.reset();calibrator.reset();inactivePlayers.clear();serverObservedIds.clear();afterSequence=0;feedEpoch=native.feedEpoch;}
        for(const row of native.observations)acceptObservation(row,native);
        afterSequence=Math.max(afterSequence,native.packetSequence);
      }else{
        const observedAt=Number.isFinite(native.at)?Math.min(solveAt,native.at):solveAt;
        if(observedAt>fallbackAt){
          predictionClock=observedAt;fallbackAt=observedAt;
          predictor.track('p:'+ownId,native.ownX,native.ownY,true,{weapon:native.weapon});
          for(const p of native.players){predictor.track('p:'+p.id,p.x,p.y,true,{generation:p.generation});}
        }
      }
      predictionClock=solveAt;
      const selfServer=native.serverPlayers?.find(p=>p.id===ownId);
      // The local actor keeps updating between network observations. Track it
      // independently so an old moving packet cannot keep moving the launch
      // point after the local player has stopped or changed direction.
      const shooterKey='shooter:'+ownId,frameAt=Number.isFinite(native.at)?Math.min(solveAt,native.at):NaN;
      if(Number.isFinite(frameAt)&&solveAt-frameAt<=100&&
         (shooterFrameEpoch!==feedEpoch||shooterFrameOwn!==ownId||frameAt>shooterFrameAt)){
        predictionClock=frameAt;
        predictor.track(shooterKey,native.ownX,native.ownY,true,{generation:selfServer?.generation??0,weapon:native.weapon});
        predictionClock=solveAt;shooterFrameAt=frameAt;shooterFrameEpoch=feedEpoch;shooterFrameOwn=ownId;
      }
      const renderedSelf=Number.isFinite(frameAt)&&solveAt-frameAt<=100?predictor.motion(shooterKey):null;
      const shooterPredictionKey=renderedSelf?shooterKey:'p:'+ownId;
      calibrator.observeSelf({id:ownId,generation:selfServer?.generation??0,weapon:native.weapon,x:native.ownX,y:native.ownY,at:solveAt});
      function retain(id,actor){
        if(inactivePlayers.has(id))return null;
        let motion=predictor.motion('p:'+id);
        // A reused player id must not carry the previous incarnation velocity.
        if(actor&&actor.generation!==undefined&&motion&&motion.generation!==actor.generation){
          predictor.track('p:'+id,actor.x,actor.y,true,{generation:actor.generation,weapon:id===ownId?native.weapon:undefined});
          motion=predictor.motion('p:'+id);
        }
        if(!motion&&serverFeed&&solveAt-native.lastReceiveAt<=750){
          const last=native.serverPlayers?.find(p=>p.id===id);
          if(last&&(id===ownId||!actor||last.generation===actor.generation))predictor.track('p:'+id,last.x,last.y,true,{generation:last.generation,weapon:last.weapon});
          else if(!last&&actor)predictor.track('p:'+id,actor.x,actor.y,true,{generation:actor.generation,weapon:id===ownId?native.weapon:undefined});
          motion=predictor.motion('p:'+id);
        }
        return motion;
      }
      const scaleX = native.scale * rect.width / native.viewWidth, scaleY = native.scale * rect.height / native.viewHeight;
      const project = p => ({x: (p.x + native.cameraX) * scaleX, y: (p.y + native.cameraY) * scaleY});
      const activeProfile=native.profiles?.[native.weapon]||{range:native.range};
      const selectionRange=Math.min(settings.maxDistance>0?settings.maxDistance:Infinity,activeProfile.range>0?activeProfile.range:Infinity);
      const players = native.players.filter(p => p.clanAlly !== true && Number.isInteger(p.id) && p.id > 0 && p.id !== ownId &&
        Math.hypot(p.x-native.ownX,p.y-native.ownY)<=selectionRange && Number.isInteger(p.entityId) && Number.isInteger(p.generation) && Number.isFinite(p.x) && Number.isFinite(p.y));
      let target = null, nearest = Infinity;
      if (pointer) {
        const x=pointer.x-rect.left,y=pointer.y-rect.top;
        if(x>=0&&y>=0&&x<rect.width&&y<rect.height) for(const player of players) {
          if(inactivePlayers.has(player.id))continue;
          const screen=project(player);
          if(screen.x<0||screen.y<0||screen.x>=rect.width||screen.y>=rect.height)continue;
          const distance=(screen.x-x)**2+(screen.y-y)**2;
          const held=locked&&player.id===locked.id&&player.entityId===locked.entityId&&player.generation===locked.generation;
          if(distance<nearest||(distance===nearest&&held)){target=player;nearest=distance;}
        }
      }
      if (!target) { dropTarget('waiting-target'); return; }
      locked={id:target.id,entityId:target.entityId,generation:target.generation};
      const origin = project({x:native.ownX,y:native.ownY});
      const selfMotion=renderedSelf??retain(ownId,{x:native.ownX,y:native.ownY}),targetMotion=retain(target.id,target);
      const weapon=Number.isInteger(native.weapon)&&native.weapon>=0?native.weapon:selfMotion?.weapon;
      const baseProfile=native.profiles?.[weapon]||{speed:native.speed,range:native.range};
      // The pinned native projectile descriptor has radius 4. The client
      // visual contact check uses playerRadius - 4; reserve a further bullet
      // radius of interior clearance rather than aiming at the grazing edge.
      const projectileRadius=4,bodyRadius=Number.isFinite(native.playerRadius)?native.playerRadius:0;
      const contactRadius=Math.max(0,bodyRadius-2*projectileRadius);
      const geometry=calibrator.geometry(weapon,solveAt),profile={...baseProfile,weapon,contactRadius,...(geometry?{forward:geometry.forward,side:geometry.side}:{})};
      const projectile=Number.isFinite(profile.speed)&&profile.speed>0&&Number.isFinite(profile.range)&&profile.range>0;
      // Authoritative observations commit a full new angle immediately.
      // Do not turn the character a little farther on every extrapolated RAF.
      // Local movement receives a new discrete correction at most every 50 ms.
      const stepKey=JSON.stringify([feedEpoch,ownId,selfServer?.generation,selfServer?.at,target.id,target.entityId,target.generation,
        targetMotion?.observationAt,!!predictor.reversalInfo('p:'+target.id),weapon,profile.speed,profile.range,profile.forward,profile.side,contactRadius,tuningRevision]);
      const step=projectile?aimSteps.resolve({key:stepKey,at:solveAt,ownX:native.ownX,ownY:native.ownY,packetDriven:serverFeed,force:forceStep},
        ()=>predictor.resolve(shooterPredictionKey,'p:'+target.id,profile)):null;
      const solution=step?.solution??null;
      if(projectile&&!solution?.valid){
        status=solution?.status||'stale-position';clearCommand();clearGuides();return;
      }
      let impactWorld=solution?{x:solution.x,y:solution.y}:{x:target.x,y:target.y};
      let launchWorld=solution?{x:solution.ox,y:solution.oy}:{x:native.ownX,y:native.ownY};
      if (![impactWorld.x, impactWorld.y, launchWorld.x, launchWorld.y].every(Number.isFinite)) { dropTarget('invalid-solution'); return; }
      let input = {x: (native.inputOriginX + impactWorld.x - launchWorld.x) * native.scale / native.inputRatioX,
        y: (native.inputOriginY + impactWorld.y - launchWorld.y) * native.scale / native.inputRatioY};
      const nativeAngle = move(rect.left + input.x, rect.top + input.y,
        {x: impactWorld.x - launchWorld.x, y: impactWorld.y - launchWorld.y});
      // The native wire angle is whole-degree and can still be the preceding
      // step while its bounded publisher waits. Draw that actual commanded ray.
      if(solution&&Number.isFinite(nativeAngle)){
        const applied=alignShotRay(solution,profile,nativeAngle);launchWorld=applied.launch;impactWorld=applied.impact;
        input={x:(native.inputOriginX+impactWorld.x-launchWorld.x)*native.scale/native.inputRatioX,
          y:(native.inputOriginY+impactWorld.y-launchWorld.y)*native.scale/native.inputRatioY};
      }
      const impact=project(impactWorld),launch=project(launchWorld);
      commanding = true; status = solution ? 'tracking' : 'tracking-direct';
      lastShot = {target: {...locked}, mode: solution ? 'projectile' : 'direct', origin, launch, impact, input,
        launchWorld, impactWorld, nativeAngle, flightSeconds:solution?solution.flight:null,
        weapon,speed:solution?solution.speed:null,at,geometry,steering:step?{mode:'stepped',committedAt:step.at,held:step.held,requestedAngle:solution.angle*Math.PI/180,appliedAngle:nativeAngle,wireAligned:true}:null,
        collision:solution?{source:'client-estimate',projectileRadius,bodyRadius,contactRadius:solution.contactRadius,targetCenterWorld:{x:solution.targetX,y:solution.targetY},contactWorld:impactWorld}:null,
        prediction:{bulletSpeedCoefficient:settings.bulletSpeedCoefficient,distanceCoefficient:settings.distanceCoefficient,shooterSource:renderedSelf?'native-local-frames':'native-packets',selfVx:solution?.selfVelocity?.x??0,selfVy:solution?.selfVelocity?.y??0,model:solution?.motionModel||'direct',rapidReversal:!!solution?.rapidReversal,rapidEnvelope:solution?.rapidEnvelope??null,rapidLeadLimit:solution?.rapidLeadLimit??null,vx:solution?.targetVelocity?.x??0,vy:solution?.targetVelocity?.y??0,
          delaySeconds:settings.VideoAimEnabled?(solution?.video?.totalDelayMs??0)/1000:settings.predictionLatencyMs/1000,
          snapshotAgeSeconds:targetMotion?.age??0,source:serverFeed&&serverObservedIds.has(ownId)&&serverObservedIds.has(target.id)?'native-packets':'render-fallback',speedSource:solution?.source}};
      drawGuides(rect,impact,launch);
    } catch (failure) { error = String(failure); release('aim-failed'); }
  }
  let menuRoot=null,menuFolder=null,menuControls=[];
  function attachMenu(root){
    if(!root||disposed)return false;if(menuFolder&&menuRoot===root)return true;
    menuRoot=root;menuFolder=root.addFolder('AimBot');const ui={...settings,reset(){api.resetSettings();for(const c of menuControls){ui[c.property]=settings[c.property];c.updateDisplay();}}};
    function add(key,label,range,help){const c=(range?menuFolder.add(ui,key,...range):menuFolder.add(ui,key)).name(label);c.domElement.title=help;menuControls.push(c);if(key==='bulletSpeedCoefficient'||key==='distanceCoefficient'){const label=c.domElement.closest('.cr')?.querySelector('.property-name');if(label)label.style.fontSize='10px';}c.onChange(value=>{try{configure({[key]:value});requestFreshUpdate();}catch{ui[key]=settings[key];c.updateDisplay();}});return c;}
    add('maxDistance','Дистанция (0 = авто)',[0,5000,10],'Максимальная дальность захвата в игровых единицах. 0 — дальность текущего оружия.');
    add('distanceCoefficient','DistanceCoefficient',[0,2,.01],'Масштаб движения цели за время полёта: 1 — обычный расчёт, 0.5 — половина, 0 — без упреждения за полёт. Дальность захвата и твою скорость не меняет.');
    add('bulletSpeedCoefficient','BulletSpeedCoefficient',[.25,3,.01],'Расчётная скорость = скорость оружия × коэффициент. 1 — штатная; выше 1 — меньше упреждение, ниже 1 — больше. Скорость реальных пуль не меняется.');
    add('predictionAutoSpeed','Автоскорость пули',null,'Брать скорость из текущего оружия и подтверждённых наблюдений снарядов.');
    add('manualBulletSpeed','Ручная скорость',[100,20000,10],'Используется, когда автоскорость выключена. Игровые единицы в секунду.');
    add('predictionLatencyMs','Задержка, мс',[0,300,1],'Добавочная компенсация задержки. 0 — без ручной поправки.');
    const reversalFolder=menuFolder.addFolder('Анти-развороты W/S');
    const toggle=reversalFolder.add(ui,'rapidReversalEnabled').name('Включить');toggle.domElement.title='Определяет короткие движения туда-сюда по координатам. Сразу меняет направление прогноза и ограничивает его недавними точками разворота. При остановке или ровном движении возвращает обычный расчёт; твои коэффициенты сохраняются.';menuControls.push(toggle);toggle.onChange(value=>{configure({rapidReversalEnabled:value});requestFreshUpdate();});
    const activity={get mode(){return !settings.rapidReversalEnabled?'Выключено':!enabled||!locked?'Ожидание цели':lastShot?.prediction.rapidReversal?'Активен: W/S':'Обычный прогноз';}};
    const stateControl=reversalFolder.add(activity,'mode').name('Сейчас').listen();const stateInput=stateControl.domElement.querySelector('input');if(stateInput)stateInput.readOnly=true;
    reversalKeyboard=root.__folders?.Keyboard;
    if(reversalKeyboard){reversalKeyController=reversalKeyboard.add(ui,'rapidReversalKey').name('Анти-развороты');reversalKeyController.onChange(value=>{try{configure({rapidReversalKey:value});}catch{ui.rapidReversalKey=settings.rapidReversalKey;reversalKeyController.updateDisplay();}});menuControls.push(reversalKeyController);reversalKeyInput=reversalKeyController.domElement.querySelector('input');if(reversalKeyInput){reversalKeyInput.readOnly=true;reversalKeyInput.title='Нажмите и выберите свободную клавишу. Delete — убрать, Escape — отменить.';reversalKeyInput.addEventListener('click',()=>{capturingReversalKey=true;reversalKeyInput.value='Нажмите клавишу';reversalKeyInput.focus();},{signal:subscriptions.signal});reversalKeyInput.addEventListener('blur',()=>{capturingReversalKey=false;refreshMenu();},{signal:subscriptions.signal});}}
    menuFolder.add(ui,'reset').name('Сбросить настройки');refreshMenu=()=>{for(const c of menuControls){ui[c.property]=settings[c.property];c.updateDisplay();}};return true;
  }
  const api = {
    version:"0.9.8",
    get settings(){return Object.freeze({...settings});},
    configure,attachMenu,
    resetSettings(){return configure(Object.fromEntries(["rapidReversalEnabled","predictionAutoSpeed",...Object.keys(limits)].map(k=>[k,defaults[k]])));},
    get key() { return toggleKey; },
    setKey(value) {
      if(disposed)return false;
      if(typeof value!=='string'||value!=='NoKey'&&!/^(Key[A-Z]|Digit[0-9]|F(?:[1-9]|1[0-2])|Space|Escape|Tab|Backquote|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Comma|Period|Slash|Arrow(?:Up|Down|Left|Right)|(?:Shift|Control|Alt|Meta)(?:Left|Right)|Enter|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Numpad\w+)$/.test(value))throw new TypeError('Invalid aim key code');
      if(value!=='NoKey'&&value===settings.rapidReversalKey)configure({rapidReversalKey:'NoKey'});
      toggleKey=value;spaceClaimed=false;if(value==='NoKey')release('unbound');return value;
    },
    get enabled() { return enabled; }, get status() { return status; }, get error() { return error; },
    get target() { return locked ? {...locked} : null; },
    get shot() { return lastShot ? structuredClone(lastShot) : null; },
    dispose() {
      if (disposed) return; release('disposed'); disposed = true; subscriptions.abort();
      if(reversalKeyController&&reversalKeyboard?.remove)reversalKeyboard.remove(reversalKeyController);reversalKeyController=null;capturingReversalKey=false;
      if(menuFolder&&menuRoot?.removeFolder)menuRoot.removeFolder(menuFolder);menuFolder=null;menuControls=[];
      if (globalThis.__standaloneVisualAim === api) delete globalThis.__standaloneVisualAim;
      if (globalThis[bootKey] === owner) delete globalThis[bootKey];
      if (globalThis.__standaloneAimOnObservation===observationOwner)delete globalThis.__standaloneAimOnObservation;
    }
  };
  globalThis.__standaloneVisualAim = api;
})().catch(error => console.error('[Standalone Visual Aim]', error));

import {G,clamp,rad} from './physics.js';

// 1D translation on a horizontal surface; right is positive.
// Both coefficients are nonnegative and the kinetic coefficient cannot exceed
// the static coefficient. A smooth surface has both effective coefficients 0.
export function horizontalMotion(m,F,{surface='smooth',muS=0,muK=0,motion='rest',g=G,normal=m*g}={}){
 const rough=surface==='rough',s=rough?Math.max(0,muS):0,k=rough?clamp(muK,0,s):0;
 const N=normal,limit=s*N;
 const moving=motion==='right'||motion==='left';
 const starts=!moving&&Math.abs(F)>limit+1e-10;
 const direction=moving?(motion==='right'?1:-1):starts?Math.sign(F):0;
 const resistance=direction===0?-F:-direction*k*N;
 const net=direction===0?0:F+resistance;
 const type=!rough?'なし':direction===0?'静止摩擦':'動摩擦';
 const state=direction===0?'静止':starts?(direction>0?'右へ動き出す':'左へ動き出す'):(direction>0?'右へ滑走中':'左へ滑走中');
 return {N,limit,rough,muS:s,muK:k,resistance,net,a:net/m,direction,starts,state,type};
}

// A stationary incline descends to the right. Forces along it are signed
// positive downhill (rightwards at zero degrees); the applied force is parallel.
function inclineForces(m,theta,F,g){
 const weight=m*g,parallel=weight*Math.sin(rad(theta)),normal=weight*Math.cos(rad(theta));
 return {weight,parallel,normal,F,drive:parallel+F};
}
export function inclineMotion(m,theta,F,settings={}){
 const g=settings.g??G,forces=inclineForces(m,theta,F,g);
 return {...horizontalMotion(m,forces.drive,{...settings,g,normal:forces.normal}),...forces};
}

// For two adjacent blocks pushed from the left: same surface coefficients,
// same acceleration, no rotation. Static contact force is not generally unique.
// For the illustrative static diagram distribute the static friction by mass.
export function coupledMotion(M,m,F,settings={}){
 const total=M+m,z=horizontalMotion(total,F,settings);
 const frictionA=z.resistance*M/total,frictionB=z.resistance*m/total;
 const f=F*m/total; // exact for common kinetic coefficient; illustrative at rest
 const staticExample=z.rough&&z.direction===0&&F>0;
 return {...z,frictionA,frictionB,f,netA:M*z.a,netB:m*z.a,staticExample,
  limitA:z.limit*M/total,limitB:z.limit*m/total};
}

// Exact piecewise constant-acceleration trajectory with Coulomb friction.
// Once kinetic friction stops the object, test static friction again; the
// same constant external force can either hold it at rest or reverse it.
export const MOTION_DURATION=3;
export function horizontalAt(m,F,p,t=p.t??0){
 const time=clamp(t,0,MOTION_DURATION),v0=p.motion==='right'?Math.abs(p.v0??3):p.motion==='left'?-Math.abs(p.v0??3):0;
 const initial=horizontalMotion(m,F,{...p,motion:v0>0?'right':v0<0?'left':'rest'});
 const stopTime=v0*initial.a<0?-v0/initial.a:Infinity;
 const atRest=(dt,x0)=>{
  const start=horizontalMotion(m,F,{...p,motion:'rest'}),velocity=start.a*dt;
  const z=dt>0&&start.direction!==0?horizontalMotion(m,F,{...p,motion:start.direction>0?'right':'left'}):start;
  return {...z,x:x0+.5*start.a*dt*dt,velocity};
 };
 let z;
 if(v0===0)z=atRest(time,0);
 else if(time<stopTime)z={...initial,x:v0*time+.5*initial.a*time*time,velocity:v0+initial.a*time};
 else{
  const stopX=v0*stopTime+.5*initial.a*stopTime*stopTime;
  z=atRest(time-stopTime,stopX);
 }
 return {...z,time,v0,stopTime};
}

// Identical piecewise trajectory along the slope, with its true normal force
// and a constant gravitational component included in the signed driving force.
export function inclineAt(m,theta,F,p,t=p.t??0){
 const g=p.g??G,forces=inclineForces(m,theta,F,g);
 return {...horizontalAt(m,forces.drive,{...p,g,normal:forces.normal},t),...forces};
}

export function coupledAt(M,m,F,p,t=p.t??0){
 const total=M+m,z=horizontalAt(total,F,p,t);
 return {...z,frictionA:z.resistance*M/total,frictionB:z.resistance*m/total,
  f:F*m/total,netA:M*z.a,netB:m*z.a,staticExample:z.rough&&z.direction===0&&F>0,
  limitA:z.limit*M/total,limitB:z.limit*m/total};
}

// Keep the spatial scale constant throughout playback, fitting the endpoints
// and any turning point to the canvas. The blocks are schematic, not to scale.
export function motionBounds(sample){
 const first=sample(0),last=sample(MOTION_DURATION);
 let lo=Math.min(first.x,last.x,0),hi=Math.max(first.x,last.x,0);
 if(first.stopTime<=MOTION_DURATION){
  const atStop=sample(first.stopTime);
  lo=Math.min(lo,atStop.x);hi=Math.max(hi,atStop.x);
 }
 // Quantize the visible span so nearby parameter changes can be compared
 // on the same scale, instead of stretching every motion to the whole track.
 const span=hi-lo,range=[3,5,10,20,50,100,200,500,1000].find(r=>r>=span)||Math.ceil(span/1000)*1000;
 if(span<1e-10)return {lo:-range/2,hi:range/2};
 if(lo===0)return {lo:0,hi:range};
 if(hi===0)return {lo:-range,hi:0};
 const pad=(range-span)/2;
 return {lo:lo-pad,hi:hi+pad};
}

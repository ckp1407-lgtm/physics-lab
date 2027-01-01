import {clamp,energyK} from './physics.js';

export const observationTime=5;
export const referenceCart=Object.freeze({m:2,v:2,K:4});
export function compareKinetic(p){
 const t=clamp(p.t,0,observationTime),K=energyK(p.m,p.v);
 return {t,K,ratio:K/referenceCart.K,xA:referenceCart.v*t,xB:p.v*t,
  distanceMax:Math.max(referenceCart.v,p.v)*observationTime};
}
// A constant force parallel or antiparallel to motion on a smooth, horizontal
// surface. In the brake demonstration the force is removed at rest; no reversal.
export function workMotion(p){
 const braking=p.direction==='opposite'&&p.F>0;
 const stopTime=braking?p.m*p.v0/p.F:Infinity;
 const duration=Math.min(observationTime,stopTime);
 const t=clamp(p.t,0,duration),F=duration===0?0:(p.direction==='opposite'?-p.F:p.F);
 const a=F/p.m,K0=energyK(p.m,p.v0);
 const stopped=braking&&t>=stopTime;
 const v=stopped?0:Math.max(0,p.v0+a*t);
 const x=Math.max(0,(p.v0+v)*t/2);
 const K=energyK(p.m,v),W=F*x;
 const endV=Math.max(0,p.v0+a*duration);
 const endX=Math.max(0,(p.v0+endV)*duration/2);
 return {t,F,a,K0,v,x,K,W,deltaK:K-K0,duration,stopped,braking,endX,endV,
  endK:energyK(p.m,endV),endW:F*endX};
}

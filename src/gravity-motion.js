import {G,clamp,energyK} from './physics.js';

// A point mass moves vertically under gravity. The reference plane is only
// the zero of potential energy, not a physical barrier. Stop at ground contact.
export function gravityMotion(p){
 const {m,h,ref}=p,v0=p.direction==='down'?-p.v0:p.v0;
 const groundSpeed=Math.sqrt(v0*v0+2*G*h),groundK=energyK(m,groundSpeed);
 const duration=Math.max(0,(v0+groundSpeed)/G);
 const peak=h+Math.max(0,v0)**2/(2*G),D=v0*v0+2*G*(h-ref);
 let arrival=null;
 if(h===ref)arrival=0;
 else if(h>ref)arrival=v0<0?2*(h-ref)/(Math.sqrt(D)-v0):(v0+Math.sqrt(D))/G;
 else if(v0>0&&D>=-1e-9)arrival=2*(ref-h)/(v0+Math.sqrt(Math.max(0,D)));
 if(arrival!==null&&arrival>duration+1e-9)arrival=null;
 const reachable=arrival!==null;
 const targetV=reachable?(Math.abs(v0-G*arrival)<1e-9?0:v0-G*arrival):null;
 const U0=m*G*(h-ref),K0=energyK(m,v0);
 // E = U + K = U0 + K0. Use the conserved value to avoid round-off flicker.
 const E=U0+K0;
 const t=clamp(p.t,0,duration),ended=t>=duration-1e-9;
 const z=ended?0:Math.max(0,h+v0*t-.5*G*t*t),v=ended?-groundSpeed:v0-G*t;
 const U=m*G*(z-ref),K=ended?groundK:energyK(m,v);
 const energyMax=Math.max(1,Math.abs(U0),Math.abs(m*G*(peak-ref)),m*G*ref,K0,groundK,Math.abs(E));
 const maxHeight=Math.max(1,h,ref,peak),step=[1,2,2.5,5,10,20].find(s=>maxHeight/s<=5)||20;
 return {t,v0,duration,ended,peak,arrival,reachable,targetV,targetK:reachable?energyK(m,targetV):null,
  U0,K0,z,v,U,K,E,groundSpeed,groundK,energyMax,step,axisMax:Math.ceil(maxHeight/step)*step};
}

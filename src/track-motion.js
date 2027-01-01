import {G,clamp,energyK,energyU} from './physics.js';

// For a point mass constrained to a fixed smooth parabola,
// x = L (1-cos θ)/2, h = H cos² θ.  Energy conservation gives
// dt/dθ = sqrt((L/2)² + (2H cos θ)²)/sqrt(2gH).
// The substitution removes the turning-point singularity of dt/dx.
const steps=1024;
let cached;
function crossing(H,L){
 if(cached?.H===H&&cached?.L===L)return cached;
 const dt=a=>Math.hypot(L/2,2*H*Math.cos(a))/Math.sqrt(2*G*H);
 const times=[0],da=Math.PI/steps;
 let prev=dt(0);
 for(let i=1;i<=steps;i++){
  const next=dt(i*da);times.push(times[i-1]+(prev+next)*da/2);prev=next;
 }
 return cached={H,L,times,half:times[steps],da};
}
export function trackMotion(p){
 const {times,half,da}=crossing(p.H,p.L),duration=2*half,t=clamp(p.t,0,duration);
 const forward=t<=half,travel=forward?t:duration-t;
 let lo=0,hi=steps;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(times[mid]<=travel)lo=mid;else hi=mid;}
 const theta=(lo+(travel-times[lo])/(times[hi]-times[lo]))*da;
 const pos=(1-Math.cos(theta))/2,h=p.H*Math.cos(theta)**2;
 const E=energyU(p.m,G,p.H),U=energyU(p.m,G,h),K=Math.max(0,E-U),v=Math.sqrt(2*K/p.m);
 const state=v<1e-7?(t===0?'出発点':t===duration?'出発点に戻る':'折り返し点'):Math.abs(pos-.5)<1e-8?'最下点':((pos<.5)===forward?'下降中':'上昇中');
 return {t,half,duration,pos,h,x:p.L*pos,E,U,K,v,forward,state,vmax:Math.sqrt(2*G*p.H)};
}
export function roughMotion(p){
 const a=p.mu*G,duration=p.v/a,t=clamp(p.t,0,duration);
 const stopped=t>=duration,v=stopped?0:p.v-a*t,stopDistance=p.v*p.v/(2*a);
 const distance=stopped?stopDistance:p.v*t-a*t*t/2;
 const K0=energyK(p.m,p.v),K=energyK(p.m,v),loss=K0-K;
 return {t,duration,v,distance,stopDistance,K0,K,loss,W:-loss,f:p.mu*p.m*G,state:stopped?'停止':'減速中'};
}
export const motion28=p=>p.mode==='track'?trackMotion(p):roughMotion(p);

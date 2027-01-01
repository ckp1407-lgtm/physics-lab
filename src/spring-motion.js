import {G,clamp,energyK,springU} from './physics.js';

// Ideal, attached, massless spring capable of extension and compression.
// x is measured downward from the natural length; Ug=0 at x=0.
export const naturalLength=1;
export function verticalSpringMotion(p){
 const w=Math.sqrt(p.k/p.m),eq=p.m*G/p.k,v0=p.direction==='up'?-p.v0:p.v0;
 const A=Math.hypot(p.x0-eq,v0/w),still=A<1e-9,period=2*Math.PI/w,duration=still?0:3*period;
 const t=clamp(p.t,0,duration),xmin=eq-A,xmax=eq+A,vmax=A*w;
 const c=Math.cos(w*t),s=Math.sin(w*t),x=eq+(p.x0-eq)*c+v0/w*s,v=-(p.x0-eq)*w*s+v0*c;
 const Fg=p.m*G,Fs=-p.k*x,Fnet=Fg+Fs,a=Fnet/p.m;
 const Ug=-p.m*G*x,Us=springU(p.k,x),K=energyK(p.m,v);
 // Use the equivalent initial total to avoid rounding flicker in the readout.
 const E=-p.m*G*p.x0+springU(p.k,p.x0)+energyK(p.m,v0);
 const scale=Math.max(.1,Math.abs(Fg*xmin),Math.abs(Fg*xmax),springU(p.k,Math.max(Math.abs(xmin),Math.abs(xmax))),energyK(p.m,vmax),Math.abs(E));
 const forceMax=Math.max(Fg,p.k*Math.abs(xmin),p.k*Math.abs(xmax),1);
 return {t,w,eq,A,still,period,duration,xmin,xmax,vmax,x,v,Fg,Fs,Fnet,a,Ug,Us,K,E,scale,forceMax,length:naturalLength+x};
}

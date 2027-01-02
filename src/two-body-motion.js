// Unilateral contact on a horizontal surface. Positive x points right.
// Mode 3 is deliberately limited to the first stop: only kinetic friction is specified.
const G=9.8,EPS=1e-9,T=3;
const clean=x=>Math.abs(x)<EPS?0:x;
export const twoBodyDefaults={
 2:{mA:3,mB:5,F:24,side:'A',t:0},
 3:{mA:2,mB:3,F:20,frictionMode:'direct',frA:2,frB:3,muA:.2,muB:.4,v0:3,t:0},
 4:{mA:3,mB:2,FL:26,FR:6,t:0},
 5:{mA:2,mB:3,F:15,body:'B',direction:'right',t:0}
};
export function twoBodyForces(mode,p){
 const {mA,mB}=p;let FA=0,FB=0,rA=0,rB=0,v0=0;
 if(mode===2){if(p.side==='A')FA=p.F;else FB=-p.F;}
 if(mode===3){FA=p.F;v0=p.v0;rA=-(p.frictionMode==='direct'?p.frA:p.muA*mA*G);rB=-(p.frictionMode==='direct'?p.frB:p.muB*mB*G);}
 if(mode===4){FA=p.FL;FB=-p.FR;}
 if(mode===5){const F=p.F*(p.direction==='left'?-1:1);if(p.body==='A')FA=F;else FB=F;}
 const freeA=(FA+rA)/mA,freeB=(FB+rB)/mB,trialA=clean((FA+FB+rA+rB)/(mA+mB));
 const trialContact=clean(mA*(freeA-trialA));
 const f=Math.max(0,trialContact),separates=trialContact<-EPS;
 const netA=clean(FA+rA-f),netB=clean(FB+rB+f);
 const aA=separates?clean(freeA):trialA,aB=separates?clean(freeB):trialA;
 const stopA=mode===3&&aA<-EPS?-v0/aA:Infinity;
 const stopB=mode===3&&aB<-EPS?-v0/aB:Infinity;
 const stopTime=Math.min(stopA,stopB),end=Math.min(T,stopTime);
 return {FA,FB,rA,rB,v0,trialA,trialContact,f,separates,netA,netB,aA,aB,stopTime,end};
}
export function twoBodyState(mode,p){
 const z=twoBodyForces(mode,p),t=Math.max(0,Math.min(z.end,p.t??0));
 const vA=clean(z.v0+z.aA*t),vB=clean(z.v0+z.aB*t);
 const xA=clean((z.v0+.5*z.aA*t)*t),xB=clean((z.v0+.5*z.aB*t)*t);
 const gap=Math.max(0,clean(xB-xA)),stopped=mode===3&&z.stopTime<=T&&t>=z.end-EPS;
 const state=stopped?'滑走終了（停止直前）':z.separates?(t===0?'離れる条件':'離れて運動'):(Math.abs(z.aA)<EPS&&Math.abs(vA)<EPS?'静止':Math.abs(z.aA)<EPS?'等速運動':'接したまま運動');
 return {...z,t,vA,vB,xA,xB,gap,stopped,state};
}
// Motion scale is fixed for each set of parameters, not each frame.
export function twoBodyExtent(mode,p){
 const z=twoBodyForces(mode,p),e=twoBodyState(mode,{...p,t:z.end});
 return {min:Math.min(0,e.xA,e.xB),max:Math.max(0,e.xA,e.xB)};
}

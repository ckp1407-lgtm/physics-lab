// Ideal rigid bodies, g = 9.8 m/s², motion constrained to the plane.
const G=9.8,EPS=1e-9;
const clean=x=>Math.abs(x)<EPS?0:x;
const sin=x=>Math.sin(x*Math.PI/180),cos=x=>Math.cos(x*Math.PI/180);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const inclineDefaults={
 2:{mA:4,mB:8,mC:4,thetaA:45,thetaB:45,thetaC:60,t:0},
 3:{m:4,mu:.25,F:20,v0:3,removeAt:1.5,t:0},
 4:{m:2,theta:30,frictionMode:'direct',f:4,mu:.2,v0:3,t:0},
 5:{m:2,theta:30,v0:9.8,F:0,t:0}
};
export function inclineCompare(p){
 const t=clamp(p.t??0,0,3);
 return ['A','B','C'].map(name=>{
  const m=p['m'+name],theta=p['theta'+name],a=G*sin(theta),parallel=m*a,N=m*G*cos(theta);
  return {name,m,theta,a,parallel,N,v:clean(a*t),x:clean(.5*a*t*t)};
 });
}
export function horizontalRemoval(p){
 const t=clamp(p.t??0,0,5),r=clamp(p.removeAt,0,5),N=p.m*G,f=p.mu*N,a1=clean((p.F-f)/p.m),a2=clean(-f/p.m);
 const stop1=a1<0?-p.v0/a1:Infinity;
 const q=Math.min(r,stop1),vr=clean(Math.max(0,p.v0+a1*q)),xr=(p.v0+.5*a1*q)*q;
 const stop2=stop1<=r?stop1:a2<0?r-vr/a2:Infinity;
 let x,v;
 if(t<r){const dt=Math.min(t,stop1);x=(p.v0+.5*a1*dt)*dt;v=Math.max(0,p.v0+a1*dt);}
 else{const dt=Math.min(t-r,Math.max(0,stop2-r));x=xr+(vr+.5*a2*dt)*dt;v=Math.max(0,vr+a2*dt);}
 v=clean(v);x=clean(x);
 const applied=t<r?p.F:0,moving=v>EPS,friction=moving?-f:-applied,net=clean(applied+friction),a=clean(net/p.m);
 const state=moving?(a>0?'速さが増加':a<0?'速さが減少':'等速運動'):'停止・静止';
 return {t,r,N,f,a1,a2,vr,xr,stopTime:stop2,x,v,applied,friction,net,a,state,moving};
}
export function removalGraph(p){
 const z=horizontalRemoval(p);
 const points=[0,z.r,5];
 if(z.stopTime>=0&&z.stopTime<=5)points.push(z.stopTime);
 return [...new Set(points)].sort((a,b)=>a-b).map(t=>[t,horizontalRemoval({...p,t}).v]);
}
export function inclineFriction(p){
 const t=clamp(p.t??0,0,3),parallel=p.m*G*sin(p.theta),N=p.m*G*cos(p.theta),f=p.frictionMode==='direct'?p.f:p.mu*N;
 const cases=[['滑り下り',p.v0,(parallel-f)/p.m,-f],['滑り上り',-p.v0,(parallel+f)/p.m,f]].map(([name,v0,a,friction])=>{
  a=clean(a);const stopTime=v0*a<0?-v0/a:Infinity,observed=Math.min(t,stopTime),ended=t>=stopTime-EPS;
  return {name,v0,a,friction,stopTime,observed,ended,v:clean(v0+a*observed),x:clean((v0+.5*a*observed)*observed)};
 });
 return {t,parallel,N,f,cases};
}
// For the uphill case choose positive x up the plane, opposite to modes 2 and 4.
export function uphill(p){
 const parallel=p.m*G*sin(p.theta),N=p.m*G*cos(p.theta),net=clean(p.F-parallel),a=clean(net/p.m);
 const turnTime=a<0?p.v0/-a:Infinity,peak=Number.isFinite(turnTime)?clean((p.v0+.5*a*turnTime)*turnTime):p.v0===0&&a===0?0:Infinity;
 const end=Number.isFinite(turnTime)?Math.min(15,Math.max(5,2*turnTime)):5,t=clamp(p.t??0,0,end);
 const x=clean((p.v0+.5*a*t)*t),v=clean(p.v0+a*t);
 const state=v===0?(a===0?'静止':t===0?'静止から運動開始':'速度0（折り返し点）'):v>0?(a<0?'上昇・減速':a>0?'上昇・加速':'上向き等速'):(a<0?'下降・加速':a>0?'下降・減速':'下向き等速');
 return {parallel,N,net,a,turnTime,peak,end,t,x,v,state};
}
export function inclineDuration(mode,p){return mode===3?5:mode===5?uphill(p).end:3}
export function inclineExtent(mode,p){
 const end=inclineDuration(mode,p),q={...p,t:end};
 if(mode===2)return {lo:0,hi:Math.max(0,...inclineCompare(q).map(z=>z.x))};
 if(mode===3)return {lo:0,hi:horizontalRemoval(q).x};
 if(mode===4){const x=inclineFriction(q).cases.map(z=>z.x);return {lo:Math.min(0,...x),hi:Math.max(0,...x)};}
 const z=uphill(q),xs=[0,-z.x];if(z.turnTime<=end)xs.push(-z.peak);
 return {lo:Math.min(...xs),hi:Math.max(...xs)};
}

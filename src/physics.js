export const G=9.8;
export const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export const rad=d=>d*Math.PI/180;
export const fmt=(x,n=2)=>typeof x==='number'?Number.isFinite(x)?Number(x.toFixed(n)).toLocaleString('ja-JP',{maximumFractionDigits:n}):'—':String(x);
export const vector=(f,deg)=>({x:f*Math.cos(rad(deg)),y:f*Math.sin(rad(deg))});
export const add=(a,b)=>({x:a.x+b.x,y:a.y+b.y});
export const magnitude=a=>Math.hypot(a.x,a.y);
export const spring=(m,k,g)=>m*g/k;
export function friction(m,g,F,mu,muk,moving=false){
 const N=m*g,limit=mu*N,sliding=moving||F>limit;
 const resist=sliding?muk*N:Math.min(F,limit);
 return {N,limit,resist,net:F-resist,sliding};
}
export function buoyancy(rho,g,h,w,area){
 const top=Math.max(0,h),bottom=Math.max(0,h+w),P1=rho*g*top,P2=rho*g*bottom;
 return {P1,P2,F1:P1*area,F2:P2*area,B:(P2-P1)*area,V:(bottom-top)*area};
}
// Upright prism with constant horizontal cross section; liquid is deep enough.
export function floatingState(rhoLiquid,rhoObject,height,area,initialDepth,g=G){
 const mass=rhoObject*area*height, weight=mass*g;
 const initialSubmerged=clamp(initialDepth+height,0,height);
 const initialBuoyancy=rhoLiquid*g*area*initialSubmerged;
 const state=rhoObject<rhoLiquid?'floating':rhoObject===rhoLiquid?'neutral':'sinking';
 const fraction=Math.min(1,rhoObject/rhoLiquid), submerged=height*fraction;
 const exposed=height-submerged;
 const buoyancy=rhoLiquid*g*area*submerged;
 return {state,mass,weight,initialSubmerged,initialBuoyancy,initialNet:initialBuoyancy-weight,
   fraction,submerged,exposed,buoyancy,net:state==='sinking'?buoyancy-weight:0,
   equilibriumDepth:state==='floating'?-exposed:null};
}
export const energyK=(m,v)=>.5*m*v*v;
export const energyU=(m,g,h)=>m*g*h;
export const springU=(k,x)=>.5*k*x*x;
export const equilibrium=(m1,c1,t1,m2,c2,t2)=>(m1*c1*t1+m2*c2*t2)/(m1*c1+m2*c2);
export function pulse(x,center,width,A){return A*Math.max(0,1-Math.abs(x-center)/(width/2));}
export const sine=(x,t,A,lambda,T,dir=1)=>A*Math.sin(2*Math.PI*(x/lambda-dir*t/T));
export function reflectedPulse(x,t,{speed,A,L=10,center=8,width=4,fixed=false}){
 const inc=pulse(x,center+speed*t,width,A),ref=(fixed?-1:1)*pulse(2*L-x,center+speed*t,width,A);
 return {inc,ref,sum:inc+ref};
}

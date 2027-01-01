import {G,clamp,floatingState} from './physics.js';

// A vertical, upright prism. Positive depth and velocity point down.
// Hydrostatic buoyancy varies with submerged volume; linear water resistance
// is a deliberately simplified damping model, not measured fluid dynamics.
export function buildFloatMotion(p){
 const z=floatingState(p.rho,p.rhoObject,p.w,p.area,p.h,G);
 const omega=Math.sqrt(p.rho*G/(p.rhoObject*p.w));
 const damping=1.6*omega;
 const wetRef=Math.max(z.submerged,1e-9);
 const forces=(depth,velocity)=>{
  const submerged=clamp(depth+p.w,0,p.w);
  const buoyancy=p.rho*G*p.area*submerged;
  const drag=z.mass*damping*Math.min(1,submerged/wetRef)*velocity;
  const net=buoyancy-z.weight+drag;
  return {depth,velocity,submerged,exposed:p.w-submerged,buoyancy,drag,net,accel:-net/z.mass};
 };
 const derivative=(h,v)=>[v,forces(h,v).accel];
 const dt=1/120,limit=180,sinkDepth=Math.max(4,p.h+1);
 let h=p.h,v=0,reason='time',minDepth=h,maxDepth=h;
 const hs=[h],vs=[v];
 function finished(){
  if(z.state==='floating'&&Math.abs(h-z.equilibriumDepth)<.0003&&Math.abs(v)<.001){
   h=z.equilibriumDepth;v=0;return 'floating';
  }
  if(z.state==='neutral'&&h>=0&&Math.abs(v)<.001){v=0;return 'neutral'}
  if(z.state==='sinking'&&h>=sinkDepth)return 'sinking';
  return null;
 }
 let end=z.state==='floating'&&Math.abs(h-z.equilibriumDepth)>1e-12?null:finished();
 if(end){hs[0]=h;vs[0]=v;reason=end}
 else for(let n=1;n<=Math.round(limit/dt);n++){
  // Fourth-order Runge–Kutta; fixed integration step independent of screen refresh.
  const a=derivative(h,v),b=derivative(h+dt*a[0]/2,v+dt*a[1]/2),
   c=derivative(h+dt*b[0]/2,v+dt*b[1]/2),d=derivative(h+dt*c[0],v+dt*c[1]);
  h+=dt*(a[0]+2*b[0]+2*c[0]+d[0])/6;
  v+=dt*(a[1]+2*b[1]+2*c[1]+d[1])/6;
  end=finished();hs.push(h);vs.push(v);minDepth=Math.min(minDepth,h);maxDepth=Math.max(maxDepth,h);
  if(end){reason=end;break}
 }
 const actualDuration=(hs.length-1)*dt;
 const duration=Math.max(.01,Math.ceil(actualDuration*100-1e-9)/100);
 const at=t=>{
  const f=clamp(t/dt,0,hs.length-1),i=Math.floor(f),j=Math.min(i+1,hs.length-1),r=f-i;
  const sample=forces(hs[i]+(hs[j]-hs[i])*r,vs[i]+(vs[j]-vs[i])*r);
  return {...sample,done:t>=actualDuration,reason};
 };
 return {at,duration,actualDuration,minDepth,maxDepth,reason,equilibrium:z};
}

// The time slider, diagram and numerical readouts share a single trajectory.
let memoKey='',memoMotion;
export function floatMotion(p){
 const key=[p.rho,p.rhoObject,p.w,p.area,p.h].join('|');
 if(key!==memoKey){memoKey=key;memoMotion=buildFloatMotion(p)}
 return memoMotion;
}
export const floatPlaybackRate=p=>Math.max(1,Math.ceil(floatMotion(p).duration/12*10)/10);

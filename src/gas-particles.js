// Schematic particles: temperatures are physical, positions/speeds are illustrative.
export const KELVIN_OFFSET=273.15;
export function gasVolumeState(v0,t){
 const T=Math.max(0,t+KELVIN_OFFSET);
 return {T,V:v0*T/KELVIN_OFFSET,n:Math.round(20*v0)};
}
export function gasPressureState(p0,t){
 const T=Math.max(0,t+KELVIN_OFFSET);
 return {T,P:p0*T/KELVIN_OFFSET,n:Math.round(p0/5)};
}
export const gasSpeed=T=>100*Math.sqrt(Math.max(0,T)/293.15);
export function createGasParticles(){
 return Array.from({length:40},(_,i)=>{
  const angle=2*Math.PI*((i*.61803398875+.13)%1);
  return {x:(.17+i*.754877666)%1,y:(.41+i*.569840291)%1,dx:Math.cos(angle),dy:Math.sin(angle)};
 });
}
// Reflect in the container walls, even if a time step crosses multiple walls.
function reflect(q,v,delta){
 const u=q+v*delta,wrapped=((u%2)+2)%2;
 if(wrapped===0)return [0,Math.abs(v)];
 if(wrapped===1)return [1,-Math.abs(v)];
 return wrapped<1?[wrapped,v]:[2-wrapped,-v];
}
export function stepGasParticles(particles,state,dt,width,height){
 const speed=gasSpeed(state.T);
 for(const p of particles.slice(0,state.n)){
  [p.x,p.dx]=reflect(p.x,p.dx,dt*speed/Math.max(1,width));
  [p.y,p.dy]=reflect(p.y,p.dy,dt*speed/Math.max(1,height));
 }
}
export function volumeChamber(V){
 const bottom=306,height=88*V;
 return {left:178,right:422,top:bottom-height,bottom};
}
export const pressureChamber={left:43,right:557,top:42,bottom:166};
export function particleBounds(chamber){
 const {left,right,top,bottom}=chamber;
 return {left:left+8,top:top+8,width:right-left-16,height:Math.max(0,bottom-top-16)};
}

// The ideal volume tends to zero, so the available height and particle marker
// radii must shrink as well. Hide markers in a collapsed/subpixel chamber.
export function volumeParticleBounds(chamber){
 const {left,right,top,bottom}=chamber,available=Math.max(0,bottom-top);
 const radius=Math.min(5,available/3),padding=radius+Math.min(3,available/6);
 return {left:left+padding,top:top+padding,width:right-left-2*padding,height:Math.max(0,available-2*padding),radius,visible:available>=1};
}

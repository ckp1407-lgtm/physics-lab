import {clamp} from './physics.js';

// Ideal massless pulley and rope, frictionless, raised at constant speed.
// ratio is the number of strands supporting the load (1 or 2).
export function pulleyMotion({m,h,v,g,t=0},ratio){
 const duration=ratio*h/v,time=clamp(t,0,duration);
 const pulled=Math.min(ratio*h,v*time),lifted=pulled/ratio,force=m*g/ratio;
 return {duration,time,pulled,lifted,force,work:force*pulled,goalWork:m*g*h};
}

// The drawing uses a constant scale throughout each run. The vertical straight
// rope lengths plus the half-circle arc length are invariant in both modes.
export function pulleyGeometry(p,ratio){
 const z=pulleyMotion(p,ratio),scale=100/p.h,d=z.lifted*scale,s=z.pulled*scale;
 const moving=ratio===2,cx=277,r=38,cy=moving?282-d:73,lx=cx-r,rx=cx+r;
 const bx=moving?cx:lx,initialTop=moving?329:294,by=initialTop-d;
 const endY=moving?258-s:130+s,anchorY=29;
 const rotation=(moving?-d:s)/r;
 const ropeLength=(moving?cy-anchorY:by-cy)+Math.PI*r+(moving?cy-endY:endY-cy);
 return {...z,scale,d,s,moving,cx,r,cy,lx,rx,bx,by,initialTop,endY,anchorY,rotation,ropeLength};
}

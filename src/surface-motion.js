import {G,clamp} from './physics.js';

// 1D translation on a horizontal surface; right is positive.
// Both coefficients are nonnegative and the kinetic coefficient cannot exceed
// the static coefficient. A smooth surface has both effective coefficients 0.
export function horizontalMotion(m,F,{surface='smooth',muS=0,muK=0,motion='rest',g=G}={}){
 const rough=surface==='rough',s=rough?Math.max(0,muS):0,k=rough?clamp(muK,0,s):0;
 const N=m*g,limit=s*N;
 const moving=motion==='right'||motion==='left';
 const starts=!moving&&Math.abs(F)>limit+1e-10;
 const direction=moving?(motion==='right'?1:-1):starts?Math.sign(F):0;
 const resistance=direction===0?-F:-direction*k*N;
 const net=direction===0?0:F+resistance;
 const type=!rough?'なし':direction===0?'静止摩擦':'動摩擦';
 const state=direction===0?'静止':starts?(direction>0?'右へ動き出す':'左へ動き出す'):(direction>0?'右へ滑走中':'左へ滑走中');
 return {N,limit,rough,muS:s,muK:k,resistance,net,a:net/m,direction,starts,state,type};
}

// For two adjacent blocks pushed from the left: same surface coefficients,
// same acceleration, no rotation. Static contact force is not generally unique.
// For the illustrative static diagram distribute the static friction by mass.
export function coupledMotion(M,m,F,settings={}){
 const total=M+m,z=horizontalMotion(total,F,settings);
 const frictionA=z.resistance*M/total,frictionB=z.resistance*m/total;
 const f=F*m/total; // exact for common kinetic coefficient; illustrative at rest
 const staticExample=z.rough&&z.direction===0&&F>0;
 return {...z,frictionA,frictionB,f,netA:M*z.a,netB:m*z.a,staticExample,
  limitA:z.limit*M/total,limitB:z.limit*m/total};
}

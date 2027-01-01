import test from 'node:test';
import assert from 'node:assert/strict';
import {trackMotion,roughMotion} from '../src/track-motion.js';
import {G} from '../src/physics.js';
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
test('第28講：谷形軌道の往復、最下点・同じ高さでの速さ、エネルギー保存',()=>{
 const p={m:2,H:5,L:20,t:0},start=trackMotion(p),half=start.half;
 near(start.v,0);near(start.pos,0);near(start.E,98);
 const bottom=trackMotion({...p,t:half/2});
 near(bottom.pos,.5);near(bottom.h,0);near(bottom.v,Math.sqrt(2*G*p.H));
 const turn=trackMotion({...p,t:half});
 near(turn.pos,1);near(turn.h,p.H);near(turn.v,0);
 const a=trackMotion({...p,t:half/4}),b=trackMotion({...p,t:3*half/4});
 near(a.h,b.h);near(a.v,b.v);
 const back=trackMotion({...p,t:1.5*half});
 near(back.pos,.5);near(back.v,bottom.v);assert.equal(back.forward,false);
 const end=trackMotion({...p,t:2*half});near(end.pos,0);near(end.v,0);
 for(let i=0;i<=100;i++){
  const q=trackMotion({...p,t:start.duration*i/100});near(q.K+q.U,start.E);
  assert.ok(q.h>=0&&q.h<=p.H+1e-10);
 }
 near(trackMotion({...p,m:10,t:half/2}).v,bottom.v);
 const wide=trackMotion({...p,L:30});
 assert.ok(wide.duration>start.duration);
});
test('第28講：軌道に沿った時間微分とエネルギーから得た速度が一致する',()=>{
 for(const H of [1,5,10])for(const L of [10,20,30]){
  const p={m:2,H,L,t:0},z=trackMotion(p);
  for(const f of [.1,.25,.4,.6,.75,.9]){
   const t=z.half*f,dt=.0001,q=trackMotion({...p,t}),a=trackMotion({...p,t:t-dt}),b=trackMotion({...p,t:t+dt});
   const deriv=Math.hypot(b.x-a.x,b.h-a.h)/(2*dt);
   near(deriv,q.v,.02);
  }
 }
});
test('第28講：粗い面で等加速度減速し、停止後は運動せずエネルギー減少量は摩擦の仕事と対応',()=>{
 const p={m:2,v:6,mu:.3,t:0},s=roughMotion(p);
 near(s.K0,36);near(s.duration,6/2.94);near(s.stopDistance,36/5.88);
 for(const t of [0,.1,1,s.duration,s.duration+10]){
  const q=roughMotion({...p,t});
  near(q.K+q.loss,q.K0);near(q.W,-q.f*q.distance);assert.ok(q.v>=0);
 }
 const end=roughMotion({...p,t:s.duration+10});
 near(end.v,0);near(end.distance,s.stopDistance);near(end.K,0);assert.equal(end.state,'停止');
});

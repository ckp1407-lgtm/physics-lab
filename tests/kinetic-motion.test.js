import test from 'node:test';
import assert from 'node:assert/strict';
import {compareKinetic,workMotion} from '../src/kinetic-motion.js';
import energy from '../src/lessons/energy.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);
test('第24講①：質量・速さの依存性と2台の共通距離・時間尺度',()=>{
 const z=compareKinetic({m:2,v:2,t:2});
 near(z.ratio,1);near(z.K,4);near(z.xA,z.xB);
 near(compareKinetic({m:4,v:2,t:2}).ratio,2);
 const b=compareKinetic({m:2,v:4,t:2});near(b.ratio,4);near(b.xB,2*b.xA);
 const c=compareKinetic({m:8,v:0,t:5});near(c.K,0);near(c.xB,0);near(c.xA,10);
 const l=energy.find(l=>l.id===24);
 const cartPositions=p=>{const carts=[];const d={rect:(x,y,w,h)=>{if(w===62&&h===33)carts.push(x)}};for(const k of ['text','line','ground','circle'])d[k]=()=>{};l.draw(d,p);return carts;};
 const initial=cartPositions({m:2,v:4,t:0}),later=cartPositions({m:2,v:4,t:2});
 near(later[1]-initial[1],2*(later[0]-initial[0]));
});
test('第24講②：加速・減速・等速と停止端点で仕事と運動エネルギーの変化が一致',()=>{
 const p={m:2,v0:4,F:4,direction:'same',t:1};
 const a=workMotion(p);near(a.a,2);near(a.v,6);near(a.x,5);near(a.K0,16);near(a.K,36);near(a.W,20);near(a.deltaK,a.W);
 const b=workMotion({...p,direction:'opposite',t:1});near(b.a,-2);near(b.v,2);near(b.x,3);near(b.K,4);near(b.W,-12);near(b.deltaK,b.W);
 const c=workMotion({...p,direction:'opposite',t:5});assert.equal(c.stopped,true);near(c.duration,2);near(c.t,2);near(c.x,4);near(c.v,0);near(c.K,0);near(c.W,-16);
 const uniform=workMotion({...p,F:0,t:5});near(uniform.v,4);near(uniform.x,20);near(uniform.W,0);
 const rest=workMotion({...p,v0:0,direction:'opposite',t:5});near(rest.duration,0);near(rest.x,0);near(rest.v,0);near(rest.deltaK,0);
});
test('第24講②：全パラメータ端点と中間時刻でエネルギー収支、有限値、停止を検証',()=>{
 for(const m of [.5,2,10])for(const v0 of [0,.5,4,8])for(const F of [0,1,4,30])for(const direction of ['same','opposite']){
  const p={m,v0,F,direction,t:0},end=workMotion(p).duration;
  let previous=0;
  for(let i=0;i<=20;i++){
   const q=workMotion({...p,t:end*i/20});
   for(const n of Object.values(q))if(typeof n==='number')assert.ok(Number.isFinite(n));
   near(q.deltaK,q.W);near(q.K,q.K0+q.W);assert.ok(q.x>=previous-1e-10);assert.ok(q.v>=0&&q.K>=0);assert.ok(q.x<=q.endX+1e-8);previous=q.x;
   if(F&&direction==='opposite')assert.ok(q.W<=0);
  }
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {gravityMotion} from '../src/gravity-motion.js';
import {G} from '../src/physics.js';
import energy from '../src/lessons/energy.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const defaults={m:2,h:6,ref:3,v0:0,direction:'up',t:0};

test('第25講：自由落下で基準面と地面の運動エネルギー・速度を求める',()=>{
 const q=gravityMotion(defaults);
 near(q.U0,58.8);near(q.K0,0);near(q.arrival,Math.sqrt(6/G));near(q.targetK,58.8);near(q.targetV,-Math.sqrt(58.8));
 near(q.groundK,117.6);near(q.groundSpeed,Math.sqrt(117.6));
 const end=gravityMotion({...defaults,t:100});
 assert.ok(end.ended);near(end.z,0);near(end.v,-q.groundSpeed);near(end.K,q.groundK);near(end.U,-58.8);
});
test('第25講：負の位置エネルギー、到達不能、上昇時の初回到達、最高点と地面',()=>{
 const p={...defaults,h:2,ref:4};
 const no=gravityMotion(p);near(no.U0,-39.2);assert.equal(no.reachable,false);assert.equal(no.targetK,null);
 const up=gravityMotion({...p,v0:8});near(up.K0,64);near(up.targetK,24.8);near(up.targetV,Math.sqrt(24.8));assert.ok(up.arrival<8/G);
 assert.equal(gravityMotion({...p,v0:8,direction:'down'}).reachable,false);
 const tangent=gravityMotion({...p,v0:Math.sqrt(2*G*(p.ref-p.h))});assert.ok(tangent.reachable);near(tangent.targetV,0);near(tangent.targetK,0);
 const at=gravityMotion({...p,ref:2,v0:8});near(at.arrival,0);near(at.targetV,8);
 const groundUp=gravityMotion({...p,h:0,v0:8});near(groundUp.duration,16/G);assert.equal(groundUp.ended,false);
 const groundDown=gravityMotion({...p,h:0,v0:8,direction:'down'});near(groundDown.duration,0);assert.ok(groundDown.ended);near(groundDown.groundSpeed,8);
 const ground=gravityMotion({...defaults,ref:0});near(ground.arrival,ground.duration);near(ground.targetK,ground.groundK);
});
test('第25講：288条件で力学的エネルギー、到達時刻、基準面からの独立性を検証',()=>{
 for(const m of [.5,2,10])for(const h of [0,2,6,10])for(const ref of [0,4,10])for(const v0 of [0,.5,8,20])for(const direction of ['up','down']){
  const p={m,h,ref,v0,direction,t:0},q=gravityMotion(p);
  if(q.reachable){
   assert.ok(q.arrival>=0&&q.arrival<=q.duration+1e-8);
   near(h+q.v0*q.arrival-.5*G*q.arrival**2,ref);near(q.targetK,q.K0+q.U0);
   near(q.targetV,q.v0-G*q.arrival);
  }else{assert.equal(q.targetK,null);assert.equal(q.targetV,null);}
  for(let i=0;i<=20;i++){
   const t=q.duration*i/20,a=gravityMotion({...p,t}),alt=gravityMotion({...p,ref:10-ref,t});
   for(const n of Object.values(a))if(typeof n==='number')assert.ok(Number.isFinite(n));
   near(a.U+a.K,a.E);near(a.E,a.U0+a.K0);assert.equal(a.E,q.E);assert.ok(a.z>=0&&a.K>=0);assert.ok(a.z<=a.axisMax+1e-8);
   near(a.z,alt.z);near(a.v,alt.v);near(a.K,alt.K);near(a.groundSpeed,alt.groundSpeed);near(a.groundK,alt.groundK);
   near(q.axisMax,a.axisMax);near(q.energyMax,a.energyMax);
  }
 }
});
test('第25講：物体の描画位置は変わり基準面と高さスケールは固定される',()=>{
 const lesson=energy.find(l=>l.id===25);
 const draw=p=>{
  const circles=[],lines=[];
  const d={circle:(...args)=>circles.push(args),line:(...args)=>lines.push(args)};
  for(const k of ['text','ground','rect','arrow'])d[k]=()=>{};
  lesson.draw(d,p);return {circles,lines};
 };
 const a=draw(defaults),b=draw({...defaults,t:.5});
 assert.deepEqual(a.circles[0],b.circles[0]);assert.ok(b.circles[1][1]>a.circles[1][1]);
 assert.deepEqual(a.lines.find(l=>l[5]===2.4),b.lines.find(l=>l[5]===2.4));
 assert.equal(lesson.metricSections.reduce((s,x)=>s+x[1],0),lesson.readout(defaults).length);
});

test('第25講：力学的エネルギーの合計は一定、負の値もそのまま表示する',()=>{
 const lesson=energy.find(l=>l.id===25);
 const metric=p=>lesson.readout(p).find(r=>r.label==='力学的エネルギー E = U + K').value;
 const bar=p=>{
  const bars=[];
  const d={rect:(...args)=>{if(args[4]==='#8463a9')bars.push(args)}};
  for(const k of ['text','line','ground','circle','arrow'])d[k]=()=>{};
  lesson.draw(d,p);return bars[0];
 };
 const end=gravityMotion(defaults).duration;
 assert.equal(metric(defaults),'58.8');assert.equal(metric({...defaults,t:end}),'58.8');
 assert.deepEqual(bar(defaults),bar({...defaults,t:end}));
 const negative={...defaults,h:2,ref:4};
 assert.equal(metric(negative),'-39.2');assert.equal(metric({...negative,t:1}),'-39.2');
 assert.ok(bar(negative)[0]<277);near(bar(negative)[0]+bar(negative)[2],277);
 const zero={...defaults,ref:6};assert.equal(metric(zero),'0');assert.equal(bar(zero),undefined);
});

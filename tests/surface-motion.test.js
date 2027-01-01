import test from 'node:test';
import assert from 'node:assert/strict';
import {horizontalMotion,coupledMotion,inclineMotion,inclineAt,horizontalAt,coupledAt,motionBounds,MOTION_DURATION} from '../src/surface-motion.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const rough={surface:'rough',muS:.5,muK:.3,g:10};

test('滑らかな面では保存した摩擦係数を無視する',()=>{
 const z=horizontalMotion(2,8,{...rough,surface:'smooth'});
 near(z.a,4);near(z.resistance,0);near(z.limit,0);assert.equal(z.type,'なし');
 const q=coupledMotion(3,2,20,{...rough,surface:'smooth'});
 near(q.a,4);near(q.f,8);near(q.frictionA,0);near(q.frictionB,0);
});
test('静止摩擦は外力を打ち消し、限界を超えると動摩擦になる（左右両方向）',()=>{
 for(const sign of [-1,1]){
  for(const F of [0,5,10]){
   const z=horizontalMotion(2,F*sign,rough);
   near(z.limit,10);near(z.resistance,-F*sign);near(z.net,0);near(z.a,0);assert.equal(z.direction,0);
  }
  const moving=horizontalMotion(2,11*sign,rough);
  assert.equal(moving.starts,true);near(moving.resistance,-6*sign);near(moving.a,2.5*sign);
 }
});
test('動摩擦は滑走方向と反対。加速度は負にもなる',()=>{
 for(const motion of ['right','left']){
  const sign=motion==='right'?1:-1;
  for(const F of [-15,0,15]){
   const z=horizontalMotion(2,F,{...rough,motion});
   near(z.resistance,-6*sign);near(z.a,(F-6*sign)/2);assert.equal(z.type,'動摩擦');
  }
 }
 near(horizontalMotion(2,20,{...rough,muK:.9}).resistance,-10);
});
test('2物体：共通加速度・接触力と個別の運動方程式',()=>{
 for(const F of [0,10,25,26,50]){
  for(const motion of ['rest','right']){
   const z=coupledMotion(3,2,F,{...rough,motion});
   near(z.f,2*F/5);near(z.netA,F-z.f+z.frictionA);near(z.netB,z.f+z.frictionB);
   near(z.netA/3,z.netB/2);near(z.netA+z.netB,z.net);
   near(z.limitA,15);near(z.limitB,10);
   if(motion==='rest'&&F<=25){near(z.a,0);assert.equal(z.staticExample,F>0);assert.ok(Math.abs(z.frictionA)<=z.limitA+1e-9);assert.ok(Math.abs(z.frictionB)<=z.limitB+1e-9)}
   else {near(z.frictionA,-9);near(z.frictionB,-6);near(z.a,(F-15)/5);assert.equal(z.staticExample,false)}
  }
 }
});

test('静止からの等加速度運動：滑らかな面・静止・動摩擦',()=>{
 for(const surface of ['smooth','rough']){
  const p={...rough,surface,motion:'rest'};
  const a=horizontalAt(2,12,p,2);
  const expected=surface==='smooth'?6:3;
  near(a.a,expected);near(a.velocity,2*expected);near(a.x,2*expected);
  const hold=horizontalAt(2,8,p,3);
  if(surface==='rough'){near(hold.x,0);near(hold.velocity,0);near(hold.a,0);assert.equal(hold.state,'静止')}
 }
});
test('滑走から減速・停止：停止後は静止摩擦に切り替わり、位置を維持',()=>{
 const p={...rough,motion:'right',v0:3};
 const before=horizontalAt(2,0,p,.5);near(before.x,1.125);near(before.velocity,1.5);near(before.a,-3);
 const stop=horizontalAt(2,0,p,1);near(stop.x,1.5);near(stop.velocity,0);near(stop.a,0);
 assert.equal(stop.type,'静止摩擦');assert.equal(stop.state,'静止');
 const later=horizontalAt(2,0,p,3);near(later.x,1.5);near(later.velocity,0);
 const pushed=horizontalAt(2,4,p,3);near(pushed.velocity,0);near(pushed.resistance,-4);near(pushed.x,4.5);
});
test('第19講：逆向きの外力が限界を超える場合は停止後に反転する',()=>{
 const p={...rough,motion:'right',v0:4};
 const first=horizontalAt(2,-14,p,0);near(first.a,-10);near(first.stopTime,.4);
 const stop=horizontalAt(2,-14,p,.4);near(stop.x,.8);near(stop.velocity,0);near(stop.a,-4);
 assert.equal(stop.state,'左へ動き出す');
 const after=horizontalAt(2,-14,p,1.4);near(after.x,-1.2);near(after.velocity,-4);near(after.resistance,6);
 const range=motionBounds(t=>horizontalAt(2,-14,p,t));assert.ok(range.hi>=.8);assert.ok(range.lo<=horizontalAt(2,-14,p,3).x);
 const reverse=horizontalAt(2,14,{...p,motion:'left'},1.4);near(reverse.x,1.2);near(reverse.velocity,4);near(reverse.resistance,-6);
});
test('第20講：共通変位・共通速度と個々の運動方程式、停止後のつり合い',()=>{
 const p={...rough,motion:'right',v0:3};
 for(const t of [0,.5,1,1.5,2,3]){
  const z=coupledAt(3,2,5,p,t);
  near(z.netA,5-z.f+z.frictionA);near(z.netB,z.f+z.frictionB);
  near(z.netA/3,z.netB/2);
  if(t>=1.5){near(z.velocity,0);near(z.x,2.25);near(z.a,0);assert.equal(z.staticExample,true)}
 }
});
test('描画範囲は全極端条件で運動を含む・有限値であり、時刻によらず固定',()=>{
 for(const surface of ['smooth','rough'])for(const motion of ['rest','right','left'])
 for(const m of [.5,10])for(const F of [-30,0,30])for(const muS of [0,.4,1])for(const muK of [0,muS]){
  const p={surface,motion,muS,muK,v0:6};const sample=t=>horizontalAt(m,F,p,t),{lo,hi}=motionBounds(sample);
  assert.ok(hi>lo&&Number.isFinite(lo)&&Number.isFinite(hi));
  for(let i=0;i<=60;i++){
   const z=sample(i*MOTION_DURATION/60);
   assert.ok(z.x>=lo-1e-8&&z.x<=hi+1e-8);assert.ok(Number.isFinite(z.velocity)&&Number.isFinite(z.a));
   near(z.net,m*z.a);
  }
 }
});

test('第21講：0°では水平面の運動方程式と一致する',()=>{
 for(const surface of ['smooth','rough'])for(const motion of ['rest','right','left'])for(const F of [-20,-6,0,6,20]){
  const p={...rough,surface,motion};
  const a=inclineMotion(2,0,F,p),b=horizontalMotion(2,F,p);
  for(const k of ['N','limit','resistance','net','a','direction'])near(a[k],b[k]);
  assert.equal(a.type,b.type);near(a.parallel,0);
 }
});
test('第21講：滑らかな斜面と外力、重力の分解',()=>{
 for(const theta of [0,5,30,60])for(const F of [-20,0,20]){
  const z=inclineMotion(2,theta,F,{...rough,surface:'smooth'});
  near(z.N,20*Math.cos(theta*Math.PI/180));near(z.parallel,20*Math.sin(theta*Math.PI/180));
  near(z.a,(F+z.parallel)/2);near(z.resistance,0);near(z.limit,0);
  near(Math.hypot(z.parallel,z.normal),z.weight);
 }
});
test('第21講：静止摩擦の限界・動摩擦・外力の相殺',()=>{
 const theta=30,N=20*Math.cos(Math.PI/6);
 const held=inclineMotion(2,theta,0,{...rough,muS:.6});near(held.a,0);near(held.resistance,-10);assert.equal(held.type,'静止摩擦');
 const down=inclineMotion(2,theta,0,rough);near(down.a,(10-.3*N)/2);assert.equal(down.starts,true);
 const canceled=inclineMotion(2,theta,-10,rough);near(canceled.a,0);near(canceled.resistance,0);
 const up=inclineMotion(2,theta,-25,rough);near(up.a,(-15+.3*N)/2);assert.equal(up.direction,-1);
 const boundary=inclineMotion(2,theta,.5*N-10,rough);near(boundary.a,0);assert.equal(boundary.direction,0);
 for(const motion of ['left','right']){
  const z=inclineMotion(2,theta,-10,{...rough,motion});
  near(z.resistance,(motion==='left'?1:-1)*.3*N);near(z.net,z.resistance);
 }
});

test('第21講：0°の軌道は水平面と一致し、摩擦なしの斜面は等加速度運動',()=>{
 for(const surface of ['smooth','rough'])for(const motion of ['rest','right','left'])for(const F of [-20,0,20])for(const t of [0,.5,1,3]){
  const p={...rough,surface,motion,v0:3};
  const a=inclineAt(2,0,F,p,t),b=horizontalAt(2,F,p,t);
  for(const k of ['x','velocity','a','net','N','resistance'])near(a[k],b[k]);
  assert.equal(a.state,b.state);
 }
 for(const theta of [5,30,60])for(const F of [-10,0,10]){
  const p={...rough,surface:'smooth',motion:'rest'},a=10*Math.sin(theta*Math.PI/180)+F/2;
  for(const t of [0,.5,2,3]){
   const z=inclineAt(2,theta,F,p,t);near(z.a,a);near(z.x,.5*a*t*t);near(z.velocity,a*t);
  }
 }
});
test('第21講：粗い斜面で静止・減速・停止後静止',()=>{
 const p={...rough,motion:'rest'},theta=10;
 for(const t of [0,1,3]){
  const z=inclineAt(2,theta,0,p,t);near(z.x,0);near(z.velocity,0);near(z.a,0);near(z.resistance,-z.parallel);assert.equal(z.type,'静止摩擦');
 }
 const q={...p,motion:'right',v0:1},a=10*(Math.sin(Math.PI/18)-.3*Math.cos(Math.PI/18)),stop=-1/a,xstop=-.5/a;
 const z=inclineAt(2,theta,0,q,stop/2);near(z.a,a);near(z.velocity,.5);near(z.stopTime,stop);
 for(const t of [stop,2,3]){
  const z=inclineAt(2,theta,0,q,t);near(z.x,xstop);near(z.velocity,0);near(z.a,0);assert.equal(z.type,'静止摩擦');
 }
});
test('第21講：上向きに滑らせると減速後に反転、動摩擦の向きも変わる',()=>{
 const p={...rough,motion:'left',v0:4},N=20*Math.cos(Math.PI/6),a=(10+.3*N)/2,stop=4/a,xstop=-8/a;
 const before=inclineAt(2,30,0,p,stop/2);near(before.resistance,.3*N);near(before.a,a);near(before.velocity,-2);
 const at=inclineAt(2,30,0,p,before.stopTime);near(at.x,xstop);near(at.velocity,0);assert.equal(at.direction,1);
 const after=inclineAt(2,30,0,p,stop+1);near(after.resistance,-.3*N);near(after.a,(10-.3*N)/2);near(after.velocity,after.a);near(after.x,xstop+.5*after.a);
});
test('第21講：すべての斜面条件で描画範囲・力・軌道が有限で矛盾しない',()=>{
 for(const theta of [0,5,30,60])for(const m of [.5,10])for(const F of [-50,0,50])for(const motion of ['rest','right','left'])for(const surface of ['smooth','rough'])for(const muS of [0,.4,1])for(const muK of [0,muS]){
  const p={surface,motion,muS,muK,v0:6};const sample=t=>inclineAt(m,theta,F,p,t),{lo,hi}=motionBounds(sample);
  assert.ok(hi>lo&&Number.isFinite(lo)&&Number.isFinite(hi));
  for(let i=0;i<=30;i++){
   const z=sample(i/10);assert.ok(z.x>=lo-1e-8&&z.x<=hi+1e-8);
   assert.ok(Number.isFinite(z.velocity)&&Number.isFinite(z.a));near(z.net,m*z.a);near(z.N,m*9.8*Math.cos(theta*Math.PI/180));
   near(z.net,z.parallel+F+z.resistance);if(z.velocity!==0)assert.ok(z.resistance*z.velocity<=1e-8);
  }
 }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {horizontalMotion,coupledMotion,horizontalAt,coupledAt,motionBounds,MOTION_DURATION} from '../src/surface-motion.js';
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

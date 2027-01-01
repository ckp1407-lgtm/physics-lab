import test from 'node:test';
import assert from 'node:assert/strict';
import {horizontalMotion,coupledMotion} from '../src/surface-motion.js';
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

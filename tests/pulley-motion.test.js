import test from 'node:test';
import assert from 'node:assert/strict';
import {pulleyMotion,pulleyGeometry} from '../src/pulley-motion.js';
import energy from '../src/lessons/energy.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const p={m:5,h:2,v:1,g:9.8,t:0};

test('第23講：定滑車と動滑車は力とひもの距離が半分・2倍、仕事は同じ',()=>{
 const a=pulleyMotion({...p,t:10},1),b=pulleyMotion({...p,t:10},2);
 near(a.force,49);near(b.force,24.5);near(a.pulled,2);near(b.pulled,4);
 near(a.lifted,2);near(b.lifted,2);near(a.work,98);near(b.work,98);
 near(a.duration,2);near(b.duration,4);
 const middle=pulleyMotion({...p,t:2},2);near(middle.lifted,1);near(middle.work,49);
});

test('第23講：極端条件でもロープ長一定、支点と移動・回転方向が正しい',()=>{
 for(const m of [.5,10])for(const h of [.5,4])for(const v of [.2,2])for(const g of [1.6,9.8])for(const ratio of [1,2]){
  const q={m,h,v,g},start=pulleyGeometry({...q,t:0},ratio),end=pulleyGeometry({...q,t:ratio*h/v},ratio);
  for(const u of [0,.01,.25,.5,.75,1]){
   const z=pulleyGeometry({...q,t:u*end.duration},ratio);
   near(z.ropeLength,start.ropeLength);near(z.lifted,h*u);near(z.pulled,ratio*h*u);
   near(z.work,m*g*h*u);near(z.force,m*g/ratio);near(z.by,start.by-z.d);
   assert.ok(z.by+42<=400);assert.ok(z.endY>=29);assert.ok(z.cy-z.r>=29);
   if(ratio===1){near(z.cy,start.cy);near(z.endY,start.endY+z.d);near(z.rotation*z.r,z.s);}
   else{near(z.cy,start.cy-z.d);near(z.endY,start.endY-2*z.d);near(z.rotation*z.r,-z.d);}
  }
  near(pulleyMotion({...q,t:-10},ratio).lifted,0);
  near(pulleyMotion({...q,t:100},ratio).lifted,h);
 }
});

test('第23講：斜面を維持し滑車2種に再生・比較表を備える',()=>{
 const l=energy.find(x=>x.id===23);
 assert.equal(l.simulationLabel,'① 斜面');
 assert.deepEqual(l.variants.map(x=>x.title),['定滑車','動滑車']);
 for(const [i,v] of l.variants.entries()){
  assert.equal(v.controls[0].step,'any');assert.equal(v.animation.nearCanvas,true);
  near(v.animation.maxFor(p),2*(i+1));
  assert.deepEqual(v.comparison.rows(p),[['引く力','49 N','24.5 N'],['ひもを引く距離','2 m','4 m'],['所要時間','2 s','4 s'],['仕事','98 J','98 J']]);
 }
});

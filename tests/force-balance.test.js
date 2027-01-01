import test from 'node:test';
import assert from 'node:assert/strict';
import lesson,{twoForceBalance,balancedMotion,balanceTrack,stackForces,threeForceBalance} from '../src/lessons/force-balance.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
test('第14講①：合力と作用線、偶力・回転方向',()=>{
 const p={f1:5,f2:5,h1:0,h2:0};
 assert.equal(twoForceBalance(p).state,'つり合っている');
 assert.equal(twoForceBalance({...p,h1:.5,h2:.5}).state,'つり合っている');
 let z=twoForceBalance({...p,h1:.5,h2:-.5});
 near(z.net,0);near(z.torque,-5);near(z.separation,1);assert.equal(z.rotation,'時計回り');
 z=twoForceBalance({...p,h1:-.5,h2:.5});near(z.torque,5);assert.equal(z.rotation,'反時計回り');
 z=twoForceBalance({...p,f1:10});near(z.net,5);near(z.torque,0);
 assert.equal(twoForceBalance({...p,f1:0,f2:0,h1:.5,h2:-.5}).state,'つり合っている');
});
test('第14講②：静止、等速度、加速、減速と反転、固定目盛り',()=>{
 const p={f1:5,f2:5,v0:2,m:2,t:3};
 let z=balancedMotion(p);near(z.x,6);near(z.velocity,2);near(z.a,0);
 assert.equal(balancedMotion({...p,v0:0}).state,'静止を続ける');
 const q={...p,f2:7};z=balancedMotion(q,2);near(z.velocity,0);near(z.x,2);
 z=balancedMotion(q,5);near(z.velocity,-3);near(z.x,-2.5);
 for(const f1 of [0,5,20])for(const f2 of [0,5,20])for(const v0 of [-5,0,5])for(const m of [1,10]){
  const r={f1,f2,v0,m},b=balanceTrack(r);for(let t=0;t<=5;t+=.1){const x=balancedMotion(r,t).x;assert.ok(b.lo<=x&&x<=b.hi);}
 }
 assert.equal(lesson.variants[0].animation.restartOnParameterChange,true);
});
test('第14講③：積み重ねた物体、注目する系による力の違い',()=>{
 for(const a of [1,12,30])for(const b of [1,4,30]){
  for(const focus of ['A','B','both']){
   const p={a,b,focus},z=stackForces(p);
   near(z.normalAB,b);near(z.normalTable,a+b);near(z.net,0);
   near(z.weight,focus==='A'?a:focus==='B'?b:a+b);
   const labels=lesson.variants[1].readout(p).map(m=>m.label);
   assert.equal(labels.includes('BがAを押す力（下向き）'),focus==='A');
   assert.equal(labels.includes('AがBを押す力（上向き）'),focus==='B');
   assert.equal(labels.includes('床からの垂直抗力'),focus!=='B');
  }
 }
});
test('第14講④：3力、直交・消去・角度、手動と自動',()=>{
 const p={f1:3,a1:0,f2:4,a2:90,f3:0,a3:0,mode:'auto'};
 const z=threeForceBalance(p);near(z.required,5);near(z.angle,233.130102354156);near(z.net,0);
 const manual=threeForceBalance({...p,mode:'manual'});near(manual.net,5);
 near(threeForceBalance({...p,mode:'manual',f3:5,a3:z.angle}).net,0);
 assert.equal(threeForceBalance({...p,f1:4,a1:270}).angle,null);
 for(const a1 of [0,90,180,270,360])for(const a2 of [0,90,180,270,360]){
  const q={...p,f1:10,f2:10,a1,a2};const auto=threeForceBalance(q);
  near(auto.net,0);assert.ok(auto.required<=20+1e-9);
  lesson.variants[2].normalize(q);
  near(threeForceBalance({...q,mode:'manual'}).net,0);
 }
});

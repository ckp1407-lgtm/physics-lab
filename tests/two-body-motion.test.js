import {test} from 'node:test';
import assert from 'node:assert/strict';
import {twoBodyDefaults as D,twoBodyState as state,twoBodyForces as forces,twoBodyExtent as extent} from '../src/two-body-motion.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('example 3: reverse pushing side, same acceleration magnitude, different contact',()=>{
 let z=state(2,D[2]);close(z.aA,3);close(z.aB,3);close(z.f,15);
 z=state(2,{...D[2],side:'B',t:1});close(z.aA,-3);close(z.aB,-3);close(z.f,9);close(z.xA,-1.5);
});
test('example 4 and exercise 07: independent dynamic friction',()=>{
 let z=state(3,D[3]);close(z.aA,3);close(z.f,12);
 z=state(3,{...D[3],mA:5,mB:5,F:49,frictionMode:'coefficient'});close(z.rA,-9.8);close(z.rB,-19.6);close(z.aA,1.96);close(z.f,29.4);
});
test('exercise 05/06 and opposite net force',()=>{
 let z=state(4,D[4]);close(z.aA,4);close(z.f,14);
 z=state(4,{...D[4],mA:2,mB:6,FL:16,FR:16,t:3});close(z.aA,0);close(z.f,16);close(z.xA,0);
 z=state(4,{...D[4],FL:0,FR:10});close(z.aA,-2);close(z.f,6);
});
test('exercise 08 separates; compressing the other way can maintain contact',()=>{
 let z=state(5,{...D[5],t:1});close(z.trialContact,-6);close(z.f,0);close(z.aA,0);close(z.aB,5);close(z.gap,2.5);assert.ok(z.separates);
 z=state(5,{...D[5],direction:'left',t:1});close(z.aA,-3);close(z.aB,-3);close(z.f,6);close(z.gap,0);
 z=state(5,{...D[5],body:'A',direction:'left',t:1});close(z.aA,-7.5);close(z.aB,0);close(z.gap,3.75);
});
test('only kinetic friction specified: terminate at the first stop, including separation',()=>{
 let p={...D[3],F:0,frA:10,frB:0,v0:3};
 let z=state(3,{...p,t:3});assert.ok(z.separates);close(z.t,.6);close(z.vA,0);close(z.vB,3);assert.ok(z.stopped);close(z.f,0);
 p={...D[3],F:0,frA:4,frB:6,v0:2};z=state(3,{...p,t:3});close(z.end,1);close(z.vA,0);close(z.vB,0);close(z.f,0);
});
test('parameter sweep: physical unilateral contact, force balance, finite trajectory and no overlap',()=>{
 for(const mode of [2,3,4,5])for(const mA of [.5,2,10])for(const mB of [.5,3,10])for(const F of [0,1,60])for(const side of ['A','B'])for(const direction of ['left','right'])for(const muA of [0,1]){
  const p={...D[mode],mA,mB,F,side,body:side,direction,FL:F,FR:60-F,frictionMode:'coefficient',muA,muB:1-muA,v0:.5};
  const z=forces(mode,p),q=extent(mode,p);
  for(const t of [0,z.end/2,z.end]){
   const s=state(mode,{...p,t});assert.ok(s.f>=0);assert.ok(s.xB>=s.xA-1e-8);close(s.netA,mA*s.aA);close(s.netB,mB*s.aB);assert.ok(Number.isFinite(s.xA+s.xB));assert.ok(s.xA>=q.min-1e-8&&s.xB<=q.max+1e-8);
   if(mode===3)assert.ok(s.vA>=-1e-8&&s.vB>=-1e-8);
  }
 }
});
test('lesson 20 preserves the original simulation and exposes four new modes',async()=>{
 const {default:mechanics}=await import('../src/lessons/mechanics.js');
 const lesson=mechanics.find(x=>x.id===20);
 assert.equal(lesson.simulationLabel,'① 2つの物体の運動方程式');
 assert.deepEqual(lesson.controls.map(c=>c.id),['m1','m2','F','surface','muS','muK','motion','v0','t']);
 assert.equal(lesson.variants.length,4);
 for(const [i,v] of lesson.variants.entries()){
  assert.ok(v.animation.restartOnParameterChange);
  const p=Object.fromEntries(v.controls.map(c=>[c.id,c.value]));
  assert.equal(v.controls.at(-1).maxFor(p),forces(i+2,p).end);
  assert.ok(v.readout(p).every(m=>m.value!=='—'));
  assert.ok(v.comparison.rows(p).length>=7);
  // Draw API smoke test; no browser needed to verify the renderer calls.
  v.draw(new Proxy({},{get:()=>()=>{}}),p);
 }
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {inclineDefaults as D,inclineCompare as compare,horizontalRemoval as horizontal,removalGraph,inclineFriction as friction,uphill,inclineDuration,inclineExtent} from '../src/incline-comparison.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('examples 1/2 and exercise 03: mass independent and angle dependent',()=>{
 let z=compare(D[2]);near(z[0].a,9.8/Math.sqrt(2));near(z[0].a,z[1].a);near(z[1].N,2*z[0].N);
 z=compare({...D[2],mA:2,mB:4,mC:2,thetaA:30,thetaB:30,thetaC:60,t:3});
 near(z[0].a,4.9);near(z[1].a,4.9);near(z[2].a,4.9*Math.sqrt(3));near(z[0].x,22.05);
});
test('example 3: external force removal changes acceleration, not velocity/position',()=>{
 const p=D[3],r=p.removeAt,z=horizontal({...p,t:r});
 near(z.N,39.2);near(z.f,9.8);near(z.a1,2.55);near(z.a2,-2.45);near(z.v,p.v0+2.55*r);near(z.v,z.vr);near(z.x,z.xr);near(z.applied,0);near(z.a,-2.45);
 const before=horizontal({...p,t:r-1e-7});assert.ok(Math.abs(before.x-z.x)<1e-6&&Math.abs(before.v-z.v)<1e-6);near(before.a,2.55);
});
test('exercise 05 and static state before/after removal; no unphysical reversal',()=>{
 for(const [F,a] of [[10.9,3],[4.9,0],[2.9,-1]])near(horizontal({...D[3],m:2,F,removeAt:5,t:0}).a1,a);
 const p={...D[3],F:2,v0:.5,removeAt:4};const z=horizontal({...p,t:3});
 near(z.v,0);near(z.a,0);near(z.friction,-2);near(horizontal({...p,t:5}).friction,0);
 near(horizontal({...D[3],mu:0,F:20,removeAt:0,t:5}).v,3);
});
test('example 4 and exercises 06/08: sliding directions and independent friction mode',()=>{
 let z=friction(D[4]);near(z.parallel,9.8);near(z.N,9.8*Math.sqrt(3));near(z.cases[0].a,2.9);near(z.cases[1].a,6.9);
 z=friction({...D[4],theta:45,frictionMode:'coefficient',mu:.2});near(z.cases[0].a,9.8*.8/Math.sqrt(2));
 z=friction({...D[4],f:3,t:3});near(z.cases[0].a,3.4);near(z.cases[1].a,6.4);near(z.cases[1].v,0);assert.ok(z.cases[1].ended);near(z.cases[1].observed,3/6.4);near(z.cases[0].friction,-3);near(z.cases[1].friction,3);
});
test('exercise 04 and 07: uphill deceleration, turning, equal-speed force',()=>{
 let z=uphill({...D[5],t:2});near(z.a,-4.9);near(z.turnTime,2);near(z.peak,9.8);near(z.v,0);
 z=uphill({...D[5],t:4});near(z.x,0);near(z.v,-9.8);
 z=uphill({...D[5],F:15.8,v0:0});near(z.a,3);near(z.parallel,9.8);
 z=uphill({...D[5],F:9.8});near(z.a,0);assert.equal(z.turnTime,Infinity)
});
test('parameter sweep: finite positions, nonnegative speed on horizontal and stop-limited friction paths',()=>{
 for(const theta of [0,1,30,60])for(const m of [.5,2,10])for(const v0 of [.5,3,12])for(const mu of [0,.25,1])for(const F of [0,4.9,60]){
  const h={...D[3],m,v0,mu,F,removeAt:2.5},k={...D[4],m,theta,v0,mu,frictionMode:'coefficient'},u={...D[5],m,theta,v0,F};
  for(const t of [0,.1,2.5,3,5,15]){
   let z=horizontal({...h,t});assert.ok(Number.isFinite(z.x)&&z.v>=-1e-8);near(z.net,m*z.a);
   for(const c of friction({...k,t}).cases){assert.ok(Number.isFinite(c.x));assert.ok(c.v*c.v0>=-1e-8);}
   z=uphill({...u,t});assert.ok(Number.isFinite(z.x+z.v+z.a));
   const ex=inclineExtent(5,u);assert.ok(-z.x>=ex.lo-1e-8&&-z.x<=ex.hi+1e-8);
  }
  for(const pts of [removalGraph(h)])assert.ok(pts.every(([t,v],i)=>Number.isFinite(v)&&v>=0&&(i===0||t>pts[i-1][0])));
 }
});
test('lesson 21 retains original simulator and provides four animated variants',async()=>{
 const {default:lessons}=await import('../src/lessons/mechanics.js');
 const l=lessons.find(x=>x.id===21);
 assert.equal(l.simulationLabel,'① 斜面上の運動');
 assert.deepEqual(l.controls.map(c=>c.id),['surface','muS','muK','m','theta','F','motion','v0','t']);
 assert.equal(l.variants.length,4);
 for(const [i,v] of l.variants.entries()){
  const p=Object.fromEntries(v.controls.map(c=>[c.id,c.value]));
  assert.ok(v.animation.restartOnParameterChange);
  assert.equal(v.controls.at(-1).maxFor(p),inclineDuration(i+2,p));
  assert.ok(v.readout(p).every(x=>x.value!=='—'));
  const noop=()=>{},graph={X:x=>x,Y:y=>y,poly:noop,top:0,bottom:10};
  const draw=new Proxy({ctx:{save:noop,restore:noop,translate:noop,rotate:noop},graph:()=>graph},{get:(t,k)=>t[k]??noop});
  v.draw(draw,p);
 }
});
test('zero initial speed and balanced force means no displacement, and maximum equal-speed force is reachable',()=>{
 const z=uphill({...D[5],v0:0,F:9.8,t:3});near(z.peak,0);near(z.x,0);
 const high=uphill({...D[5],m:10,theta:60});assert.ok(high.parallel<=100);
});

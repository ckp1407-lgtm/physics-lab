import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workDefaults as D,workState as state,workDuration,workRate} from '../src/work-lab-model.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('example 1 and exercises 01/02: positive, zero and negative work',()=>{
 near(state(1,D[1]).W,60);near(state(1,{...D[1],F:50,x:0}).W,0);near(state(1,{...D[1],F:30,x:5,theta:90}).W,0);
 near(state(1,{...D[1],theta:180}).W,-60);near(state(1,{...D[1],F:25,x:4}).W,100);near(state(1,{...D[1],F:30,x:6}).W,180);near(state(1,{...D[1],F:40,x:7.5}).W,300);
});
test('example 2 and exercise 05: constant-speed lift with zero net work',()=>{
 const z=state(2,D[2]);near(z.F,49);near(z.W,98);near(z.Wg,-98);near(z.total,0);near(state(2,{...D[2],h:4}).W,196);
 const q=state(2,{...D[2],m:10,h:3,T:6,t:6});near(q.F,98);near(q.W,294);near(q.P,49);near(q.speed,.5);near(q.nowW,294);
});
test('example 3: compare at same target and same time',()=>{
 let p=D[3],z=state(3,{...p,t:6});near(z.machines[0].P,40);near(z.machines[1].P,20);near(z.ratio,2);near(z.machines[0].W,240);near(z.machines[1].W,120);near(z.end,12);
 z=state(3,{...p,mode:'time',runTime:30,t:30});near(z.machines[0].W,1200);near(z.machines[1].W,600);
 z=state(3,{...p,WA:800,TA:4,WB:1200,TB:8,target:2400,t:16});near(z.machines[0].targetTime,12);near(z.machines[1].targetTime,16);near(z.machines[0].W,2400);
 z=state(3,{...p,WA:6000,TA:120,WB:6000,TB:120,mode:'time',runTime:300,t:300});near(z.machines[0].P,50);near(z.machines[0].W,15000);
});
test('example 4: work rate equals Fv',()=>{const z=state(4,{...D[4],t:10});near(z.P,60);near(z.W,600);near(z.distance,20);near(z.nowW,600)});
test('exercise 07: positive and negative work cancel',()=>{const z=state(5,{...D[5],t:5});near(z.normal,49);near(z.friction,9.8);near(z.W,98);near(z.Wf,-98);near(z.P,19.6);near(z.total,0)});
test('exercise 08: work along slope equals direct lift',()=>{const z=state(6,{...D[6],t:8});near(z.F,49);near(z.H,2);near(z.W,196);near(z.P,24.5);near(z.direct,196);near(z.Wg,-196);near(z.total,0)});
test('zero power, very slow machines and parameter sweep remain finite and stable',()=>{
 for(const WA of [0,1,240,10000])for(const WB of [0,1,240,10000])for(const TA of [.5,300]){
  const p={...D[3],WA,WB,TA,TB:300,target:10000},end=workDuration(3,p);assert.ok(end>0&&end<=3600);assert.ok(Number.isFinite(workRate(3,p)));
  for(const t of [0,end/2,end])for(const m of state(3,{...p,t}).machines)assert.ok(Number.isFinite(m.W)&&m.W>=0&&m.W<=p.target);
 }
 for(const k of [1,2,4,5,6])for(const T of [.5,60])for(const t of [0,T/2,T]){
  const z=state(k,{...D[k],T,t});near(z.nowW,z.W*t/T);near(z.P,z.W/T);assert.ok(Number.isFinite(z.x));if([2,5,6].includes(k))near(z.total,0);
 }
});
test('lesson 22 exposes six animated modes without changing lesson 23',async()=>{
 const {default:lessons}=await import('../src/lessons/energy.js');
 const l=lessons.find(x=>x.id===22);
 assert.equal(l.simulationLabel,'① 仕事の定義');
 const modes=[l,...l.variants];assert.equal(modes.length,6);assert.equal(lessons.find(x=>x.id===23).variants.length,2);
 for(const [i,v] of modes.entries()){
  const p=Object.fromEntries(v.controls.map(c=>[c.id,c.value]));
  assert.ok(v.animation.restartOnParameterChange);near(v.controls.at(-1).maxFor(p),workDuration(i+1,p));
  assert.ok(v.readout(p).every(x=>x.value!=='—'));
  const noop=()=>{},graph={X:x=>x,Y:y=>y,poly:noop,top:0,bottom:10};
  const draw=new Proxy({ctx:{save:noop,restore:noop,translate:noop,rotate:noop},graph:()=>graph},{get:(t,k)=>t[k]??noop});
  v.draw(draw,p);
 }
});

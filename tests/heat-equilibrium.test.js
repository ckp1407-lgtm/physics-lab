import test from 'node:test';
import assert from 'node:assert/strict';
import {heatEquilibrium,mixWater,measureMetal,thermalBalance,contactState,mixingState,metalState,targetMin,targetMax} from '../src/lessons/heat-equilibrium.js';
const initial=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);

test('第31講①：初期温度、熱平衡温度、途中の熱量保存',()=>{
 const p=initial(heatEquilibrium);
 for(const progress of [0,1,25,50,90,100]){
  const z=contactState({...p,progress});
  near(z.tf,60);near(z.Q,16800);
  near(z.C1*(p.tA-z.currentA),z.currentQ);
  near(z.C2*(z.currentB-p.tB),z.currentQ);
  near(z.C1*z.currentA+z.C2*z.currentB,z.C1*p.tA+z.C2*p.tB);
  if(progress===0){near(z.currentA,80);near(z.currentB,20)}
  if(progress===100){near(z.currentA,60);near(z.currentB,60)}
 }
});
test('第31講①：質量と比熱の変更、任意比熱、熱容量が支配する温度',()=>{
 const p={...initial(heatEquilibrium),typeA:'custom',customA:.8,mA:150,typeB:'oil',mB:240};
 const z=contactState({...p,progress:100});
 near(z.C1,120);near(z.C2,504);
 near(z.tf,thermalBalance(150,.8,80,240,2.1,20).tf);
 assert.ok(z.tf<50&&z.tf>20);
 for(const typeA of ['water','oil','iron','aluminum','copper','custom'])for(const typeB of ['water','oil','iron','aluminum','copper','custom']){
  for(const progress of [0,33.3,100]){
   const q={...p,typeA,typeB,mA:1000,mB:50,customA:10,customB:.1,tA:95,tB:0,progress},x=contactState(q);
   assert.ok(x.currentA>=x.currentB-1e-10&&x.currentA<=95&&x.currentB>=0);
   near(x.C1*(q.tA-x.currentA),x.C2*(x.currentB-q.tB));
  }
 }
});
test('第31講②：正方向・逆算モード、混合中の質量と熱量の保存',()=>{
 const p=initial(mixWater);
 for(const mode of ['forward','inverse'])for(const progress of [0,20,50,100]){
  const z=mixingState({...p,mode,progress});
  near(z.tf,mode==='forward'?60:40);near(z.mb,mode==='forward'?100:400);
  near(z.Q,mode==='forward'?16800:33600);
  near(z.hotRemaining+z.coldRemaining+z.mixedMass,z.total);
  near(4.2*p.mA*(progress/100)*(p.tA-z.tf),z.currentQ);
  near(4.2*z.mb*(progress/100)*(z.tf-p.tB),z.currentQ);
 }
});
test('第31講②：逆算の境界条件と目標温度の補正',()=>{
 for(const tA of [40,95])for(const tB of [0,35])for(const target of [-100,1000]){
  const p={...initial(mixWater),mode:'inverse',tA,tB,target};
  mixWater.normalize(p);assert.ok(p.target>=targetMin(p)&&p.target<=targetMax(p));
  const z=mixingState(p);assert.ok(Number.isFinite(z.mb)&&z.mb>0);near(z.tf,p.target);
 }
});
test('第31講③：金属の投入と測定、未測定時の解答非表示、比熱の答え合わせ',()=>{
 const p=initial(measureMetal);
 let z=metalState(p);assert.equal(z.ready,false);near(z.currentB,20);assert.equal(measureMetal.readout(p).at(-1).value,'未測定');
 z=metalState({...p,progress:18});near(z.currentA,80);near(z.currentB,20);
 for(const sample of ['A','B','C'])for(const progress of [19,50,100]){
  const q={...p,sample,progress},x=metalState(q);
  near(x.C1*(q.tA-x.currentA),x.currentQ);near(x.C2*(x.currentB-q.tB),x.currentQ);
  if(progress===100){near(x.currentA,x.tf);near(x.currentB,x.tf);assert.equal(x.ready,true);}
 }
 const finished={...p,progress:100,guess:'.9'};z=metalState(finished);near(z.tf,27.5);near(z.Q,4725);
 near(150*4.2*(27.5-20)/(100*(80-27.5)),.9);
 assert.equal(measureMetal.answerExercise.check(finished),'正解！');
 assert.notEqual(measureMetal.answerExercise.check({...finished,guess:'.45'}),'正解！');
 assert.match(measureMetal.answerExercise.solution(finished).at(-1),/0\.9.*アルミニウム/);
 const restarted={...finished,progress:0,feedback:'正解！',revealed:true};measureMetal.normalize(restarted);
 assert.equal(restarted.guess,'');assert.equal(restarted.feedback,'');assert.equal(restarted.revealed,false);
});

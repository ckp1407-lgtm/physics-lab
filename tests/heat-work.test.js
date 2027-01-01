import test from 'node:test';
import assert from 'node:assert/strict';
import {heatWork,firstLaw,heatEngine,jouleState,firstLawState,gasParticlePositions,engineState} from '../src/lessons/heat-work.js';
const initial=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);

test('第32講①：おもりの位置エネルギーと水の仕事、温度上昇、巻き戻し中の保存',()=>{
 const p=initial(heatWork);
 let z=jouleState(p);near(z.total,3920);near(z.deltaT,3920/840);near(z.finalTemp,20+3920/840);
 near(z.current,0);near(z.currentTemp,20);
 const a=jouleState({...p,n:2,progress:40}),b=jouleState({...p,n:2,progress:45});
 near(a.current,196);near(b.current,196);assert.equal(b.rewinding,true);assert.ok(b.dropFraction<a.dropFraction);
 for(const n of [1,2,20,30]){
  const q={...p,n};let previous=-1;
  for(let progress=0;progress<=100;progress+=.25){
   const s=jouleState({...q,progress});assert.ok(s.current>=previous-1e-8);previous=s.current;
   assert.ok(s.dropFraction>=0&&s.dropFraction<=1+1e-8);near(s.current,(s.currentTemp-p.T)*p.mw*4.2);
   if(progress===100){near(s.dropFraction,1);near(s.current,s.total);assert.equal(s.rewinding,false)}
  }
  const last=jouleState({...q,progress:99.999});assert.ok(last.dropFraction>.99);
 }
 const extreme=jouleState({...p,m:20,h:3,n:30,mw:100,T:30,g:10,progress:100});
 near(extreme.total,18000);assert.ok(extreme.finalTemp<100);
 const rounded={...p,n:3.6};heatWork.normalize(rounded);assert.equal(rounded.n,4);
});

test('第32講②：吸熱・放熱・圧縮・膨張の符号と内部エネルギー、粒子位置',()=>{
 const p=initial(firstLaw);near(firstLawState(p).finalU,2700);
 for(const u of [1800,2000,5000])for(const q of [-800,0,500,1000])for(const w of [-800,0,200,800]){
  let phase=-1;for(const progress of [0,10,50,99,100]){
   const par={...p,u,q,w,progress},z=firstLawState(par);
   near(z.currentDU,z.currentQ+z.currentW);near(z.currentU,u+z.currentDU);near(z.finalU,u+q+w);
   assert.ok(z.currentU>0&&z.phase>=phase);phase=z.phase;near(z.speedRatio,Math.sqrt(z.currentU/u));
   for(const pos of gasParticlePositions(par))assert.ok(pos.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
   if(q+w===0){near(z.currentU,u);near(z.speedRatio,1);near(z.phase,7*progress/100)}
  }
 }
 assert.notDeepEqual(gasParticlePositions(p),gasParticlePositions({...p,progress:50}));
});

test('第32講③：3計算モード・境界・途中のエネルギー収支',()=>{
 const p=initial(heatEngine);
 for(const mode of ['heat','eff','work']){
  const z=engineState({...p,mode});near(z.W,400);near(z.Q,600);near(z.eff,40);
  for(const q0 of [100,1000,5000])for(const v of [.1,1,40,99.9,4999])for(const progress of [0,25,100]){
   const par={...p,mode,q0,q:v,w:v,eff:v,progress},e=engineState(par);
   near(e.Q+e.W,e.Q0);near(e.currentQ+e.currentW,e.currentQ0);
   near(e.eff,100*e.W/e.Q0);assert.ok(e.eff>0&&e.eff<100);
   assert.ok(e.W>0&&e.Q>0&&e.currentQ>=0&&e.currentW>=0);
  }
 }
 let par={...p,mode:'eff',eff:25};heatEngine.normalize(par);near(par.q,750);near(par.w,250);
 par.mode='work';heatEngine.normalize(par);near(par.eff,25);
 par.w=350;heatEngine.normalize(par);near(par.eff,35);near(par.q,650);
 par.mode='heat';near(engineState(par).W,350);
 par.q0=100;heatEngine.normalize(par);near(par.q,99);near(par.w,1);
});

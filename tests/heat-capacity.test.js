import test from 'node:test';
import assert from 'node:assert/strict';
import {heating,compareHeat,measureHeat,heatingState,compareHeatState,experimentState} from '../src/lessons/heat-capacity.js';
const initial=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
test('第30講①：加熱・冷却、熱量から温度と初期値・目標温度から熱量',()=>{
 const p=initial(heating);
 for(const progress of [0,25,50,100]){
  const z=heatingState({...p,progress});
  near(z.capacity,840);near(z.delta,10);near(z.target,30);near(z.currentT,20+progress/10);near(z.currentQ,84*progress);
 }
 let z=heatingState({...p,m:500,t:20,Q:84000,progress:100});
 near(z.Q,84000);near(z.target,60);
 z=heatingState({...p,type:'iron',m:250,t:80,action:'cool',mode:'target',target:30});
 near(z.delta,-50);near(z.signedQ,-5625);
 z=heatingState({...p,type:'custom',custom:.4,m:250,t:80,action:'cool',mode:'target',target:30});
 near(z.signedQ,-5000);near(z.target,30);
});
test('第30講①：状態変化を扱わない温度制約・ゼロ熱量・任意比熱',()=>{
 const p=initial(heating);
 for(const type of ['water','iron','oil','aluminum','custom'])for(const t of [0,100])for(const action of ['heat','cool']){
  const z=heatingState({...p,type,action,t,Q:1e9,progress:100});
  assert.ok(z.target>=0&&z.target<=100);near(z.Q,Math.abs(z.delta)*z.capacity);
  near(z.currentT,action==='heat'?100:0);
 }
 const z=heatingState({...p,Q:0,progress:100});near(z.progress,0);near(z.currentT,20);
});
test('第30講②：教材例の水・油、独立した質量・比熱・初期温度、共通熱量の制約',()=>{
 const p=initial(compareHeat);
 let z=compareHeatState({...p,progress:100});
 near(z.a.capacity,420);near(z.b.capacity,210);near(z.a.delta,2);near(z.b.delta,4);near(z.a.currentT,22);near(z.b.currentT,24);
 z=compareHeatState({...p,mA:200,progress:50});near(z.a.currentT,20.5);near(z.b.currentT,22);near(z.currentQ,420);
 z=compareHeatState({...p,tA:99,Q:900,progress:100});near(z.Q,420);near(z.a.currentT,100);near(z.b.currentT,22);
 z=compareHeatState({...p,typeB:'custom',customB:.4,mB:400,tB:10,Q:1600,progress:100});
 near(z.b.capacity,160);near(z.b.currentT,20);
});
test('第30講③：演習8の5測定点と2点差、非表示・表示、測定途中の選択',()=>{
 const p=initial(measureHeat);let z=experimentState(p);
 assert.deepEqual(z.points.map(x=>[x.Q,x.t]),[[0,20],[800,25],[1600,30],[2400,35],[3200,40]]);
 near(z.dq,1600);near(z.dt,10);near(z.dq/z.dt,160);near(z.dq/z.dt/p.m,.4);
 assert.equal(measureHeat.readout(p).length,2);
 assert.equal(measureHeat.readout({...p,revealed:true}).length,4);
 z=experimentState({...p,m:800});near(z.points[4].t,30);
 z=experimentState({...p,count:1});assert.equal(z.ready,false);assert.deepEqual(z.selected,[]);
 z=experimentState({...p,count:4,selected:[3,1]});assert.equal(z.ready,true);near(z.dt,10);
 z=experimentState({...p,t:99,m:50,step:10000});near(z.step,5);near(z.points[4].t,100);
});

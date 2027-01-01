import test from 'node:test';
import assert from 'node:assert/strict';
import {propagationState,readingState,waveTypeState,waveTypeMaxTime,translationState,propagation} from '../src/lessons/wave-propagation.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test('第33講①：波の先端と各点の振動開始・媒質の位置',()=>{
 for(const v of [.5,1,2,3]){
  const initial=propagationState({v,A:2,t:0});
  assert.deepEqual(initial.started,['A']);
  for(let x=0;x<=4;x++){
   const z=propagationState({v,A:2,t:x/v});
   near(z.points[x].arrival,x/v);near(z.points[x].y,0);
   assert.equal(z.started.length,x+1);
   const peak=propagationState({v,A:2,t:(x+1)/v});
   near(peak.points[x].y,2);near(peak.points[x].x,x);
   const end=propagationState({v,A:2,t:(x+2)/v});
   near(end.points[x].y,0);
  }
 }
});

test('第33講②：山・谷・変位0と最大最小差',()=>{
 const expected=[0,2,0,-2,0,2,0,-2,0];
 for(let x=0;x<=8;x++)near(readingState({A:2,x}).y,expected[x]);
 const r=readingState({A:3,x:3});near(r.difference,6);near(r.trough,-3);
 assert.deepEqual(r.crests,[1,5]);assert.deepEqual(r.troughs,[3,7]);
 assert.deepEqual(r.zeros,[0,2,4,6,8]);
});

test('第33講③：パルス・連続波の移動と波源からの発生',()=>{
 const p={A:2,v:1,t:2,kind:'pulse',mode:'example'};
 let r=waveTypeState(p);near(r.peak,6);near(r.displacement(6),2);near(r.displacement(4),0);
 r=waveTypeState({...p,kind:'continuous',t:0});assert.equal(r.crests.length,4);assert.equal(r.troughs.length,4);
 r=waveTypeState({...p,kind:'continuous'});assert.equal(r.crests.length,4);assert.equal(r.troughs.length,4);
 near(r.displacement(2.75),2);
 r=waveTypeState({...p,mode:'source',t:0});assert.equal(r.peak,null);near(r.displacement(0),0);
 r=waveTypeState({...p,mode:'source',t:2});near(r.peak,1);near(r.displacement(1),2);near(r.displacement(2),0);near(r.displacement(5),0);
 r=waveTypeState({...p,mode:'source',kind:'continuous',t:3});assert.equal(r.crests.length,1);assert.equal(r.troughs.length,1);near(r.displacement(4),0);
 for(const v of [.5,1,3])for(const mode of ['example','source'])for(const kind of ['pulse','continuous']){
  const p={A:4,v,mode,kind};const t=waveTypeMaxTime(p);assert.ok(t<=28);
  const r=waveTypeState({...p,t});assert.ok(Number.isFinite(r.distance));assert.ok(Number.isFinite(r.displacement(r.xmax)));
 }
});

test('第33講④：三角形パルスの山と固定された媒質の点',()=>{
 const expected=[0,0,3,0,0];
 for(let t=0;t<=4;t++){
  const r=translationState({A:3,v:1,x:4,t});near(r.peak,2+t);near(r.observedY,expected[t]);near(r.distance,t);
 }
 const q=translationState({A:4,v:2,x:7,t:4});assert.ok(q.xmax>=11);near(q.originalPointY,0);
 assert.equal(propagation.variants.length,3);
});

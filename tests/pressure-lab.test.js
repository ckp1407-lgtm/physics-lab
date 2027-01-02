import test from 'node:test';
import assert from 'node:assert/strict';
import mechanics from '../src/lessons/mechanics.js';
import {pressureDensity,waterColumn,loadedFloat,pressureState,orientationState,densityState,waterColumnState,loadedFloatState,loadMax} from '../src/lessons/pressure-lab.js';
const defaults=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
function draw(l,p){
 const arrows=[],lines=[],texts=[],circles=[];
 const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 const d={ctx,arrow:(x,y,u,v,c)=>arrows.push({x,y,u,v,c,len:Math.hypot(u-x,v-y)}),line:(x,y,u,v,c)=>lines.push({x,y,u,v,c}),text:(x,y,label)=>texts.push({x,y,label}),circle:(x,y,r,c)=>circles.push({x,y,r,c})};
 for(const f of ['path','rect','ground'])d[f]=()=>{};
 l.draw(d,p);return {arrows,lines,texts,circles};
}
test('第18講：5種類の順番と、既存の③④の初期値・アニメーション',()=>{
 const l=mechanics.find(x=>x.id===18),[b,c,d,e]=l.variants;
 assert.equal(b.simulationLabel,waterColumn.simulationLabel);assert.equal(e.simulationLabel,loadedFloat.simulationLabel);assert.equal(l.simulationLabel,'① 圧力と密度');
 assert.equal(c.simulationLabel,'③ 水圧と浮力');assert.deepEqual(defaults(c),{h:.5,w:.6,area:.1,rho:1000});
 assert.equal(d.simulationLabel,'④ 浮く・沈む');assert.equal(d.animation.key,'t');assert.equal(defaults(d).rhoObject,600);
});
test('第18講①：面積を半分、直方体の向き、密度、矢印の縮尺',()=>{
 const p=defaults(pressureDensity),q=pressureState(p);near(q.P,2000);
 const a=draw(pressureDensity,p).arrows[0].len;
 const half=pressureDensity.actionButtons[0];half.run(p);near(p.S,.015);near(pressureState(p).P,4000);near(draw(pressureDensity,p).arrows[0].len,a);
 const stronger={...p,F:120};near(draw(pressureDensity,stronger).arrows[0].len,pressureDensity.vectorScales(stronger)[0].scale*120);
 assert.equal(half.disabledWhen({...p,S:.001}),true);
 for(const [face,P] of [['ab',2940],['ac',1960],['bc',980]]){
  const z=orientationState({...p,face});near(z.P,P);near(z.F,58.8);near(z.V,.006);
 }
 near(densityState(p).rho,1000);near(densityState({...p,V:.001}).rho,2000);
});
test('第18講②：水柱の重さ、単位、面積に依存しない水圧、0の境界',()=>{
 const p=defaults(waterColumn),q=waterColumnState(p);
 near(q.V,.06);near(q.m,60);near(q.W,588);near(q.P,19600);near(q.total,119600);
 const b=waterColumnState({...p,S:.06});near(b.W,2*q.W);near(b.P,q.P);
 for(const x of [{...p,h:0},{...p,g:0}]){const z=waterColumnState(x);near(z.P,0);near(z.total,p.p0)}
 const a=draw(waterColumn,p);assert.equal(a.circles.length,2);near(a.circles[0].x,a.circles[1].x);assert.ok(a.circles[0].y<a.circles[1].y);
 const z=draw(waterColumn,{...p,p0:0});near(z.circles[0].y,z.circles[1].y);
});
test('第18講⑤：浮体のつり合い、限界、沈む場合、追加可能な質量',()=>{
 const p=defaults(loadedFloat),q=loadedFloatState(p);
 near(q.m,.8);near(q.total,1.2);near(q.h,.12);near(q.exposed,.08);near(q.F,11.76);near(q.net,0);near(q.maxLoad,1.2);
 assert.equal(q.state,'float');near(loadMax(p),2);
 assert.equal(loadedFloat.actionButtons,undefined);
 const limit=loadedFloatState({...p,load:1.2});assert.equal(limit.state,'limit');near(limit.exposed,0);near(limit.net,0);
 const sink=loadedFloatState({...p,load:1.3});assert.equal(sink.state,'sink');near(sink.h,p.H);near(sink.net,-.98);
 assert.ok(loadedFloatState({...p,rhoObject:1500}).margin<0);
 assert.equal(loadedFloatState({...p,rhoObject:1000,load:0}).state,'limit');
 assert.equal(loadedFloatState({...p,rhoObject:1500,load:0}).state,'sink');
 const bigger={...p,H:1.5,S:.2,rho:1300,rhoObject:100};assert.ok(loadMax(bigger)>=loadedFloatState(bigger).maxLoad);
 const a=draw(loadedFloat,{...p,load:0}).arrows,b=draw(loadedFloat,{...p,load:.4}).arrows,c=draw(loadedFloat,{...p,load:1.3}).arrows;
 near(a[0].len,a[1].len);near(b[0].len,b[1].len);near(b[0].len/a[0].len,1.5);assert.ok(c[0].len>c[1].len);
});

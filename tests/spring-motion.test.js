import test from 'node:test';
import assert from 'node:assert/strict';
import {verticalSpringMotion,naturalLength} from '../src/spring-motion.js';
import energy from '../src/lessons/energy.js';
import {C} from '../src/draw.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const p={m:1,k:49,x0:0,v0:0,direction:'down',t:0};
const q=p0=>verticalSpringMotion({...p,...p0});
test('第26講：自然長から静かに放す場合、つり合いの位置・最高点・最低点・エネルギー',()=>{
 const z=q({});near(z.eq,.2);near(z.xmin,0);near(z.xmax,.4);near(z.vmax,1.4);near(z.period,2*Math.PI/7);
 const a=q({t:z.period/4});near(a.x,.2);near(a.v,1.4);near(a.Fnet,0);near(a.Ug,-1.96);near(a.Us,.98);near(a.K,.98);near(a.E,0);
 const b=q({t:z.period/2});near(b.x,.4);near(b.v,0);near(b.Ug,-3.92);near(b.Us,3.92);near(b.a,-9.8);
 const c=q({t:100});near(c.t,z.duration);near(c.x,0);near(c.v,0);
});
test('第26講：縮み・初速度・負の力学的エネルギー・静止の場合',()=>{
 const a=q({x0:-.4});near(a.Fg,9.8);near(a.Fs,19.6);near(a.Fnet,29.4);assert.ok(a.Ug>0);
 const b=q({x0:.2});assert.ok(b.still);near(b.duration,0);near(b.E,-.98);near(b.a,0);near(b.vmax,0);
 const c=q({v0:2,direction:'up'});near(c.v,-2);near(c.K,2);near(c.E,2);
 assert.ok(q({v0:2,direction:'down'}).v>0);
});
test('第26講：162条件×21時刻で力学的エネルギー保存、運動方程式、範囲を検証',()=>{
 for(const m of [.5,1,3])for(const k of [20,49,200])for(const x0 of [-.4,0,.8])for(const v0 of [0,1,2])for(const direction of ['up','down']){
  const p={m,k,x0,v0,direction,t:0},z=verticalSpringMotion(p);
  for(let i=0;i<=20;i++){
   const a=verticalSpringMotion({...p,t:z.duration*i/20});
   for(const n of Object.values(a))if(typeof n==='number')assert.ok(Number.isFinite(n));
   near(a.Ug+a.Us+a.K,a.E);assert.equal(a.E,z.E);near(a.Fg+a.Fs,m*a.a);
   near(a.Fs,-k*a.x);near(a.Ug,-m*9.8*a.x);
   assert.ok(a.K>=0&&a.Us>=0&&a.length>0);assert.ok(a.x>=a.xmin-1e-8&&a.x<=a.xmax+1e-8);
   assert.ok(Math.abs(a.v)<=a.vmax+1e-8);near(a.scale,z.scale);near(a.forceMax,z.forceMax);
  }
 }
 // Sweep the full m/k ratio range to check that the attached spring remains
 // positive in length, even at the largest amplitude allowed by the sliders.
 for(let i=0;i<=2000;i++){
  const ratio=.0025+(.15-.0025)*i/2000;
  const m=ratio*20,k=20;
  for(const x0 of [-.4,.8]){
   const a=verticalSpringMotion({m,k,x0,v0:2,direction:'up',t:0});
   assert.ok(naturalLength+a.xmin>0);
  }
 }
});
test('第26講：従来の横ばねを維持し、鉛直ばねは同じ作用線上に力を描画する',()=>{
 const l=energy.find(l=>l.id===26),v=l.variants[0];
 assert.equal(l.simulationLabel,'① 水平方向のばね');assert.equal(v.simulationLabel,'② 鉛直方向のばね');
 assert.equal(l.readout({k:100,x:.2,mode:'compress'})[1].value,'2');
 assert.equal(v.metricSections.reduce((n,x)=>n+x[1],0),v.readout(p).length);
 const draw=p=>{
  const f={arrows:[],lines:[],rects:[],paths:[]};
  const d={arrow:(...a)=>f.arrows.push(a),line:(...a)=>f.lines.push(a),rect:(...a)=>f.rects.push(a),path:(...a)=>f.paths.push(a),text:()=>{}};
  v.draw(d,p);return f;
 };
 const z=q({}),a=draw({...p,t:z.period/4}),b=draw({...p,t:z.period/2});
 for(const f of [a,b]){
  const [g,s]=f.arrows;
  assert.equal(g[4],C.green);assert.equal(s[4],C.orange);
  near(g[0],g[2]);near(g[0],s[0]);near(g[1],s[1]);near(s[0],s[2]);
  assert.ok(g[3]>g[1]&&s[3]<s[1]);
 }
 assert.ok(b.rects[0][1]>a.rects[0][1]);assert.deepEqual(a.lines.slice(0,2),b.lines.slice(0,2));
 const compression=draw({...p,x0:-.4}),g=compression.arrows[0],s=compression.lines.find(x=>x[4]===C.orange&&x[5]===2.4);
 near(g[0],s[0]);near(g[1],s[1]);near(g[0],s[2]);assert.ok(s[3]>s[1]);
 // A negative conserved total has a leftward bar and does not change with time.
 const neg={...p,x0:.15},f1=draw(neg),f2=draw({...neg,t:.1});
 const bar=f=>f.rects.find(r=>r[4]===C.purple);
 assert.deepEqual(bar(f1),bar(f2));assert.ok(bar(f1)[0]<292);near(bar(f1)[0]+bar(f1)[2],292);
});

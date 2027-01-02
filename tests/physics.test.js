import test from 'node:test';
import assert from 'node:assert/strict';
import {vector,add,magnitude,friction,buoyancy,floatingState,energyK,energyU,springU,equilibrium,pulse,sine,reflectedPulse} from '../src/physics.js';
import mechanics from '../src/lessons/mechanics.js';
import energy from '../src/lessons/energy.js';
import heat from '../src/lessons/heat.js';
import waves from '../src/lessons/waves.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);
test('直交する力、逆向きの力',()=>{near(magnitude(add(vector(3,0),vector(4,90))),5);near(magnitude(add(vector(10,30),vector(10,210))),0)});
test('静止摩擦・限界・動摩擦',()=>{const f=F=>friction(2,10,F,.5,.3);near(f(5).resist,5);assert.equal(f(10).sliding,false);near(f(11).resist,6);near(f(11).net,5);near(friction(2,10,0,.5,.3,true).net,-6)});
test('水圧と浮力: 深度に依らない差、部分水没',()=>{const a=buoyancy(1000,10,.5,1,.1),b=buoyancy(1000,10,2,1,.1),c=buoyancy(1000,10,-.5,1,.1);near(a.B,1000);near(b.B,a.B);near(c.B,500);near(c.F1,0)});
test('エネルギー',()=>{near(energyK(2,4),16);near(energyU(2,10,4),80);near(springU(100,.2),2)});
test('熱平衡',()=>{let t=equilibrium(200,4.2,80,100,4.2,20);near(t,60);near(200*4.2*(80-t),100*4.2*(t-20))});
test('正弦波とパルス波',()=>{near(pulse(8,8,4,3),3);near(pulse(10,8,4,3),0);near(sine(1,0,2,4,2),2);near(sine(1,2,2,4,2),2)});
test('39講例題2：0.50秒後の入射・反射・合成波',()=>{const p={speed:2,A:3,width:4};const exp=[[7,0,0,0],[8,1.5,0,1.5],[9,3,0,3],[10,1.5,1.5,3]];for(const [x,i,r,z] of exp){const a=reflectedPulse(x,.5,p);near(a.inc,i);near(a.ref,r);near(a.sum,z)}near(reflectedPulse(10,1,p).sum,6);near(reflectedPulse(10,1,{...p,A:-3}).sum,-6);near(reflectedPulse(10,3,p).sum,0)});
test('定在波の節と腹',()=>{const f=(x,t)=>sine(x,t,2,4,2)+sine(x,t,2,4,2,-1);for(const t of [0,.2,.5,1.2]){near(f(0,t),0);near(f(2,t),0)}near(f(1,0),4)});
test('全27講のIDと初期値・最小値・最大値での描画・結果チェック',()=>{
 const all=[...mechanics,...energy,...heat,...waves];assert.deepEqual(all.map(l=>l.id),Array.from({length:27},(_,i)=>i+13));
 const ctx=new Proxy({}, {get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)});
 function numbers(...xs){for(const x of xs.flat(Infinity))if(typeof x==='number')assert.ok(Number.isFinite(x),'非有限描画座標')}
 const graph=()=>({X:x=>(numbers(x),x),Y:y=>(numbers(y),y),top:35,bottom:335,left:70,right:570,series:(f,c,d,a=0,b=10)=>{for(let i=0;i<=10;i++)numbers(f(a+(b-a)*i/10))},poly:p=>numbers(p)});
 const d={ctx,graph};for(const f of ['text','line','path','rect','circle','arrow','box','ground','spring','bars'])d[f]=(...xs)=>numbers(xs);
 for(const l of all.flatMap(lecture=>[lecture,...(lecture.variants||[])])){
  const p=Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
  const cases=[p];
  for(const c of l.controls){assert.ok(c.options||c.min<=c.value&&c.value<=c.max);for(const v of c.options?c.options.map(o=>o[0]):[c.min,c.max])cases.push({...p,[c.id]:v})}
  // Exercise each conditional branch and its slider extrema.
  for(const c of l.controls.filter(x=>x.options))for(const [v] of c.options)for(const k of l.controls.filter(x=>!x.options))for(const n of [k.min,k.max])cases.push({...p,[c.id]:v,[k.id]:n});
  for(const p of cases){const r=l.readout(p);assert.ok(r.length>=2,`lecture ${l.id}`);for(const m of r)assert.notEqual(m.value,'—',`lecture ${l.id}`);l.draw(d,p)}
 }
});

test('力のつり合い・作用反作用：同一直線上に描画する',()=>{
 const arrows=(lecture,p={})=>{
  const base=mechanics.find(l=>l.id===lecture),l=lecture===16||lecture===19?base.variants[lecture===16?2:1]:base,result=[];
  const d={arrow:(x,y,u,v,c)=>result.push({x,y,u,v,c})};
  for(const f of ['ground','box','text','line','circle','spring','rect','path'])d[f]=()=>{};
  l.draw(d,{...Object.fromEntries(l.controls.map(c=>[c.id,c.value])),...p});
  return result;
 };
 const collinear=(a,b)=>{near(a.y,a.v);near(b.y,b.v);near(a.y,b.y)};
 for(const f of [0,1,10,20]){
  let [a,b]=arrows(14,{f1:f,f2:f});collinear(a,b);near(a.x,b.x);near(a.u-a.x,b.x-b.u);
  for(const mode of ['push','pull','wall']){
   if(f===0){assert.equal(arrows(15,{F:f,mode}).length,0);continue;}
   [a,b]=arrows(15,{F:f,mode});collinear(a,b);near(a.u-a.x,b.x-b.u);
   if(mode!=='pull')near(a.x,b.x);
   else assert.ok(a.x<b.x);
   assert.ok(mode!=='pull'?a.u<=a.x:a.u>=a.x);
  }
 }
 let [a,b]=arrows(16);near(a.x,b.x);near(a.u,a.x);near(b.u,b.x);near(a.v-a.y,b.y-b.v);
 [a,b]=arrows(19);collinear(a,b);near(a.x,b.x);
 let [f0,f1,f2]=arrows(20);collinear(f0,f1);collinear(f1,f2);near(f1.x,f2.x);near(f1.u-f1.x,f2.x-f2.u);
});

test('第18講：浮いている物体の高さ・重力と浮力',()=>{
 const a=floatingState(1000,600,.8,.1,1.5);
 assert.equal(a.state,'floating');
 near(a.submerged,.48);near(a.exposed,.32);near(a.fraction,.6);
 near(a.mass,48);near(a.weight,470.4);near(a.buoyancy,a.weight);
 near(a.equilibriumDepth,-.32);near(a.initialBuoyancy,784);near(a.net,0);
 for(const h of [-.5,0,1.5,3])for(const area of [.01,.1,.2]){
  const b=floatingState(1000,600,.8,area,h);
  near(b.exposed,a.exposed);near(b.submerged,a.submerged);
  near(b.buoyancy,b.weight);
  near(b.initialBuoyancy,buoyancy(1000,9.8,h,.8,area).B);
 }
});
test('第18講：完全水没・密度が等しい・沈む・空中から放す',()=>{
 const n=floatingState(1000,1000,.8,.1,3);
 assert.equal(n.state,'neutral');near(n.exposed,0);near(n.initialNet,0);near(n.net,0);assert.equal(n.equilibriumDepth,null);
 const b=floatingState(1000,1500,.8,.1,3);
 assert.equal(b.state,'sinking');near(b.exposed,0);near(b.fraction,1);near(b.net,-392);assert.equal(b.equilibriumDepth,null);
 const dry=floatingState(1000,600,.2,.1,-.5);near(dry.initialBuoyancy,0);near(dry.initialNet,-dry.weight);
 const worse=floatingState(1300,600,1.5,.2,-.5);near(worse.exposed,1.5*(1-600/1300));
});

test('第21講：物体が斜面に沿って実際に移動し、床と力の方向は保たれる',()=>{
 const l=mechanics.find(l=>l.id===21),p=Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
 const frame=(params)=>{
  const f={arrows:[],boxes:[],lines:[],rotation:0};
  const d={ctx:{save(){},restore(){},translate(){},rotate(a){f.rotation=a}},arrow:(...a)=>f.arrows.push(a),box:(...a)=>f.boxes.push(a),line:(...a)=>f.lines.push(a)};
  for(const k of ['text','circle','path','ground'])d[k]=()=>{};
  l.draw(d,{...p,...params});return f;
 };
 for(const theta of [0,30,60]){
  const a=frame({theta,F:12,t:0}),b=frame({theta,F:12,t:2});
  assert.ok(b.boxes[0][0]>a.boxes[0][0]);near(a.boxes[0][1],b.boxes[0][1]);
  near(a.rotation,theta*Math.PI/180);near(a.rotation,b.rotation);
  assert.deepEqual(a.lines[0],b.lines[0]); // floor stays fixed
  const dx=b.arrows[0][0]-a.arrows[0][0],dy=b.arrows[0][1]-a.arrows[0][1];
  assert.ok(dx>0);near(dy,dx*Math.tan(a.rotation)); // force origins translate along the plane
  near(a.arrows[0][3]-a.arrows[0][1],b.arrows[0][3]-b.arrows[0][1]);
  assert.deepEqual(a.arrows.slice(3),b.arrows.slice(3)); // gravity decomposition remains fixed
 }
});

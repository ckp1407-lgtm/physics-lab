import test from 'node:test';
import assert from 'node:assert/strict';
import mechanics from '../src/lessons/mechanics.js';
import {combineForces,splitForce} from '../src/lessons/force-representation.js';
import {twoForceBalance,stackForces} from '../src/lessons/force-balance.js';
import {staticFrictionState,kineticFrictionState,frictionGraphState,frictionMotion} from '../src/lessons/friction-lab.js';
import {pressureState,loadedFloatState} from '../src/lessons/pressure-lab.js';
import {buoyancy,G} from '../src/physics.js';
import {horizontalAt} from '../src/surface-motion.js';
import {floatingState} from '../src/physics.js';
import {Draw} from '../src/draw.js';

const modes=id=>{const l=mechanics.find(l=>l.id===id);return [l,...l.variants]};
const defaults=m=>Object.fromEntries(m.controls.map(c=>[c.id,c.value]));
const selected=(id,i,label)=>{
 const m=modes(id)[i-1],p=defaults(m),a=m.actionButtons.find(a=>a.problemPreset&&a.label(p)===label);
 assert.ok(a,'missing '+id+' '+i+' '+label);a.run(p);m.normalize?.(p);return p;
};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
test('第13〜21講: 全プリセットが有効な入力になり、順番を維持し、同じ状態を再現する',()=>{
 const total=[];
 for(let id=13;id<=21;id++){
  let count=0;
  for(const m of modes(id)){
   const found=m.actionButtons.filter(a=>a.problemPreset),p=defaults(m);
   assert.ok(found.length,id+' '+m.simulationLabel);assert.equal(new Set(m.actionButtons.map(a=>a.id)).size,m.actionButtons.length);
   let previous=0;
   for(const a of found){
    assert.equal(a.pauseAnimation,true);
    const label=a.label(p),match=label.match(/^(例題|演習)(\d+)/);assert.ok(match,label);
    const order=(match[1]==='演習'?100:0)+Number(match[2]);assert.ok(order>=previous,label);previous=order;
    const q=defaults(m),dirty=Object.fromEntries(m.controls.map(c=>[c.id,c.options?c.options.at(-1)[0]:c.max]));
    a.run(q);a.run(dirty);m.normalize?.(q);m.normalize?.(dirty);
    for(const c of m.controls){
     assert.deepEqual(q[c.id],dirty[c.id],label+' '+c.id);
     if(c.options){assert.ok(c.options.some(([v])=>v===q[c.id]),label+' '+c.id);continue}
     const min=c.minFor?.(q)??c.min,max=c.maxFor?.(q)??(m.animation?.key===c.id?m.animation.maxFor?.(q):undefined)??c.max;
     assert.ok(Number.isFinite(q[c.id])&&q[c.id]>=min-1e-10&&q[c.id]<=max+1e-10,label+' '+c.id);
    }
    const results=m.readout(q);
    assert.ok(results.every(r=>!String(r.value).includes('NaN')),label);
    if(m.animation)assert.equal(q[m.animation.key],0,label);
    count++;
   }
  }
  total.push(count);
 }
 assert.deepEqual(total,[27,27,19,17,33,22,22,10,14]);
});
test('図の例題と演習が元の問題用紙に対応する',()=>{
 const q=combineForces(selected(13,3,'例題3 (1)'));near(q.x,3);near(q.y,0);
 near(combineForces(selected(13,3,'例題3 (2)')).net,10);
 near(splitForce(selected(13,4,'例題4')).net,5);
 near(splitForce(selected(13,4,'演習07')).net,10);
 near(selected(13,1,'演習02').px,2.5);
 near(twoForceBalance(selected(14,1,'演習03 C')).net,10);
 near(twoForceBalance(selected(14,1,'演習03 D')).net,0);
 assert.notEqual(twoForceBalance(selected(14,1,'演習03 D')).torque,0);
 near(stackForces(selected(14,3,'演習06 (5)')).normalTable,18);
});
test('第17講: 垂直抗力・摩擦力をそのまま指定できる',()=>{
 let z=staticFrictionState(selected(17,1,'例題1 (1〜3)'));near(z.N,40);near(z.f,-6);
 z=staticFrictionState(selected(17,1,'演習01 表4'));near(z.limit,15);near(z.f,-15);assert.equal(z.fails,false);
 assert.equal(staticFrictionState(selected(17,1,'演習02 (4)')).fails,true);
 near(kineticFrictionState(selected(17,2,'例題3')).f,-15);
 for(let i=1;i<=6;i++){
  const p=selected(17,3,'演習07 表'+i),q=frictionGraphState(p),motion=frictionMotion(selected(17,4,'演習07 表'+i)).sample(0);
  near(q.limit,20);near(q.fk,15);near(q.net,[0,0,0,10,0,-5][i-1]);near(motion.net,q.net);
 }
 const p=selected(17,4,'演習04 (1〜3)');
 near(frictionMotion(p).sample(0).a,(18-12)/(40/G));
});
test('第18・19講: 単位換算・浮力・摩擦の小数条件を保持',()=>{
 near(pressureState(selected(18,1,'演習01 (2)')).P,4000);
 const p=selected(18,3,'演習04'),z=buoyancy(p.rho,G,p.h,p.w,p.area);
 near(z.P1,4900);near(z.P2,7840);near(z.V,.006);near(z.B,58.8);
 const q=selected(18,4,'演習07'),b=floatingState(q.rho,q.rhoObject,q.w,q.area,q.h);
 near(b.mass,3);near(b.initialBuoyancy,19.6);near(b.initialNet,-9.8);
 const f=loadedFloatState(selected(18,5,'例題4'));near(f.m,.6);near(f.V,.001);near(f.h,.06);
 const r=selected(19,3,'演習06');near(r.F,10.9);near(horizontalAt(r.m,r.F-r.R,r).a,3);
});

test('全問題プリセットで実際の描画関数が有限の座標を生成する',()=>{
 globalThis.window={devicePixelRatio:1};
 const ctx=new Proxy({},{
  get:(target,key)=>target[key]??((...args)=>{
   for(const arg of args)if(typeof arg==='number')assert.ok(Number.isFinite(arg),String(key)+' '+arg);
  }),
  set:(target,key,value)=>(target[key]=value,true)
 });
 const canvas={getBoundingClientRect:()=>({width:390,height:600}),getContext:()=>ctx};
 for(let id=13;id<=21;id++)for(const mode of modes(id)){
  for(const action of mode.actionButtons.filter(a=>a.problemPreset)){
   const p=defaults(mode);action.run(p);mode.normalize?.(p);
   mode.draw(new Draw(canvas,mode.canvasHeight||400),p);
   if(mode.animation){
    const c=mode.controls.find(c=>c.id===mode.animation.key);
    const max=c.maxFor?.(p)??mode.animation.maxFor?.(p)??c.max;
    p[mode.animation.key]=max/2;
    mode.draw(new Draw(canvas,mode.canvasHeight||400),p);
   }
  }
 }
});

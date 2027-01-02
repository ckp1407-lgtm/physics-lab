import test from 'node:test';
import assert from 'node:assert/strict';
import mechanics from '../src/lessons/mechanics.js';
import {C} from '../src/draw.js';
import {inertia,acceleration,falling,planar,vertical,inertialState,accelerationState,fallDuration,fallState,planarState,verticalState} from '../src/lessons/newton-motion.js';
const defaults=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
const arrows=(l,p)=>{
 const a=[],d={arrow:(x,y,u,v,color)=>a.push({x,y,u,v,color,length:Math.hypot(u-x,v-y)})};
 for(const key of ['line','ground','box','text','rect','circle'])d[key]=()=>{};
 l.draw(d,p);return a;
};
test('第19講：6種類を例題順に配置し、既存③のパラメータと運動を維持',()=>{
 const l=mechanics.find(x=>x.id===19),modes=[l,...l.variants];
 assert.deepEqual(modes.map(v=>v.simulationLabel),['① 合力と運動','② 運動方程式の導出','③ 水平面上の運動','④ 自由落下','⑤ 直角に交わる力','⑥ 鉛直方向の運動']);
 const original=modes[2];
 assert.deepEqual(defaults(original),{m:2,F:12,R:4,surface:'smooth',muS:.4,muK:.25,motion:'rest',v0:3,t:0});
 const q=original.readout({...defaults(original),t:2});
 assert.equal(q.find(r=>r.label==='変位（右向き正）').value,'8');
 assert.equal(q.find(r=>r.label==='速度（右向き正）').value,'8');
 for(const v of [l,...modes.slice(2)]){assert.equal(v.animation.key,'t');assert.equal(v.animation.restartOnParameterChange,true);assert.equal(v.animation.restartAtEnd,true)}
 assert.equal(modes[1].animation,null);
});
test('第19講①：合力0では任意の初速度を保ち、変位は時間に比例',()=>{
 const p={...defaults(inertia),t:2};
 assert.deepEqual(inertialState(p).map(z=>[z.v,z.a,z.x]),[[0,0,0],[3,0,6],[-5,0,-10]]);
 const q=inertialState({...p,vA:-1.37,vB:0,vC:6,t:3});
 near(q[0].x,-4.11);near(q[1].x,0);near(q[2].x,18);
});
test('第19講②：F-a比例、m-a反比例、1 N定義のプリセット',()=>{
 const p=defaults(acceleration);
 near(accelerationState(p).a,3);near(accelerationState({...p,F:12}).a,6);
 near(accelerationState({...p,m:4,mode:'mass'}).a,1.5);
 assert.equal(accelerationState({...p,mode:'mass',F:0}).relation,'加速度は常に0');
 acceleration.actionButtons[0].run(p);near(p.m,1);near(p.F,1);near(accelerationState(p).a,1);
});
test('第19講④：自由落下は質量に依存せず、重力矢印は固定縮尺',()=>{
 const p={...defaults(falling),t:1},z=fallState(p);
 near(z.v,9.8);near(z.drop,4.9);near(z.h,15.1);near(z.W1,29.4);near(z.W2,58.8);
 const [a,b]=arrows(falling,p),[a2,b2]=arrows(falling,{...p,mA:6});
 near(a.y,b.y);near(a2.length,2*a.length);near(b2.length,b.length);
 const end=fallDuration(p),q=fallState({...p,t:end+10});
 assert.equal(q.land,true);near(q.h,0);near(q.v,Math.sqrt(2*p.g*p.H));near(q.t,end);
 const zero={...p,g:0,t:5};near(fallDuration(zero),5);assert.equal(fallState(zero).land,false);near(fallState(zero).v,0);near(fallState(zero).h,p.H);assert.equal(arrows(falling,zero).length,0);
});
test('第19講⑤：4象限の合力・角度・加速度・変位と固定力縮尺',()=>{
 const p={...defaults(planar),t:2},z=planarState(p);
 near(z.F,10);near(z.ax,3);near(z.ay,4);near(z.a,5);near(z.angle,53.13010235415598);near(z.x,6);near(z.y,8);near(z.vx,6);near(z.vy,8);
 near(planarState({...p,Fx:-6,Fy:-8}).angle,233.13010235415598);
 near(planarState({...p,Fx:0,Fy:-8}).angle,270);
 assert.equal(planarState({...p,Fx:0,Fy:0}).angle,null);
 const a=arrows(planar,p),b=arrows(planar,{...p,Fx:12,t:3});
 const length=(a,c)=>a.find(x=>x.color===c).length;
 near(length(b,C.blue),2*length(a,C.blue));near(length(b,C.orange),length(a,C.orange));near(length(a,C.green),40);
 assert.equal(arrows(planar,{...p,Fx:0,Fy:0}).length,0);
});
test('第19講⑥：つり合い、上向き加速、下向き加速、減速・反転と共通縮尺',()=>{
 const p=defaults(vertical),z=verticalState({...p,t:2});near(z.W,19.6);near(z.net,5);near(z.a,2.5);near(z.v,5);near(z.x,5);
 const q=verticalState({...p,F:19.6,v0:2,t:3});near(q.a,0);near(q.v,2);near(q.x,6);assert.equal(q.motion,'等速直線運動');
 const r=verticalState({...p,F:0,v0:4,t:.2});near(r.a,-9.8);assert.equal(r.motion,'速さが減少');
 assert.equal(verticalState({...p,F:0,v0:4,t:1}).motion,'速さが増加');
 const a=arrows(vertical,p),b=arrows(vertical,{...p,F:49.2}),c=arrows(vertical,{...p,m:4});
 near(a[0].length/a[1].length,24.6/19.6);near(b[0].length/b[1].length,49.2/19.6);near(c[0].length/c[1].length,24.6/39.2);
 near(a[0].length,80);near(b[0].length,80);near(c[1].length,80);
});

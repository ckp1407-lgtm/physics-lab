import test from 'node:test';
import assert from 'node:assert/strict';
import lesson,{staticFrictionState,kineticFrictionState,frictionGraphState,frictionMotion,frictionDuration,frictionTrack} from '../src/lessons/friction-lab.js';
import {C} from '../src/draw.js';
const defaults=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function drawing(l,p){
 const arrows=[],lines=[],texts=[],circles=[];
 const d={
  arrow:(x,y,u,v,color)=>arrows.push({x,y,u,v,color,length:Math.hypot(u-x,v-y)}),
  line:(x,y,u,v,color,width,dash=[])=>lines.push({x,y,u,v,color,width,dash,length:Math.hypot(u-x,v-y)}),
  text:(x,y,label)=>texts.push({x,y,label}),circle:(x,y,r,color)=>circles.push({x,y,r,color}),
  path:()=>{},ground:()=>{},rect:()=>{}
 };
 l.draw(d,p);return {arrows,lines,texts,circles};
}
test('第17講① 静止摩擦力の大きさ・限界・つり合い・固定縮尺',()=>{
 const p=defaults(lesson);
 for(const F of [0,6,9.8]){
  const z=staticFrictionState({...p,F});near(z.N,19.6);near(z.limit,9.8);near(z.f,-F);near(z.net,0);assert.equal(z.fails,false);
  const {arrows}=drawing(lesson,{...p,F});
  const w=arrows.find(a=>a.color===C.purple),N=arrows.find(a=>a.color===C.green);
  near(w.length,(108/70)*19.6);near(N.length,w.length);
  if(F===0){assert.equal(arrows.length,2);continue}
  const a=arrows.find(a=>a.color===C.blue),f=arrows.find(a=>a.color===C.orange);
  near(a.x,f.x);near(a.y,f.y);near(a.length,(108/70)*F);near(f.length,a.length);
 }
 const z=staticFrictionState({...p,F:10});assert.equal(z.fails,true);assert.equal(z.f,null);
 const {arrows,lines}=drawing(lesson,{...p,F:10});
 assert.equal(arrows.filter(a=>a.color===C.orange).length,0);
 near(lines.find(a=>a.color===C.orange&&a.dash.length).length,(108/70)*9.8);
 near(staticFrictionState({...p,muS:0,F:0}).f,0);
 assert.equal(staticFrictionState({...p,muS:0,F:.1}).fails,true);
});
test('第17講② 動摩擦力は速度の反対向き、速さ・外力と独立',()=>{
 const l=lesson.variants[0],p=defaults(l);
 for(const F of [0,10,30])for(const speed of [.1,2,5]){
  const q=kineticFrictionState({...p,F,speed});near(q.f,-5.88);near(q.net,F-5.88);
  const a=drawing(l,{...p,F,speed}).arrows;
  near(a.find(a=>a.color===C.orange).length,(108/70)*5.88);
  near(a.find(a=>a.color===C.purple).length,(108/70)*19.6);
 }
 const q=kineticFrictionState({...p,dir:'-1'});near(q.f,5.88);near(q.net,15.88);
 const {arrows,lines}=drawing(l,{...p,dir:'-1'});
 const F=arrows.find(a=>a.color===C.blue),f=lines.find(a=>a.color===C.orange&&a.dash.length);
 near(F.x,f.x);near(F.y,f.y);near(f.length,(108/70)*5.88);assert.ok(f.u>f.x);
 assert.equal(drawing(l,{...p,muK:0}).arrows.some(a=>a.color===C.orange),false);
});
test('第17講③ 摩擦力のグラフ・係数制約・既に滑走状態',()=>{
 const l=lesson.variants[1],p=defaults(l);
 for(const [F,mode,f,slide] of [[0,'rest',0,false],[6,'rest',6,false],[9.8,'rest',9.8,false],[9.9,'rest',5.88,true],[0,'slide',5.88,true]]){
  const q=frictionGraphState({...p,F,mode});near(q.f,f);near(q.net,F-f);assert.equal(q.sliding,slide);
  const {circles,lines}=drawing(l,{...p,F,mode});
  const point=circles.find(c=>c.color===C.green);near(point.x,76+492*F/32);near(point.y,325-220*f/32);
  assert.ok(lines.some(x=>x.color===C.orange&&x.dash.length));
 }
 const limited={...p,muS:.2,muK:.6};l.normalize(limited);near(limited.muK,.2);near(frictionGraphState(limited).fk,3.92);
});
test('第17講④ 静止・動き出す・等速・停止のクイック設定',()=>{
 const l=lesson.variants[2],p=defaults(l);
 const preset=id=>{const v={...p,t:3};l.actionButtons.find(b=>b.id===id).run(v);assert.equal(v.t,0);return v};
 let q=frictionMotion(preset('friction-rest')).sample(5);near(q.v,0);near(q.f,-6);near(q.distance,0);
 q=frictionMotion(preset('friction-start')).sample(2);near(q.a,(12-5.88)/2);near(q.v,6.12);near(q.x,6.12);
 q=frictionMotion(preset('friction-uniform')).sample(3);near(q.a,0);near(q.v,2);near(q.x,6);
 const stopped=frictionMotion(preset('friction-stop'));near(stopped.stop,4/2.94);
 q=stopped.sample(5);near(q.v,0);near(q.f,0);near(q.x,16/5.88);near(q.distance,q.x);assert.equal(q.state,'停止・静止');
 for(const action of l.actionButtons)assert.equal(action.pauseAnimation,true);
});
test('第17講④ 反転、静止摩擦への切替、移動距離と変位、再生時間',()=>{
 const p={...defaults(lesson.variants[2]),F:-12,v0:4};
 const info=frictionMotion(p);
 const stop=4/8.94,xstop=4*stop/2;
 near(info.stop,stop);near(info.sample(stop).x,xstop);
 near(info.sample(stop).v,0);near(info.sample(stop).f,5.88);
 const q=info.sample(stop+2);near(q.a,-3.06);near(q.v,-6.12);near(q.x,xstop-6.12);near(q.distance,xstop+6.12);
 const track=frictionTrack(p);assert.ok(track.hi>xstop);assert.ok(track.lo<info.sample(frictionDuration(p)).x);
 assert.deepEqual(frictionTrack({...p,t:3}),track);
 const reverse=frictionMotion({...p,F:12,v0:-4}).sample(stop+2);near(reverse.x,-q.x);near(reverse.v,-q.v);
 near(frictionMotion({...p,F:3,v0:4}).sample(5).f,-3);
 assert.equal(frictionDuration({...p,F:0,v0:4,muK:.01}),30);
 assert.equal(frictionDuration({...p,F:0,v0:4,muK:1,muS:1}),5);
 assert.equal(frictionDuration({...p,F:0,v0:4,muK:0}),5);
});

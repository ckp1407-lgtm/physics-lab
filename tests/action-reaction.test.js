import test from 'node:test';
import assert from 'node:assert/strict';
import lesson,{horizontalPair,deskForces,compareDeskForces,deskShown,deskDiagram,gravityPair,stackForces,stackShown,stackNet,multiForces,multiState} from '../src/lessons/action-reaction.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
const defaults=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const arrows=(l,p)=>{
 const result=[],d={arrow:(x,y,u,v)=>result.push({x,y,u,v})};
 for(const key of ['rect','text','line','circle','path'])d[key]=()=>{};
 l.draw(d,{...defaults(l),...p});
 return result;
};
const opposite=(a,b)=>{
 near(a.u-a.x,-(b.u-b.x));near(a.v-a.y,-(b.v-b.y));
 if(a.u===a.x&&b.u===b.x)near(a.x,b.x);
 else near(a.y,b.y);
};
const length=a=>Math.hypot(a.u-a.x,a.v-a.y);

test('第15講①：押す、引く、壁、0 Nと固定縮尺',()=>{
 for(const mode of ['push','pull','wall']){
  for(const F of [0,1,6.25,30]){
   const [a,b]=horizontalPair({mode,F});
   near(a.v,-b.v);near(Math.abs(a.v),F);
   assert.notEqual(a.to,b.to);assert.equal(a.to,b.from);
   const q=arrows(lesson,{mode,F});
   if(!F){assert.equal(q.length,0);continue}
   opposite(q[0],q[1]);near(length(q[0]),5*F);
   if(mode==='pull')assert.ok(q[0].u>q[0].x);
   else assert.ok(q[0].u<q[0].x);
  }
 }
});
test('第15講②：4つの力の組み合わせ6通りと選択表示',()=>{
 const l=lesson.variants[0],p=defaults(l);
 for(const [a,b,kind] of [[1,2,'力のつり合い'],[1,3,'作用・反作用'],[2,4,'作用・反作用'],[1,4,'どちらでもない'],[2,3,'どちらでもない'],[3,4,'どちらでもない']]){
  assert.equal(compareDeskForces(a,b).kind,kind);assert.equal(compareDeskForces(b,a).kind,kind);
  assert.deepEqual(deskShown({...p,view:'selected',a,b}),[a,b]);
 }
 assert.equal(compareDeskForces(2,2).kind,'異なる2つの力を選択');
 for(const [view,ids] of [['all',[1,2,3,4]],['contact',[1,3]],['gravity',[2,4]],['balance',[1,2]]]){
  assert.deepEqual(deskShown({...p,view}),ids);
  const q=arrows(l,{view,W:17.5}),reference=q.pop();assert.equal(q.length,ids.length);
  const k=length(reference)/10;near(k,deskDiagram(17.5).k);for(const a of q)near(length(a),k*17.5);
  if(ids.length===2)opposite(...q);
 }
 assert.deepEqual(deskForces(9).map(f=>f.v),[9,-9,-9,9]);
 // Sweep all allowed integer settings, ensuring exact application points and
 // equal lengths, including the same scale in the selected-pair views.
 for(let W=1;W<=30;W++){
  const {k,mid,floor,earth,top}=deskDiagram(W),q=arrows(l,{W,view:'all'}),reference=q.pop();
  near(length(reference),10*k);
  for(const [i,y,sign] of [[0,floor,-1],[1,mid,1],[2,floor,1],[3,earth,-1]]){
   near(q[i].x,300);near(q[i].u,300);near(q[i].y,y);near(q[i].v-y,sign*k*W);
  }
  opposite(q[0],q[2]);opposite(q[1],q[3]);
  assert.ok(q[1].v+9.9<=q[0].v);
  assert.ok(q[2].v+9.9<=q[3].v);
  for(const view of ['balance','contact','gravity','selected'])near(length(arrows(l,{W,view}).at(-1)),10*k);
  assert.ok(floor-top<310);
 }
 assert.ok(l.canvasHeight<500);assert.ok(deskDiagram(10).k>1.8*2.7);
});
test('第15講③：地球と物体の引力、同一作用線と縮尺',()=>{
 const l=lesson.variants[1];
 for(const W of [1,5,30]){assert.deepEqual(gravityPair(W).map(f=>f.v),[-W,W]);const q=arrows(l,{W});opposite(...q);near(length(q[0]),3.7*W)}
});
test('第15講④：接触力の依存関係、着目対象、矢印の固定縮尺',()=>{
 const l=lesson.variants[2],p={...defaults(l),WA:12,WB:4,view:'all'};
 assert.deepEqual(stackForces(p).map(f=>f.v),[4,-4,16,-16,-12,-4]);
 const a=arrows(l,p),b=arrows(l,{...p,WA:20}),c=arrows(l,{...p,WB:10});
 opposite(a[0],a[1]);opposite(a[2],a[3]);
 for(const i of [0,1,5])assert.deepEqual(a[i],b[i]);
 near(length(b[2]),24*1.7);near(length(b[3]),24*1.7);near(length(b[4]),20*1.7);
 near(length(c[0]),10*1.7);near(length(c[2]),22*1.7);assert.deepEqual(c[4],a[4]);
 for(const [focus,ids] of [['all',[3,5,6]],['A',[2,3,5]],['B',[1,6]],['floor',[4]]]){
  const q={...p,focus,view:'focus'};
  assert.deepEqual(stackShown(q).map(f=>f.id),ids);
  if(focus==='floor')assert.deepEqual(stackNet(q),{net:null,force:16});
  else assert.equal(stackNet(q).net,0);
 }
});
test('第15講⑤：糸と3物体の作用・反作用、合力の符号、縮尺',()=>{
 const l=lesson.variants[3],p=defaults(l);
 for(const mode of ['rope','triple']){
  const f=multiForces(mode,8,3);near(f[0].v,-f[1].v);near(f[2].v,-f[3].v);
  for(const i of [0,2])assert.equal(f[i].to,f[i+1].from);
  const q={...p,scene:mode,Lrope:8,Rrope:3,Ltriple:8,Rtriple:3};
  assert.equal(multiState(q).net,mode==='rope'?-5:5);
  const a=arrows(l,q);opposite(a[0],a[1]);opposite(a[2],a[3]);near(length(a[0]),8*2.7);near(length(a[2]),3*2.7);near(length(a[4]),5*2.7);
  const eq={...q,Lrope:3,Ltriple:3};assert.equal(multiState(eq).net,0);
  assert.equal(arrows(l,eq).length,4);
 }
 assert.equal(multiState({...p,focusRope:'B'}).canBalance,false);
 assert.equal(multiState({...p,focusRope:'C'}).canBalance,false);
 assert.equal(multiState({...p,scene:'triple',focusTriple:'A'}).net,-10);
 assert.equal(multiState({...p,scene:'triple',focusTriple:'C'}).net,6);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import lesson,{gravityComparison,hookeState,springComparison,hangingEquilibrium,horizontalForceScale} from '../src/lessons/gravity-spring.js';
const defaults=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
function drawing(l,p){
 const a=[],paths=[],texts=[],lines=[],rects=[];
 const d={arrow:(x,y,u,v,color)=>a.push({x,y,u,v,color,length:Math.hypot(u-x,v-y)}),path:(points,color)=>paths.push({points,color})};
 d.text=(x,y,label,color,size,align='left')=>texts.push({x,y,label,size,align});
 d.line=(x,y,u,v)=>lines.push({x,y,u,v});
 d.rect=(x,y,w,h)=>rects.push({x,y,w,h});
 for(const f of ['circle','ground'])d[f]=()=>{};
 l.draw(d,p);return {a,paths,texts,lines,rects};
}
test('第16講① 質量が不変、重力はgに比例、矢印の固定縮尺',()=>{
 const p=defaults(lesson),q=gravityComparison(p);
 assert.deepEqual(q.map(g=>g.g),[9.8,1.6,3.7]);
 for(const [i,W] of [58.8,9.6,22.2].entries()){near(q[i].W,W);near(drawing(lesson,p).a[i].length,(240/150)*W)}
 const a=drawing(lesson,{...p,mode:'custom',g:9.8}).a[0];near(a.length,drawing(lesson,p).a[0].length);
 const b=drawing(lesson,{...p,mode:'custom',g:4.9}).a[0];near(b.length,a.length/2);
 assert.equal(drawing(lesson,{...p,mode:'custom',g:0}).a.length,0);
});
test('第16講② フックの法則、伸びと縮み、自然長、一定の巻き数',()=>{
 const l=lesson.variants[0],p={...defaults(l),recommendedScale:true},q=hookeState(p);
 near(q.x,4);near(q.F,-2);assert.equal(q.direction,'左向き');
 for(const [L,F] of [[6,2],[10,0],[14,-2],[18,-4]]){
  const params={...p,L},q=hookeState(params),{a,paths}=drawing(l,params);
  near(q.F,F);assert.equal(paths[0].points.length,paths[1].points.length);
  if(F===0)assert.equal(a.length,0);
  else {near(a[0].u-a[0].x,horizontalForceScale([F]).sf*F);near(a[0].v,a[0].y)}
 }
 assert.ok(drawing(l,p).a[0].length>=8*4);
});
test('第16講③ 同じ伸び／同じ力の比較、共通縮尺と力の比率',()=>{
 const l=lesson.variants[1],p={...defaults(l),recommendedScale:true};
 assert.deepEqual(springComparison(p),[{k:80,x:5,F:4},{k:120,x:5,F:6}]);
 const a=drawing(l,p).a,b=drawing(l,{...p,kA:160}).a;
 near(a[0].length,32);near(a[1].length,48);near(a[0].length/a[1].length,4/6);near(b[0].length/b[1].length,8/6);
 const f={...p,mode:'force'},q=springComparison(f);
 assert.deepEqual(q,[{k:80,x:15,F:12},{k:120,x:10,F:12}]);
 const r=drawing(l,f).a;near(r[0].length,12*horizontalForceScale([12,12]).sf);near(r[1].length,r[0].length);
 const harder=drawing(l,{...f,kB:240}).a;near(harder[1].length,r[1].length);
 assert.equal(drawing(l,{...p,x:0}).a.length,0);assert.equal(drawing(l,{...f,F:0}).a.length,0);
});
test('第16講②・③ 横長の物体、ばねの描画縮尺、全範囲で矢印と基準目盛りの整合',()=>{
 const [deformation,comparison]=lesson.variants;
 function check(l,p,forces,ends,scaleY){
  const {a,paths,rects,lines}=drawing(l,p),{sf,reference}=horizontalForceScale(forces);
  assert.ok(Number.isFinite(sf)&&sf>0&&reference>0&&sf*reference<=100+1e-8);
  assert.ok(lines.some(r=>r.y===scaleY&&r.v===scaleY&&r.u===574&&Math.abs(r.u-r.x-sf*reference)<1e-8));
  for(let i=0,j=0;i<2;i++){
   const r=rects[i];assert.ok(r.w>=2*r.h&&r.x+r.w<=590);
   near(r.x,ends[i]);near(paths[i].points.at(-1)[0],r.x);
   const force=forces[i];if(!force)continue;
   const v=a[j++];near(v.x,r.x+r.w/2);near(v.y,r.y+r.h/2);near(v.v,v.y);near(v.u-v.x,sf*force);
   assert.ok(v.u>=r.x+5&&v.u<=r.x+r.w-5);
  }
  assert.equal(a.length,forces.filter(f=>f!==0).length);
 }
 const d={...defaults(deformation),recommendedScale:true},c={...defaults(comparison),recommendedScale:true};
 for(const L0 of [5,10,15,30])for(let L=1;L<=60;L++)for(const k of [20,40,50,120,300]){
  const p={...d,L0,L,k};check(deformation,p,[0,hookeState(p).F],[38+7*L0,38+7*L],359);
 }
 for(const kA of [40,80,120,300])for(const kB of [40,80,120,300])for(let n=0;n<=20;n+=.5)for(const mode of ['stretch','force']){
  const p={...c,mode,kA,kB,x:n,F:n},q=springComparison(p);
  check(comparison,p,q.map(v=>-v.F),q.map(v=>38+7*(10+v.x)),301);
 }
});
test('第16講④ つり合い・おもり追加・自然長と独立した共通縮尺',()=>{
 const l=lesson.variants[2],p=defaults(l),q=hangingEquilibrium(p);
 near(q.W,14.7);near(q.x,15);near(q.L,35);near(q.net,0);
 const a=drawing(l,p).a;
 near(a[0].x,a[1].x);near(a[0].y,a[1].y);near(a[0].v-a[0].y,a[1].y-a[1].v);near(a[0].length,80);
 const b=drawing(l,{...p,k:196}).a;near(b[0].length,a[0].length);near(b[1].length,a[1].length);
 const r=hangingEquilibrium({...p,extra:1.5});near(r.W,29.4);near(r.delta,15);near(r.before,15);near(r.x,30);near(r.L,50);
 assert.equal(drawing(l,{...p,g:0}).a.length,0);
 const max={...p,m:3,extra:2,k:40,L0:30,g:10},z=hangingEquilibrium(max),height=l.canvasHeightFor(max);
 near(z.x,125);assert.ok(height>l.canvasHeightFor(p));
 for(const f of drawing(l,max).a){assert.ok(f.y>=0&&f.v>=0&&f.y<=height&&f.v<=height);near(f.length,80)}
});

test('第16講④ 図中の伸びは質量・追加質量・ばね定数・重力加速度に連動し、寸法線中央に表示',()=>{
 const l=lesson.variants[2],p=defaults(l);
 const example={...p,m:2.3,extra:0,k:98,g:9.8};
 for(const [params,expected] of [
  [example,'0.23'],[{...example,m:1},'0.1'],[{...example,extra:.7},'0.3'],
  [{...example,k:196},'0.115'],[{...example,g:4.9},'0.115'],
  [{...example,g:0},'0'],[{...example,L0:30},'0.23'],
  [{...example,m:3,extra:2,k:40,g:10},'1.25'],
  [{...example,m:.1,k:300,g:.1},'0.00003']
 ]){
  const {texts,lines}=drawing(l,params);
  const label=texts.find(t=>t.label.startsWith('x = '));
  assert.equal(label.label,'x = '+expected+' m');
  const nat=32+3.2*params.L0,end=nat+3.2*hangingEquilibrium(params).x;
  near(label.y,(nat+end)/2);
  assert.ok(lines.some(s=>s.x===420&&s.u===420&&Math.abs(s.y-nat)<1e-8&&Math.abs(s.v-end)<1e-8));
  assert.equal(label.x,432);
  assert.equal(label.align,'left');
 }
});

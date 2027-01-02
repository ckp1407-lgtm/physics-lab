import test from 'node:test';
import assert from 'node:assert/strict';
import lesson,{twoForceBalance,balancedMotion,balanceTrack,stackForces,stackDiagram,fourForceBalance} from '../src/lessons/force-balance.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, a+' != '+b);
test('第14講①：合力と作用線、偶力・回転方向',()=>{
 const p={f1:5,f2:5,h1:0,h2:0};
 assert.equal(twoForceBalance(p).state,'つり合っている');
 assert.equal(twoForceBalance({...p,h1:.5,h2:.5}).state,'つり合っている');
 let z=twoForceBalance({...p,h1:.5,h2:-.5});
 near(z.net,0);near(z.torque,-5);near(z.separation,1);assert.equal(z.rotation,'時計回り');
 z=twoForceBalance({...p,h1:-.5,h2:.5});near(z.torque,5);assert.equal(z.rotation,'反時計回り');
 z=twoForceBalance({...p,f1:10});near(z.net,5);near(z.torque,0);
 assert.equal(twoForceBalance({...p,f1:0,f2:0,h1:.5,h2:-.5}).state,'つり合っている');
});
test('第14講②：静止、等速度、加速、減速と反転、固定目盛り',()=>{
 const p={f1:5,f2:5,v0:2,m:2,t:3};
 let z=balancedMotion(p);near(z.x,6);near(z.velocity,2);near(z.a,0);
 assert.equal(balancedMotion({...p,v0:0}).state,'静止を続ける');
 const q={...p,f2:7};z=balancedMotion(q,2);near(z.velocity,0);near(z.x,2);
 z=balancedMotion(q,5);near(z.velocity,-3);near(z.x,-2.5);
 for(const f1 of [0,5,20])for(const f2 of [0,5,20])for(const v0 of [-5,0,5])for(const m of [1,10]){
  const r={f1,f2,v0,m},b=balanceTrack(r);for(let t=0;t<=5;t+=.1){const x=balancedMotion(r,t).x;assert.ok(b.lo<=x&&x<=b.hi);}
 }
 assert.equal(lesson.variants[0].animation.restartOnParameterChange,true);
});
test('第14講③：積み重ねた物体、注目する系による力の違い',()=>{
 for(const a of [1,12,30])for(const b of [1,4,30]){
  for(const focus of ['A','B','both']){
   const p={a,b,focus},z=stackForces(p);
   near(z.normalAB,b);near(z.normalTable,a+b);near(z.net,0);
   near(z.weight,focus==='A'?a:focus==='B'?b:a+b);
   const labels=lesson.variants[1].readout(p).map(m=>m.label);
   assert.equal(labels.includes('BがAを押す力（下向き）'),focus==='A');
   assert.equal(labels.includes('AがBを押す力（上向き）'),focus==='B');
   assert.equal(labels.includes('床からの垂直抗力'),focus!=='B');
  }
 }
});
test('第14講④：4力の合成とつり合い、手動・自動・固定縮尺',()=>{
 const mode=lesson.variants[2];
 assert.equal(mode.simulationLabel,'④ 力の合成とつり合い');
 assert.ok(mode.controls.every(c=>c.options||c.min===0&&c.max===20));
 const base={f1:3,f2:4,f3:3,f4:4,mode:'manual'};
 const q=fourForceBalance(base);near(q.r12,5);near(q.r34,5);near(q.net,0);assert.equal(q.balanced,true);
 const p={...base,f3:0,f4:0};near(fourForceBalance(p).net,5);
 const all=[0,.1,3,4,10,19.9,20];
 for(const f1 of all)for(const f2 of all)for(const f3 of all)for(const f4 of all){
  const vals={f1,f2,f3,f4,mode:'manual'},z=fourForceBalance(vals);
  near(z.fx,f1-f3);near(z.fy,f2-f4);near(z.net,Math.hypot(f1-f3,f2-f4));assert.equal(z.balanced,f1===f3&&f2===f4);
  near(z.r12,Math.hypot(f1,f2));near(z.r34,Math.hypot(f3,f4));
  if(z.balanced)assert.equal(z.angle,null);
  else{
   assert.ok(z.angle>=0&&z.angle<360);
   near(z.net*Math.cos(z.angle*Math.PI/180),z.fx);
   near(z.net*Math.sin(z.angle*Math.PI/180),z.fy);
  }
  const actual=[],lines=[],d={arrow:(...args)=>actual.push(args),line:(...args)=>lines.push(args),text(){},circle(){}};
  mode.draw(d,vals);
  const [right,up,left,down,scale]=actual;
  near(scale[2]-scale[0],70);
  for(const [i,dx,dy] of [[0,f1*7,0],[1,0,-f2*7],[2,-f3*7,0],[3,0,f4*7]]){
   const a=actual[i];near(a[0],300);near(a[1],201);near(a[2]-a[0],dx);near(a[3]-a[1],dy);
  }
  const sums=[[300,201,300+7*f1,201-7*f2],[300,201,300-7*f3,201+7*f4],[300,201,300+7*z.fx,201-7*z.fy]];
  for(const sum of sums)if(Math.hypot(sum[2]-sum[0],sum[3]-sum[1])>1e-9)
   assert.ok(lines.some(l=>l[6]?.length&&sum.every((v,i)=>Math.abs(v-l[i])<1e-8)));
  const auto={...vals,mode:'auto'};near(fourForceBalance(auto).net,0);mode.normalize(auto);
  assert.equal(auto.f3,f1);assert.equal(auto.f4,f2);near(fourForceBalance({...auto,mode:'manual'}).net,0);
 }
});
test('第14講④：合力の角度は0°以上360°未満、合力0 Nなら向きなし',()=>{
 const mode=lesson.variants[2];
 const samples=[[1,0,0],[1,1,45],[0,1,90],[-1,1,135],[-1,0,180],[-1,-1,225],[0,-1,270],[1,-1,315],[3,4,53.13010235415598],[0,0,null]];
 for(const [x,y,angle] of samples){
  const p={f1:Math.max(0,x),f2:Math.max(0,y),f3:Math.max(0,-x),f4:Math.max(0,-y),mode:'manual'};
  const actual=fourForceBalance(p).angle;
  const readout=mode.readout(p).find(m=>m.label==='全体の合力の角度');
  if(angle===null){
   assert.equal(actual,null);assert.equal(readout.value,'向きなし');assert.equal(readout.unit,'');
  }else{
   near(actual,angle);near(Number(readout.value),Number(angle.toFixed(2)));assert.equal(readout.unit,'°');
  }
  assert.equal(fourForceBalance({...p,mode:'auto'}).angle,null);
 }
});
test('第14講③：全整数荷重・着目条件で共通縮尺と作用点を維持し、矢印の重なりを防ぐ',()=>{
 const mode=lesson.variants[1];
 const draw=p=>{
  const arrows=[],boxes=[],labels=[];
  const d={arrow:(x,y,u,v,c)=>arrows.push({x,y,u,v,c}),box:(x,y,w,h)=>boxes.push({x,y,w,h}),
   text:(x,y,t)=>labels.push(t),ground(){},line(){},circle(){}};
  mode.draw(d,p);
  const reference=arrows.pop(),scale=(reference.u-reference.x)/10;
  near(reference.v,reference.y);near(scale,stackDiagram(p).k);assert.ok(scale>0);
  assert.ok(labels.includes('10 N（共通縮尺）'));
  return {arrows,boxes,scale};
 };
 for(let a=1;a<=30;a++)for(let b=0;b<=30;b++)for(const focus of ['A','B','both']){
  const p={a,b,focus};mode.normalize(p);
  const {arrows,boxes,scale}=draw(p);
  const [A,B]=boxes,centA=A.y+A.h/2,centB=B?B.y+B.h/2:null,contact=A.y,bottom=A.y+A.h;
  assert.ok(A.w>A.h);
  if(B)assert.ok(B.w>B.h);
  const expected=p.focus==='A'?[[centA,a],...(b>0?[[contact,b]]:[]),[bottom,-a-b]]:
   p.focus==='B'?[[centB,b],[contact,-b]]:[[centB,b],[centA,a],[bottom,-a-b]];
  assert.equal(arrows.length,expected.length);
  for(const [i,[y,force]] of expected.entries()){
   const r=arrows[i];near(r.x,300);near(r.u,r.x);near(r.y,y);near(r.v-r.y,force*scale);
   const top=B?B.y:A.y;
   assert.ok(r.y>=top&&r.v>=top&&r.y<=bottom&&r.v<=bottom);
  }
  // Shafts cannot meet even at maximum weight.
  for(let i=0;i<arrows.length;i++)for(let j=i+1;j<arrows.length;j++){
   const r=arrows[i],s=arrows[j];
   assert.ok(Math.max(r.y,r.v)+9.9<=Math.min(s.y,s.v)||Math.max(s.y,s.v)+9.9<=Math.min(r.y,r.v),JSON.stringify({p,r,s}));
  }
 }
 // The default problem is both more compact and has longer arrows.
 assert.ok(mode.canvasHeight<500);
 const aDefault=draw({a:12,b:4,focus:'A'}),bDefault=draw({a:12,b:4,focus:'B'});
 assert.ok(aDefault.scale>2.5);
 assert.ok(bDefault.scale>3*2.5);
 // Changing the unobserved A does not change B's displayed forces.
 const bAfter=draw({a:30,b:4,focus:'B'});
 assert.deepEqual(bDefault.arrows,bAfter.arrows);
 // The scale is fixed until a potential overlap requires a reduction.
 const small1=draw({a:1,b:1,focus:'A'}),small2=draw({a:2,b:1,focus:'A'});
 near(small1.scale,small2.scale);
 assert.deepEqual(small1.arrows[1],small2.arrows[1]);
});

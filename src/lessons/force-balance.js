import {adaptiveScale,comparisonScale,referenceFor,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {fmt,clamp} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const EPS=1e-9;
const clean=x=>Math.abs(x)<EPS?0:x;
const forceControls=()=>[s('f1','右向きの力 F₁',0,20,1,5,'N'),s('f2','左向きの力 F₂',0,20,1,5,'N')];
const forceLegend=[L('右向きの力 F₁',C.blue),L('左向きの力 F₂',C.orange)];
export function twoForceBalance(p){
 const f2=p.dir2==='right'?p.f2:-p.f2;
 const net=clean(p.f1+f2),torque=clean(-f2*p.h2-p.f1*p.h1),separation=Math.abs(p.h1-p.h2);
 const state=net===0?(torque===0?'つり合っている':'合力は0だが回転する'):(torque===0?'並進させる力が残る':'並進・回転させるはたらきが残る');
 return {net,torque,separation,state,rotation:torque===0?'なし':torque>0?'反時計回り':'時計回り'};
}
const balance=sim(14,'力のつり合い','2力のつり合い、運動の違い、物体に働く力、力の合成とつり合いを確認しよう。',['ΣF = 0','同じ大きさ・反対向き・同一直線上'],
 [...forceControls().map(c=>c.id==='f2'?{...c,label:'2つ目の力 F₂'}:c),o('dir2','F₂の向き',[['left','左向き'],['right','右向き']]),s('h1','F₁の作用線の高さ（中心基準）',-.5,.5,.05,0,'m'),s('h2','F₂の作用線の高さ（中心基準）',-.5,.5,.05,0,'m')],
 (d,p)=>{
  const z=twoForceBalance(p),x=300,y=175,k=balanceScale(p),y1=y-p.h1*144,y2=y-p.h2*144;
  d.text(x,29,z.state,z.net===0&&z.torque===0?C.green:C.orange,23,'center');
  d.text(x,66,'合力（右向き正） '+fmt(z.net)+' N',C.ink,21,'center');
  d.box(225,95,150,160,'');
  d.line(55,y,545,y,C.grid,1,[4,5]);d.text(55,y-13,'中心の高さ',C.muted,16);
  d.line(70,y1,530,y1,C.blue,1,[5,5]);d.line(70,y2,530,y2,C.orange,1,[5,5]);
  // Both arrows use the same origin when their action lines coincide.
  d.arrow(x,y1,x+p.f1*k,y1,C.blue,4);d.arrow(x,y2,x+(p.dir2==='right'?1:-1)*p.f2*k,y2,C.orange,4);
  d.circle(x,y1,3,C.blue);d.circle(x,y2,3,C.orange);d.circle(x,y,4,C.ink);
  d.text(470,y1-16,'F₁',C.blue,21,'center');d.text(p.dir2==='right'?470:130,y2+17,'F₂',C.orange,21,'center');
  d.text(x,285,'作用線の間隔 '+fmt(z.separation,3)+' m',C.ink,20,'center');
  d.text(x,322,'回転させるはたらき：'+z.rotation,z.torque===0?C.green:C.orange,20,'center');
  if(z.torque!==0){
   // A curved arrow is a rotation cue, not a prediction of angular motion.
   const direction=z.torque>0?-1:1,point=i=>[88+18*Math.cos(direction*i*Math.PI/16),318+18*Math.sin(direction*i*Math.PI/16)];
   for(let i=0;i<24;i++)d.line(...point(i),...point(i+1),C.orange,2.5);
   d.arrow(...point(24),...point(26),C.orange,2.5);
  }
 },
 p=>{const z=twoForceBalance(p);return[m('合力（右向き正）',z.net,'N'),m('作用線の間隔',z.separation,'m',3),m('回転の向き',z.rotation),m('状態',z.state)]},
 ['左右の力を同じ大きさにし、作用線の高さをずらしてみよう。合力が0でも、物体を回転させるはたらきが残る。','2つの力が働く物体のつり合いには、大きさが等しい・向きが逆・作用線が同一直線上、の3条件が必要。','高さは物体の中心を基準に、上を正とする。支持や摩擦が回転を妨げない物体を想定し、図は加えた力による初期の回転の傾向を示す（回転運動そのものは計算しない）。'],[L('右向きの力 F₁',C.blue),L('2つ目の力 F₂',C.orange)]);
balance.simulationLabel='① 2力のつり合い';
balance.canvasHeight=350;

export const DURATION=5;
export function balancedMotion(p,t=p.t){
 const time=clamp(t??0,0,DURATION),net=clean(p.f1-p.f2),a=net/p.m,velocity=clean(p.v0+a*time),x=clean(p.v0*time+.5*a*time*time);
 return {time,net,a,velocity,x,state:a===0?(velocity===0?'静止を続ける':'等速度直線運動'):'等加速度直線運動'};
}
export function balanceTrack(p){
 const end=balancedMotion(p,DURATION),positions=[-2,2,0,end.x];
 if(end.a!==0){const turn=-p.v0/end.a;if(turn>0&&turn<DURATION)positions.push(balancedMotion(p,turn).x)}
 const lo=Math.min(...positions),hi=Math.max(...positions),margin=(hi-lo)*.12;
 return {lo:lo-margin,hi:hi+margin};
}
const motion=sim(14,'つり合いと物体の運動','初速度や力を変え、合力が0のときの運動を比べよう。',['F = F₁ − F₂','ma = F','v = v₀ + at'],
 [...forceControls(),s('m','質量 m',1,10,.5,2,'kg'),s('v0','初速度 v₀（右向き正）',-5,5,.5,2,'m/s'),s('t','経過時間',0,DURATION,.01,0,'s')],
 (d,p)=>{
  const z=balancedMotion(p),{lo,hi}=balanceTrack(p),X=v=>100+(v-lo)/(hi-lo)*400,x=X(z.x),y=172,k=motionForceScale(p);
  d.text(300,25,z.state,C.green,24,'center');
  d.text(300,60,'合力 '+fmt(z.net)+' N　加速度 '+fmt(z.a)+' m/s²',C.ink,21,'center');
  d.line(35,219,565,219,C.slate,2);d.text(300,252,'滑らかな水平面',C.muted,17,'center');
  d.box(x-43,133,86,86,'');d.text(x,151,'m',C.ink,18,'center');
  d.arrow(x,y,x+p.f1*k,y,C.blue,4);d.arrow(x,y,x-p.f2*k,y,C.orange,4);d.circle(x,y,3,C.ink);
  if(z.velocity!==0)d.arrow(x,106,x+z.velocity*motionVelocityScale(p),106,C.green,4);
  d.text(x,86,'v',C.green,18,'center');
  const yy=292;
  d.line(100,yy,500,yy,C.slate,1.5);
  for(let i=0;i<=2;i++){const v=lo+(hi-lo)*i/2;d.line(X(v),yy-5,X(v),yy+6,C.slate,1.5);d.text(X(v),yy+24,fmt(v),C.muted,17,'center')}
  d.circle(X(0),yy,5,'#fff',C.slate);d.circle(X(z.x),yy,5,C.green);
  d.text(300,346,'位置 x [m]　○ 初期位置　● 現在位置',C.muted,17,'center');
  d.text(300,378,'v = '+fmt(z.velocity)+' m/s　　x = '+fmt(z.x)+' m',C.ink,21,'center');
 },
 p=>{const z=balancedMotion(p);return[m('合力（右向き正）',z.net,'N'),m('加速度（右向き正）',z.a,'m/s²'),m('速度（右向き正）',z.velocity,'m/s'),m('変位（右向き正）',z.x,'m'),m('状態',z.state)]},
 ['力がつり合う場合、静止していた物体は静止を続け、すでに動いていた物体は等速度直線運動をする。','左右の力が異なれば加速度が生じる。初速度と合力の向きが反対なら、減速して止まり、やがて逆向きに進むことがある。','右を正とする。水平面は滑らかで、鉛直方向の重力と垂直抗力はつり合う。5秒間の変位を固定された位置目盛りで示す。'],[...forceLegend,L('速度',C.green)],{key:'t',rate:1,nearCanvas:true,restartAtEnd:true,restartOnParameterChange:true,rewindLabel:'0秒に戻す'});
motion.simulationLabel='② つり合いと運動';

export function stackForces(p){
 const {a:A,b:B,focus}=p;
 return {A,B,normalAB:B,normalTable:A+B,net:0,weight:focus==='A'?A:focus==='B'?B:A+B};
}
// Compact geometry and one common scale for every displayed vector.
// The scale is capped at a generous magnification, then reduced only
// as required to keep the arrows on their true common line without overlap.
export function stackDiagram(p){
 const z=stackForces(p),top=55,contact=205,bottom=405;
 const centerA=(contact+bottom)/2,centerB=(top+contact)/2,gap=10;
 const focus=z.B===0?'A':p.focus;
 const k=focus==='B'
  ?Math.min(9,(contact-centerB-gap)/(2*z.B))
  :Math.min(9,(bottom-centerA-gap)/(2*z.A+z.B),
    z.B>0?(contact-centerB-gap)/z.B:Infinity);
 return {top,contact,bottom,centerA,centerB,k,focus};
}
const stacked=sim(14,'積み重ねた物体に働く力','物体A・Bの重さと、注目する物体を切り替えよう。',['N(A→B) = W_B','N(床→A) = W_A + W_B'],
 [s('a','下の物体 A の重力',1,30,1,12,'N'),s('b','上の物体 B の重力（0 Nで取り除く）',0,30,1,4,'N'),o('focus','注目する物体',[['A','下の物体 A'],['B','上の物体 B'],['both','AとBを一体として見る']])],
 (d,p)=>{
  const z=stackForces(p),x=300,{top,contact,bottom,centerA,centerB,k,focus}=stackDiagram(p);
  d.text(x,24,'静止：'+(focus==='both'?'AとB全体':'物体 '+focus)+' の合力 0 N',C.green,24,'center');
  d.box(145,contact,310,bottom-contact,'',focus==='B'?'#f0f3f5':'#d9eaf4');
  if(z.B>0)d.box(180,top,240,contact-top,'',focus==='A'?'#f0f3f5':'#f8e6d3');
  d.text(168,contact+26,'A',C.ink,23,'center');if(z.B>0)d.text(201,top+24,'B',C.ink,23,'center');
  d.ground(40,bottom,520);d.line(x,(z.B>0?top:contact)-8,x,bottom,C.muted,1,[5,5]);
  function force(y,value,direction,c,label,side){
   const dy=direction*value*k,yy=y+dy/2,xx=x+side*32;
   d.arrow(x,y,x,y+dy,c,4);d.circle(x,y,2.5,c);
   d.line(x+side*5,yy,xx,yy,c,1.2,[3,4]);
   d.text(xx+side*8,yy,label+' '+fmt(value)+' N',c,21,side>0?'left':'right');
  }
  if(z.B>0&&(focus==='B'||focus==='both'))force(centerB,z.B,1,C.orange,'重力 B',-1);
  if(focus==='A'||focus==='both')force(centerA,z.A,1,C.orange,'重力 A',-1);
  if(focus==='B')force(contact,z.normalAB,-1,C.green,'A → B',1);
  if(z.B>0&&focus==='A')force(contact,z.normalAB,1,C.purple,'B → A',1);
  if(focus!=='B')force(bottom,z.normalTable,-1,C.green,'床 → A',1);
  d.arrow(39,437,39+10*k,437,C.muted,2.5);
  d.text(49+10*k,437,'10 N（共通縮尺）',C.muted,19);
  d.text(x,467,focus==='both'?'A・B間の力は内力なので表示しない':'選択した物体に働く力のみ表示',C.muted,21,'center');
 },
 p=>{const z=stackForces(p),r=[m('注目する物体の重力',z.weight,'N')];
  if(p.focus==='both')r.push(m('Aの重力',z.A,'N'),m('Bの重力',z.B,'N'));
  if(p.focus==='A'&&z.B>0)r.push(m('BがAを押す力（下向き）',z.normalAB,'N'));
  if(p.focus==='B')r.push(m('AがBを押す力（上向き）',z.normalAB,'N'));
  if(p.focus!=='B')r.push(m('床からの垂直抗力',z.normalTable,'N'));
  return [...r,m('合力',z.net,'N')];
 },
 ['上のBだけを考えると、Bの重力とAから受ける垂直抗力がつり合う。','下のAだけを考えると、Aの重力とBから押される力の合計が、床から受ける垂直抗力とつり合う。','AとBをひとまとめにすると、A・B間の接触力は内力になる。全体の重力と床からの垂直抗力を比較しよう。床と物体は静止している。','表示される力の矢印は同じ縮尺で、長さは力の大きさに比例する。重なりを避けるため縮尺は条件や着目対象に応じて調整する。図中の10 Nの矢印と比較しよう。'],[L('重力',C.orange),L('上向きの垂直抗力',C.green),L('BがAを押す力',C.purple)]);
stacked.simulationLabel='③ 積み重ねた物体';
stacked.canvasHeight=487;
stacked.normalize=p=>{if(p.b===0)p.focus='A'};

export function fourForceBalance(p){
 const {f1,f2}=p,f3=p.mode==='auto'?f1:p.f3,f4=p.mode==='auto'?f2:p.f4;
 const fx=clean(f1-f3),fy=clean(f2-f4),net=clean(Math.hypot(fx,fy));
 const angle=net===0?null:(Math.atan2(fy,fx)*180/Math.PI+360)%360;
 return {f1,f2,f3,f4,fx,fy,net,angle,r12:Math.hypot(f1,f2),r34:Math.hypot(f3,f4),balanced:net===0};
}
const autoDisabled=p=>p.mode==='auto';
const four=sim(14,'力の合成とつり合い','右・上・左・下の4力を調節し、水平方向と鉛直方向のつり合いを確かめよう。',['Fₓ = F₁ − F₃','Fᵧ = F₂ − F₄','F = √(Fₓ² + Fᵧ²)'],
 [s('f1','F₁　右向き（0°）',0,20,.1,3,'N'),s('f2','F₂　上向き（90°）',0,20,.1,4,'N'),
 o('mode','F₃・F₄の設定方法',[['manual','手動で調整する'],['auto','自動でつり合わせる']]),
 {...s('f3','F₃　左向き（180°）',0,20,.1,3,'N'),disabledWhen:autoDisabled},
 {...s('f4','F₄　下向き（270°）',0,20,.1,4,'N'),disabledWhen:autoDisabled}],
 (d,p)=>{
  const q=fourForceBalance(p),x=300,y=201,k=fourScale(p);
  const ar=x+k*q.f1,bu=y-k*q.f2,cl=x-k*q.f3,dd=y+k*q.f4;
  d.text(x,25,q.balanced?'つり合っている':'つり合っていない',q.balanced?C.green:C.orange,24,'center');
  d.line(45,y,555,y,C.grid,1.5);d.line(x,42,x,364,C.grid,1.5);
  // A single common scale applies to all four forces, both pair sums and the total.
  d.line(ar,y,ar,bu,C.blue,1.3,[4,6]);d.line(x,bu,ar,bu,C.blue,1.3,[4,6]);
  d.line(cl,y,cl,dd,C.purple,1.3,[4,6]);d.line(x,dd,cl,dd,C.purple,1.3,[4,6]);
  function dashedArrow(u,v,c,sw){
   const len=Math.hypot(u-x,v-y);
   if(len<1e-9)return;
   const a=Math.atan2(v-y,u-x),h=Math.min(12,len*.6);
   d.line(x,y,u,v,c,sw,[7,5]);
   d.line(u-h*Math.cos(a-.5),v-h*Math.sin(a-.5),u,v,c,sw);
   d.line(u,v,u-h*Math.cos(a+.5),v-h*Math.sin(a+.5),c,sw);
  }
  dashedArrow(ar,bu,C.blue,2.5);dashedArrow(cl,dd,C.purple,2.5);
  d.arrow(x,y,ar,y,C.blue,4);d.arrow(x,y,x,bu,C.orange,4);
  d.arrow(x,y,cl,y,C.purple,4);d.arrow(x,y,x,dd,C.purple,4);
  if(!q.balanced){
   const rx=x+k*q.fx,ry=y-k*q.fy;
   dashedArrow(rx,ry,C.green,3.5);d.circle(rx,ry,3.5,C.green);
  }
  d.circle(x,y,4,C.ink);
  d.text(558,y-17,'F₁',C.blue,22,'right');d.text(x+18,51,'F₂',C.orange,22);
  d.text(42,y-17,'F₃',C.purple,22);d.text(x+18,353,'F₄',C.purple,22);
  const ref=p.recommendedScale?referenceFor(k):10;d.arrow(35,402,35+ref*k,402,C.muted,2.5);
  d.text(47+ref*k,402,ref+' N（共通縮尺）',C.muted,19);
  d.text(566,402,'合力 '+fmt(q.net,3)+' N',C.green,21,'right');
 },
 p=>{const q=fourForceBalance(p);return[m('F₁＋F₂の大きさ',q.r12,'N',3),m('F₃＋F₄の大きさ',q.r34,'N',3),
  m('水平成分（右向き正）',q.fx,'N',3),m('鉛直成分（上向き正）',q.fy,'N',3),m('全体の合力',q.net,'N',3),m('全体の合力の角度',q.angle===null?'向きなし':q.angle,q.angle===null?'':'°',2),m('状態',q.balanced?'つり合っている':'つり合っていない')]},
 ['4力は同じ作用点に働く。F₁は右、F₂は上、F₃は左、F₄は下を向き、角度は固定する。','まず右向きと上向きの力、次に左向きと下向きの力を合成する。2組の合力が等しい大きさで反対向きになれば、4力はつり合う。','水平方向の合力 Fₓ＝F₁−F₃ と鉛直方向の合力 Fᵧ＝F₂−F₄ が両方0になるように調整しよう。','自動モードではF₃＝F₁、F₄＝F₂となる。手動モードに戻すと、自動で求めた値をそのまま調整できる。','矢印は共通縮尺。推奨スケールのオン／オフを切り替え、図中の基準矢印と比較しよう。全体の合力の角度は右向きを0°、反時計回りを正として0°以上360°未満で表す。合力が0 Nなら向きは定まらない。'],[L('F₁（右）',C.blue),L('F₂（上）',C.orange),L('F₃・F₄（左・下）',C.purple),L('F₁＋F₂（破線）',C.blue),L('F₃＋F₄（破線）',C.purple),L('全体の合力（破線）',C.green)]);
four.simulationLabel='④ 力の合成とつり合い';
four.canvasHeight=430;
four.normalize=p=>{if(p.mode==='auto'){p.f3=p.f1;p.f4=p.f2;}};
const balanceScale=p=>adaptiveScale([p.f1,p.f2],185);
const motionForceScale=p=>adaptiveScale([p.f1,p.f2],76);
const motionVelocityScale=p=>adaptiveScale([p.v0,balancedMotion(p,DURATION).velocity],74);
const fourScale=p=>{const q=fourForceBalance(p);return comparisonScale(p,[q.f1,q.f2,q.f3,q.f4],140,7)};
balance.vectorScales=p=>[scaleRuler(balanceScale(p))];
motion.vectorScales=p=>[scaleRuler(motionForceScale(p)),scaleRuler(motionVelocityScale(p),'m/s','速度')];
four.scalePolicy='toggle';
balance.variants=[motion,stacked,four];
export default balance;

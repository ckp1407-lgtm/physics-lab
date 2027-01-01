import {fmt,vector,add,magnitude,clamp} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const EPS=1e-9;
const clean=x=>Math.abs(x)<EPS?0:x;
const forceControls=()=>[s('f1','右向きの力 F₁',0,20,1,5,'N'),s('f2','左向きの力 F₂',0,20,1,5,'N')];
const forceLegend=[L('右向きの力 F₁',C.blue),L('左向きの力 F₂',C.orange)];
export function twoForceBalance(p){
 const net=clean(p.f1-p.f2),torque=clean(p.f2*p.h2-p.f1*p.h1),separation=Math.abs(p.h1-p.h2);
 const state=net===0?(torque===0?'つり合っている':'合力は0だが回転する'):(torque===0?'並進させる力が残る':'並進・回転させるはたらきが残る');
 return {net,torque,separation,state,rotation:torque===0?'なし':torque>0?'反時計回り':'時計回り'};
}
const balance=sim(14,'力のつり合い','2力のつり合い、運動の違い、物体に働く力、3力のつり合いを確認しよう。',['ΣF = 0','同じ大きさ・反対向き・同一直線上'],
 [...forceControls(),s('h1','F₁の作用線の高さ（中心基準）',-.5,.5,.05,0,'m'),s('h2','F₂の作用線の高さ（中心基準）',-.5,.5,.05,0,'m')],
 (d,p)=>{
  const z=twoForceBalance(p),x=300,y=175,k=10,y1=y-p.h1*144,y2=y-p.h2*144;
  d.text(x,29,z.state,z.net===0&&z.torque===0?C.green:C.orange,23,'center');
  d.text(x,66,'合力（右向き正） '+fmt(z.net)+' N',C.ink,21,'center');
  d.box(225,95,150,160,'');
  d.line(55,y,545,y,C.grid,1,[4,5]);d.text(55,y-13,'中心の高さ',C.muted,16);
  d.line(70,y1,530,y1,C.blue,1,[5,5]);d.line(70,y2,530,y2,C.orange,1,[5,5]);
  // Both arrows use the same origin when their action lines coincide.
  d.arrow(x,y1,x+p.f1*k,y1,C.blue,4);d.arrow(x,y2,x-p.f2*k,y2,C.orange,4);
  d.circle(x,y1,3,C.blue);d.circle(x,y2,3,C.orange);d.circle(x,y,4,C.ink);
  d.text(470,y1-16,'F₁',C.blue,21,'center');d.text(130,y2+17,'F₂',C.orange,21,'center');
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
 ['左右の力を同じ大きさにし、作用線の高さをずらしてみよう。合力が0でも、物体を回転させるはたらきが残る。','2つの力が働く物体のつり合いには、大きさが等しい・向きが逆・作用線が同一直線上、の3条件が必要。','高さは物体の中心を基準に、上を正とする。支持や摩擦が回転を妨げない物体を想定し、図は加えた力による初期の回転の傾向を示す（回転運動そのものは計算しない）。'],forceLegend);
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
  const z=balancedMotion(p),{lo,hi}=balanceTrack(p),X=v=>100+(v-lo)/(hi-lo)*400,x=X(z.x),y=172,k=3.8;
  d.text(300,25,z.state,C.green,24,'center');
  d.text(300,60,'合力 '+fmt(z.net)+' N　加速度 '+fmt(z.a)+' m/s²',C.ink,21,'center');
  d.line(35,219,565,219,C.slate,2);d.text(300,252,'滑らかな水平面',C.muted,17,'center');
  d.box(x-43,133,86,86,'');d.text(x,151,'m',C.ink,18,'center');
  d.arrow(x,y,x+p.f1*k,y,C.blue,4);d.arrow(x,y,x-p.f2*k,y,C.orange,4);d.circle(x,y,3,C.ink);
  if(z.velocity!==0)d.arrow(x,106,x+Math.sign(z.velocity)*Math.min(74,16+Math.abs(z.velocity)*4),106,C.green,4);
  d.text(x,86,'v',C.green,18,'center');
  const yy=292;
  d.line(100,yy,500,yy,C.slate,1.5);
  for(let i=0;i<=2;i++){const v=lo+(hi-lo)*i/2;d.line(X(v),yy-5,X(v),yy+6,C.slate,1.5);d.text(X(v),yy+24,fmt(v),C.muted,17,'center')}
  d.circle(X(0),yy,5,'#fff',C.slate);d.circle(X(z.x),yy,5,C.green);
  d.text(300,346,'位置 x [m]　○ 初期位置　● 現在位置',C.muted,17,'center');
  d.text(300,378,'v = '+fmt(z.velocity)+' m/s　　x = '+fmt(z.x)+' m',C.ink,21,'center');
 },
 p=>{const z=balancedMotion(p);return[m('合力（右向き正）',z.net,'N'),m('加速度（右向き正）',z.a,'m/s²'),m('速度（右向き正）',z.velocity,'m/s'),m('変位（右向き正）',z.x,'m'),m('状態',z.state)]},
 ['力がつり合う場合、静止していた物体は静止を続け、すでに動いていた物体は等速度直線運動をする。','左右の力が異なれば加速度が生じる。初速度と合力の向きが反対なら、減速して止まり、やがて逆向きに進むことがある。','右を正とする。水平面は滑らかで、鉛直方向の重力と垂直抗力はつり合う。5秒間の変位を固定された位置目盛りで示す。'],[...forceLegend,L('速度の向き',C.green)],{key:'t',rate:1,nearCanvas:true,restartAtEnd:true,restartOnParameterChange:true,rewindLabel:'0秒に戻す'});
motion.simulationLabel='② つり合いと運動';

export function stackForces(p){
 const {a:A,b:B,focus}=p;
 return {A,B,normalAB:B,normalTable:A+B,net:0,weight:focus==='A'?A:focus==='B'?B:A+B};
}
const stacked=sim(14,'積み重ねた物体に働く力','物体A・Bの重さと、注目する物体を切り替えよう。',['N(A→B) = W_B','N(床→A) = W_A + W_B'],
 [s('a','下の物体 A の重力',1,30,1,12,'N'),s('b','上の物体 B の重力',1,30,1,4,'N'),o('focus','注目する物体',[['A','下の物体 A'],['B','上の物体 B'],['both','AとBを一体として見る']])],
 (d,p)=>{
  // One drawing scale for all weights, contacts and system selections.
  // At A=B=30 N even the longest opposing vectors do not overlap.
  const z=stackForces(p),x=300,top=52,contact=372,bottom=842,k=2.5;
  const centerA=(contact+bottom)/2,centerB=(top+contact)/2;
  d.text(x,24,'静止：'+(p.focus==='both'?'AとB全体':'物体 '+p.focus)+' の合力 0 N',C.green,24,'center');
  d.box(169,contact,262,bottom-contact,'',p.focus==='B'?'#f0f3f5':'#d9eaf4');
  d.box(204,top,192,contact-top,'',p.focus==='A'?'#f0f3f5':'#f8e6d3');
  d.text(192,contact+26,'A',C.ink,23,'center');d.text(225,top+26,'B',C.ink,23,'center');
  d.ground(40,bottom,520);d.line(x,top-8,x,bottom,C.muted,1,[5,5]);
  function force(y,value,direction,c,label,side){
   const dy=direction*value*k,yy=y+dy/2,xx=x+side*19;
   d.arrow(x,y,x,y+dy,c,3.5);d.circle(x,y,2.5,c);
   d.line(x+side*5,yy,xx,yy,c,1.2,[3,4]);
   d.text(xx+side*7,yy,label+' '+fmt(value)+' N',c,22,side>0?'left':'right');
  }
  if(p.focus==='B'||p.focus==='both')force(centerB,z.B,1,C.orange,'重力 B',-1);
  if(p.focus==='A'||p.focus==='both')force(centerA,z.A,1,C.orange,'重力 A',-1);
  if(p.focus==='B')force(contact,z.normalAB,-1,C.green,'A → B',1);
  if(p.focus==='A')force(contact,z.normalAB,1,C.purple,'B → A',1);
  if(p.focus!=='B')force(bottom,z.normalTable,-1,C.green,'床 → A',1);
  d.arrow(39,875,39+10*k,875,C.muted,2.5);
  d.text(75,875,'10 N（共通縮尺）',C.muted,21);
  d.text(x,905,p.focus==='both'?'A・B間の力は内力なので表示しない':'選択した物体に働く力のみ表示',C.muted,21,'center');
 },
 p=>{const z=stackForces(p),r=[m('注目する物体の重力',z.weight,'N')];
  if(p.focus==='both')r.push(m('Aの重力',z.A,'N'),m('Bの重力',z.B,'N'));
  if(p.focus==='A')r.push(m('BがAを押す力（下向き）',z.normalAB,'N'));
  if(p.focus==='B')r.push(m('AがBを押す力（上向き）',z.normalAB,'N'));
  if(p.focus!=='B')r.push(m('床からの垂直抗力',z.normalTable,'N'));
  return [...r,m('合力',z.net,'N')];
 },
 ['上のBだけを考えると、Bの重力とAから受ける垂直抗力がつり合う。','下のAだけを考えると、Aの重力とBから押される力の合計が、床から受ける垂直抗力とつり合う。','AとBをひとまとめにすると、A・B間の接触力は内力になる。全体の重力と床からの垂直抗力を比較しよう。床と物体は静止している。','全ての矢印の縮尺は固定。大きさが変わらない力は矢印の長さも変わらない。図中の10 Nの矢印と比較しよう。'],[L('重力',C.orange),L('上向きの垂直抗力',C.green),L('BがAを押す力',C.purple)]);
stacked.simulationLabel='③ 積み重ねた物体';
stacked.canvasHeight=925;

export function threeForceBalance(p){
 const u=vector(p.f1,p.a1),v=vector(p.f2,p.a2),sum=add(u,v);
 const required=clean(magnitude(sum)),angle=required===0?null:((Math.atan2(-sum.y,-sum.x)*180/Math.PI+360)%360);
 const z=p.mode==='auto'?{x:-sum.x,y:-sum.y}:vector(p.f3,p.a3),r=add(sum,z);
 const net=clean(magnitude(r));
 return {u,v,sum,z,r,required,angle,net};
}
const thirdDisabled=p=>p.mode==='auto';
const three=sim(14,'3力のつり合い','2力の合力を打ち消す3つ目の力の大きさと向きを求めよう。',['F₁ + F₂ + F₃ = 0','ΣFₓ = 0　ΣFᵧ = 0'],
 [s('f1','力 F₁',0,10,.5,3,'N'),s('a1','F₁の向き θ₁',0,360,5,0,'°'),s('f2','力 F₂',0,10,.5,4,'N'),s('a2','F₂の向き θ₂',0,360,5,90,'°'),
 o('mode','F₃の設定方法',[['auto','自動でつり合わせる'],['manual','手動で調整する']]),
 {...s('f3','力 F₃',0,20,.5,5,'N'),disabledWhen:thirdDisabled},{...s('a3','F₃の向き θ₃',0,360,5,233.130102,'°'),disabledWhen:thirdDisabled}],
 (d,p)=>{
  const q=threeForceBalance(p),x=300,y=196,k=135/Math.max(5,...[q.u,q.v,q.sum,q.z,q.r].map(magnitude));
  const point=v=>[x+k*v.x,y-k*v.y],U=point(q.u),V=point(q.v),S=point(q.sum),Z=point(q.z),R=point(q.r);
  d.text(300,24,q.net===0?'3力はつり合っている':'合力が残っている',q.net===0?C.green:C.orange,23,'center');
  d.line(48,y,552,y,C.grid,1.4);d.line(x,44,x,348,C.grid,1.4);d.text(552,y+14,'x',C.muted,17);d.text(x+12,46,'y',C.muted,17);
  d.line(...U,...S,C.muted,2,[5,5]);d.line(...V,...S,C.muted,2,[5,5]);
  d.arrow(x,y,...S,C.muted,3);d.arrow(x,y,...U,C.blue,4);d.arrow(x,y,...V,C.orange,4);d.arrow(x,y,...Z,C.purple,4);
  if(q.net!==0){d.line(...S,...R,C.green,1.8,[4,5]);d.line(x,y,...R,C.green,3,[6,5]);d.circle(...R,4,C.green);}
  d.circle(x,y,4,C.ink);
  d.text(300,370,'F₁ + F₂ の大きさ '+fmt(q.required)+' N',C.muted,19,'center');
 },
 p=>{const q=threeForceBalance(p);return[m('F₁＋F₂の大きさ',q.required,'N'),m('つり合いに必要なF₃',q.required,'N'),m('必要なF₃の向き',q.angle===null?'向きなし':q.angle,q.angle===null?'':'°',3),m('合力の大きさ',q.net,'N',4),m('合力のx成分',clean(q.r.x),'N',4),m('合力のy成分',clean(q.r.y),'N',4)]},
 ['3力が同じ作用点に働くと仮定し、右向きを0°として反時計回りに角度を測る。','まずF₁とF₂を合成する。3力がつり合うためには、F₃がこの合力と同じ大きさで逆向きであればよい。','自動設定で必要なF₃を確認し、手動に切り替えて自分で大きさと向きを調整してみよう。必要な力が0なら向きは定まらない。'],[L('F₁',C.blue),L('F₂',C.orange),L('F₁＋F₂',C.muted),L('F₃',C.purple),L('3力の合力（破線）',C.green)]);
three.simulationLabel='④ 3力のつり合い';
three.normalize=p=>{if(p.mode==='auto'){const q=threeForceBalance(p);p.f3=Number(q.required.toFixed(9));p.a3=Number((q.angle??0).toFixed(9));}};
balance.variants=[motion,stacked,three];
export default balance;

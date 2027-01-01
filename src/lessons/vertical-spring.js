import {fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {verticalSpringMotion,naturalLength} from '../spring-motion.js';
const state=q=>q.still?'つり合い・静止':Math.abs(q.v)<1e-9?(q.t===0?'静止（開始）':'折り返し点'):q.v>0?'下降中':'上昇中';
const timeline={...s('t','経過時間（0.5倍速・3周期）',0,10,'any',0,'s'),disabledWhen:p=>verticalSpringMotion(p).still};
function drawVerticalSpring(d,p){
 const q=verticalSpringMotion(p),cx=263,anchor=52,bottom=335;
 const scale=(bottom-anchor)/(naturalLength+Math.max(0,q.xmax,q.eq)+.10);
 const Y=x=>anchor+(naturalLength+x)*scale;
 const y=Y(q.x),y0=Y(0),ye=Y(q.eq),hi=Y(q.xmin),lo=Y(q.xmax);
 d.text(300,19,state(q),C.ink,23,'center');
 d.text(560,44,'↓ 下向き正',C.muted,18,'right');
 // The natural and equilibrium lines are separate from their labels.
 d.line(36,y0,564,y0,C.orange,1.7,[7,5]);
 d.text(36,Math.max(64,y0-13),'自然長 Ug = 0',C.orange,19);
 d.line(36,ye,564,ye,C.slate,1.6,[4,5]);
 d.text(564,Math.min(359,ye+14),'つり合い',C.slate,19,'right');
 const bx=105;
 d.line(bx,hi,bx,lo,C.slate,1.3);
 d.line(bx-7,hi,bx+7,hi,C.slate,1.4);
 d.line(bx-7,lo,bx+7,lo,C.slate,1.4);
 // Support and the visibly varying length of the spring.
 d.line(cx-45,anchor,cx+45,anchor,C.slate,3);
 for(let i=-40;i<=40;i+=12)d.line(cx+i,anchor,cx+i+7,anchor-8,C.grid,1.5);
 const attachment=y-15,sTop=anchor+5,sEnd=Math.max(sTop+1,attachment-4);
 const pts=[[cx,anchor],[cx,sTop]];
 for(let i=1;i<25;i++)pts.push([cx+(i%2?12:-12),sTop+(sEnd-sTop)*i/25]);
 pts.push([cx,sEnd],[cx,attachment]);d.path(pts,C.slate,2.5);
 d.rect(cx-22,y-15,44,30,'#d9eaf4',C.blue,2);
 d.text(cx-11,y,'m',C.ink,16,'center');
 // Both forces originate at the mass centre, on the same line of action.
 const fscale=50/q.forceMax;
 d.arrow(cx,y,cx,y+q.Fg*fscale,C.green,4.5);
 if(Math.abs(q.Fs)>1e-8){
  const end=y+q.Fs*fscale;
  if(q.Fs<0)d.arrow(cx,y,cx,end,C.orange,3);
  else{
   // Compression: both point downward. The dashed thin spring arrow overlays
   // rather than shifting its line of action.
   d.line(cx,y,cx,end,C.orange,2.4,[4,4]);
   const h=Math.min(10,(end-y)*.5);
   d.path([[cx-h*.65,end-h],[cx,end],[cx+h*.65,end-h]],C.orange,2.4);
  }
 }
 // Net force and velocity are separate direction indicators, not additional
 // arrows attached to the body.
 for(const [xx,label,value,max,col] of [[420,'合力',q.Fnet,Math.max(1,p.k*q.A),C.purple],[522,'速度',q.v,Math.max(1e-9,q.vmax),C.blue]]){
  d.text(xx,77,label,col,19,'center');d.line(xx-12,140,xx+12,140,C.grid,1.5);
  if(Math.abs(value)>1e-8)d.arrow(xx,140,xx,140+39*value/max,col,3);
  else d.text(xx,161,'0',col,18,'center');
 }
 d.line(36,376,564,376,C.grid,1.4);
 d.text(36,398,'エネルギー [J]',C.ink,21);
 const zero=292,half=150;
 for(const [i,label,val,col] of [[0,'重力 Ug',q.Ug,C.green],[1,'弾性 Us',q.Us,C.orange],[2,'運動 K',q.K,C.blue],[3,'合計 E',q.E,C.purple]]){
  const yy=420+43*i,w=half*Math.abs(val)/q.scale;
  d.text(36,yy+12,label,C.ink,19);
  d.rect(zero-half,yy,2*half,24,C.light,null);
  d.line(zero,yy,zero,yy+24,C.slate,1.3);
  if(w>0)d.rect(val<0?zero-w:zero,yy,w,24,col,null);
  d.text(564,yy+12,fmt(val,3)+' J',col,19,'right');
 }
 d.text(zero-half,594,'−',C.muted,18,'center');d.text(zero,594,'0 J',C.muted,18,'center');d.text(zero+half,594,'＋',C.muted,18,'center');
}
function readVerticalSpring(p){
 const q=verticalSpringMotion(p);
 return [
  m('重力による位置エネルギー Ug',q.Ug,'J',3),m('弾性エネルギー Us',q.Us,'J',3),m('運動エネルギー K',q.K,'J',3),m('力学的エネルギー E = Ug + Us + K',q.E,'J',3),
  m('状態',state(q)),m('現在の変位（下向き正）',q.x,'m',3),m('現在の速度（下向き正）',q.v,'m/s',3),m('現在の加速度（下向き正）',q.a,'m/s²',3),
  m('重力（下向き正）',q.Fg,'N',3),m('弾性力（下向き正）',q.Fs,'N',3),m('合力（下向き正）',q.Fnet,'N',3),
  m('つり合いの変位',q.eq,'m',3),m('最高点の変位',q.xmin,'m',3),m('最低点の変位',q.xmax,'m',3),m('最大の速さ',q.vmax,'m/s',3),m('周期',q.period,'s',3)
 ];
}
export const verticalSpring=sim(26,'鉛直方向のばね',
 '自然長とつり合いの位置の違い、3種類のエネルギーの変化を観察しよう。',
 ['xₑ = mg/k','Ug = −mgx','Us = ½kx²','K = ½mv²','E = Ug + Us + K','g = 9.8 m/s²'],
 [s('m','物体の質量 m',.5,3,.1,1,'kg'),s('k','ばね定数 k',20,200,1,49,'N/m'),s('x0','自然長からの初期変位 x₀',-.4,.8,.01,0,'m'),s('v0','初速度の大きさ v₀',0,2,.1,0,'m/s'),o('direction','初速度の向き',[['down','下向き'],['up','上向き']]),timeline],
 drawVerticalSpring,readVerticalSpring,
 ['自然長の位置を重力による位置エネルギーの基準にし、下向きを正とする。伸びたとき x > 0、縮んだとき x < 0 となる。',
 'つり合いの位置 xₑ = mg/k では重力と弾性力が打ち消し合う。振動している場合はここで速さが最大、最高点・最低点では速さが0になる。',
 '位置エネルギーは負にもなる。重力・弾性力による位置エネルギーと運動エネルギーの合計は運動中一定になる。自然長1 mの伸縮可能な理想ばねとし、ばねの質量・空気抵抗は無視する。'],
 [L('重力・位置エネルギー Ug',C.green),L('弾性力・弾性エネルギー Us',C.orange),L('速度・運動エネルギー K',C.blue),L('合力・合計 E',C.purple)],
 {key:'t',rate:.5,loop:false,restartAtEnd:true,restartOnParameterChange:true,nearCanvas:true,maxFor:p=>verticalSpringMotion(p).duration});
verticalSpring.simulationLabel='② 鉛直方向のばね';
verticalSpring.canvasHeight=620;
verticalSpring.metricSections=[['エネルギー',4],['現在の状態（下向き正）',7],['運動の特徴',5]];

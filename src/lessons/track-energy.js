import {fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {motion28,trackMotion,roughMotion} from '../track-motion.js?v=0.13.0';

function bars(d,items,total){
 for(const [i,label,value,col] of items){
  const y=310+i*43;
  d.text(34,y+12,label,C.ink,19);
  d.rect(195,y,250,24,C.light,null);
  if(value>0)d.rect(195,y,250*Math.min(1,value/total),24,col,null);
  d.text(566,y+12,fmt(value,2)+' J',col,19,'right');
 }
}
function drawTrack(d,p){
 const z=trackMotion(p),sc=Math.min(486/p.L,155/p.H),left=300-p.L*sc/2,base=244;
 const X=q=>left+p.L*q*sc,Y=q=>base-p.H*(2*q-1)**2*sc;
 d.text(300,22,z.state+'　'+fmt(z.v,2)+' m/s',C.ink,22,'center');
 d.text(300,50,'出発高さ '+fmt(p.H)+' m　／　軌道の幅 '+fmt(p.L)+' m',C.muted,18,'center');
 d.line(30,base,570,base,C.grid,1.3,[5,5]);
 d.text(565,base+14,'h = 0',C.muted,16,'right');
 d.path(Array.from({length:151},(_,i)=>[X(i/150),Y(i/150)]),C.slate,3);
 const x=X(z.pos),y=Y(z.pos),other=X(1-z.pos);
 if(Math.abs(x-other)>38 && z.h>0.02){
  d.line(x,y,other,y,C.green,1.4,[5,5]);
  d.circle(other,y,3,C.green);
 }
 // The marker represents the mass position on the prescribed trajectory.
 d.circle(x,y,10,C.blue,'#fff');
 if(z.v>1e-7){
  const slope=-4*p.H*(2*z.pos-1)/p.L,n=Math.hypot(1,slope),sg=z.forward?1:-1;
  const dx=sg*33*z.v/z.vmax/n,dy=dx*slope;
  d.arrow(x,y-17,x+dx,y-17+dy,C.blue,2.6);
 }
 d.text(300,274,'現在の高さ '+fmt(z.h)+' m',C.green,19,'center');
 bars(d,[[0,'運動 K',z.K,C.blue],[1,'位置 U',z.U,C.green],[2,'合計 E',z.E,C.purple]],z.E);
}
function drawRough(d,p){
 const z=roughMotion(p),x0=70,scale=460/Math.max(1,z.stopDistance),x=x0+z.distance*scale,end=x0+z.stopDistance*scale;
 d.text(300,22,z.state+'　'+fmt(z.v,2)+' m/s',C.ink,22,'center');
 d.text(300,50,'停止距離 '+fmt(z.stopDistance)+' m',C.muted,18,'center');
 d.ground(30,181,540);
 d.rect(x0-20,143,40,38,C.light,C.grid,1);
 d.box(x-20,143,40,38,'m');
 d.line(end,85,end,181,C.orange,1.7,[5,5]);
 d.text(Math.max(100,end),76,'停止位置',C.orange,17,'right');
 if(z.v>0){
  d.arrow(x,123,x+Math.min(50,50*z.v/p.v),123,C.blue,3);
  d.arrow(x,162,x-37,162,C.orange,3);
 }
 d.text(300,214,'移動距離 '+fmt(z.distance)+' m',C.ink,19,'center');
 d.text(300,253,z.v>0?'動摩擦力 '+fmt(z.f)+' N':'停止後：摩擦力 0 N',C.orange,18,'center');
 bars(d,[[0,'現在の E = K',z.K,C.blue],[1,'減少分',z.loss,C.orange],[2,'初めの E',z.K0,C.purple]],z.K0);
}
function read(p){
 if(p.mode==='track'){
  const z=trackMotion(p);
  return [m('状態',z.state),m('経過時間',z.t,'s',3),m('現在の高さ',z.h,'m',3),m('速さ',z.v,'m/s',3),m('運動エネルギー K',z.K,'J',3),m('位置エネルギー U',z.U,'J',3),m('力学的エネルギー E',z.E,'J',3),m('最下点の速さ',z.vmax,'m/s',3)];
 }
 const z=roughMotion(p);
 return [m('状態',z.state),m('経過時間',z.t,'s',3),m('実際の移動距離',z.distance,'m',3),m('速さ',z.v,'m/s',3),m('現在の力学的エネルギー',z.K,'J',3),m('摩擦がした仕事',z.W,'J',3),m('摩擦による減少量',z.loss,'J',3),m('停止距離',z.stopDistance,'m',3)];
}
export const energyTrack=sim(28,'力学的エネルギー保存②',
 'なめらかな谷形の軌道と粗い水平面で、運動とエネルギーの変化を比べよう。',
 ['E = K + U','ΔE = W(摩擦)','g = 9.8 m/s²'],
 [o('mode','運動',[['track','なめらかな谷形の軌道'],['rough','粗い水平面']]),
 s('m','質量 m',.5,10,.5,2,'kg'),s('H','出発点の高さ H',1,10,.5,5,'m'),s('L','軌道の水平幅 L',10,30,.5,20,'m'),
 s('v','初速 v₀',2,10,.5,6,'m/s'),s('mu','動摩擦係数 μ',.1,.6,.05,.3),
 s('t','経過時間（1倍速）',0,10,'any',0,'s')],
 (d,p)=>p.mode==='track'?drawTrack(d,p):drawRough(d,p),read,
 ['摩擦のない固定された軌道を静止状態から出発する。同じ高さでは速さが等しく、最下点の速さが最大になる。放物線の軌道上で1往復する。空気抵抗と回転は無視する。',
 '質量や軌道の幅を変更しても、同じ高さから出発する場合、最下点の速さは変わらない。',
 '粗い水平面では動摩擦力が負の仕事をする。失った力学的エネルギーは熱などの内部エネルギーになり、停止後は速度0を保つ。'],
 [L('物体・運動 K',C.blue),L('位置 U',C.green),L('摩擦による減少',C.orange),L('全体の比較',C.purple)],
 {key:'t',rate:1,loop:false,restartAtEnd:true,restartOnParameterChange:true,nearCanvas:true,maxFor:p=>motion28(p).duration});
energyTrack.canvasHeight=448;

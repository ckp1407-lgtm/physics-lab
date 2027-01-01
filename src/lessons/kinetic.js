import {fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {compareKinetic,workMotion,referenceCart,observationTime} from '../kinetic-motion.js';

const time=()=>s('t','経過時間',0,observationTime,.001,0,'s');
const mass=(max=10)=>s('m','質量 m',.5,max,.5,2,'kg');
const animation={key:'t',rate:1,loop:false,restartAtEnd:true,restartOnParameterChange:true,nearCanvas:true};
const cart=(d,x,y,label,color,fill)=>{
 d.rect(x-31,y-44,62,33,fill,color,2.5);
 d.text(x,y-27,label,C.ink,20,'center');
 d.circle(x-19,y-8,7,C.slate);d.circle(x+19,y-8,7,C.slate);
};
const track=(d,y)=>{d.ground(40,y,520);d.line(87,y-48,87,y+8,C.slate,1.4,[4,4]);};
const label=(d,x,y,t,c=C.ink,align='left')=>d.text(x,y,t,c,20,align);

export const kineticComparison=sim(24,'運動エネルギー',
 '2台の台車を比較し、質量・速さと運動エネルギーの関係を調べよう。力による加速・減速も観察できる。',
 ['K = ½mv²'],
 [s('m','台車Bの質量 m',.5,8,.5,2,'kg'),s('v','台車Bの速さ v',0,8,.5,4,'m/s'),time()],
 (d,p)=>{
  const q=compareKinetic(p),X=x=>87+435*x/q.distanceMax;
  label(d,40,22,'台車A（基準）',C.blue);label(d,560,22,'2 kg / 2 m/s',C.blue,'right');
  track(d,105);cart(d,X(q.xA),105,'A',C.blue,'#dbeaf6');
  label(d,40,144,'台車B（可変）',C.green);label(d,560,144,fmt(p.m)+' kg / '+fmt(p.v)+' m/s',C.green,'right');
  track(d,227);cart(d,X(q.xB),227,'B',C.green,'#d7f0e7');
  label(d,40,256,'スタート',C.muted);label(d,560,256,fmt(q.distanceMax)+' m（共通縮尺）',C.muted,'right');
  d.line(40,279,560,279,C.grid,1.5);
  label(d,40,305,'運動エネルギー K [J]');
  const max=Math.max(4,q.K);
  for(const [i,name,K,color] of [[0,'A',referenceCart.K,C.blue],[1,'B',q.K,C.green]]){
   const y=334+46*i;label(d,40,y+13,name,color);
   d.rect(77,y,365,26,C.light,null);d.rect(77,y,365*K/max,26,color,null);
   label(d,560,y+13,fmt(K)+' J',color,'right');
  }
  d.text(300,439,'B は A の '+fmt(q.ratio)+' 倍',C.green,25,'center');
 },
 p=>{const q=compareKinetic(p);return[m('台車Aの運動エネルギー',referenceCart.K,'J'),m('台車Bの運動エネルギー',q.K,'J'),m('運動エネルギーの比 B/A',q.ratio,'倍',3),m('台車Aの移動距離',q.xA,'m'),m('台車Bの移動距離',q.xB,'m')]},
 ['質量を2倍にすると、速さが同じとき運動エネルギーは何倍になる？','速さだけを2倍にすると、運動エネルギーは4倍になる。','2台の台車はなめらかな水平面を等速直線運動する。同じ時間・同じ距離の尺度で比較できる。'],
 [L('台車A（基準）',C.blue),L('台車B（可変）',C.green)],animation);
kineticComparison.simulationLabel='① 運動エネルギーの比較';
kineticComparison.canvasHeight=460;

// Select round-number axis steps so the same axes are retained throughout a run.
function niceStep(max,divisions=4){
 const target=max/divisions,base=10**Math.floor(Math.log10(target));
 return ([1,2,2.5,5,10].find(v=>v*base>=target)||10)*base;
}
function workGraph(d,q){
 const left=95,right=550,top=255,bottom=505;
 const xs=niceStep(Math.max(q.endX,1)),xmax=Math.ceil(Math.max(q.endX,1)/xs)*xs;
 const positive=Math.max(1,q.K0,q.endK,q.endW),negative=Math.max(0,-q.endW);
 const ys=niceStep(positive+negative);
 const ymax=Math.ceil(positive/ys)*ys,ymin=-Math.ceil(negative/ys)*ys;
 const X=x=>left+(right-left)*x/xmax,Y=y=>bottom-(bottom-top)*(y-ymin)/(ymax-ymin);
 d.text(left,230,'K・W [J]',C.ink,21);
 for(let i=0;i<=Math.round(xmax/xs);i++){
  const x=i*xs;d.line(X(x),top,X(x),bottom,C.grid,1);d.text(X(x),bottom+19,fmt(x,2),C.muted,18,'center');
 }
 for(let i=0;i<=Math.round((ymax-ymin)/ys);i++){
  const y=ymin+i*ys;d.line(left,Y(y),right,Y(y),Math.abs(y)<1e-9?C.slate:C.grid,Math.abs(y)<1e-9?1.8:1);
  d.text(left-9,Y(y),fmt(y,2),C.muted,18,'right');
 }
 d.line(left,top,left,bottom,C.slate,1.6);d.line(left,bottom,right,bottom,C.slate,1.4);
 d.text(right,554,'移動距離 x [m]',C.ink,20,'right');
 d.line(left,Y(q.K0),right,Y(q.K0),C.slate,1.5,[6,5]);
 d.text(right-5,Y(q.K0)+(Y(q.K0)<top+25?16:-14),'K₀',C.slate,18,'right');
 // Faint dashed continuation and solid lines for the interval already travelled.
 const segment=(x,y,x2,y2,col,w,dash=[])=>d.line(X(x),Y(y),X(x2),Y(y2),col,w,dash);
 segment(0,q.K0,q.endX,q.endK,'#91bdda',2,[6,5]);
 segment(0,0,q.endX,q.endW,'#e4b58d',2,[6,5]);
 segment(0,q.K0,q.x,q.K,C.blue,3.5);
 segment(0,0,q.x,q.W,C.orange,3.5);
 d.line(X(q.x),top,X(q.x),bottom,C.muted,1.1,[3,5]);
 d.circle(X(q.x),Y(q.K),5,C.blue);
 d.circle(X(q.x),Y(q.W),5,C.orange);
}

const timeline={...time(),step:'any',disabledWhen:p=>workMotion(p).duration===0};
const workAnimation={...animation,maxFor:p=>workMotion(p).duration};
export const kineticWork=sim(24,'仕事による加速・減速',
 'なめらかな水平面で台車に力を加え、移動距離・速さ・仕事・運動エネルギーの変化を観察しよう。',
 ['K = ½mv²','K − K₀ = W','W = Fx（符号つき）'],
 [mass(),s('v0','初めの速さ v₀',0,8,.5,4,'m/s'),s('F','加える力の大きさ',0,30,1,4,'N'),
  o('direction','力の向き',[['same','進行方向（加速）'],['opposite','進行方向と反対（減速）']]),timeline],
 (d,p)=>{
  const q=workMotion(p),X=x=>105+390*x/Math.max(q.endX,1),cx=X(q.x);
  const status=q.stopped?'停止・観察終了':q.F>0?'加速':q.F<0?'減速':q.v>0?'等速運動':'静止';
  d.text(300,25,status,q.stopped?C.muted:C.ink,24,'center');
  d.ground(45,154,510);
  d.line(105,92,105,160,C.slate,1.5,[5,5]);d.text(105,179,'出発点',C.muted,18,'center');
  cart(d,cx,154,'m',C.blue,'#dbeaf6');
  const speedLength=20+68*q.v/Math.max(1,p.v0,q.endV);
  if(q.v>0){
   d.arrow(cx,70,cx+speedLength,70,C.blue,3.5);
   d.text(cx+speedLength/2,51,'v',C.blue,20,'center');
  }
  if(q.F!==0&&!q.stopped){
   const length=23+57*Math.abs(q.F)/30;
   d.arrow(cx,105,cx+Math.sign(q.F)*length,105,C.orange,3.3);
   d.text(cx+Math.sign(q.F)*length/2,88,'F',C.orange,19,'center');
  }
  label(d,550,179,'x = '+fmt(q.x)+' m',C.ink,'right');
  d.line(40,204,560,204,C.grid,1.5);
  workGraph(d,q);
 },
 p=>{const q=workMotion(p);return[m('現在の速さ',q.v,'m/s'),m('移動距離',q.x,'m'),m('初めの運動エネルギー K₀',q.K0,'J'),m('現在の運動エネルギー K',q.K,'J'),m('された仕事 W',q.W,'J'),m('運動エネルギーの変化 ΔK',q.deltaK,'J'),m('運動中の加速度',q.a,'m/s²'),m('状態',q.stopped?'停止':q.F>0?'加速':q.F<0?'減速':q.v>0?'等速運動':'静止')]},
 ['加速では力が正の仕事をし、運動エネルギーが増加する。減速では仕事が負になり、運動エネルギーが減少する。','グラフと数値から、仕事 W と運動エネルギーの変化 ΔK が一致することを確かめよう。','薄い破線は予測、実線は現時点までの変化。初速が0なら K と W が重なる。減速実験では停止時に力を取り除き、再生を終了する（反転は扱わない）。'],
 [L('運動エネルギー K・速度 v',C.blue),L('仕事 W・力 F',C.orange),L('初めの運動エネルギー K₀（破線）',C.slate)],workAnimation);
kineticWork.simulationLabel='② 仕事による加速・減速';
kineticWork.canvasHeight=570;
kineticComparison.variants=[kineticWork];

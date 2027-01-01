import {fmt} from '../physics.js';
import {pulleyMotion,pulleyGeometry} from '../pulley-motion.js?v=0.9.0';
import {C,L} from '../draw.js';
import {slider as s,metric as m} from './common.js';

const comparison={
 columns:['定滑車','動滑車'],
 rows:p=>{
  const a=pulleyMotion(p,1),b=pulleyMotion(p,2);
  return [['引く力',fmt(a.force)+' N',fmt(b.force)+' N'],
   ['ひもを引く距離',fmt(p.h)+' m',fmt(2*p.h)+' m'],
   ['所要時間',fmt(a.duration)+' s',fmt(b.duration)+' s'],
   ['仕事',fmt(a.goalWork)+' J',fmt(b.goalWork)+' J']];
 }
};

function drawPulley(d,p,ratio){
 const z=pulleyGeometry(p,ratio);
 const {moving,cx,cy,r,lx,rx,bx,by,initialTop,endY,anchorY,rotation}=z;
 const support=moving?lx:cx,ceiling=24;
 d.line(support-65,ceiling,support+65,ceiling,C.slate,2.5);
 for(let x=support-60;x<support+65;x+=13)d.line(x,ceiling,x+8,ceiling-9,C.grid,1.8);
 if(moving){
  d.circle(lx,anchorY,4,C.slate);
  d.text(lx-10,44,'固定端',C.muted,19,'right');
 }else{
  d.line(cx,ceiling,cx,cy,C.slate,5);
  d.text(cx+65,38,'固定',C.muted,19);
 }
 if(z.d>.5){
  d.path([[bx-36,initialTop],[bx+36,initialTop],[bx+36,initialTop+42],[bx-36,initialTop+42],[bx-36,initialTop]],C.grid,2,[5,4]);
  const x=bx-58;
  d.line(x,by,x,initialTop,C.green,2);d.line(x-6,by,x+6,by,C.green,2);d.line(x-6,initialTop,x+6,initialTop,C.green,2);
  if(z.d>12)d.text(x-10,(by+initialTop)/2,fmt(z.lifted)+' m',C.green,22,'right');
 }
 // Wheel rotates with the moving rope; the movable pulley also translates upward.
 d.circle(cx,cy,r-2,C.light,C.slate);
 for(let i=0;i<6;i++){
  const a=rotation+i*Math.PI/3;
  d.line(cx,cy,cx+Math.cos(a)*(r-7),cy+Math.sin(a)*(r-7),C.slate,2.5);
 }
 d.circle(cx,cy,10,'#fff',C.slate);
 const arc=Array.from({length:65},(_,i)=>{
  const a=Math.PI+(moving?-1:1)*Math.PI*i/64;
  return [cx+r*Math.cos(a),cy+r*Math.sin(a)];
 });
 d.path([[lx,moving?anchorY:by],...arc,[rx,endY]],C.blue,4);
 d.circle(cx,cy,4,C.slate);
 if(moving)d.line(cx,cy,cx,by,C.slate,3);
 d.box(bx-36,by,72,42,fmt(p.m)+' kg');
 // Pulling force lies along the free strand, outside the actual rope.
 d.line(rx-7,endY,rx+7,endY,C.slate,3);
 const end=endY+(moving?-1:1)*44/ratio;
 d.arrow(rx,endY,rx,end,C.orange,3.5);
 d.text(rx+25,(end+endY)/2-10,'引く力 F',C.orange,22);
 d.text(rx+25,(end+endY)/2+16,fmt(z.force)+' N',C.orange,22);
 d.text(570,385,z.time>=z.duration?'目標到達':'持ち上がった高さ '+fmt(z.lifted)+' m',C.green,20,'right');
}

function makePulley(ratio){
 const moving=ratio===2;
 return {
  simulationLabel:moving?'③ 動滑車':'② 定滑車',title:moving?'動滑車':'定滑車',
  subtitle:moving?'ひもを上向きに引くと、滑車と物体が一緒に上がる。':'ひもを下向きに引くと、物体が上がる。',
  sharedParameterGroup:'pulley',
  formula:moving?['F = mg/2','s = 2h','W = Fs = mgh']:['F = mg','s = h','W = Fs = mgh'],
  controls:[s('t','経過時間',0,40,'any',0,'s'),s('m','物体の質量 m',.5,10,.5,5,'kg'),s('h','目標の高さ h',.5,4,.1,2,'m'),s('v','ひもを引く速さ',.2,2,.1,1,'m/s'),s('g','重力加速度 g',1.6,9.8,.1,9.8,'m/s²')],
  animation:{key:'t',rate:1,maxFor:p=>pulleyMotion(p,ratio).duration,restartOnParameterChange:true,restartAtEnd:true,loop:false,nearCanvas:true},
  draw:(d,p)=>drawPulley(d,p,ratio),
  readout:p=>{const z=pulleyMotion(p,ratio);return [m('引く力',z.force,'N'),m('ひもを引いた距離',z.pulled,'m'),m('持ち上がった高さ',z.lifted,'m'),m('した仕事',z.work,'J')]},
  comparison,
  study:[
   moving?'動滑車では物体と滑車を2本のひもが支える。ひもの張力は等しく、2F = mg となる。':'定滑車では滑車の位置は変わらず、力の向きだけを変える。ひもの張力は等しく、F = mg となる。',
   moving?'物体を h だけ上げるには、ひもを 2h 引く必要がある。ひもの速さが同じなら、所要時間も定滑車の2倍になる。':'物体を h だけ上げるには、ひもを h 引く必要がある。',
   '同じ物体を同じ高さまで持ち上げるとき、定滑車でも動滑車でも仕事は mgh で等しい。比較表で確かめよう。',
   '滑車・ひもの質量と摩擦を無視し、一定の速さで持ち上げる理想モデル。開始・停止時の加速は扱わない。図の縮尺は目標の高さに合わせて設定し、矢印は力の向きを示す。'
  ],
  legend:[L('ひも',C.blue),L('引く力',C.orange),L('持ち上がった高さ',C.green)]
 };
}
export const pulleySimulations=[makePulley(1),makePulley(2)];

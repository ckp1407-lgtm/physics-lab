import {fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {gravityMotion} from '../gravity-motion.js?v=0.11.1';
const motionState=q=>q.ended?(q.duration===0?'地面（観察終了）':'地面に到達（衝突直前）'):Math.abs(q.v)<.02?(q.t===0?'静止（落下開始）':'最高点・折り返し'):q.v>0?'上昇中':'下降中';
const direction=v=>Math.abs(v)<1e-9?'静止':v>0?'上向き':'下向き';
const timeline={...s('t','経過時間（0.5倍速で再生）',0,5,'any',0,'s'),disabledWhen:p=>gravityMotion(p).duration===0};
function drawGravity(d,p){
 const q=gravityMotion(p),left=72,right=560,top=63,bottom=356,cx=285;
 const Y=h=>bottom-(bottom-top)*h/q.axisMax,ref=Y(p.ref),initial=Y(p.h),now=Y(q.z),peak=Y(q.peak);
 d.text(300,20,motionState(q),C.ink,23,'center');
 d.text(300,41,q.reachable?(q.t+1e-9>=q.arrival?'基準面到達済み':'基準面到達前'):'基準面には到達しない',q.reachable?C.green:C.muted,17,'center');
 d.text(left,top-13,'H [m]',C.muted,16,'right');
 if(p.ref>0)d.rect(left,ref,right-left,bottom-ref,'#fbf3e9',null);
 for(let i=0;i<=Math.round(q.axisMax/q.step);i++){
  const h=i*q.step;d.line(left,Y(h),right,Y(h),C.grid,1);d.text(left-9,Y(h),fmt(h),C.muted,18,'right');
 }
 d.line(left,top,left,bottom,C.slate,1.5);
 d.line(cx,peak,cx,bottom,C.slate,1.3,[4,5]);
 d.ground(left,bottom,right-left);
 d.text(left,bottom+24,'地面',C.muted,17);
 d.line(left,ref,right,ref,C.orange,2.4,[8,5]);
 d.text(right,ref<top+16?ref+17:ref-13,'基準面 U = 0',C.orange,20,'right');
 d.circle(cx,initial,12,'#fff',C.slate);d.text(cx-19,initial,'初期位置',C.muted,18,'right');
 if(q.v0>0&&q.peak>p.h+.12*q.axisMax&&Math.abs(peak-ref)>39){
  d.line(cx-15,peak,cx+15,peak,C.slate,1.5);d.text(cx+22,Math.max(top+12,peak+13),'最高点',C.muted,17);
 }
 d.circle(cx,now,12,C.blue);
 // Velocity is vertical; do not show an arrow after contact.
 if(Math.abs(q.v)>.03&&!q.ended){
  const sign=q.v>0?-1:1,available=sign<0?now-top+14:bottom-now+12;
  const length=Math.min(available,22+62*Math.abs(q.v)/Math.max(1,q.groundSpeed));
  if(length>8){d.arrow(cx+21,now,cx+21,now+sign*length,C.blue,3);d.text(cx+34,now+sign*length/2,'v',C.blue,20);}
 }
 d.line(40,397,560,397,C.grid,1.3);
 const zero=277,half=171;
 for(const [j,label,num,col] of [[0,'位置 U',q.U,C.green],[1,'運動 K',q.K,C.blue],[2,'合計 E',q.E,C.purple]]){
  const y=420+46*j,w=half*Math.abs(num)/q.energyMax;
  d.text(40,y+12,label,C.ink,18);d.rect(zero-half,y,half*2,24,C.light,null);
  d.line(zero,y,zero,y+24,C.slate,1.5);
  if(w>0)d.rect(num<0?zero-w:zero,y,w,24,col,null);
  d.text(560,y+12,fmt(num,1)+' J',col,19,'right');
 }
 d.text(zero-half,553,'−',C.muted,18,'center');d.text(zero,553,'0 J',C.muted,18,'center');d.text(zero+half,553,'＋',C.muted,18,'center');
}
function readGravity(p){
 const q=gravityMotion(p);
 const target=(label,value,unit='',digits=2)=>q.reachable?m(label,value,unit,digits):m(label,'到達不可');
 return [
  m('状態',motionState(q)),m('現在の高さ',q.z,'m'),m('現在の速度（上向き正）',q.v,'m/s'),
  m('現在の位置エネルギー U',q.U,'J',1),m('現在の運動エネルギー K',q.K,'J',1),
  m('力学的エネルギー E = U + K',q.E,'J',1),
  m('初めの位置エネルギー U₀',q.U0,'J',1),m('初めの運動エネルギー K₀',q.K0,'J',1),
  m('基準面への到達',q.reachable?'到達できる':'到達できない'),
  target('基準面での運動エネルギー',q.targetK,'J',1),target('基準面での速さ',q.reachable?Math.abs(q.targetV):null,'m/s'),
  target('基準面での運動方向',q.reachable?direction(q.targetV):null),target('初回到達時間',q.arrival,'s'),
  m('地面での運動エネルギー',q.groundK,'J',1),m('地面での速度（上向き正）',-q.groundSpeed,'m/s'),
  m('地面での速さ',q.groundSpeed,'m/s')
 ];
}
export const gravityLesson=sim(25,'重力による位置エネルギー',
 '自由落下・鉛直投げ上げを観察し、基準面と地面での運動エネルギー・速度を比較しよう。',
 ['U = mg(H − H₀)','K − K₀ = W','E = U + K','g = 9.8 m/s²'],
 [s('m','物体の質量 m',.5,10,.5,2,'kg'),s('h','物体の初期位置 H',0,10,.5,6,'m'),
  s('ref','基準面の高さ H₀',0,10,.5,3,'m'),s('v0','初速度の大きさ v₀',0,20,.5,0,'m/s'),
  o('direction','初速度の向き',[['up','上向き'],['down','下向き']]),timeline],
 drawGravity,readGravity,
 ['基準面より下では位置エネルギーは負になるが、運動エネルギーは負にならない。',
 '紫色の合計 E は位置エネルギーと運動エネルギーの和。運動中は一定だが、基準面を変えるとその値は変わり、負にもなる。',
 '基準面より高い位置から落下するか、十分な初速度で投げ上げた場合に基準面に到達する。初回の到達時の値を表示する（最初から基準面にいる場合は0秒）。',
 '基準面を変えても運動や地面での速度・運動エネルギーは変わらない。空気抵抗は無視し、地面との衝突直前で観察を終了する。'],
 [L('物体・運動エネルギー K',C.blue),L('位置エネルギー U',C.green),L('力学的エネルギー E',C.purple),L('基準面',C.orange)],
 {key:'t',rate:.5,loop:false,restartAtEnd:true,restartOnParameterChange:true,nearCanvas:true,maxFor:p=>gravityMotion(p).duration});
gravityLesson.canvasHeight=578;
gravityLesson.metricSections=[['現在の状態',6],['基準面における結果（初回到達時）',7],['地面における結果（衝突直前）',3]];

import {adaptiveScale,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {G,fmt} from '../physics.js';
import {floatMotion,floatPlaybackRate} from '../float-motion.js';
import {C,L} from '../draw.js';
import {slider as s,metric as m} from './common.js';

const clean=(x,d=2)=>Math.abs(x)<.5*10**-d?0:x;
const names={floating:'浮く',neutral:'中性浮力',sinking:'沈む'};
const motionInfo=p=>{const motion=floatMotion(p);return {motion,z:motion.equilibrium,now:motion.at(p.t)}};

function drawFloating(d,p){
 const {motion,z,now}=motionInfo(p);
 const maxAbove=Math.max(0,-motion.minDepth,-(z.equilibriumDepth??0));
 const maxBelow=Math.max(motion.maxDepth+p.w,.35);
 const scale=Math.min(190,190/(maxAbove+maxBelow+.08));
 const surf=85+maxAbove*scale,center=268,width=68+Math.sqrt(p.area)*180,x=center-width/2;
 const top=surf+now.depth*scale,bot=top+p.w*scale,cy=(top+bot)/2;
 const k=floatScale(p);
 d.text(28,21,'経過時間 '+fmt(p.t,2)+' s',C.ink,21);
 d.text(572,21,'再生速度 ×'+fmt(floatPlaybackRate(p),1),C.muted,17,'right');
 d.rect(23,surf,554,325-surf,C.water,null);
 d.line(23,surf,577,surf,C.blue,2);
 d.text(33,surf-13,'液面',C.blue,18);
 if(z.state==='floating'&&Math.abs(now.depth-z.equilibriumDepth)>.008){
  const target=surf+z.equilibriumDepth*scale,b=target+p.w*scale;
  d.path([[x,target],[x+width,target],[x+width,b],[x,b],[x,target]],C.muted,2,[5,4]);
  d.path([[x+width+3,target],[407,59]],C.muted,1.3,[4,4]);
  d.text(415,59,'静止時の位置',C.muted,19);
 }
 d.rect(x,top,width,bot-top,'#f5deb2',null);
 const wetTop=Math.max(surf,top);
 if(bot>wetTop)d.rect(x,wetTop,width,bot-wetTop,'#c3d9d8',null);
 d.rect(x,top,width,bot-top,'transparent',C.slate,2);
 if(top<surf&&bot>surf)d.line(x,surf,x+width,surf,C.blue,2,[4,3]);
 if(now.buoyancy>0)d.arrow(center,cy,center,cy-now.buoyancy*k,C.green,4);
 d.arrow(center,cy,center,cy+z.weight*k,C.orange,4);
 d.circle(center,cy,3,C.ink);
 // Height bracket at the current waterline, separate from the force arrows.
 if(top<surf&&bot>surf){
  const b=x-14;
  d.line(b,top,b,surf,C.orange,1.7);d.line(b-4,top,b+4,top,C.orange,1.7);d.line(b-4,surf,b+4,surf,C.orange,1.7);
  d.line(b,surf,b,bot,C.blue,1.7);d.line(b-4,bot,b+4,bot,C.blue,1.7);
 }
 let status;
 if(now.done&&motion.reason==='floating')status='静止：浮力 ＝ 重力';
 else if(now.done&&motion.reason==='neutral')status='中性浮力：静止';
 else if(now.done&&motion.reason==='sinking')status='沈降中（観察範囲の終点）';
 else if(now.done)status='観察時間の終点';
 else if(p.t===0)status='放す前（静止）';
 else if(Math.abs(now.velocity)<.001)status='速度 ≈ 0';
 else status=now.velocity<0?'上向きに移動中':'下向きに移動中';
 d.text(300,350,status,now.done&&motion.reason==='floating'?C.green:C.ink,21,'center');
 d.text(300,379,'水面上 '+fmt(now.exposed,3)+' m　／　水中 '+fmt(now.submerged,3)+' m',C.ink,20,'center');
}

const floatScale=p=>adaptiveScale([p.rhoObject*G*p.area*p.w,p.rho*G*p.area*p.w],59);
export default {
 vectorScales:p=>[scaleRuler(floatScale(p))],
 simulationLabel:'② 浮く・沈む',
 title:'物体を浮かべる',
 subtitle:'再生して、水中から浮き上がる様子と力の変化を確かめよう。',
 formula:['mg = ρ物体 S H g','Fᵦ = ρ液体 S h g','浮いて静止：h / H = ρ物体 / ρ液体','水面上の高さ = H − h'],
 controls:[
  s('t','経過時間',0,180,.01,0,'s'),
  s('h','放す前の上面の深さ h₁',-.5,3,.1,1.5,'m'),
  s('w','物体の高さ H',.2,1.5,.1,.8,'m'),
  s('area','上下面の面積 S',.01,.2,.01,.1,'m²'),
  s('rho','液体の密度 ρ液体',800,1300,50,1000,'kg/m³'),
  s('rhoObject','物体の密度 ρ物体',100,2000,50,600,'kg/m³'),
 ],
 animation:{key:'t',rate:1,maxFor:p=>floatMotion(p).duration,rateFor:floatPlaybackRate,restartOnParameterChange:true,restartAtEnd:true,loop:false,nearCanvas:true},
 draw:drawFloating,
 readout:p=>{
  const {z,now}=motionInfo(p);
  return [m('状態',names[z.state]),m('最終的に水面から出る高さ',z.exposed,'m',3),
   m('現在の水面上の高さ',now.exposed,'m',3),m('現在の水中の高さ',now.submerged,'m',3),
   m('現在の速度（上向き正）',clean(-now.velocity,3),'m/s',3),m('物体の質量',z.mass,'kg'),
   m('重力',z.weight,'N'),m('現在の浮力',now.buoyancy,'N'),
   m('水の抵抗（上向き正）',clean(now.drag),'N'),m('現在の合力（上向き正）',clean(now.net),'N'),
   m('静止時／完全水没時の水中割合',z.fraction*100,'%',1),
   m(z.state==='floating'?'浮いた状態の浮力':'完全水没時の浮力',z.buoyancy,'N')];
 },
 study:[
  '直立した直方体を考え、物体の高さを H、水面下の高さを h とする。重力は ρ物体 S H g、浮力は ρ液体 S h g。',
  '水中で放した直後は、浮力と重力の差で加速する。水面から出るにつれて水中の体積が減り、浮力も減る。途中の合力には水の抵抗も含む。',
  '浮いて静止しているときは重力＝浮力。両辺の S と g を消すと h＝H×ρ物体/ρ液体 となる。水面から出る高さは H−h。点線はこの静止位置を表す。',
  '面積や放す前の深さを変えても、浮いて静止したときの水面上の高さは変わらない。なぜだろう？',
  '物体の密度が液体と等しいと完全水没状態でつり合い、より大きいと沈む。沈む場合は観察範囲の終点まで移動させる。底に衝突・静止するわけではない。',
  '運動は重力・浮力と速度に比例する簡易的な水の抵抗を用いた1次元モデル。傾き・波・実測の抵抗係数は扱わない。長い運動は自動で早送りする。矢印は重力・浮力のみで、水の抵抗は数値で示す。'
 ],
 legend:[L('浮力',C.green),L('重力',C.orange),L('水面下の部分','#c3d9d8')]
};

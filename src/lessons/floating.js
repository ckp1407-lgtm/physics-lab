import {G,floatingState,fmt} from '../physics.js?v=0.3.0';
import {C,L} from '../draw.js';
import {slider as s,metric as m} from './common.js';

const zFor=p=>floatingState(p.rho,p.rhoObject,p.w,p.area,p.h,G);
const names={floating:'浮く',neutral:'中性浮力',sinking:'沈む'};
const explain={floating:'浮力 ＝ 重力',neutral:'重力 ＝ 浮力',sinking:'重力 ＞ 浮力'};

function drawFloating(d,p){
 const z=zFor(p);
 // Only the floating case has a unique resting depth. The other depths are illustrative.
 const finalDepth=z.state==='floating'?z.equilibriumDepth:
   z.state==='neutral'?Math.max(0,p.h):Math.max(.12,p.h+.25);
 const maxAbove=Math.max(0,-p.h,-finalDepth);
 const maxBelow=Math.max(p.h+p.w,finalDepth+p.w,.35);
 const scale=Math.min(157,190/(maxAbove+maxBelow+.08));
 const surf=87+maxAbove*scale;
 const width=44+Math.sqrt(p.area)*145;
 const k=58/Math.max(1,z.weight,z.initialBuoyancy,z.buoyancy);
 const panels=[
  {left:16,center:158,depth:p.h,force:z.initialBuoyancy,title:'放す前'},
  {left:309,center:451,depth:finalDepth,force:z.buoyancy,title:z.state==='floating'?'浮いた状態':z.state==='sinking'?'沈降中（完全水没）':'完全水没した状態'}
 ];
 d.line(300,14,300,356,C.grid,1.6);
 for(const a of panels){
  const x=a.center-width/2,top=surf+a.depth*scale,bot=top+p.w*scale,cy=(top+bot)/2;
  const bottom=326;
  d.text(a.center,22,a.title,C.ink,23,'center');
  d.rect(a.left,surf,275,bottom-surf,C.water,null);
  d.line(a.left,surf,a.left+275,surf,C.blue,2);
  d.text(a.left+9,surf-12,'液面',C.blue,17);
  d.rect(x,top,width,bot-top,'#f5deb2',null);
  const wetTop=Math.max(surf,top);
  if(bot>wetTop)d.rect(x,wetTop,width,bot-wetTop,'#c3d9d8',null);
  d.rect(x,top,width,bot-top,'transparent',C.slate,2);
  if(top<surf&&bot>surf)d.line(x,surf,x+width,surf,C.blue,2,[4,3]);
  if(a.force>0)d.arrow(a.center,cy,a.center,cy-a.force*k,C.green,3.6);
  d.arrow(a.center,cy,a.center,cy+z.weight*k,C.orange,3.6);
  d.circle(a.center,cy,3,C.ink);
  if(a===panels[1]&&z.state==='floating'){
   const bx=x+width+13;
   d.line(bx,top,bx,surf,C.orange,1.6);d.line(bx-4,top,bx+4,top,C.orange,1.6);d.line(bx-4,surf,bx+4,surf,C.orange,1.6);
   d.line(bx,surf,bx,bot,C.blue,1.6);d.line(bx-4,bot,bx+4,bot,C.blue,1.6);
  }
 }
 const initialNet=Math.abs(z.initialNet)<1e-8?'力はつり合う':z.initialNet>0?'上向きに動き始める':'下向きに動き始める';
 d.text(153,352,initialNet,Math.abs(z.initialNet)<1e-8?C.green:C.ink,18,'center');
 d.text(451,352,explain[z.state],z.state==='sinking'?C.orange:C.green,18,'center');
 if(z.state==='floating'){
  d.text(451,379,'水面上 '+fmt(z.exposed,3)+' m',C.ink,21,'center');
 }else{
  d.text(451,379,'深さは一意に決まらない',C.muted,17,'center');
 }
}

export default {
 simulationLabel:'② 浮く・沈む',
 title:'物体を浮かべる',
 subtitle:'物体を静かに放したとき、重力と浮力がどう関係するかを比べよう。',
 formula:['mg = ρ物体 S H g','Fᵦ = ρ液体 S h g','浮くとき：h / H = ρ物体 / ρ液体','水面上の高さ = H − h'],
 controls:[
  s('h','放す前の上面の深さ h₁',-.5,3,.1,1.5,'m'),
  s('w','物体の高さ H',.2,1.5,.1,.8,'m'),
  s('area','上下面の面積 S',.01,.2,.01,.1,'m²'),
  s('rho','液体の密度 ρ液体',800,1300,50,1000,'kg/m³'),
  s('rhoObject','物体の密度 ρ物体',100,2000,50,600,'kg/m³'),
 ],
 draw:drawFloating,
 readout:p=>{
  const z=zFor(p);
  return [m('状態',names[z.state]),m('水面から出る高さ',z.exposed,'m',3),
   m('水中の高さ',z.submerged,'m',3),m('水中の割合',z.fraction*100,'%',1),
   m('物体の質量',z.mass,'kg'),m('重力',z.weight,'N'),
   m('放す前の浮力',z.initialBuoyancy,'N'),m('放す前の合力（上向き正）',z.initialNet,'N'),
   m(z.state==='floating'?'浮いた状態の浮力':'完全水没時の浮力',z.buoyancy,'N'),
   m(z.state==='floating'?'浮いた状態の合力':'完全水没時の合力',z.net,'N')];
 },
 study:[
  '直立した直方体を考え、物体の高さを H、水面下の高さを h とする。重力は ρ物体 S H g、浮力は ρ液体 S h g。',
  '浮いて静止しているときは重力＝浮力。両辺の S と g を消すと h＝H×ρ物体/ρ液体 となる。水面から出る高さは H−h。',
  '面積や放す前の深さを変えても、浮いて静止したときの水面上の高さは変わらない。なぜだろう？',
  '物体の密度が液体と等しいと完全水没時に力がつり合い、より大きいと沈む。沈む場合の右図は完全水没時の模式図で、静止位置ではない。',
  '放す前と浮いて静止した状態（または完全水没時）を比較する。十分に深い液体を想定し、傾き・波・途中の運動は扱わない。力の矢印は同じ作用線上で比較のため物体の中心から描く。'
 ],
 legend:[L('浮力',C.green),L('重力',C.orange),L('水面下の部分','#c3d9d8')]
};

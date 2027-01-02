import {adaptiveScale,comparisonScale,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {G,fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const EPS=1e-8;
const faces={ab:['a','b','c'],ac:['a','c','b'],bc:['b','c','a']};
export function pressureState(p){return {F:p.F,S:p.S,P:p.F/p.S}}
export function orientationState(p){
 const [a,b,up]=faces[p.face],S=p[a]*p[b]/10000,F=p.mBlock*G;
 return {S,F,P:F/S,w:p[a],d:p[b],h:p[up],V:p.a*p.b*p.c/1e6,
  pressures:Object.fromEntries(Object.entries(faces).map(([key,[u,v]])=>[key,F/(p[u]*p[v]/10000)]))};
}
export function densityState(p){return {m:p.m,V:p.V,rho:p.m/p.V}}
export function waterColumnState(p){
 const V=p.S*p.h,m=p.rho*V,W=m*p.g,P=p.rho*p.g*p.h;
 return {V,m,W,P,total:p.p0+P};
}
export function loadedFloatState(p){
 const V=p.S*p.H,m=p.rhoObject*V,total=m+p.load,capacity=p.rho*V;
 const frac=Math.min(1,total/capacity),h=p.H*frac,exposed=p.H-h,F=p.rho*p.S*h*G,W=total*G,margin=capacity-m;
 const state=total>capacity+EPS?'sink':Math.abs(total-capacity)<=EPS?'limit':'float';
 return {V,m,total,capacity,frac,h,exposed,F,W,net:Math.abs(F-W)<EPS?0:F-W,margin,maxLoad:Math.max(0,margin),state};
}
export const loadMax=p=>Math.max(2,Math.ceil(loadedFloatState(p).maxLoad*1.5),Math.ceil(p.load));
const inMode=(mode,control)=>({...control,hiddenWhen:p=>p.mode!==mode,disabledWhen:p=>p.mode!==mode});
const bracket=(d,x,y1,y2,col=C.muted)=>{
 if(y2-y1<EPS)return;
 d.line(x,y1,x,y2,col,1.8);d.line(x-7,y1,x+7,y1,col,1.8);d.line(x-7,y2,x+7,y2,col,1.8);
};
function cube(d,x,y,w,h,depth){
 const dx=depth*.6,dy=depth*.35;
 const face=(pts,fill)=>{
  const c=d.ctx;c.save();c.fillStyle=fill;c.beginPath();
  pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));
  c.closePath();c.fill();c.restore();d.path([...pts,pts[0]],C.slate,1.8);
 };
 face([[x,y],[x+dx,y-dy],[x+w+dx,y-dy],[x+w,y]],'#eaf3f9');
 face([[x+w,y],[x+w+dx,y-dy],[x+w+dx,y+h-dy],[x+w,y+h]],'#b6d6e9');
 d.rect(x,y,w,h,'#d9eaf4',C.slate,1.8);
}
const pressureDensity=sim(18,'圧力・密度','力と面積の関係、直方体の向き、質量と体積から密度を比較しよう。',['P = F/S','ρ = m/V'],
 [
  o('mode','観察する量',[['pressure','力・面積と圧力'],['orientation','直方体の向きと圧力'],['density','質量・体積と密度']]),
  inMode('pressure',s('F','加える力 F',0,120,1,60,'N')),
  inMode('pressure',s('S','面積 S',.001,.1,.0001,.03,'m²')),
  inMode('orientation',s('mBlock','質量 m',.1,20,.1,6,'kg')),
  ...['a','b','c'].map((key,i)=>inMode('orientation',s(key,'辺 '+key,1,50,1,[10,20,30][i],'cm'))),
  inMode('orientation',o('face','床に接する面',[['ab','a × b'],['ac','a × c'],['bc','b × c']])),
  inMode('density',s('m','質量 m',.1,20,.1,2,'kg')),
  inMode('density',s('V','体積 V',.0001,.02,.0001,.002,'m³'))
 ],
 (d,p)=>{
  if(p.mode==='density'){
   const q=densityState(p),w=60+330*Math.cbrt(q.V),depth=w*.65,x=300-(w+depth*.6)/2,y=178-w/2;
   cube(d,x,y,w,w,depth);
   d.text(300,28,'質量 m = '+fmt(q.m)+' kg',C.ink,23,'center');
   d.text(300,300,'体積 V = '+fmt(q.V,5)+' m³',C.muted,21,'center');
   d.text(300,342,'ρ = m / V = '+fmt(q.rho,3)+' kg/m³',C.ink,22,'center');
   return;
  }
  const orient=p.mode==='orientation',q=orient?orientationState(p):pressureState(p),floor=278;
  const scale=130/Math.max(p.a,p.b,p.c),bw=orient?q.w*scale:70+500*Math.sqrt(q.S),bh=orient?q.h*scale:78,depth=orient?q.d*scale:bw*.42;
  const x=300-(bw+depth*.6)/2,y=floor-bh;
  d.ground(35,floor+1,530);cube(d,x,y,bw,bh,depth);
  d.line(x,floor,x+bw,floor,C.orange,4);
  const ax=x+bw/2+depth*.3,ay=y-depth*.19,len=q.F*pressureArrowScale(p);
  if(q.F>EPS)d.arrow(ax,ay-len,ax,ay,C.blue,4);
  d.text(300,27,(orient?'重力 mg = ':'力 F = ')+fmt(q.F,3)+' N',C.ink,23,'center');
  d.text(300,312,'接触面積 S = '+fmt(q.S,5)+' m²',C.muted,21,'center');
  d.text(300,350,'P = F / S = '+fmt(q.P,3)+' Pa',C.ink,22,'center');
 },
 p=>{
  if(p.mode==='density'){const q=densityState(p);return [m('質量 m',q.m,'kg'),m('体積 V',q.V,'m³',5),m('密度 ρ',q.rho,'kg/m³',3)]}
  const orient=p.mode==='orientation',q=orient?orientationState(p):pressureState(p);
  return [m(orient?'重力 mg':'押す力 F',q.F,'N',3),m('接触面積 S',q.S,'m²',5),m('圧力 P',q.P,'Pa',3),
   ...(orient?[m('物体の体積',q.V,'m³',6),...Object.entries(q.pressures).map(([face,P])=>m('面 '+face[0]+'×'+face[1]+' の圧力',P,'Pa',2))]:[])];
 },
 ['同じ力でも接触面積が半分になると圧力は2倍。圧力は単位面積あたりの力。','直方体を置く向きを変えると、質量と重力は変わらないが、床との接触面積が変わる。cm² は m² に換算する。','密度は単位体積あたりの質量。質量を増やす、または体積を小さくすると密度が大きくなる。','図は模式図。重力加速度は 9.8 m/s² とする。']
);
pressureDensity.simulationLabel='① 圧力と密度';
pressureDensity.canvasHeight=382;
pressureDensity.actionButtons=[{id:'half-area',label:()=> '面積を半分にする',hiddenWhen:p=>p.mode!=='pressure',disabledWhen:p=>p.S<.002-EPS,run:p=>{p.S=Math.max(.001,Number((p.S/2).toPrecision(12)))}}];
pressureDensity.resetValues=p=>({...p,...Object.fromEntries(pressureDensity.controls.filter(c=>c.id!=='mode'&&!c.hiddenWhen?.(p)).map(c=>[c.id,c.value]))});

const waterColumn=sim(null,'水圧の導出','水柱の重さから水圧を求め、水深と圧力の関係を観察しよう。',['V = Sh','m = ρSh','P = mg/S = ρgh','P全 = P₀ + ρgh'],
 [s('h','水深 h',0,5,.1,2,'m'),s('S','底面積 S',.001,.1,.001,.03,'m²'),s('rho','液体の密度 ρ',500,1500,10,1000,'kg/m³'),s('g','重力加速度 g',0,20,.1,9.8,'m/s²'),s('p0','大気圧 P₀',0,120000,1000,100000,'Pa')],
 (d,p)=>{
  const q=waterColumnState(p),y0=48,depth=215*p.h/5,y=y0+depth,bw=64+320*Math.sqrt(p.S),x=300-bw/2;
  d.rect(30,y0,540,231,C.water,null);d.line(30,y0,570,y0,C.blue,2);d.text(35,25,'液面 h = 0',C.blue,20);
  if(depth>0){d.rect(x,y0,bw,depth,'#b5dfee',null);d.path([[x,y0],[x,y],[x+bw,y],[x+bw,y0]],C.blue,1.6,[5,4])}
  bracket(d,x-19,y0,y);d.text(x-30,(y0+y)/2,'h',C.muted,21,'right');
  if(depth>36)d.text(300,y0+18,'ρ',C.ink,21,'center');
  if(q.W>EPS&&depth>12){const len=Math.min(depth-8,67);d.arrow(300,y-len,300,y,C.orange,3)}
  d.line(x,y,x+bw,y,C.blue,3);d.text(x+bw+15,y-11,'P',C.blue,21);
  d.text(300,303,'h = '+fmt(p.h)+' m　 S = '+fmt(p.S,5)+' m²',C.ink,20,'center');
  const max=(p.p0+p.rho*p.g*5)/1000,step=max>160?50:max>80?25:max>20?10:max>4?2:1,upper=Math.max(step,Math.ceil(max/step)*step);
  const left=84,right=564,top=364,bottom=566,X=h=>left+(right-left)*h/5,Y=P=>bottom-(bottom-top)*P/upper;
  d.text(left,341,'圧力 [kPa]',C.ink,20);
  for(let i=0;i<=5;i++){d.line(X(i),top,X(i),bottom,C.grid,1);d.text(X(i),bottom+20,i,C.muted,18,'center')}
  for(let i=0;i<=4;i++){const v=upper*i/4;d.line(left,Y(v),right,Y(v),C.grid,1);d.text(left-9,Y(v),fmt(v,2),C.muted,18,'right')}
  d.line(left,top,left,bottom,C.slate,1.7);d.line(left,bottom,right,bottom,C.slate,1.7);
  const base=p.p0/1000,val=p.rho*p.g*5/1000;
  d.line(X(0),Y(0),X(5),Y(val),C.blue,3);
  d.line(X(0),Y(base),X(5),Y(base+val),C.orange,3,[7,5]);
  d.line(X(p.h),top,X(p.h),bottom,C.muted,1.5,[4,4]);
  d.circle(X(p.h),Y(q.total/1000),7,'#fff',C.orange);d.circle(X(p.h),Y(q.P/1000),4,C.blue);
  d.text(324,614,'水深 h [m]',C.ink,20,'center');
 },
 p=>{const q=waterColumnState(p);return [m('体積 V = Sh',q.V,'m³',6),m('質量 m = ρSh',q.m,'kg',4),m('重力 mg = ρShg',q.W,'N',4),m('液体による圧力',q.P,'Pa',3),m('大気圧を含む圧力',q.total,'Pa',3)]},
 ['水深 h、底面積 S の水柱の体積は Sh、質量は ρSh、重力は ρShg。','水柱の底面にかかる液体による圧力は重力を面積で割った P = ρShg / S = ρgh。面積 S に依存しない。','大気圧を含む圧力は P₀ + ρgh。グラフの点は設定した水深の圧力を示す（Pa を kPa に換算）。','水柱の図と矢印は模式的な表示。液体の密度は均一とする。'],
 [L('液体による圧力',C.blue),L('大気圧を含む圧力（破線）',C.orange)]
);
waterColumn.simulationLabel='② 水圧の導出';
waterColumn.canvasHeight=637;

const loadedFloat=sim(null,'おもりを載せた物体の浮力','物体とおもりの質量から水中・水面上の高さを求め、完全に沈む限界を探そう。',['(m + M)g = ρSh','h = (m + M)/(ρS)','M最大 = (ρ − ρ物体)SH'],
 [s('H','物体の高さ H',.1,1.5,.01,.2,'m'),s('S','上下面積 S',.001,.2,.001,.01,'m²'),s('rho','液体の密度 ρ',800,1300,10,1000,'kg/m³'),s('rhoObject','物体の密度 ρ物体',100,2000,10,400,'kg/m³'),{...s('load','おもりの質量 M',0,2,.01,.4,'kg'),maxFor:loadMax}],
 (d,p)=>{
  const q=loadedFloatState(p),surf=220,cx=235,bh=70+120*p.H/1.5,bw=80+160*Math.sqrt(p.S),top=q.state==='sink'?surf+8:surf-(1-q.frac)*bh,bot=top+bh,x=cx-bw/2,cy=top+bh/2;
  d.rect(30,surf,540,212,C.water,null);d.line(30,surf,570,surf,C.blue,2);d.text(36,surf-15,'液面',C.blue,20);
  d.rect(x,top,bw,bh,'#e9d8ba',C.slate,2);
  const wet=Math.max(surf,top);
  if(bot>wet)d.rect(x+1,wet,bw-2,Math.max(0,bot-wet-1),'#b5dfee',null);
  if(p.load>EPS){const lh=20+Math.min(14,14*p.load/q.total),lw=bw*.6;d.rect(cx-lw/2,top-lh,lw,lh,'#9fb0bf',C.slate,1.5);d.text(cx,top-lh/2,'M',C.ink,18,'center')}
  const k=loadedScale(p);
  if(q.W>EPS)d.arrow(cx,cy,cx,cy+q.W*k,C.orange,4);
  if(q.F>EPS)d.arrow(cx,cy,cx,cy-q.F*k,C.green,4);
  d.circle(cx,cy,3,C.ink);
  if(q.exposed>EPS)bracket(d,x+bw+20,top,surf,C.orange);
  bracket(d,x+bw+20,wet,bot,C.blue);
  d.text(35,21,'物体 '+fmt(q.m,4)+' kg',C.ink,20);
  d.text(565,48,'水面上 '+fmt(q.exposed,5)+' m',C.orange,20,'right');
  d.text(565,450,'水中 '+fmt(q.h,5)+' m',C.blue,20,'right');
  d.text(300,485,q.state==='sink'?'沈む（完全水没時の図）':q.state==='limit'?'完全水没の限界（中性浮力）':'浮いて静止（重力 = 浮力）',q.state==='sink'?C.red:C.green,21,'center');
 },
 p=>{const q=loadedFloatState(p);return [m('物体の質量',q.m,'kg',4),m('合計質量 m + M',q.total,'kg',4),m('重力（合計）',q.W,'N',4),m('浮力',q.F,'N',4),m('水中の高さ',q.h,'m',5),m('水面上の高さ',q.exposed,'m',5),m('水中部分の体積',p.S*q.h,'m³',7),m('水中部分の割合',q.frac*100,'%',3),q.margin<-EPS?m('載せられる合計おもりの最大質量','物体単独で沈む'):m('載せられる合計おもりの最大質量',q.maxLoad,'kg',5),m('今から追加できるおもり',Math.max(0,q.margin-p.load),'kg',5),m('合力（上向き正）',q.net,'N',4),m('状態',q.state==='sink'?'沈む':q.state==='limit'?'完全水没の限界':'浮いて静止')]},
 ['浮いて静止しているとき、物体とおもりの重力の合計は浮力と等しい。水中の高さを h とすると (m + M)g = ρSh。','載せられるおもりの最大質量は M最大 = ρSH − m。完全に水没する境界では浮力と重力が等しい。限界を超えると沈む。','おもり自体の浮力を無視した理想モデル。沈む場合は完全水没した時点の模式図を表示し、その時点の合力を計算する。'],
 [L('重力（合計）',C.orange),L('浮力',C.green)]
);
loadedFloat.simulationLabel='⑤ おもりを載せた浮体';
loadedFloat.canvasHeight=510;
const pressureArrowScale=p=>{
 const orient=p.mode==='orientation',q=orient?orientationState(p):pressureState(p);
 const sc=130/Math.max(p.a,p.b,p.c),bw=orient?q.w*sc:70+500*Math.sqrt(q.S),bh=orient?q.h*sc:78,depth=orient?q.d*sc:bw*.42;
 return adaptiveScale([q.F],Math.min(100,278-bh-depth*.19-55));
};
const loadedScale=p=>{const q=loadedFloatState(p);return comparisonScale(p,[q.W,q.F],78,78/(1140*G))};
pressureDensity.vectorScales=p=>p.mode==='density'?[]:[scaleRuler(pressureArrowScale(p))];
loadedFloat.scalePolicy='toggle';loadedFloat.vectorScales=p=>[scaleRuler(loadedScale(p))];
export {pressureDensity,waterColumn,loadedFloat};

import {adaptiveScale,comparisonScale,referenceFor} from '../vector-scale.js?v=0.21.19';
import {C,L} from '../draw.js';
import {fmt,G} from '../physics.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const clean=x=>Math.abs(x)<1e-10?0:x;
const direction=x=>x>0?'右向き':x<0?'左向き':'向きなし';
const planets=[['地球',G],['月',1.6],['火星',3.7]];
const hideUnless=(control,mode)=>({...control,hiddenWhen:p=>p.mode!==mode,disabledWhen:p=>p.mode!==mode});
const mass=(id,label,min,max,value)=>s(id,label,min,max,.1,value,'kg');
const gravity=(value=G)=>s('g','重力加速度 g',0,10,.1,value,'m/s²');
const natural=(value=10)=>s('L0','自然長 L₀',5,30,1,value,'cm');
const kControl=(id,label,value,min=20)=>s(id,label,min,300,1,value,'N/m');

// Physical quantities are calculated in SI units; length controls and graphs use cm.
export function gravityComparison(p){
 return (p.mode==='custom'?[['設定した場所',p.g]]:planets).map(([name,g])=>({name,g,m:p.m,W:p.m*g,ratio:g/G}));
}
export function hookeState(p){
 const x=clean(p.L-p.L0),F=clean(-p.k*x/100);
 return {x,F,magnitude:Math.abs(F),direction:direction(F)};
}
export function springComparison(p){
 return [p.kA,p.kB].map(k=>p.mode==='force'?{k,x:100*p.F/k,F:p.F}:{k,x:p.x,F:k*p.x/100});
}
export function hangingEquilibrium(p){
 const mass=p.m+p.extra,W=mass*p.g,before=100*p.m*p.g/p.k,x=100*W/p.k;
 return {mass,W,before,x,L:p.L0+x,delta:100*p.extra*p.g/p.k,net:0};
}

// Forces drawn together use one common scale; zero forces have no arrow.
function arrow(d,x,y,dx,dy,color){
 if(Math.hypot(dx,dy)<1e-10)return;
 d.arrow(x,y,x+dx,y+dy,color,3.5);
}
function forceScale(d,y,k,F){
 const right=574,left=right-k*F;
 d.line(left,y,right,y,C.orange,3);
 d.line(left,y-5,left,y+5,C.orange,2);d.line(right,y-5,right,y+5,C.orange,2);
 d.text(left-12,y,String(F)+' N',C.muted,20,'right');
}
function wall(d,x,y){
 d.line(x,y-24,x,y+24,C.slate,3);
 for(let v=-20;v<=20;v+=10)d.line(x-9,y+v+5,x,y+v,C.grid,2);
}
// The number of turns stays fixed when a spring stretches or compresses.
function coil(d,x,y,u,v,color=C.blue){
 const len=Math.hypot(u-x,v-y);if(len<1e-10)return;
 const tx=(u-x)/len,ty=(v-y)/len,lead=Math.min(12,len*.12),amp=12,count=18;
 const points=[[x,y],[x+lead*tx,y+lead*ty]];
 for(let i=1;i<=count;i++){
  const l=lead+(len-2*lead)*i/(count+1),a=i%2===0?amp:-amp;
  points.push([x+tx*l-ty*a,y+ty*l+tx*a]);
 }
 points.push([u-lead*tx,v-lead*ty],[u,v]);d.path(points,color,2.7);
}
function block(d,x,y,w,h,color=C.blue){
 d.rect(x,y,w,h,'#e5eff5',color,1.8);
}

// Give the horizontal spring diagrams a wider block while keeping the same
// fixed cm scale for both springs and all allowable lengths (up to 60 cm).
const horizontalSpring={left:38,px:7,width:120,height:48};
// Choose a common force scale in sqrt(2) steps, rather than pinning the
// largest vector to one length. Leave a margin inside the block so the
// arrow never covers the spring coils or the block outline.
export function horizontalForceScale(forces){
 const max=Math.max(0,...forces.map(Math.abs)),available=horizontalSpring.width/2-6;
 const sf=max===0?16:2**(Math.floor(2*Math.log2(available/Math.max(max,.05)))/2);
 const target=100/sf,power=10**Math.floor(Math.log10(target));
 const reference=power*[5,2,1].find(n=>power*n<=target);
 return {sf,reference};
}

const gravitySim=sim(16,'重力とばねの力','質量と重力、ばねの変形と弾性力、つり合いを4つのシミュレーションで確かめよう。',['W = mg','F = kx'],
 [o('mode','比較方法',[['planets','地球・月・火星'],['custom','任意の重力加速度']]),{...mass('m','質量 m',.1,15,6),step:.05},hideUnless(gravity(),'custom')],
 (d,p)=>{
  const data=gravityComparison(p),sf=comparisonScale(p,data.map(q=>q.W),240,240/150);
  for(const [i,{name,g,W}] of data.entries()){
   const cx=600*(i+.5)/data.length;
   d.text(cx,25,name,C.ink,25,'center');
   d.text(cx,57,'g = '+fmt(g,3)+' m/s²',C.muted,21,'center');
   block(d,cx-48,82,96,58);
   d.text(cx,97,fmt(p.m,3)+' kg',C.ink,22,'center');
   arrow(d,cx,111,0,sf*W,C.orange);
   d.text(cx,396,fmt(W,3)+' N',C.ink,24,'center');
  }
  forceScale(d,443,sf,referenceFor(sf));
 },
 p=>[m('質量（場所によらず一定）',p.m,'kg',3),m('地球での重力（比較基準）',p.m*G,'N',3)],
 ['同じ物体の質量は地球・月・火星でも変わらない。重力 W = mg は重力加速度 g に比例する。','月面では地球より重力が小さい。任意の重力加速度を設定すると、0 m/s² の場合も調べられる。','図は重力のみを表示した模式図。矢印は固定縮尺と推奨縮尺を切り替えられる。'],[L('重力 mg',C.orange)]);
gravitySim.simulationLabel='① 質量と重力';gravitySim.canvasHeight=465;
gravitySim.comparison={caption:'重力の比較',firstColumn:'場所',columns:['質量 [kg]','重力 [N]','地球に対する比'],rows:p=>gravityComparison(p).map(q=>[q.name,fmt(q.m,3),fmt(q.W,3),fmt(q.ratio,3)+' 倍'])};

const deformation=sim(16,'ばねの伸び・縮みと弾性力','自然長・現在の長さ・ばね定数を変え、弾性力の大きさと向きを調べよう。',['x = L − L₀','Fₓ = −kx'],
 [natural(),s('L','現在の長さ L',1,60,1,14,'cm'),kControl('k','ばね定数 k',50)],
 (d,p)=>{
  const q=hookeState(p),{left,px,width,height}=horizontalSpring,nat=left+px*p.L0,end=left+px*p.L,{sf,reference}=springScale(p,[q.F],165);
  d.text(left,28,'自然長 '+fmt(p.L0,3)+' cm',C.ink,23);
  wall(d,left,90);coil(d,left,90,nat,90);block(d,nat,90-height/2,width,height,C.slate);
  d.line(nat,118,nat,136,C.muted,1.5,[5,5]);d.line(nat,179,nat,194,C.muted,1.5,[5,5]);
  d.text(left,155,'現在の長さ '+fmt(p.L,3)+' cm',C.ink,23);
  wall(d,left,220);coil(d,left,220,end,220);block(d,end,220-height/2,width,height);
  arrow(d,end+width/2,220,sf*q.F,0,C.orange);
  if(q.x!==0){
   d.line(end,244,end,270,C.muted,1,[4,4]);d.line(nat,244,nat,270,C.muted,1,[4,4]);
   d.line(Math.min(nat,end),267,Math.max(nat,end),267,C.muted,2);
   for(const x of [nat,end])d.line(x,261,x,273,C.muted,2);
  }
  d.text(left,316,q.x===0?'自然長':(q.x>0?'伸び ':'縮み ')+fmt(Math.abs(q.x),3)+' cm',C.ink,23);
  d.text(574,316,'弾性力 '+fmt(q.magnitude,3)+' N',C.orange,23,'right');
  forceScale(d,359,sf,reference);
 },
 p=>{const q=hookeState(p);return [
  m('自然長からの変化 x（右向き正）',(q.x>0?'+':'')+fmt(q.x,3),'cm'),
  m('伸び・縮みの大きさ',Math.abs(q.x)/100,'m',5),
  m('弾性力の大きさ',q.magnitude,'N',3),m('弾性力の向き',q.direction)
 ]},
 ['自然長からの変位 x は右向きを正とし、力を計算するときは cm を m に直す。','伸びたばねの弾性力は左向き、縮んだばねの弾性力は右向き。自然長では0 N。','ばね定数 k が大きいほど同じ変形に対する弾性力が大きい。図はフックの法則が成り立つ理想ばね。','ばねの長さの縮尺は固定。力の矢印は固定縮尺と推奨スケールを切り替え、図中の基準目盛りと比較しよう。'],[L('右端の物体に働く弾性力',C.orange)]);
deformation.simulationLabel='② 伸び・縮みと弾性力';deformation.canvasHeight=380;

const comparison=sim(16,'ばね定数の比較','同じ長さだけ伸ばした場合と、同じ力で引いた場合を比較しよう。',['F = kx','x = F/k'],
 [o('mode','比較方法',[['stretch','同じ長さだけ伸ばす'],['force','同じ力で引っ張る']]),kControl('kA','ばねAのばね定数',80,40),kControl('kB','ばねBのばね定数',120,40),hideUnless(s('x','共通の伸び x',0,20,.5,5,'cm'),'stretch'),hideUnless(s('F','共通の引く力 F',0,20,.5,12,'N'),'force')],
 (d,p)=>{
  const q=springComparison(p),colors=[C.blue,C.green],{left,px,width,height}=horizontalSpring,{sf,reference}=springScale(p,q.map(v=>v.F),60);
  for(let i=0;i<2;i++){
   const v=q[i],y=78+i*138,end=left+px*(10+v.x),nat=left+px*10,color=colors[i];
   d.text(left,y-46,'ばね'+(i?'B':'A')+'（'+fmt(v.k,3)+' N/m）',color,23);
   wall(d,left,y);d.line(nat,y-20,nat,y+22,C.muted,1.5,[4,4]);
   coil(d,left,y,end,y,color);block(d,end,y-height/2,width,height,color);
   arrow(d,end+width/2,y,-sf*v.F,0,C.orange);
   d.text(left,y+40,'伸び '+fmt(v.x,3)+' cm　弾性力 '+fmt(v.F,3)+' N',C.ink,22);
  }
  forceScale(d,301,sf,reference);
  const xmax=Math.max(20,Math.ceil(Math.max(...q.map(v=>v.x))/10)*10),ymax=Math.max(10,Math.ceil(Math.max(...q.map(v=>v.k))*xmax/100/10)*10);
  const a=82,b=560,top=370,bottom=586,X=x=>a+(b-a)*x/xmax,Y=f=>bottom-(bottom-top)*f/ymax;
  d.text(a,345,'弾性力 [N]',C.ink,22);
  for(let i=0;i<=4;i++){
   const x=xmax*i/4,f=ymax*i/4;
   d.line(X(x),top,X(x),bottom,C.grid,1.4);d.text(X(x),bottom+21,fmt(x,2),C.muted,19,'center');
   d.line(a,Y(f),b,Y(f),C.grid,1.4);d.text(a-11,Y(f),fmt(f,2),C.muted,19,'right');
  }
  d.line(a,top,a,bottom,C.slate,1.9);d.line(a,bottom,b,bottom,C.slate,1.9);
  if(p.mode==='stretch')d.line(X(p.x),top,X(p.x),bottom,C.muted,1.6,[5,5]);
  else d.line(a,Y(p.F),b,Y(p.F),C.muted,1.6,[5,5]);
  for(let i=0;i<2;i++){
   const v=q[i],color=colors[i];d.line(X(0),Y(0),X(xmax),Y(v.k*xmax/100),color,3,i?[8,5]:[]);
   // A circle and an open square remain distinguishable at identical points.
   if(i)d.rect(X(v.x)-5,Y(v.F)-5,10,10,'#ffffff00',color,2.4);
   else d.circle(X(v.x),Y(v.F),5,color);
  }
  d.text(b,637,'伸び [cm]',C.ink,22,'right');
 },
 p=>[m('硬いばね',p.kA===p.kB?'同じ':p.kA>p.kB?'ばねA':'ばねB'),m('比較条件',p.mode==='stretch'?fmt(p.x,3)+' cm':fmt(p.F,3)+' N')],
 ['同じ伸びならばね定数の大きいばねの方が弾性力が大きい。','同じ力ならばね定数の大きいばねの方が伸びにくい。両方とも自然長10 cmとして比較する。','点は現在の条件を表し、直線の傾きはばね定数に対応する。横軸は cm なので、傾きの数値は k/100 N/cm。','ばねの長さの縮尺は固定。2本の矢印の長さは共通縮尺で力の大きさに比例する。力の縮尺を固定または推奨に切り替え、図中の基準目盛りと比較しよう。'],[L('ばねA（実線・丸）',C.blue),L('ばねB（破線・四角）',C.green),L('物体に働く弾性力',C.orange)]);
comparison.simulationLabel='③ ばね定数の比較';comparison.canvasHeight=658;
comparison.comparison={caption:'ばねA・Bの比較',firstColumn:'物理量',columns:['ばねA','ばねB'],rows:p=>{
 const [a,b]=springComparison(p);return [['ばね定数 [N/m]',fmt(a.k,3),fmt(b.k,3)],['伸び [cm]',fmt(a.x,3),fmt(b.x,3)],['弾性力 [N]',fmt(a.F,3),fmt(b.F,3)]];
}};

// Fixed spring geometry; use a common adaptive force scale and grow the canvas as needed.
const hangingGeometry=p=>{
 const q=hangingEquilibrium(p),top=32,px=3.2,nat=top+px*p.L0,end=top+px*q.L,before=top+px*(p.L0+q.before),cy=end+30,sf=adaptiveScale([q.W],Math.min(80,cy-top-8));
 return {...q,top,px,sf,nat,end,before,cy,height:Math.max(360,Math.ceil(cy+Math.max(30,sf*q.W)+66))};
};
const hanging=sim(16,'重力と弾性力のつり合い','おもりを吊り下げて静止したときの伸びを求め、追加のおもりでどれだけ変化するか確かめよう。',['mg = kx','x = mg/k'],
 [mass('m','物体の質量',.1,3,1.5),mass('extra','追加するおもりの質量',0,2,0),kControl('k','ばね定数 k',98,40),natural(20),gravity()],
 (d,p)=>{
  const q=hangingGeometry(p),cx=270,dim=420,w=86;
  d.ground(cx-85,q.top,170);coil(d,cx,q.top,cx,q.end);
  d.line(20,q.nat,cx-17,q.nat,C.muted,1.5,[5,5]);d.text(20,q.nat-15,'自然長',C.muted,21);
  if(q.delta>1e-10){
   d.line(cx+18,q.before,dim,q.before,C.muted,1.5,[4,4]);
   d.text(dim-12,q.before-15,'追加前',C.muted,21,'right');
  }
  block(d,cx-w/2,q.end,w,60);
  d.text(cx+w/2+12,q.cy,fmt(q.mass,3)+' kg',C.ink,23);
  arrow(d,cx,q.cy,0,q.sf*q.W,C.orange);arrow(d,cx,q.cy,0,-q.sf*q.W,C.green);
  if(q.W===0)d.circle(cx,q.cy,3,C.muted);
  d.line(dim,q.nat,dim,q.end,C.muted,1.5);
  for(const y of [q.nat,q.end])d.line(dim-7,y,dim+7,y,C.muted,1.5);
  d.text(dim+12,(q.nat+q.end)/2,'x = '+fmt(q.x/100,5)+' m',C.muted,22);
  d.text(22,q.height-25,'合力 0 N',C.ink,23);
  forceScale(d,q.height-25,q.sf,referenceFor(q.sf));
 },
 p=>{const q=hangingEquilibrium(p);return [
  m('合計の質量',q.mass,'kg',3),m(q.W?'重力（下向き）':'重力（向きなし）',q.W,'N',3),
  m(q.W?'弾性力（上向き）':'弾性力（向きなし）',q.W,'N',3),m('合力',0,'N'),
  m('追加前の伸び',q.before,'cm',3),m('ばねの伸び',q.x,'cm',3),m('ばねの伸び（m）',q.x/100,'m',5),
  m('ばね全体の長さ',q.L,'cm',3),m('おもり追加による伸びの変化',q.delta,'cm',3)
 ]},
 ['静止したおもりにはたらく重力と弾性力は同じ大きさで向きが反対、合力は0 N。','自然長からの伸び x = mg/k。おもりを追加するとその質量分だけ伸びが増える。','自然長・伸びの縮尺は固定、力は共通の推奨縮尺で表示する。理想ばねの静止状態を示し、振動する運動は第26講で扱う。'],[L('重力 mg',C.orange),L('弾性力 kx',C.green)]);
hanging.simulationLabel='④ 重力と弾性力のつり合い';hanging.canvasHeight=360;hanging.canvasHeightFor=p=>hangingGeometry(p).height;
hanging.metricSections=[['力のつり合い',4],['ばねの長さ・伸び',5]];
function springScale(p,values,max){
 if(p.recommendedScale)return horizontalForceScale(values);
 const sf=54/max;return {sf,reference:referenceFor(sf)};
}
for(const mode of [gravitySim,deformation,comparison])mode.scalePolicy='toggle';
gravitySim.variants=[deformation,comparison,hanging];
export default gravitySim;

import {adaptiveScale,comparisonScale,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {C,L} from '../draw.js';
import {fmt,G,clamp} from '../physics.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const EPS=1e-9, T=3, clean=x=>Math.abs(x)<EPS?0:x;
const n=(x,d=3)=>fmt(clean(x),d);
const tControl=()=>s('t','経過時間',0,T,.01,0,'s');
const timeAnimation={key:'t',rate:1,loop:false,nearCanvas:true,restartOnParameterChange:true,restartAtEnd:true};
const signedDirection=v=>clean(v)===0?'静止':v>0?'右向き等速':'左向き等速';
const motionAt=(v0,a,t)=>({v:clean(v0+a*t),x:clean((v0+.5*a*t)*t)});
const vecAngle=(x,y)=>Math.hypot(x,y)<EPS?null:(Math.atan2(y,x)*180/Math.PI+360)%360;
const forceArrow=(d,x,y,dx,dy,c,w=3.5)=>{if(Math.hypot(dx,dy)>EPS)d.arrow(x,y,x+dx,y+dy,c,w)};

export function inertialState(p){
 return ['vA','vB','vC'].map((k,i)=>({name:['A','B','C'][i],v:clean(p[k]),a:0,x:motionAt(p[k],0,p.t).x,state:signedDirection(p[k])}));
}
const inertia=sim(19,'合力が 0 N のときの運動','3物体の初速度を独立に変えて、合力が0のときの運動を比較しよう。',['ΣF = 0　⇒　a = 0','v = v₀','x = v₀t'],
 [...['A','B','C'].map((name,i)=>s('v'+name,'物体 '+name+' の初速度',-6,6,.1,[0,3,-5][i],'m/s')),tControl()],
 (d,p)=>{
  const states=inertialState(p),cx=300,extent=Math.max(1,...states.map(z=>Math.abs(z.v)*T)),scale=205/extent;
  d.text(cx,25,'水平方向の合力 0 N　／　加速度 0 m/s²',C.ink,23,'center');
  for(const [i,z] of states.entries()){
   const y=93+i*102,x=cx+z.x*scale;
   d.line(22,y+24,578,y+24,C.slate,1.5);
   d.line(cx,y-37,cx,y+24,C.muted,1.5,[5,4]);
   d.box(x-24,y-20,48,44,z.name);
   forceArrow(d,x+24*Math.sign(z.v),y-3,z.v*inertiaScale(p),0,C.blue,4);
   d.text(26,y-31,z.name+'：'+n(z.v)+' m/s',C.muted,19);
  }
  d.text(cx,392,'破線：初期位置　／　右向きを正とする',C.muted,20,'center');
 },
 p=>[m('水平方向の合力',0,'N'),m('加速度（3物体共通）',0,'m/s²')],
 ['初速度が0なら静止したまま。初速度が0でなければ、その速度のまま等速直線運動を続ける。','滑らかな水平面で水平方向の合力が0とする。重力と垂直抗力はつり合っている。','右を正とし、初期位置を0とする。3秒間の並進運動を観察する。位置の縮尺は各条件の観察範囲に合わせ、再生中は固定する。'],[L('速度（力ではない）',C.blue)],timeAnimation);
inertia.simulationLabel='① 合力と運動';
inertia.canvasHeight=415;
inertia.comparison={caption:'3物体の運動の比較',firstColumn:'物理量',columns:['A','B','C'],rows:p=>{
 const a=inertialState(p);return [['速度 [m/s]',...a.map(z=>n(z.v))],['加速度 [m/s²]',...a.map(z=>n(z.a))],['変位 [m]',...a.map(z=>n(z.x))],['運動',...a.map(z=>z.state)]];
}};

export function accelerationState(p){
 return {a:p.F/p.m,slope:1/p.m,relation:p.mode==='mass'?(p.F===0?'加速度は常に0':'反比例'):'比例'};
}
const acceleration=sim(null,'運動方程式の導出','質量または合力を一定にして、加速度との関係を調べよう。',['F = ma','a = F/m'],
 [o('mode','観測する関係',[['force','合力と加速度（質量一定）'],['mass','質量と加速度（合力一定）']]),s('m','質量 m',.5,10,.1,2,'kg'),s('F','合力 F',0,30,1,6,'N')],
 (d,p)=>{
  const mass=p.mode==='mass',z=accelerationState(p),max=mass?p.F/.5:30/p.m;
  const step=max>30?10:max>12?5:max>4?2:max>1?1:.25,upper=Math.max(step,Math.ceil(max/step)*step);
  const q=d.graph({xmin:mass?.5:0,xmax:mass?10:30,ymin:0,ymax:upper,xlabel:mass?'質量 m [kg]':'合力 F [N]',ylabel:'加速度 a [m/s²]',left:82,right:565,top:45,bottom:315,xticks:mass?4:3,yticks:4});
  q.series(x=>mass?p.F/x:x/p.m,C.blue,[],mass?.5:0,mass?10:30,160,3.5);
  const x=q.X(mass?p.m:p.F),y=q.Y(z.a);
  d.line(x,q.bottom,x,y,C.muted,1.5,[5,4]);d.line(q.left,y,x,y,C.muted,1.5,[5,4]);d.circle(x,y,6,C.orange);
 },
 p=>{const z=accelerationState(p);return [m('質量 m',p.m,'kg',3),m('合力 F',p.F,'N',3),m('加速度 a = F/m',z.a,'m/s²',4),p.mode==='mass'?m('一定の合力（比例定数）',p.F,'N',3):m('グラフの傾き 1/m',z.slope,'kg⁻¹',4),m('比例定数 k（SI単位）',1),m('関係',z.relation)]},
 ['質量一定なら加速度は合力に比例し、合力一定（0 Nでない場合）なら質量に反比例する。','2つの関係を合わせると F = kma。SI単位で1 kgの物体に1 m/s²の加速度を与える力を1 Nと定めるので k = 1。','グラフは理想化した運動方程式の理論値であり、実測データではない。'],[L('理論値',C.blue),L('観測点',C.orange)]);
acceleration.simulationLabel='② 運動方程式の導出';
acceleration.actionButtons=[{id:'newton-unit',label:()=> '1 Nの定義を確認',run:p=>{p.m=1;p.F=1}}];

// g=0: neither object starts falling. Observe for 5 s in this case.
export function fallDuration(p){return p.g>0?Math.sqrt(2*p.H)/Math.sqrt(p.g):5}
export function fallState(p){
 const end=fallDuration(p),t=clamp(p.t,0,end),land=p.g>0&&t>=end;
 const drop=land?p.H:Math.min(p.H,.5*p.g*t*t);
 return {t,drop,h:clean(p.H-drop),v:p.g*t,W1:p.mA*p.g,W2:p.mB*p.g,land,end};
}
const falling=sim(null,'2物体の自由落下','質量の違う物体を静止状態から同時に落とし、加速度や到達時間を比較しよう。',['mg = ma　⇒　a = g','v = gt','x = ½gt²'],
 [s('mA','物体 A の質量',.5,10,.1,3,'kg'),s('mB','物体 B の質量',.5,10,.1,6,'kg'),s('H','落下開始時の高さ',1,50,1,20,'m'),s('g','重力加速度 g',0,20,.1,9.8,'m/s²'),{...tControl(),max:Math.sqrt(100/.1),maxFor:fallDuration}],
 (d,p)=>{
  const z=fallState(p),top=55,ground=321,cy=top+(ground-24-top)*z.drop/p.H;
  d.text(300,23,z.land?'地面到達直前':p.g===0?'重力0 N：静止したまま':'同じ高さから同時に自由落下',z.land?C.green:C.ink,22,'center');
  d.line(26,top,574,top,C.muted,1.5,[5,4]);d.ground(26,ground,548);
  const forceScale=fallScale(p);
  for(const [x,mass,F,name] of [[168,p.mA,z.W1,'A'],[432,p.mB,z.W2,'B']]){
   d.box(x-27,cy-21,54,42,name);
   forceArrow(d,x,cy,0,F*forceScale,C.orange,3.5);
   d.text(x,398,name+'：'+n(mass)+' kg',C.ink,20,'center');
   d.text(x,426,'mg = '+n(F)+' N',C.orange,19,'center');
  }
  d.text(300,346,'地面',C.muted,18,'center');
 },
 p=>{const z=fallState(p);return [m('落下時間',z.t,'s',4),m('共通の加速度（下向き）',p.g,'m/s²',3),m('状態',p.g===0?'静止':z.land?'地面到達直前':'自由落下中'),m('地面到達までの時間',p.g>0?z.end:'到達しない',p.g>0?'s':'',4)]},
 ['空気抵抗を無視すると、質量が違っても重力加速度は同じ。','重力の矢印は共通縮尺。固定縮尺では質量・重力加速度に応じて長さが変わる。','地面に到達する直前までを計算し、衝突や反発は扱わない。g = 0 のときは到達しないため5秒間観察できる。'],[L('重力 mg',C.orange)],{...timeAnimation,maxFor:fallDuration});
falling.simulationLabel='④ 自由落下';
falling.canvasHeight=447;
falling.comparison={caption:'2物体の自由落下の比較',firstColumn:'物理量',columns:['物体 A','物体 B'],rows:p=>{
 const z=fallState(p),rows=[['重力 [N]',n(z.W1),n(z.W2)],['加速度 [m/s²]',n(p.g),n(p.g)]];
 for(const [label,value] of [['速さ [m/s]',n(z.v)],['落下距離 [m]',n(z.drop)],['地面からの高さ [m]',n(z.h)],['到達時間 [s]',p.g>0?n(z.end,4):'到達しない']])rows.push([label,value,value]);
 return rows;
}};

export function planarState(p){
 const F=Math.hypot(p.Fx,p.Fy),ax=p.Fx/p.m,ay=p.Fy/p.m,a=F/p.m;
 return {F,ax,ay,a,angle:vecAngle(p.Fx,p.Fy),x:motionAt(0,ax,p.t).x,y:motionAt(0,ay,p.t).x,vx:ax*p.t,vy:ay*p.t};
}
const planar=sim(null,'直交する力と2次元の運動','滑らかな水平面上で東西・南北の力を変え、合力と加速度の向きを確かめよう。',['F = √(Fₓ² + Fᵧ²)','aₓ = Fₓ/m','aᵧ = Fᵧ/m'],
 [s('m','質量 m',.5,10,.1,2,'kg'),s('Fx','東向きを正とする力 Fₓ',-20,20,.5,6,'N'),s('Fy','北向きを正とする力 Fᵧ',-20,20,.5,8,'N'),tControl()],
 (d,p)=>{
  const z=planarState(p),cx=300,cy=255,range=Math.max(1,Math.abs(z.ax)*T*T/2,Math.abs(z.ay)*T*T/2),k=132/range;
  const x=cx+z.x*k,y=cy-z.y*k,fx=p.Fx*planarScale(p),fy=-p.Fy*planarScale(p);
  d.line(24,cy,576,cy,C.grid,1.5);d.line(cx,22,cx,480,C.grid,1.5);
  d.text(574,cy-18,'東＋',C.muted,19,'right');d.text(cx+12,21,'北＋',C.muted,19);
  d.line(cx,cy,x,y,C.muted,2,[5,5]);d.circle(cx,cy,5,C.muted);
  d.rect(x-23,y-23,46,46,C.light,C.slate,2);
  if(p.Fx&&p.Fy){d.line(x+fx,y,x+fx,y+fy,C.muted,1.5,[5,4]);d.line(x,y+fy,x+fx,y+fy,C.muted,1.5,[5,4]);}
  forceArrow(d,x,y,fx,0,C.blue,4);forceArrow(d,x,y,0,fy,C.orange,4);
  // For a single nonzero component the resultant coincides with its arrow.
  if(z.F>EPS){if(p.Fx===0||p.Fy===0){d.line(x,y,x+fx,y+fy,C.green,2,[5,6]);d.circle(x+fx,y+fy,4,C.green);}else forceArrow(d,x,y,fx,fy,C.green,4);}
  d.circle(x,y,3,C.ink);
  d.text(26,505,'● 初期位置　　破線：移動経路',C.muted,19);
 },
 p=>{const z=planarState(p),angle=z.angle===null?'向きなし':z.angle,unit=z.angle===null?'':'°';return [m('合力の大きさ',z.F,'N',4),m('合力の角度（東 0°・反時計回り）',angle,unit,3),m('加速度 aₓ（東向き正）',z.ax,'m/s²',3),m('加速度 aᵧ（北向き正）',z.ay,'m/s²',3),m('加速度の大きさ',z.a,'m/s²',4),m('加速度の角度',angle,unit,3),m('速度 (vₓ, vᵧ)','('+n(z.vx)+', '+n(z.vy)+')','m/s'),m('変位 (x, y)','('+n(z.x)+', '+n(z.y)+')','m')]},
 ['水平面を真上から見た模式図。重力と垂直抗力はつり合い、摩擦は無視する。','物体は静止から出発し、一定の2力を受ける。力の成分は東・北を正とし、負の値で向きが反転する。合力が0なら静止し続ける。','角度は東を0°とする反時計回りの0〜360°。合力が0のときは向きなし。位置の縮尺は再生中固定、力は固定縮尺と推奨縮尺を切り替えられる。'],[L('東西の力 Fₓ',C.blue),L('南北の力 Fᵧ',C.orange),L('合力',C.green)],timeAnimation);
planar.simulationLabel='⑤ 直角に交わる力';
planar.canvasHeight=532;

export function verticalState(p){
 const W=p.m*G,net=clean(p.F-W),a=net/p.m,{v,x}=motionAt(p.v0,a,p.t);
 const motion=a===0?(v===0?'静止':'等速直線運動'):v===0?'瞬間的に速度0':Math.sign(a)===Math.sign(v)?'速さが増加':'速さが減少';
 return {W,net,a,v,x,motion};
}
const vertical=sim(null,'鉛直方向の運動方程式','引き上げる力と重力の差から、鉛直方向の運動を確認しよう。',['ma = F − mg','v = v₀ + at','x = v₀t + ½at²'],
 [s('m','質量 m',.5,5,.1,2,'kg'),s('F','引き上げる力 F',0,60,.1,24.6,'N'),s('v0','初速度（上向き正）',-6,6,.1,0,'m/s'),tControl()],
 (d,p)=>{
  const z=verticalState(p),cx=300,cy=290,positions=[0,motionAt(p.v0,z.a,T).x],turn=z.a!==0?-p.v0/z.a:null;
  if(turn!==null&&turn>0&&turn<T)positions.push(motionAt(p.v0,z.a,turn).x);
  const extent=Math.max(1,...positions.map(Math.abs)),y=cy-z.x*166/extent,k=verticalScale(p);
  d.line(24,cy,576,cy,C.muted,1.5,[5,5]);d.text(26,cy-18,'初期位置',C.muted,19);
  d.line(cx,95,cx,485,C.grid,1.5);
  d.rect(cx-35,y-23,70,46,C.light,C.slate,2);
  forceArrow(d,cx,y,0,-p.F*k,C.blue,4);forceArrow(d,cx,y,0,z.W*k,C.orange,4);d.circle(cx,y,3,C.ink);
  d.text(26,24,'上向き ＋',C.ink,19);d.text(574,24,'F = '+n(p.F)+' N',C.blue,20,'right');
  d.text(574,552,'mg = '+n(z.W)+' N',C.orange,20,'right');d.text(26,552,'変位 '+n(z.x)+' m',C.ink,20);
  d.text(cx,589,(z.a===0?'合力 0 N':z.a>0?'合力・加速度は上向き':'合力・加速度は下向き')+' ／ '+z.motion,C.green,19,'center');
 },
 p=>{const z=verticalState(p);return [m('重力 mg',z.W,'N',3),m('引き上げる力 F',p.F,'N',3),m('合力 F − mg（上向き正）',z.net,'N',3),m('加速度（上向き正）',z.a,'m/s²',4),m('現在の速度（上向き正）',z.v,'m/s',4),m('変位（上向き正）',z.x,'m',4),m('等速運動に必要な力',z.W,'N',3),m('方向',z.v===0?'速度0':z.v>0?'上向き':'下向き')]},
 ['重力加速度は9.8 m/s²、上向きを正とする。F = mg なら加速度0。Fがmgより大きければ加速度は上向き、小さければ下向き。','速度の向きと加速度の向きは常に同じとは限らない。初速度を変えて減速・反転も確かめよう。','空中での並進運動を3秒間計算する。初期位置からの変位を表示し、地面との衝突は扱わない。'],[L('引き上げる力 F',C.blue),L('重力 mg',C.orange)],timeAnimation);
vertical.simulationLabel='⑥ 鉛直方向の運動';
vertical.canvasHeight=610;

const inertiaScale=p=>adaptiveScale([p.vA,p.vB,p.vC],45);
const fallScale=p=>comparisonScale(p,[p.mA*p.g,p.mB*p.g],86,.43);
const planarScale=p=>comparisonScale(p,[p.Fx,p.Fy],80,4);
const verticalScale=p=>adaptiveScale([p.F,p.m*G],80);
inertia.vectorScales=p=>[scaleRuler(inertiaScale(p),'m/s','速度')];
falling.scalePolicy='toggle';falling.vectorScales=p=>[scaleRuler(fallScale(p))];
planar.scalePolicy='toggle';planar.vectorScales=p=>[scaleRuler(planarScale(p))];
vertical.vectorScales=p=>[scaleRuler(verticalScale(p))];
export {inertia,acceleration,falling,planar,vertical};

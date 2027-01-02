import {adaptiveScale,comparisonScale,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {withProblemPresets} from './problem-presets.js?v=0.21.19';
import {compareSim,removal,rough,up} from './incline-lab.js?v=0.21.19';
import {push,friction,both,separate} from './two-body-lab.js?v=0.21.19';
import {inertia,acceleration,falling,planar,vertical} from './newton-motion.js?v=0.21.19';
import frictionLab from './friction-lab.js?v=0.21.19';
import gravitySpringLesson from './gravity-spring.js?v=0.21.19';
import actionReactionLesson from './action-reaction.js?v=0.21.19';
import forceRepresentationLesson from './force-representation.js?v=0.21.19';
import forceBalanceLesson from './force-balance.js?v=0.21.19';
import {pressureDensity,waterColumn,loadedFloat} from './pressure-lab.js?v=0.21.19';
import floatingSimulation from './floating.js?v=0.21.19';
import {G,rad,buoyancy,fmt} from '../physics.js';
import {horizontalAt,coupledAt,inclineAt,motionBounds,MOTION_DURATION} from '../surface-motion.js?v=0.8.0';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim,group} from './common.js';
const mass=(v=2)=>s('m','質量 m',.5,10,.5,v,'kg');
const legends={contact:[L('加えた力',C.blue),L('接触力',C.orange)]};
const surfaceControls=()=>[
 o('surface','面の種類',[['smooth','滑らかな面'],['rough','粗い面']]),
 {...s('muS','静止摩擦係数 μ',0,1,.05,.4),disabledWhen:p=>p.surface==='smooth'},
 {...s('muK','動摩擦係数 μ′',0,1,.05,.25),disabledWhen:p=>p.surface==='smooth',maxFor:p=>p.muS}
];
const motionControl=(left=false)=>o('motion','物体の状態',[['rest','静止から力を加える'],['right','すでに右へ滑っている'],...(left?[['left','すでに左へ滑っている']]:[])]);
const floor=(d,rough,x,y,w)=>rough?d.ground(x,y,w):d.line(x,y,x+w,y,C.slate,2);
const clean=v=>Math.abs(v)<.000001?0:v;
const initialSpeed=()=>({...s('v0','初速度の大きさ（滑走時）',.5,6,.5,3,'m/s'),disabledWhen:p=>p.motion==='rest'});
const elapsed=()=>s('t','経過時間',0,MOTION_DURATION,.01,0,'s');
const translationAnimation={key:'t',rate:1,loop:false,nearCanvas:true,restartOnParameterChange:true,restartAtEnd:true};
function trackView(sample,left,right){
 const {lo,hi}=motionBounds(sample);
 return {lo,hi,left,right,X:x=>left+(x-lo)/(hi-lo)*(right-left)};
}
function drawTrack(d,track,z,groundY){
 const {lo,hi,left,right,X}=track,y=307;
 d.line(left,y,right,y,C.slate,1.5);
 for(let i=0;i<=2;i++){
  const x=lo+(hi-lo)*i/2,xx=X(x);
  d.line(xx,y-4,xx,y+5,C.slate,1.3);
  d.text(xx,y+19,fmt(clean(x),2),C.muted,15,'center');
 }
 // Mark the initial position without adding a potentially overlapping tick label.
 d.line(X(0),groundY+10,X(0),y,C.muted,1.5,[4,4]);
 d.circle(X(0),y,3,C.muted);
 d.text(X(0),y-12,'初期位置',C.muted,14,'center');
 d.circle(X(z.x),y,5,C.green);
 d.text(300,344,'位置 x [m]（● 現在位置）',C.muted,16,'center');
 d.text(300,368,'変位 '+fmt(clean(z.x),2)+' m　／　経過時間 '+fmt(z.time,2)+' s',C.ink,19,'center');
}
const incline=(p,t=p.t??0)=>inclineAt(p.m,p.theta,p.F,p,t);
const lessons=group('力と運動',[
forceRepresentationLesson,
forceBalanceLesson,
actionReactionLesson,
gravitySpringLesson,
frictionLab,
sim(18,'圧力・水圧・浮力','水深と水圧の関係、上下面の力の差、物体が浮く条件を確かめよう。',['P = F/S','P = ρgh','Fᵦ = ρVg'],
 [s('h','上面の深さ h₁',-.5,3,.1,.5,'m'),s('w','物体の高さ',.2,1.5,.1,.6,'m'),s('area','上下面の面積 S',.01,.2,.01,.1,'m²'),s('rho','液体の密度 ρ',800,1300,50,1000,'kg/m³')],
 (d,p)=>{let z=buoyancy(p.rho,G,p.h,p.w,p.area),scale=60,surf=64,top=surf+p.h*scale,bot=top+p.w*scale,w=60+Math.sqrt(p.area)*240,x=300-w/2;d.rect(38,surf,524,310,C.water,null);d.line(38,surf,562,surf,C.blue,2);d.text(45,surf-13,'液面 h = 0',C.blue,16);d.box(x,top,w,p.w*scale,'','#e9d8ba');let k=buoyancyScale(p);if(z.F1)d.arrow(280,top,280,top+z.F1*k,C.orange,3);if(z.F2)d.arrow(320,bot,320,bot-z.F2*k,C.green,3);
 d.text(50,top+7,'h₁ = '+fmt(p.h)+' m',C.ink,17);d.text(50,bot+14,'h₂ = '+fmt(p.h+p.w)+' m',C.ink,17);d.line(142,top,x,top,C.muted,1,[4,4]);d.line(142,bot,x,bot,C.muted,1,[4,4]);
 d.text(553,top-11,'上面 '+fmt(z.F1,1)+' N',C.orange,16,'right');d.text(553,bot+14,'下面 '+fmt(z.F2,1)+' N',C.green,16,'right');},
 p=>{const z=buoyancy(p.rho,G,p.h,p.w,p.area);return[m('上面の水圧',z.P1,'Pa'),m('下面の水圧',z.P2,'Pa'),m('上向きの浮力',z.B,'N'),m('水中の体積',z.V,'m³',3)]},
 ['物体全体を水中に入れたまま深さを変えると、両面の水圧は大きくなる。','一方で水中の体積が一定なら、上向きと下向きの力の差（浮力）は一定。大気圧を差し引いた値を表示している。'],[L('上面の水による力',C.orange),L('下面の水による力',C.green)]),
sim(19,'運動方程式①','面や摩擦係数、加える力を変えて、再生しながら物体の運動を観察しよう。',['ma = F₁ − F₂ + fₓ','f₀ = μN','f′ = μ′N'],
 [mass(),s('F','右向きの力 F₁',0,30,.1,12,'N'),s('R','左向きの力 F₂',0,30,1,4,'N'),...surfaceControls(),motionControl(true),initialSpeed(),elapsed()],
 (d,p)=>{const sample=t=>horizontalAt(p.m,p.F-p.R,p,t),z=sample(p.t??0),track=trackView(sample,135,465),x=track.X(z.x),k=horizontalScale(p);
 floor(d,z.rough,35,260,530);d.box(x-45,185,90,75,'');d.text(x,199,'m',C.ink,19,'center');
 d.arrow(x,222.5,x+p.F*k,222.5,C.blue,4);d.arrow(x,222.5,x-p.R*k,222.5,C.orange,4);d.circle(x,222.5,3,C.ink);
 if(Math.abs(z.resistance)>1e-9){d.arrow(x,260,x+z.resistance*k,260,C.purple,4);d.circle(x,260,3,C.purple);}
 d.text(300,26,z.state,z.direction===0?C.ink:C.green,22,'center');
 d.text(300,61,'a = '+fmt(clean(z.a))+' m/s²　　v = '+fmt(clean(z.velocity))+' m/s',C.green,20,'center');
 if(Math.abs(z.a)>1e-9)d.arrow(x,116,x+z.a*horizontalAccelerationScale(p),116,C.green,4);
 d.text(300,151,z.rough?z.type+' '+fmt(Math.abs(z.resistance))+' N':'滑らかな面（摩擦なし）',z.rough?C.purple:C.muted,19,'center');
 drawTrack(d,track,z,260);},
 p=>{const z=horizontalAt(p.m,p.F-p.R,p);return[m('加速度（右向き正）',clean(z.a),'m/s²'),m('合力（右向き正）',clean(z.net),'N'),m('速度（右向き正）',clean(z.velocity),'m/s'),m('変位（右向き正）',clean(z.x),'m'),m('状態',z.state),m('摩擦の種類',z.type),m('摩擦力（右向き正）',clean(z.resistance),'N'),m('最大静止摩擦力',z.limit,'N'),m('垂直抗力',z.N,'N'),m('質量',p.m,'kg')]},
 ['滑らかな面では摩擦力は0。粗い面では垂直抗力 N＝mg と摩擦係数から摩擦力を求める。','静止から力を加える場合、外力の差の大きさが最大静止摩擦力 μN 以下なら静止し、それを超えると動き出す。','滑っている場合、動摩擦力 μ′N は速度と反対向きに働く。停止したら静止摩擦の条件を再判定する。fₓ は右向きを正とした摩擦力。','動摩擦係数は静止摩擦係数以下に設定する。粗い面の設定値は滑らかな面に切り替えても保持する。','3秒間の運動を観察する。位置の目盛りは設定した条件に合わせて決め、再生中は固定する。物体の描画サイズは模式的。'],[L('右向きの力',C.blue),L('左向きの力',C.orange),L('摩擦力',C.purple),L('加速度',C.green)],translationAnimation),
sim(20,'運動方程式②：2物体','2物体を押す力・摩擦力・接触力を変え、共通の運動を観察しよう。',['Ma = F − f − f_A','ma = f − f_B','(M + m)a = F − f_A − f_B'],
 [s('m1','物体 A の質量 M',1,10,.5,3,'kg'),s('m2','物体 B の質量 m',1,10,.5,2,'kg'),s('F','外力 F',0,50,1,20,'N'),...surfaceControls(),motionControl(),initialSpeed(),elapsed()],
 (d,p)=>{const sample=t=>coupledAt(p.m1,p.m2,p.F,p,t),z=sample(p.t??0),track=trackView(sample,190,410),x=track.X(z.x),k=coupledScale(p),y=223;
 floor(d,z.rough,30,273,540);d.box(x-120,173,120,100,'');d.box(x,173,120,100,'','#f8e6d3');d.text(x-60,195,'A',C.ink,19,'center');d.text(x+60,195,'B',C.ink,19,'center');
 d.arrow(x-120,y,x-120+p.F*k,y,C.blue,4);d.text(x-120,248,'F',C.blue,20,'center');
 d.arrow(x,y,x-z.f*k,y,C.orange,3);d.arrow(x,y,x+z.f*k,y,C.orange,3);d.circle(x-120,y,3,C.ink);d.circle(x,y,3,C.ink);
 if(Math.abs(z.frictionA)>1e-9)d.arrow(x-60,273,x-60+z.frictionA*k,273,C.purple,4);
 if(Math.abs(z.frictionB)>1e-9)d.arrow(x+60,273,x+60+z.frictionB*k,273,C.purple,4);
 d.text(300,26,z.state,z.direction===0?C.ink:C.green,22,'center');
 d.text(300,61,'共通 a = '+fmt(clean(z.a))+' m/s²　 v = '+fmt(clean(z.velocity))+' m/s',C.green,20,'center');
 if(Math.abs(z.a)>1e-9)for(const ax of [x-60,x+60])d.arrow(ax,116,ax+z.a*coupledAccelerationScale(p),116,C.green,4);
 d.text(300,145,z.staticExample?'静止摩擦（A・B）：分配例':z.rough?z.type+'（A・B）':'滑らかな面（摩擦なし）',z.rough?C.purple:C.muted,19,'center');
 drawTrack(d,track,z,273);},
 p=>{const z=coupledAt(p.m1,p.m2,p.F,p);return[m('共通の加速度',clean(z.a),'m/s²'),m(z.staticExample?'接触力 f（静止時の例）':'接触力 f',z.f,'N'),m('共通の速度',clean(z.velocity),'m/s'),m('共通の変位',clean(z.x),'m'),m('状態',z.state),m('摩擦の種類',z.type),
 m('A の摩擦力（左向き）',Math.abs(z.frictionA),'N'),m('B の摩擦力（左向き）',Math.abs(z.frictionB),'N'),m('最大静止摩擦力（全体）',z.limit,'N'),m('A の合力',clean(z.netA),'N'),m('B の合力',clean(z.netB),'N')]},
 ['2物体は同じ材質・水平面で、共通の静止摩擦係数と動摩擦係数を用い、回転せず接触を保つとする。','静止から押すと、全体の最大静止摩擦力 μ(M＋m)g を超えたときに動き出す。すでに滑っていれば動摩擦力が働く。停止後は静止摩擦の条件を再判定する。','右向きを正とし、f_A、f_B は左向きの摩擦力の大きさ。2物体別々の運動方程式から加速度と接触力を求めよう。','静止時の接触力・各物体の静止摩擦力は、この条件だけでは一意には決まらない。図と数値は静止摩擦力を質量比で分配した一例。','滑っている場合、共通の動摩擦係数なら接触力は f＝mF/(M＋m) となる。摩擦係数を変えても接触力が変わらない理由を考えよう。','3秒間の運動を観察する。位置の目盛りは再生中は固定し、物体のサイズは模式的に描く。'],[...legends.contact,L('摩擦力',C.purple),L('加速度',C.green)],translationAnimation),
sim(21,'運動方程式③：斜面・摩擦','傾斜角や摩擦を変えて、斜面上での運動と重力の分解を観察しよう。',['ma = mg sinθ + F + fₓ','N = mg cosθ','f₀ = μN　 f′ = μ′N'],
 [...surfaceControls(),mass(),s('theta','傾斜角 θ（0°で水平面）',0,60,5,30,'°'),s('F','面に沿う外力 F（右向き正）',-50,50,1,0,'N'),
 o('motion','物体の状態',[['rest','静止から力を加える'],['right','すでに右（斜面下向き）へ滑っている'],['left','すでに左（斜面上向き）へ滑っている']]),initialSpeed(),elapsed()],
 (d,p)=>{
  const sample=t=>incline(p,t),z=sample(p.t??0),th=rad(p.theta),ux=Math.cos(th),uy=Math.sin(th),nx=Math.sin(th),ny=-Math.cos(th);
  // A fixed scale for the entire three-second trajectory, including a stop or reversal.
  const cx=188,cy=204,half=Math.min(105,61/Math.max(.001,uy)),len=half+43,track=trackView(sample,-half,half);
  const q=track.X(z.x),start=track.X(0),sx=cx+ux*q,sy=cy+uy*q,bx=sx+nx*28,by=sy+ny*28,k=inclineForceScale(p);
  d.text(300,25,z.state+'　／　'+(z.rough?z.type:'摩擦なし'),z.direction===0?C.ink:C.green,22,'center');
  d.text(300,58,'a = '+fmt(clean(z.a))+' m/s²　　v = '+fmt(clean(z.velocity))+' m/s',C.green,20,'center');
  const ctx=d.ctx;ctx.save();ctx.translate(cx,cy);ctx.rotate(th);
  floor(d,z.rough,-len,0,2*len);
  // The mark stays at the release point when the block moves.
  d.line(start,0,start,13,C.muted,1.5,[3,3]);d.circle(start,13,3,C.muted);
  d.box(q-42,-56,84,56,'');d.text(q-25,-39,'m',C.ink,17,'center');ctx.restore();
  // Horizontal reference and actual angle, on the downhill end of the plane.
  const ex=cx+len*ux,ey=cy+len*uy;
  d.line(ex-58,ey,ex,ey,C.muted,1.3,[4,4]);
  if(p.theta>0){const r=28;d.path(Array.from({length:21},(_,i)=>{const a=th*i/20;return[ex-r*Math.cos(a),ey-r*Math.sin(a)]}),C.muted,1.5);}
  d.text(25,310,'θ = '+p.theta+'°',C.muted,17);
  // Actual forces (not the gravity components): all to the same force scale.
  d.arrow(bx,by,bx,by+z.weight*k,C.orange,4);
  d.arrow(bx,by,bx+nx*z.N*k,by+ny*z.N*k,C.green,4);
  if(Math.abs(p.F)>1e-9)d.arrow(bx,by,bx+ux*p.F*k,by+uy*p.F*k,C.blue,4);
  if(Math.abs(z.resistance)>1e-9)d.arrow(sx,sy,sx+ux*z.resistance*k,sy+uy*z.resistance*k,C.purple,4);
  d.circle(bx,by,3,C.ink);
  // Show gravity decomposition separately, avoiding drawing the components
  // as additional applied forces on the free-body diagram.
  d.line(370,84,370,310,C.grid,1.5);
  d.text(480,97,'重力の分解',C.ink,18,'center');
  const gx=472,gy=145,w=95,px=gx+ux*Math.sin(th)*w,py=gy+uy*Math.sin(th)*w;
  const qx=gx-nx*Math.cos(th)*w,qy=gy-ny*Math.cos(th)*w;
  d.line(px,py,gx,gy+w,C.muted,1.3,[4,4]);d.line(qx,qy,gx,gy+w,C.muted,1.3,[4,4]);
  d.arrow(gx,gy,gx,gy+w,C.orange,3.5);
  if(p.theta>0)d.arrow(gx,gy,px,py,C.blue,3);
  if(p.theta>0)d.arrow(gx,gy,qx,qy,C.purple,3);d.circle(gx,gy,3,C.ink);
  d.text(480,262,'平行成分 '+fmt(z.parallel)+' N',C.blue,17,'center');
  d.text(480,286,'垂直成分 '+fmt(z.normal)+' N',C.purple,17,'center');
  // Horizontal ruler represents signed distance *along* the slope, not horizontal displacement.
  const {lo,hi}=track,X=x=>48+(x-lo)/(hi-lo)*504,y=337;
  d.text(348,313,'斜面に沿う位置 x [m]　○初期　●現在',C.muted,16,'center');
  d.line(48,y,552,y,C.slate,1.5);
  for(let i=0;i<=2;i++){const x=lo+(hi-lo)*i/2;d.line(X(x),y-4,X(x),y+5,C.slate,1.3);d.text(X(x),y+19,fmt(clean(x)),C.muted,15,'center');}
  d.circle(X(0),y,5,'#fff',C.muted);d.circle(X(z.x),y,4,C.green);
  d.text(300,380,'変位 '+fmt(clean(z.x))+' m　／　経過時間 '+fmt(z.time)+' s',C.ink,19,'center');
 },
 p=>{const z=incline(p);return[m('加速度（右向き正）',clean(z.a),'m/s²'),m('面に沿う合力（右向き正）',clean(z.net),'N'),m('速度（右向き正）',clean(z.velocity),'m/s'),m('変位（右向き正）',clean(z.x),'m'),m('重力',z.weight,'N'),m('重力の平行成分',z.parallel,'N'),m('重力の垂直成分',z.normal,'N'),m('垂直抗力',z.N,'N'),m('摩擦力（右向き正）',clean(z.resistance),'N'),m('最大静止摩擦力',z.limit,'N'),m('摩擦の種類',z.type),m('状態',z.state)]},
 ['傾斜角を0°にすれば水平面になる。外力 F は面に平行で、右向き（斜面下向き）を正とする。負の値なら左向き。','滑らかな面では摩擦力は0。外力が0なら a＝g sinθ。垂直抗力は N＝mg cosθ。','粗い面で静止しているときは、重力の平行成分と外力の和の大きさが最大静止摩擦力 μN 以下なら静止する。限界を超えると動き出す。','すでに滑っている場合、動摩擦力 μ′N は速度と反対向き。加速度は合力の方向で決まる。fₓ は符号付きの摩擦力。','動摩擦係数は静止摩擦係数以下に制限し、滑らかな面に切り替えても設定値は保持する。右側の図は重力の成分だけを示す。','再生で3秒間の運動を観察できる。初速度・摩擦・外力から加速、減速、停止後の静止または反転を計算する。位置は斜面に沿う符号付き変位で、描画範囲は再生中固定。物体の大きさは模式的。'],
 [L('外力 F',C.blue),L('重力 mg',C.orange),L('垂直抗力 N',C.green),L('摩擦力',C.purple)],translationAnimation)
]);

const pressureIndex=lessons.findIndex(l=>l.id===18),pressureLesson=lessons[pressureIndex];
pressureLesson.simulationLabel='③ 水圧と浮力';
const floatingVariant={...floatingSimulation,simulationLabel:'④ 浮く・沈む'};
lessons[pressureIndex]={...pressureDensity,group:pressureLesson.group,title:pressureLesson.title,
 subtitle:'圧力・密度、水圧の導出、浮力、浮く条件とおもりを載せたときの変化を確かめよう。',
 variants:[waterColumn,pressureLesson,floatingVariant,loadedFloat]};
const newtonIndex=lessons.findIndex(l=>l.id===19),newtonLesson=lessons[newtonIndex];
newtonLesson.simulationLabel='③ 水平面上の運動';
lessons[newtonIndex]={...inertia,group:newtonLesson.group,title:newtonLesson.title,
 subtitle:'合力と運動、運動方程式の関係、水平面上の運動、自由落下、直交する力、鉛直方向の運動を確かめよう。',
 variants:[acceleration,newtonLesson,falling,planar,vertical]};
const twoBodyLesson=lessons.find(l=>l.id===20);
twoBodyLesson.simulationLabel='① 2つの物体の運動方程式';
twoBodyLesson.variants=[push,friction,both,separate];
const inclineLesson=lessons.find(l=>l.id===21);
inclineLesson.simulationLabel='① 斜面上の運動';
inclineLesson.variants=[compareSim,removal,rough,up];
const buoyancyScale=p=>{const q=buoyancy(p.rho,G,p.h,p.w,p.area);return comparisonScale(p,[q.F1,q.F2],75,75/(1300*G*4.5*.2))};
// These models have at most two constant-force phases. The endpoints
// cover both, including a stop or reversal, without using the current time.
const horizontalPhases=p=>[0,MOTION_DURATION].map(t=>horizontalAt(p.m,p.F-p.R,p,t));
const coupledPhases=p=>[0,MOTION_DURATION].map(t=>coupledAt(p.m1,p.m2,p.F,p,t));
const horizontalScale=p=>adaptiveScale([p.F,p.R,...horizontalPhases(p).map(z=>z.resistance)],100);
const horizontalAccelerationScale=p=>adaptiveScale(horizontalPhases(p).map(z=>z.a),100);
const coupledScale=p=>adaptiveScale(coupledPhases(p).flatMap(z=>[p.F+z.f,z.frictionA,z.frictionB]),95);
const coupledAccelerationScale=p=>adaptiveScale(coupledPhases(p).map(z=>z.a),100);
const inclineForceScale=p=>adaptiveScale([p.m*G,p.F],64);
pressureLesson.scalePolicy='toggle';pressureLesson.vectorScales=p=>[scaleRuler(buoyancyScale(p))];
newtonLesson.vectorScales=p=>[scaleRuler(horizontalScale(p)),scaleRuler(horizontalAccelerationScale(p),'m/s²','加速度')];
twoBodyLesson.vectorScales=p=>[scaleRuler(coupledScale(p)),scaleRuler(coupledAccelerationScale(p),'m/s²','加速度')];
inclineLesson.vectorScales=p=>[scaleRuler(inclineForceScale(p),'N','斜面上の力'),scaleRuler(95/(p.m*G),'N','重力の分解')];
export default withProblemPresets(lessons);

import floatingSimulation from './floating.js?v=0.4.0';
import {G,rad,clamp,vector,add,magnitude,spring,friction,buoyancy,fmt} from '../physics.js';
import {horizontalAt,coupledAt,inclineAt,motionBounds,MOTION_DURATION} from '../surface-motion.js?v=0.8.0';
import {C,L,forceArrow} from '../draw.js';
import {slider as s,select as o,metric as m,sim,group} from './common.js';
const gravity=s('g','重力加速度 g',1.6,9.8,.1,9.8,'m/s²');
const mass=(v=2)=>s('m','質量 m',.5,10,.5,v,'kg');
const legends={forces:[L('力₁',C.blue),L('力₂',C.orange),L('合力',C.green)],contact:[L('加えた力',C.blue),L('接触力',C.orange)]};
const balance=p=>p.f1-p.f2;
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
sim(13,'力の表し方','2つの力を変えて、力の向き・大きさと合成を確認しよう。',['F = F₁ + F₂'],
 [s('f1','力 F₁',0,10,.5,6,'N'),s('a1','向き θ₁',0,360,5,0,'°'),s('f2','力 F₂',0,10,.5,4,'N'),s('a2','向き θ₂',0,360,5,90,'°')],
 (d,p)=>{const a=vector(p.f1,p.a1),b=vector(p.f2,p.a2),r=add(a,b),x=300,y=200,k=9;
 d.line(28,y,572,y,C.grid,1);d.line(x,18,x,382,C.grid,1);d.text(565,y-15,'x',C.muted);d.text(x+12,22,'y',C.muted);
 d.arrow(x,y,x+k*a.x,y-k*a.y,C.blue,4);d.arrow(x,y,x+k*b.x,y-k*b.y,C.orange,4);
 d.line(x+k*a.x,y-k*a.y,x+k*r.x,y-k*r.y,C.muted,2,[6,5]);d.line(x+k*b.x,y-k*b.y,x+k*r.x,y-k*r.y,C.muted,2,[6,5]);
 d.arrow(x,y,x+k*r.x,y-k*r.y,C.green,4);d.circle(x,y,5,C.ink);
 d.text(28,365,'作用点を原点とした力のベクトル',C.muted,16);},
 p=>{const a=add(vector(p.f1,p.a1),vector(p.f2,p.a2));return[m('合力の大きさ',magnitude(a),'N'),m('x 成分',a.x,'N'),m('y 成分',a.y,'N')]},
 ['力の大きさが同じで逆向きにすると、合力はいくつになる？','2つの力を直角にして、合力とそれぞれの力を比べよう。'],legends.forces),
sim(14,'力のつり合い','同一直線上の左右の力を調節し、つり合いの条件を確認しよう。',['ΣF = 0'],
 [s('f1','右向きの力',0,20,1,10,'N'),s('f2','左向きの力',0,20,1,10,'N')],
 (d,p)=>{d.ground();d.box(250,198,100,92,'');const k=8,y=244;d.text(300,216,'物体',C.ink,19,'center');d.line(85,y,515,y,C.muted,1,[5,5]);d.arrow(300,y,300+p.f1*k,y,C.blue,4);d.arrow(300,y,300-p.f2*k,y,C.orange,4);d.circle(300,y,3,C.ink);d.text(300,142,Math.abs(balance(p))<.0001?'つり合い：合力 0 N':'つり合っていない',Math.abs(balance(p))<.001?C.green:C.orange,23,'center');const net=balance(p);d.arrow(300,100,300+net*k,100,C.green,4);d.text(300,66,'合力',C.green,16,'center');},
 p=>[m('右向き',p.f1,'N'),m('左向き',p.f2,'N'),m('合力（右を正）',balance(p),'N')],
 ['左右の力の大きさを等しくしてみよう。','2力のつり合いには、大きさが等しく、向きが反対で、作用線が同一直線上にあることが必要。鉛直方向の力はつり合っているとする。'],legends.forces),
sim(15,'作用・反作用の法則','2つの物体が互いに及ぼす力を比較しよう。',['F(A→B) = −F(B→A)'],
 [s('F','物体間の力',0,20,1,12,'N'),o('mode','力の種類',[['push','押す'],['pull','引き合う']])],
 (d,p)=>{d.ground();const y=235,k=p.F*6,push=p.mode==='push';
 const a=push?{x:118,w:182}:{x:76,w:150},b=push?{x:300,w:182}:{x:374,w:150};
 d.box(a.x,180,a.w,110,'','#d9eaf4');d.box(b.x,180,b.w,110,'','#f8e6d3');
 d.text(a.x+a.w/2,205,'A',C.ink,19,'center');d.text(b.x+b.w/2,205,'B',C.ink,19,'center');
 d.line(58,y,542,y,C.muted,1,[5,5]);
 const ax=push?300:a.x+a.w/2,bx=push?300:b.x+b.w/2,sign=push?1:-1;
 d.arrow(ax,y,ax-sign*k,y,C.orange,4);d.arrow(bx,y,bx+sign*k,y,C.blue,4);
 d.circle(ax,y,3,C.ink);if(bx!==ax)d.circle(bx,y,3,C.ink);
 d.text(210,133,'B が A に及ぼす力',C.orange,17,'center');d.text(390,133,'A が B に及ぼす力',C.blue,17,'center');
 d.text(300,338,'別々の物体に働く、同一直線上の力',C.muted,17,'center');},
 p=>[m('A が受ける力',p.F,'N'),m('B が受ける力',p.F,'N'),m('2力の大きさの差',0,'N')],
 ['この図の作用・反作用は同一直線上にあり、大きさが等しく、向きが反対。','2力は別々の物体に作用するので、同じ物体の力のつり合いとは異なる。'],[L('B→A',C.orange),L('A→B',C.blue)]),
sim(16,'重力とばねの力','質量・ばね定数・重力加速度から、つり合いでのばねの伸びを調べよう。',['W = mg','F = kx'],
 [mass(),s('k','ばね定数 k',50,300,10,100,'N/m'),gravity],
 (d,p)=>{const x=spring(p.m,p.k,p.g),rest=93,yy=rest+Math.min(175,x*90);d.ground(130,31,340);d.line(300,31,300,45,C.slate,2);
 d.spring(300,45,300,yy,9,13);d.box(252,yy,96,55,'','#dceaf4');d.text(322,yy+27,'m',C.ink,19,'center');d.line(90,rest,460,rest,C.grid,1.4,[5,5]);d.text(82,rest,'自然長',C.muted,16,'right');
 d.line(420,rest,420,yy,C.muted,1.8);d.text(430,(yy+rest)/2,fmt(x,3)+' m',C.ink,17);
 const y=yy+27,k=30+Math.min(43,p.m*p.g*.4);d.arrow(300,y,300,y+k,C.orange,3);d.arrow(300,y,300,y-k,C.green,3);d.circle(300,y,3,C.ink);
 d.text(120,385,'静止時：重力と弾性力の大きさは同じ',C.ink,17);},
 p=>[m('重力',p.m*p.g,'N'),m('ばねの伸び',spring(p.m,p.k,p.g),'m',3),m('弾性力',p.m*p.g,'N')],
 ['ばね定数が大きいほど、同じ物体でも伸びは小さくなる。','重力加速度を月面に近い1.6 m/s²にしてみよう。'],[L('重力',C.orange),L('弾性力',C.green)]),
sim(17,'2つの摩擦力','静止摩擦力は引く力とともに増加し、限界を超えると動摩擦力になる。',['f₀ = μN','f′ = μ′N'],
 [mass(),s('F','右向きの力 F',0,100,1,5,'N'),s('mu','静止摩擦係数 μ',.1,.8,.05,.5),s('ratio','動摩擦係数 / 静止摩擦係数',.2,.95,.05,.6),o('mode','物体の状態',[['rest','静止から引く'],['slide','すでに右へ滑っている']])],
 (d,p)=>{let z=friction(p.m,G,p.F,p.mu,p.mu*p.ratio,p.mode==='slide'),k=120/Math.max(1,p.F,z.limit);d.ground(40,184,520);d.box(230,110,140,74,'物体');d.arrow(300,132,300+p.F*k,132,C.blue,4);d.arrow(300,159,300-z.resist*k,159,C.orange,4);d.text(300,72,z.sliding?'動摩擦力':'静止摩擦力',z.sliding?C.orange:C.green,24,'center');
 const max=Math.max(10,z.limit*1.5,p.F*1.12),g=d.graph({xmax:max,ymin:0,ymax:Math.max(10,z.limit*1.25),left:69,right:563,top:235,bottom:337,xlabel:'引く力 [N]',ylabel:'摩擦力 [N]',xticks:3,yticks:2});
 g.poly([[0,0],[z.limit,z.limit]],C.blue,3);g.poly([[z.limit,z.resist===z.limit?z.limit*p.ratio:z.limit*p.ratio],[max,z.limit*p.ratio]],C.orange,3);d.line(g.X(z.limit),g.Y(z.limit),g.X(z.limit),g.Y(z.limit*p.ratio),C.muted,1.6,[4,4]);d.circle(g.X(p.F),g.Y(z.resist),5,C.green);},
 p=>{let z=friction(p.m,G,p.F,p.mu,p.mu*p.ratio,p.mode==='slide');return[m('最大静止摩擦力',z.limit,'N'),m('現在の摩擦力',z.resist,'N'),m('合力',z.net,'N'),m('動摩擦係数',p.mu*p.ratio,'',3)]},
 ['引く力を0から徐々に増やして、摩擦力がどう変わるか見よう。','静止摩擦係数と動摩擦係数の違いを確認しよう。'],[L('引く力／静止摩擦',C.blue),L('動摩擦',C.orange),L('現在の値',C.green)]),
sim(18,'圧力・水圧・浮力','水深と水圧の関係、上下面の力の差、物体が浮く条件を確かめよう。',['P = F/S','P = ρgh','Fᵦ = ρVg'],
 [s('h','上面の深さ h₁',-.5,3,.1,.5,'m'),s('w','物体の高さ',.2,1.5,.1,.6,'m'),s('area','上下面の面積 S',.01,.2,.01,.1,'m²'),s('rho','液体の密度 ρ',800,1300,50,1000,'kg/m³')],
 (d,p)=>{let z=buoyancy(p.rho,G,p.h,p.w,p.area),scale=60,surf=64,top=surf+p.h*scale,bot=top+p.w*scale,w=60+Math.sqrt(p.area)*240,x=300-w/2;d.rect(38,surf,524,310,C.water,null);d.line(38,surf,562,surf,C.blue,2);d.text(45,surf-13,'液面 h = 0',C.blue,16);d.box(x,top,w,p.w*scale,'','#e9d8ba');let k=75/Math.max(1,z.F1,z.F2);if(z.F1)d.arrow(280,top,280,top+z.F1*k,C.orange,3);if(z.F2)d.arrow(320,bot,320,bot-z.F2*k,C.green,3);
 d.text(50,top+7,'h₁ = '+fmt(p.h)+' m',C.ink,17);d.text(50,bot+14,'h₂ = '+fmt(p.h+p.w)+' m',C.ink,17);d.line(142,top,x,top,C.muted,1,[4,4]);d.line(142,bot,x,bot,C.muted,1,[4,4]);
 d.text(553,top-11,'上面 '+fmt(z.F1,1)+' N',C.orange,16,'right');d.text(553,bot+14,'下面 '+fmt(z.F2,1)+' N',C.green,16,'right');},
 p=>{const z=buoyancy(p.rho,G,p.h,p.w,p.area);return[m('上面の水圧',z.P1,'Pa'),m('下面の水圧',z.P2,'Pa'),m('上向きの浮力',z.B,'N'),m('水中の体積',z.V,'m³',3)]},
 ['物体全体を水中に入れたまま深さを変えると、両面の水圧は大きくなる。','一方で水中の体積が一定なら、上向きと下向きの力の差（浮力）は一定。大気圧を差し引いた値を表示している。'],[L('上面の水による力',C.orange),L('下面の水による力',C.green)]),
sim(19,'運動方程式①','面や摩擦係数、加える力を変えて、再生しながら物体の運動を観察しよう。',['ma = F₁ − F₂ + fₓ','f₀ = μN','f′ = μ′N'],
 [mass(),s('F','右向きの力 F₁',0,30,1,12,'N'),s('R','左向きの力 F₂',0,30,1,4,'N'),...surfaceControls(),motionControl(true),initialSpeed(),elapsed()],
 (d,p)=>{const sample=t=>horizontalAt(p.m,p.F-p.R,p,t),z=sample(p.t??0),track=trackView(sample,135,465),x=track.X(z.x),k=Math.min(5,100/Math.max(1,p.F,p.R,Math.abs(z.resistance)));
 floor(d,z.rough,35,260,530);d.box(x-45,185,90,75,'');d.text(x,199,'m',C.ink,19,'center');
 d.arrow(x,222.5,x+p.F*k,222.5,C.blue,4);d.arrow(x,222.5,x-p.R*k,222.5,C.orange,4);d.circle(x,222.5,3,C.ink);
 if(Math.abs(z.resistance)>1e-9){d.arrow(x,260,x+z.resistance*k,260,C.purple,4);d.circle(x,260,3,C.purple);}
 d.text(300,26,z.state,z.direction===0?C.ink:C.green,22,'center');
 d.text(300,61,'a = '+fmt(clean(z.a))+' m/s²　　v = '+fmt(clean(z.velocity))+' m/s',C.green,20,'center');
 if(Math.abs(z.a)>1e-9)d.arrow(x,116,x+clamp(z.a*15,-100,100),116,C.green,4);
 d.text(300,151,z.rough?z.type+' '+fmt(Math.abs(z.resistance))+' N':'滑らかな面（摩擦なし）',z.rough?C.purple:C.muted,19,'center');
 drawTrack(d,track,z,260);},
 p=>{const z=horizontalAt(p.m,p.F-p.R,p);return[m('加速度（右向き正）',clean(z.a),'m/s²'),m('合力（右向き正）',clean(z.net),'N'),m('速度（右向き正）',clean(z.velocity),'m/s'),m('変位（右向き正）',clean(z.x),'m'),m('状態',z.state),m('摩擦の種類',z.type),m('摩擦力（右向き正）',clean(z.resistance),'N'),m('最大静止摩擦力',z.limit,'N'),m('垂直抗力',z.N,'N'),m('質量',p.m,'kg')]},
 ['滑らかな面では摩擦力は0。粗い面では垂直抗力 N＝mg と摩擦係数から摩擦力を求める。','静止から力を加える場合、外力の差の大きさが最大静止摩擦力 μN 以下なら静止し、それを超えると動き出す。','滑っている場合、動摩擦力 μ′N は速度と反対向きに働く。停止したら静止摩擦の条件を再判定する。fₓ は右向きを正とした摩擦力。','動摩擦係数は静止摩擦係数以下に設定する。粗い面の設定値は滑らかな面に切り替えても保持する。','3秒間の運動を観察する。位置の目盛りは設定した条件に合わせて決め、再生中は固定する。物体の描画サイズは模式的。'],[L('右向きの力',C.blue),L('左向きの力',C.orange),L('摩擦力',C.purple),L('加速度',C.green)],translationAnimation),
sim(20,'運動方程式②：2物体','2物体を押す力・摩擦力・接触力を変え、共通の運動を観察しよう。',['Ma = F − f − f_A','ma = f − f_B','(M + m)a = F − f_A − f_B'],
 [s('m1','物体 A の質量 M',1,10,.5,3,'kg'),s('m2','物体 B の質量 m',1,10,.5,2,'kg'),s('F','外力 F',0,50,1,20,'N'),...surfaceControls(),motionControl(),initialSpeed(),elapsed()],
 (d,p)=>{const sample=t=>coupledAt(p.m1,p.m2,p.F,p,t),z=sample(p.t??0),track=trackView(sample,190,410),x=track.X(z.x),k=Math.min(4,95/Math.max(1,p.F+z.f,Math.abs(z.frictionA),Math.abs(z.frictionB))),y=223;
 floor(d,z.rough,30,273,540);d.box(x-120,173,120,100,'');d.box(x,173,120,100,'','#f8e6d3');d.text(x-60,195,'A',C.ink,19,'center');d.text(x+60,195,'B',C.ink,19,'center');
 d.arrow(x-120,y,x-120+p.F*k,y,C.blue,4);d.text(x-120,248,'F',C.blue,20,'center');
 d.arrow(x,y,x-z.f*k,y,C.orange,3);d.arrow(x,y,x+z.f*k,y,C.orange,3);d.circle(x-120,y,3,C.ink);d.circle(x,y,3,C.ink);
 if(Math.abs(z.frictionA)>1e-9)d.arrow(x-60,273,x-60+z.frictionA*k,273,C.purple,4);
 if(Math.abs(z.frictionB)>1e-9)d.arrow(x+60,273,x+60+z.frictionB*k,273,C.purple,4);
 d.text(300,26,z.state,z.direction===0?C.ink:C.green,22,'center');
 d.text(300,61,'共通 a = '+fmt(clean(z.a))+' m/s²　 v = '+fmt(clean(z.velocity))+' m/s',C.green,20,'center');
 if(Math.abs(z.a)>1e-9)for(const ax of [x-60,x+60])d.arrow(ax,116,ax+clamp(z.a*20,-100,100),116,C.green,4);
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
  const q=track.X(z.x),start=track.X(0),sx=cx+ux*q,sy=cy+uy*q,bx=sx+nx*28,by=sy+ny*28,k=64/Math.max(1,z.weight,Math.abs(p.F));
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

const pressureLesson=lessons.find(l=>l.id===18);
pressureLesson.simulationLabel='① 水圧と浮力';
pressureLesson.variants=[floatingSimulation];
export default lessons;

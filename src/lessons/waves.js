import {fmt,pulse,sine,reflectedPulse,clamp} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim,group} from './common.js';
const A=(v=2)=>s('A','振幅 A',.5,4,.1,v,'cm');
const lam=(v=4)=>s('lambda','波長 λ',2,8,.5,v,'cm');
const T=(v=2)=>s('T','周期 T',.5,4,.1,v,'s');
const time=(max=8,v=0)=>s('t','経過時間 t',0,max,.05,v,'s');
const animation={key:'t',rate:1,loop:true};
const waveLeg=[L('波形',C.blue),L('観測点',C.orange)];
export default group('波',[
sim(33,'波の伝わり方①','媒質の一部に注目し、波形が伝わっても媒質自体が進むわけではないことを確かめよう。',['波源の振動が周囲に伝わる'],
 [o('kind','波の種類',[['pulse','パルス波'],['continuous','連続波']]),A(),s('v','波の速さ',.5,3,.1,1.5,'cm/s'),time(8,2),s('x','観測する媒質の位置',1,12,.5,5,'cm')],
 (d,p)=>{let f=x=>p.kind==='pulse'?pulse(x,1+p.v*p.t,4,p.A):(x<=p.v*p.t?p.A*Math.sin(2*Math.PI*(p.t-x/p.v)/2):0);let g=d.graph({xmax:14,ymin:-4,ymax:4,xlabel:'位置 x [cm]',ylabel:'変位 [cm]',xticks:7,yticks:4});g.series(f);for(let x=0;x<=14;x+=.5)d.circle(g.X(x),g.Y(f(x)),2.6,C.blue);d.line(g.X(p.x),g.top,g.X(p.x),g.bottom,C.orange,1.5,[5,4]);d.circle(g.X(p.x),g.Y(f(p.x)),7,C.orange);},
 p=>{let y=p.kind==='pulse'?pulse(p.x,1+p.v*p.t,4,p.A):(p.x<=p.v*p.t?p.A*Math.sin(2*Math.PI*(p.t-p.x/p.v)/2):0);return[m('観測点の位置',p.x,'cm'),m('観測点の変位',y,'cm'),m('波が進んだ距離',p.v*p.t,'cm')]},
 ['再生して橙色の点を観察しよう。点は同じ位置で上下に動き、波形は右に進む。','パルス波と連続波の違いを確かめよう。'],waveLeg,animation),
sim(34,'波の伝わり方②：波のグラフ','同じ波を、ある瞬間の空間グラフと、ある場所の振動グラフで見る。',['y-x：位置と変位','y-t：時間と変位'],
 [A(),lam(),T(),time(8,1),s('x','観測点 x',0,12,.25,3,'cm')],
 (d,p)=>{let f=(x,t)=>sine(x,t,p.A,p.lambda,p.T);let g=d.graph({xmax:12,ymin:-4,ymax:4,xlabel:'位置 x [cm]',ylabel:'y-x [cm]',top:26,bottom:146,xticks:6,yticks:2});g.series(x=>f(x,p.t));d.line(g.X(p.x),g.top,g.X(p.x),g.bottom,C.orange,1.5,[4,3]);d.circle(g.X(p.x),g.Y(f(p.x,p.t)),5,C.orange);
 let h=d.graph({xmax:8,ymin:-4,ymax:4,xlabel:'時間 t [s]',ylabel:'y-t [cm]',top:225,bottom:342,xticks:4,yticks:2});h.series(t=>f(p.x,t),C.green);d.line(h.X(p.t),h.top,h.X(p.t),h.bottom,C.orange,1.5,[4,3]);d.circle(h.X(p.t),h.Y(f(p.x,p.t)),5,C.orange);},
 p=>[m('振幅',p.A,'cm'),m('波長',p.lambda,'cm'),m('周期',p.T,'s'),m('観測点の変位',sine(p.x,p.t,p.A,p.lambda,p.T),'cm')],
 ['上のグラフは時間を固定した波の形、下のグラフは位置を固定した振動の時間変化。','橙色の点の変位は2つのグラフで一致する。'],[L('y-x グラフ',C.blue),L('y-t グラフ',C.green),L('観測点',C.orange)],animation),
sim(35,'波の伝わり方③：波の速さ','周期・波長・振動数と波の速さの関係を調べよう。',['f = 1/T','v = λ/T = fλ'],
 [A(),lam(),T(),time(8,0)],
 (d,p)=>{const g=d.graph({xmax:16,ymin:-4,ymax:4,xlabel:'位置 x [cm]',ylabel:'変位 [cm]',xticks:8,yticks:4});g.series(x=>sine(x,p.t,p.A,p.lambda,p.T));g.series(x=>sine(x,0,p.A,p.lambda,p.T),C.slate,[5,5]);let peak=(.25*p.lambda+p.t*p.lambda/p.T)%p.lambda,pp=peak+p.lambda;if(pp<=16){let y=g.top+19;d.arrow(g.X(peak),y,g.X(pp),y,C.green,2);d.text((g.X(peak)+g.X(pp))/2,y-13,'λ',C.green,17,'center');}},
 p=>[m('周期',p.T,'s'),m('振動数',1/p.T,'Hz'),m('波の速さ',p.lambda/p.T,'cm/s'),m('移動距離',p.t*p.lambda/p.T,'cm')],
 ['周期を短くすると、1秒間の振動回数は増える。','周期と同じ時間が経過すると波形は1波長分進む。'],[L('現在の波形',C.blue),L('初期の波形',C.slate),L('波長',C.green)],animation),
sim(36,'横波と縦波','媒質の振動方向と波の進行方向を比較し、縦波の疎密と変位グラフを対応させよう。',['横波：振動 ⟂ 進行','縦波：振動 ∥ 進行'],
 [o('kind','波の種類',[['long','縦波'],['trans','横波']]),s('A','振幅',.1,.6,.05,.3,'cm'),s('lambda','波長',4,10,.5,6,'cm'),T(),time(8,0)],
 (d,p)=>{const f=x=>sine(x,p.t,p.A,p.lambda,p.T),X=x=>58+x/12*492,base=105;
 d.arrow(430,25,550,25,C.green,3);d.text(418,25,'波の進行',C.green,16,'right');d.line(58,base,550,base,C.grid,1.5);
 for(let i=0;i<=48;i++){const x=i*.25,y=f(x);d.circle(X(x),base,2.2,C.grid);if(p.kind==='long')d.circle(X(x+y),base,3.7,i===16?C.orange:C.blue);else d.circle(X(x),base-60*y,3.7,i===16?C.orange:C.blue);}
 d.text(58,158,p.kind==='long'?'左右に振動 → 疎密が移動':'上下に振動 → 波形が移動',C.ink,17);
 const g=d.graph({xmax:12,ymin:-.6,ymax:.6,xlabel:'つり合いの位置 [cm]',ylabel:'変位 [cm]',top:226,bottom:340,xticks:6,yticks:2});g.series(f,C.blue);d.circle(g.X(4),g.Y(f(4)),6,C.orange);},
 p=>[m('振幅',p.A,'cm'),m('波長',p.lambda,'cm'),m('波の速さ',p.lambda/p.T,'cm/s'),m('観測点（x=4）の変位',sine(4,p.t,p.A,p.lambda,p.T),'cm')],
 ['縦波では橙の粒子が左右に動き、密な場所・疎な場所の位置が移っていく。','縦波の下のグラフは右向き変位を正、左向き変位を負に表したもの。横波に切り替えて比べよう。'],waveLeg,animation),
sim(37,'波の重ね合わせ','2つのパルス波を左右から近づけ、重なる部分の変位を足す様子を確認しよう。',['y = y₁ + y₂'],
 [s('A1','右向き波の振幅（符号付き）',-4,4,.25,3,'cm'),s('A2','左向き波の振幅（符号付き）',-4,4,.25,-2,'cm'),s('v','波の速さ',.5,3,.1,2,'cm/s'),time(5,2),s('x','観測位置',0,14,.5,7,'cm')],
 (d,p)=>{let a=x=>pulse(x,2+p.v*p.t,4,p.A1),b=x=>pulse(x,12-p.v*p.t,4,p.A2);let g=d.graph({xmax:14,ymin:-8,ymax:8,xlabel:'位置 x [cm]',ylabel:'変位 [cm]',xticks:7,yticks:4});g.series(a,C.blue);g.series(b,C.orange,[6,4]);g.series(x=>a(x)+b(x),C.green,[],0,14,420,3.8);d.line(g.X(p.x),g.top,g.X(p.x),g.bottom,C.slate,1,[4,4]);d.circle(g.X(p.x),g.Y(a(p.x)+b(p.x)),6,C.green);},
 p=>{let a=pulse(p.x,2+p.v*p.t,4,p.A1),b=pulse(p.x,12-p.v*p.t,4,p.A2);return[m('観測点の変位 y₁',a,'cm'),m('観測点の変位 y₂',b,'cm'),m('合成波の変位',a+b,'cm')]},
 ['片方の振幅を負にし、打ち消し合う部分を観察しよう。','重なった後も、各波は元の形を保って進む。'],[L('右向き波',C.blue),L('左向き波',C.orange),L('合成波',C.green)],animation),
sim(38,'定在波','左右に進む同じ振幅・波長の波を重ね、節・腹の位置と変位を確認しよう。',['節-節の間隔 = λ/2','腹の振幅 = 2A'],
 [A(1.5),lam(),T(),time(8,0)],
 (d,p)=>{let a=x=>sine(x,p.t,p.A,p.lambda,p.T),b=x=>sine(x,p.t,p.A,p.lambda,p.T,-1);let g=d.graph({xmax:12,ymin:-8,ymax:8,xlabel:'位置 x [cm]',ylabel:'変位 [cm]',yticks:4,xticks:6});g.series(x=>2*p.A*Math.abs(Math.sin(2*Math.PI*x/p.lambda)),C.slate,[3,5],0,12,320,1.4);g.series(x=>-2*p.A*Math.abs(Math.sin(2*Math.PI*x/p.lambda)),C.slate,[3,5],0,12,320,1.4);g.series(a,C.blue);g.series(b,C.orange,[6,4]);g.series(x=>a(x)+b(x),C.green,[],0,12,320,4);for(let x=0;x<=12+.0001;x+=p.lambda/2){d.circle(g.X(x),g.Y(0),4,C.red);}for(let x=p.lambda/4;x<=12;x+=p.lambda/2){d.circle(g.X(x),g.Y(a(x)+b(x)),5,C.purple);}},
 p=>[m('節・節（腹・腹）の間隔',p.lambda/2,'cm'),m('節と隣の腹の間隔',p.lambda/4,'cm'),m('腹の振幅',2*p.A,'cm')],
 ['時間を変えても、赤い点（節）は振動しない。','紫の点（腹）の最大変位を確認しよう。灰色の破線は振幅の範囲。'],[L('右向き波',C.blue),L('左向き波',C.orange),L('合成波',C.green),L('節',C.red),L('腹',C.purple)],animation),
sim(39,'自由端反射','自由端で波が折り返し、入射波と反射波を合成する過程を確認しよう。',['y = y₁ + y₂','自由端：y₂ = y₁'],
 [time(5,.65),s('speed','波の速さ',.5,4,.1,2,'cm/s'),s('A','振幅（山：正、谷：負）',-4,4,.25,3,'cm'),s('width','パルス波の幅',2,4,.25,4,'cm'),s('x','観測点 x',0,10,.25,10,'cm')],
 (d,p)=>{let r=x=>reflectedPulse(x,p.t,p);const g=d.graph({xmin:0,xmax:14,ymin:-8,ymax:8,xlabel:'位置 x [cm]',ylabel:'変位 [cm]',xticks:7,yticks:8});d.rect(g.X(10),g.top,g.right-g.X(10),g.bottom-g.top,'#eff3f6',null);d.line(g.X(10),g.top,g.X(10),g.bottom,C.ink,3);d.text(g.X(10),g.top-16,'自由端',C.ink,17,'center');g.series(x=>r(x).inc,C.blue,[],0,10,400);g.series(x=>r(x).inc,C.blue,[6,4],10,14,240);g.series(x=>r(x).ref,C.orange,[6,4],0,10,400);g.series(x=>r(x).sum,C.green,[],0,10,400,4);d.circle(g.X(p.x),g.Y(r(p.x).sum),5,C.green);d.text(g.X(12),g.top+18,'仮想領域',C.muted,15,'center');},
 p=>{let r=reflectedPulse(p.x,p.t,p);return[m('移動距離',p.speed*p.t,'cm'),m('入射波の変位',r.inc,'cm'),m('反射波の変位',r.ref,'cm'),m('合成波の変位',r.sum,'cm')]},
 ['初期設定では自由端 x=10 cm、入射波は x=6,8,10 cm の三角形。時間を0.50秒にして各波を比較しよう。','振幅を負の値に変えると、谷のまま反射する。端の外側の入射波は作図用の仮想領域で、実際の媒質は存在しない。'],[L('入射波',C.blue),L('反射波',C.orange),L('合成波',C.green)],animation)
]);

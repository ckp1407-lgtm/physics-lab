import {G,rad,clamp,energyK,energyU,springU,fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {pulleySimulations} from './pulleys.js?v=0.9.0';
import {slider as s,select as o,metric as m,sim,group} from './common.js';
const mslide=(v=2)=>s('m','質量 m',.5,10,.5,v,'kg');
const waveHeight=p=>p.H;
const grav=(m,h)=>m*G*h;
const pend=p=>{const a=rad(p.theta)*Math.cos(2*Math.PI*p.phase),h=p.len*(1-Math.cos(a)),H=p.len*(1-Math.cos(rad(p.theta))),E=grav(p.m,H),U=grav(p.m,h),K=Math.max(0,E-U);return {a,h,H,E,U,K,v:Math.sqrt(2*K/p.m)};};
const track=p=>{const h=p.H*(2*p.pos-1)**2,K=grav(p.m,p.H-h),E=grav(p.m,p.H);return {h,K,E,U:grav(p.m,h),v:Math.sqrt(2*K/p.m)}};
const lessons=group('仕事とエネルギー',[
sim(22,'仕事と仕事率','力、移動距離、時間を変えて仕事と仕事率を比較する。',['W = Fx','P = W/t'],
 [s('F','物体に加える力 F',0,50,1,20,'N'),s('x','移動距離 x',0,10,.1,4,'m'),s('t','所要時間 t',.5,20,.5,5,'s'),o('mode','力と移動方向',[['same','同じ向き'],['perp','垂直な向き']])],
 (d,p)=>{const start=90,end=start+p.x*40;d.ground();d.rect(start,208,70,82,'#fff',C.slate,1);d.box(end,208,70,82,'物体');d.arrow(start+35,318,end+35,318,C.green,2.5);d.text((start+end)/2+35,345,fmt(p.x)+' m',C.green,18,'center');if(p.mode==='same')d.arrow(end+35,246,end+35+p.F*1.2,246,C.blue,4);else d.arrow(end+35,246,end+35,246-p.F*2,C.blue,4);d.text(300,98,'F = '+fmt(p.F)+' N',C.blue,24,'center');d.text(300,134,p.mode==='same'?'力と移動が同じ向き':'力に沿った移動距離は 0',C.ink,17,'center');},
 p=>{const W=p.mode==='same'?p.F*p.x:0;return[m('仕事',W,'J'),m('仕事率',W/p.t,'W')]},
 ['同じ仕事を短い時間で行うと、仕事率が大きくなる。','力と移動方向が垂直な場合、その力のする仕事は0。'],[L('力',C.blue),L('移動距離',C.green)]),
sim(23,'仕事の原理','斜面・定滑車・動滑車を使ったときの力、移動距離、仕事を比較しよう。',['F = mg sinθ','s = h/sinθ','W = mgh'],
 [mslide(),s('h','持ち上げる高さ h',.5,4,.1,2,'m'),s('theta','斜面の角度 θ',15,75,5,30,'°')],
 (d,p)=>{const t=rad(p.theta),len=p.h/Math.sin(t),scale=Math.min(280/len,220/p.h),h=p.h*scale,base=len*Math.cos(t)*scale,x=63,y=295;
 d.ground(32,y,536);d.path([[x,y],[x+base,y-h],[x+base,y]],C.slate,2.5);const a=x+base*.65,b=y-h*.65;d.ctx.save();d.ctx.translate(a,b);d.ctx.rotate(-t);d.box(-31,-51,62,51,'m');d.ctx.restore();d.arrow(a,b-35,a+Math.cos(t)*75,b-35-Math.sin(t)*75,C.blue,3);d.line(x+base+15,y,x+base+15,y-h,C.green,2);d.text(x+base+24,y-h/2,'h',C.green,18);d.text(300,30,'斜面の長さ '+fmt(len)+' m',C.ink,20,'center');d.text(300,355,'摩擦のない斜面と直接持ち上げる仕事を比較',C.muted,17,'center');},
 p=>[m('必要な力',p.m*G*Math.sin(rad(p.theta)),'N'),m('移動距離',p.h/Math.sin(rad(p.theta)),'m'),m('斜面での仕事',grav(p.m,p.h),'J'),m('直接持ち上げる仕事',grav(p.m,p.h),'J')],
 ['斜面の角度を小さくすると、必要な力と移動距離はどうなる？','同じ高さまで運ぶなら、摩擦を無視した仕事量は変わらない。'],[L('引く力',C.blue),L('高さ',C.green)]),
sim(24,'運動エネルギー','物体にされた仕事が運動エネルギーの変化になることを確認する。',['K = ½mv²','K − K₀ = W'],
 [mslide(),s('v0','初めの速さ v₀',0,8,.5,2,'m/s'),s('F','進行方向の合力 F',0,30,1,10,'N'),s('x','移動距離 x',0,10,.5,3,'m')],
 (d,p)=>{let K0=energyK(p.m,p.v0),W=p.F*p.x,K=K0+W;d.bars([{label:'はじめ K₀',value:K0,color:C.blue},{label:'された仕事 W',value:W,color:C.orange},{label:'移動後 K',value:K,color:C.green}],70);d.text(300,302,'K = K₀ + W',C.green,25,'center');},
 p=>{const K0=energyK(p.m,p.v0),W=p.F*p.x;return[m('初めの運動エネルギー',K0,'J'),m('された仕事',W,'J'),m('最後の運動エネルギー',K0+W,'J'),m('最後の速さ',Math.sqrt(2*(K0+W)/p.m),'m/s')]},
 ['初速や加える力を変えて、運動後のエネルギーを確認しよう。','速さが2倍になると、運動エネルギーは4倍になる。'],[L('初めのエネルギー',C.blue),L('仕事',C.orange),L('最後のエネルギー',C.green)]),
sim(25,'重力による位置エネルギー','高さの基準を変えて、位置エネルギーの値と差を比較しよう。',['U = mgh','ΔU = mgΔh'],
 [mslide(),s('h','物体Aの地面からの高さ',0,10,.5,6,'m'),s('h2','物体Bの地面からの高さ',0,10,.5,3,'m'),s('ref','基準面の高さ',0,10,.5,0,'m')],
 (d,p)=>{const Y=h=>330-h*27;d.ground(45,330,510);d.line(40,Y(p.ref),560,Y(p.ref),C.orange,2,[7,5]);d.text(560,Y(p.ref)-15,'基準面 U=0',C.orange,16,'right');d.box(168,Y(p.h)-38,66,38,'A');d.box(365,Y(p.h2)-38,66,38,'B','#d9f1e8');d.line(130,Y(p.ref),130,Y(p.h),C.blue,2);d.line(463,Y(p.ref),463,Y(p.h2),C.green,2);d.text(122,(Y(p.ref)+Y(p.h))/2,fmt(p.h-p.ref)+' m',C.blue,15,'right');d.text(470,(Y(p.ref)+Y(p.h2))/2,fmt(p.h2-p.ref)+' m',C.green,15);},
 p=>[m('A の位置エネルギー',grav(p.m,p.h-p.ref),'J'),m('B の位置エネルギー',grav(p.m,p.h2-p.ref),'J'),m('A−B の差',grav(p.m,p.h-p.h2),'J')],
 ['基準面を物体より高く設定して、位置エネルギーが負になることを確かめよう。','基準面の高さを変えても、AとBの位置エネルギーの差は変わらない。'],[L('A',C.blue),L('B',C.green),L('基準面',C.orange)]),
sim(26,'弾性力による位置エネルギー','ばねの伸びと力のグラフの面積から、エネルギーを求めよう。',['F = kx','U = ½kx²'],
 [s('k','ばね定数 k',20,200,10,100,'N/m'),s('x','変形量 x',0,.4,.01,.2,'m'),o('mode','変形の種類',[['stretch','伸ばす'],['compress','縮める']])],
 (d,p)=>{d.line(65,30,65,100,C.slate,3);let end=270+(p.mode==='stretch'?1:-1)*p.x*360;d.spring(65,65,end,65,12,13);d.box(end,40,68,50,'m');d.line(270,25,270,105,C.grid,1.4,[5,5]);d.text(270,119,'自然長',C.muted,15,'center');let g=d.graph({xmax:.4,ymin:0,ymax:p.k*.4,xlabel:'変形量 |x| [m]',ylabel:'力 [N]',top:160,bottom:330,xticks:4,yticks:3});let ctx=d.ctx;ctx.save();ctx.beginPath();ctx.moveTo(g.X(0),g.Y(0));ctx.lineTo(g.X(p.x),g.Y(p.k*p.x));ctx.lineTo(g.X(p.x),g.Y(0));ctx.closePath();ctx.fillStyle='#cfe9e3';ctx.fill();ctx.restore();g.series(x=>p.k*x,C.blue);d.circle(g.X(p.x),g.Y(p.k*p.x),5,C.green);},
 p=>[m('弾性力の大きさ',p.k*p.x,'N'),m('弾性エネルギー',springU(p.k,p.x),'J')],
 ['変形量を2倍にすると、グラフの三角形の面積は4倍になる。','同じ大きさだけ伸ばす場合と縮める場合で、蓄えられるエネルギーは等しい。'],[L('弾性力',C.blue),L('仕事・エネルギー（面積）',C.green)]),
sim(27,'力学的エネルギー保存①','振り子の位置によって、位置エネルギーと運動エネルギーが入れ替わる。',['E = K + U','½mv² + mgh = 一定'],
 [mslide(1),s('len','糸の長さ',.5,3,.1,1.5,'m'),s('theta','最大角度',10,75,5,50,'°'),s('phase','往復の進行度',0,1,.005,.25,'')],
 (d,p)=>{const z=pend(p),r=150+Math.min(75,p.len*20),cx=300,cy=30,bx=cx+r*Math.sin(z.a),by=cy+r*Math.cos(z.a),a=rad(p.theta);d.line(200,cy,400,cy,C.slate,3);d.path(Array.from({length:61},(_,j)=>{let v=-a+2*a*j/60;return[cx+r*Math.sin(v),cy+r*Math.cos(v)]}),C.grid,2,[5,4]);d.line(cx,cy,bx,by,C.slate,2.6);d.circle(bx,by,22,C.blue);d.circle(cx,cy,5,C.slate);d.line(85,cy+r,515,cy+r,C.grid,1.2,[4,4]);d.text(520,cy+r,'h=0',C.muted,15);
 const sum=z.E||1;d.rect(50,311,500,25,C.light,null);d.rect(50,311,500*z.K/sum,25,C.blue,null);d.rect(50+500*z.K/sum,311,500*z.U/sum,25,C.green,null);d.text(300,365,'力学的エネルギー '+fmt(z.E)+' J（一定）',C.ink,18,'center');},
 p=>{let z=pend(p);return[m('速さ',z.v,'m/s'),m('運動エネルギー',z.K,'J'),m('位置エネルギー',z.U,'J'),m('力学的エネルギー',z.E,'J')]},
 ['最下点では速さが最大になり、最高点では0になる。','進行度を変えても、2種類のエネルギーの和は一定。往復の進行度は位置を比較するためのもので、実際の経過時間ではない。'],[L('運動エネルギー',C.blue),L('位置エネルギー',C.green)],{key:'phase',rate:.2,loop:true}),
sim(28,'力学的エネルギー保存②','なめらかな斜面と、摩擦がある水平面で力学的エネルギーを比較する。',['E = K + U','ΔE = W(摩擦)'],
 [o('mode','運動',[['track','なめらかな谷形の軌道'],['rough','粗い水平面']]),mslide(),s('H','出発点の高さ（軌道）',1,10,.5,5,'m'),s('pos','移動の進行度（軌道）',0,1,.005,.35),s('v','初速（水平面）',2,10,.5,6,'m/s'),s('mu','動摩擦係数（水平面）',.1,.6,.05,.3),s('distance','移動距離（水平面）',0,15,.1,2,'m')],
 (d,p)=>{if(p.mode==='track'){const z=track(p),X=q=>55+490*q,Y=q=>260-184*(2*q-1)**2;d.path(Array.from({length:101},(_,i)=>[X(i/100),Y(i/100)]),C.slate,3);d.circle(X(p.pos),Y(p.pos)-13,14,C.blue);d.line(40,260,560,260,C.grid,1);d.text(55,45,'出発高さ '+fmt(p.H)+' m',C.ink,17);d.text(300,295,'速さ '+fmt(z.v)+' m/s',C.blue,18,'center');d.rect(50,326,500*z.K/z.E,24,C.blue,null);d.rect(50+500*z.K/z.E,326,500*z.U/z.E,24,C.green,null);}
 else{let K0=energyK(p.m,p.v),f=p.mu*p.m*G,actual=Math.min(p.distance,K0/f),K=K0-f*actual;d.ground(35,190,530);d.box(45+clamp(actual/15,0,1)*440,122,85,68,'m');d.text(300,62,'摩擦によって力学的エネルギーが減少',C.ink,19,'center');d.bars([{label:'初めの K',value:K0,color:C.blue},{label:'現在の K',value:Math.max(K,0),color:C.green},{label:'減少分',value:f*actual,color:C.orange}],220,K0);}},
 p=>{if(p.mode==='track'){const z=track(p);return[m('高さ',z.h,'m'),m('速さ',z.v,'m/s'),m('運動エネルギー',z.K,'J'),m('力学的エネルギー',z.E,'J')]}let K0=energyK(p.m,p.v),f=p.mu*p.m*G,dist=Math.min(p.distance,K0/f),K=Math.max(0,K0-f*dist);return[m('実際の移動距離',dist,'m'),m('速さ',Math.sqrt(2*K/p.m),'m/s'),m('現在の力学的エネルギー',K,'J'),m('摩擦による減少量',f*dist,'J')]},
 ['なめらかな軌道では、同じ高さで速さが等しい。','粗い面では摩擦が負の仕事をするので、力学的エネルギーが減る。停止距離を超えたら停止する。'],[L('運動エネルギー',C.blue),L('位置・残存エネルギー',C.green),L('摩擦による減少',C.orange)])
]);

const workLesson=lessons.find(l=>l.id===23);
workLesson.simulationLabel='① 斜面';
workLesson.variants=pulleySimulations;
export default lessons;

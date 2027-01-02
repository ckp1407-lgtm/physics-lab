import {adaptiveScale,comparisonScale,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {C,L} from '../draw.js';
import {fmt} from '../physics.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {twoBodyDefaults as defaults,twoBodyState as state,twoBodyForces as forces,twoBodyExtent as extent} from '../two-body-motion.js?v=0.21.12';

const n=x=>fmt(Math.abs(x)<1e-9?0:x,3),N=x=>n(x)+' N',E=1e-9;
const time={key:'t',rate:1,loop:false,nearCanvas:true,restartOnParameterChange:true,restartAtEnd:true};
const mass=k=>[s('mA','物体 A の質量',.5,10,.5,defaults[k].mA,'kg'),s('mB','物体 B の質量',.5,10,.5,defaults[k].mB,'kg')];
const force=(id,label,v)=>s(id,label,0,60,.5,v,'N');
const frictionControls=[
 o('frictionMode','摩擦力の指定方法',[['direct','動摩擦力を直接指定'],['coefficient','動摩擦係数を指定']]),
 ...[['frA','A'],['frB','B']].map(([id,name],i)=>({...force(id,'物体 '+name+' の動摩擦力',[2,3][i]),hiddenWhen:p=>p.frictionMode!=='direct'})),
 ...[['muA','A'],['muB','B']].map(([id,name],i)=>({...s(id,'物体 '+name+' の動摩擦係数',0,1,.05,[.2,.4][i]),hiddenWhen:p=>p.frictionMode!=='coefficient'})),
 s('v0','右向きの初速度',.5,6,.1,3,'m/s')
];
function draw(d,p,mode){
 const z=state(mode,p),ex=extent(mode,p),bw=94,lo=ex.min,hi=ex.max,span=Math.max(1,hi-lo),sc=282/span;
 const origin=300-(hi+lo)*sc/2,xa=origin+z.xA*sc-bw/2,xb=origin+z.xB*sc+bw/2;
 const forceScale=bodyScale(mode,p);
 const rough=mode===3,top=208,base=273;
 d.text(300,25,z.state,C.ink,22,'center');
 d.text(300,57,'t = '+n(z.t)+' s　　接触力 f = '+N(z.f),C.ink,21,'center');
 for(const x of [xa,xb])d.line(x,79,x,top,C.grid,1.4,[4,4]);
 const arrow=(x,y,F,c)=>{if(Math.abs(F)>E){d.circle(x,y,3,c);d.arrow(x,y,x+F*forceScale,y,c,3.5);}};
 arrow(xa,91,z.FA,C.blue);arrow(xb,91,z.FB,C.blue);
 arrow(xa,130,-z.f,C.orange);arrow(xb,130,z.f,C.orange);
 if(rough){arrow(xa,169,z.rA,C.purple);arrow(xb,169,z.rB,C.purple);}
 if(rough)d.ground(22,base,556);else d.line(22,base,578,base,C.slate,2);
 d.box(xa-bw/2,top,bw,base-top,'','#d9eaf4');d.box(xb-bw/2,top,bw,base-top,'','#f8e6d3');
 d.text(xa,top+20,'A',C.ink,22,'center');d.text(xa,top+45,n(p.mA)+' kg',C.ink,18,'center');
 d.text(xb,top+20,'B',C.ink,22,'center');d.text(xb,top+45,n(p.mB)+' kg',C.ink,18,'center');
 d.line(origin,base+4,origin,base+27,C.muted,1.6,[4,4]);d.text(origin,base+40,'初期接触位置',C.muted,17,'center');
 d.text(300,base+70,'A の変位 '+n(z.xA)+' m　 B の変位 '+n(z.xB)+' m',C.ink,20,'center');
}
function rows(mode,p){
 const z=state(mode,p);
 return [['質量 [kg]',n(p.mA),n(p.mB)],['外力 [N]',n(z.FA),n(z.FB)],['接触力 [N]',n(-z.f),n(z.f)],...(mode===3?[['動摩擦力 [N]',n(z.rA),n(z.rB)]]:[]),['水平方向の合力 [N]',n(z.netA),n(z.netB)],['加速度 [m/s²]',n(z.aA),n(z.aB)],['速度 [m/s]',n(z.vA),n(z.vB)],['変位 [m]',n(z.xA),n(z.xB)]];
}
function readout(mode,p){
 const z=state(mode,p);
 return [m('接触力の大きさ',z.f,'N',3),m('状態',z.state),m('A の加速度',z.aA,'m/s²',3),m('B の加速度',z.aB,'m/s²',3),
 ...(mode===2?[m('Aを押したときの接触力',state(2,{...p,side:'A'}).f,'N',3),m('Bを押したときの接触力',state(2,{...p,side:'B'}).f,'N',3)]:[]),
 ...(mode===5||z.separates?[m('接触を仮定した力 f',z.trialContact,'N',3),m('物体間の間隔',z.gap,'m',3)]:[]),
 ...(mode===3?[m('A の動摩擦力',-z.rA,'N',3),m('B の動摩擦力',-z.rB,'N',3),m('観察終了時間',z.end,'s',4)]:[])];
}
const commonStudy=['右向きを正とする。接触力は作用・反作用の一対で、Aには左向き、Bには右向きに作用する。','接触を保つ場合は共通の加速度を持つ。接触力は押す力だけで、負になる条件では実際の接触力は0。','力の矢印は同一条件内で共通縮尺、位置の縮尺は観察中固定。物体の大きさは模式的。'];
function bodyScale(mode,p){
 const z=forces(mode,p),values=[z.FA,z.FB,z.f,z.rA,z.rB];
 return mode===2?comparisonScale(p,values,44,44/60):adaptiveScale(values,44);
}
function make(k,label,title,subtitle,formula,controls,study){
 const t={...s('t','経過時間',0,3,.01,0,'s'),maxFor:p=>forces(k,p).end};
 const q=sim(null,title,subtitle,formula,[...controls,t],(d,p)=>draw(d,p,k),p=>readout(k,p),[...study,...commonStudy],[L('外力',C.blue),L('接触力',C.orange),...(k===3?[L('動摩擦力',C.purple)]:[])],{...time,maxFor:p=>forces(k,p).end});
 q.simulationLabel=label;q.canvasHeight=365;q.vectorScales=p=>[scaleRuler(bodyScale(k,p))];if(k===2)q.scalePolicy='toggle';
 q.comparison={caption:'物体ごとの運動方程式（右向き正）',firstColumn:'物理量',columns:['物体 A','物体 B'],rows:p=>rows(k,p)};
 return q;
}
const push=make(2,'② 押す側の違い','押す側による接触力の違い','押す側だけを変え、共通の加速度と接触力を比べよう。',['|a| = F/(M+m)','Aを押す：f = m|a|','Bを押す：f = M|a|'],[...mass(2),force('F','外力の大きさ F',24),o('side','押す側',[['A','A を右向きに押す'],['B','B を左向きに押す']])],['例題3：質量3 kgと5 kg、外力24 N。加速度の大きさは同じでも、接触力は15 Nと9 Nになる。']);
const friction=make(3,'③ 2物体の摩擦','摩擦力が異なる2物体の運動','独立した動摩擦力または動摩擦係数を指定しよう。',['Ma = F − f − f_A','ma = f − f_B','f_A = μ_A Mg　f_B = μ_B mg'],[...mass(3),force('F','外力 F',20),...frictionControls],['例題4では動摩擦力を直接指定、演習07では各物体の動摩擦係数を指定する。','右向きに滑っている状態から開始。重力加速度9.8 m/s²。動摩擦のみを扱い、いずれかの物体が停止する直前まで観察する（最長3秒）。','異なる摩擦力のため接触を維持できない条件では、2物体を独立して運動させる。']);
const both=make(4,'④ 両側から押す','両側から力を加える場合','左右の外力を独立に変え、合力と接触力を確かめよう。',['Ma = F_L − f','ma = f − F_R','(M + m)a = F_L − F_R'],[...mass(4),force('FL','左から A を押す力',26),force('FR','右から B を押す力',6)],['左側からの力と右側からの力が等しいと、初め静止している2物体は静止したままでも接触力が生じる。']);
const separate=make(5,'⑤ 2物体が離れる','2つの物体が離れる場合','力を加える物体と向きを変え、接触を維持できるか確かめよう。',['仮定：a = (F_A + F_B)/(M+m)','仮定：f = F_A − Ma','f < 0 なら接触を維持できない'],[...mass(5),force('F','外力の大きさ F',15),o('body','力を加える物体',[['A','物体 A'],['B','物体 B']],'B'),o('direction','外力の向き',[['right','右向き'],['left','左向き']])],['演習08：Bを右に引くと、Aは静止したまま、Bだけが右向きに加速する。接触を仮定して求めた f が負なら、実際の接触力は0 N。']);
function preset(id,label,k,change={}){return {id,label:()=>label,pauseAnimation:true,run:p=>Object.assign(p,defaults[k],change,{t:0})};}
friction.actionButtons=[preset('example4','例題4',3),preset('exercise07','演習07',3,{mA:5,mB:5,F:49,frictionMode:'coefficient'})];
both.actionButtons=[preset('exercise05','演習05',4),preset('exercise06','演習06',4,{mA:2,mB:6,FL:16,FR:16})];
export {push,friction,both,separate};

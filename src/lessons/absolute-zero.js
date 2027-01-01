import {fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,metric as m,sim} from './common.js';
import {KELVIN_OFFSET,volumeParticleBounds,gasVolumeState,gasPressureState,createGasParticles,stepGasParticles,volumeChamber,pressureChamber,particleBounds} from '../gas-particles.js?v=0.15.0';

// The observation point follows the physical temperature slider, not fabricated readings.
export function drawVolumeGraph(d,p){
 const {V}=gasVolumeState(p.v0,p.obsTemp);
 const left=76,right=568,top=46,bottom=290;
 const X=t=>left+(t+300)/420*(right-left),Y=v=>bottom-v/3*(bottom-top);
 d.text(left,18,'気体の体積 V [L]',C.ink,22);
 for(const t of [-300,-200,-100,0,100]){
  d.line(X(t),top,X(t),bottom,C.grid,1);d.text(X(t),bottom+22,String(t),C.muted,19,'center');
 }
 for(const v of [0,1,2,3]){
  d.line(left,Y(v),right,Y(v),C.grid,1);d.text(left-10,Y(v),String(v),C.muted,20,'right');
 }
 d.line(left,top,left,bottom,C.slate,1.5);d.line(left,bottom,right,bottom,C.slate,1.5);
 d.text(right,340,'セ氏温度 t [℃]',C.ink,21,'right');
 d.line(X(-KELVIN_OFFSET),Y(0),X(-100),Y(gasVolumeState(p.v0,-100).V),C.blue,2.5,[7,5]);
 d.line(X(-100),Y(gasVolumeState(p.v0,-100).V),X(100),Y(gasVolumeState(p.v0,100).V),C.blue,3);
 d.circle(X(-KELVIN_OFFSET),Y(0),5,C.green);
 d.text(X(-KELVIN_OFFSET)+8,bottom-19,'−273.15 ℃',C.green,19);
 d.line(X(p.obsTemp),Y(V),X(p.obsTemp),bottom,C.orange,1.5,[4,4]);
 d.line(left,Y(V),X(p.obsTemp),Y(V),C.orange,1.5,[4,4]);
 d.circle(X(p.obsTemp),Y(V),6,C.orange);
}
export const absoluteZero=sim(29,'熱と温度',
 '温度による気体の体積・圧力の変化を、粒子の熱運動とグラフで調べよう。',
 ['V ∝ T（一定圧力・一定量）','V = V₀ (t + 273.15) / 273.15'],
 [s('v0','0℃での体積（設定値）',.5,2,.1,1,'L'),
 {...s('obsTemp','観察する温度',-KELVIN_OFFSET,100,1,0,'℃'),stepOrigin:0,presets:[-KELVIN_OFFSET,-100,-50,0,50,100]}],
 drawVolumeGraph,
 p=>{const z=gasVolumeState(p.v0,p.obsTemp);return [m('絶対温度 T',z.T,'K',2),m('観察中の体積（理想値）',z.V,'L',3),m('粒子数（模式）',z.n,'個'),m('絶対零度（理想気体の外挿）',-KELVIN_OFFSET,'℃')]},
 ['一定圧力で温度を上げるとピストンが上がる。粒子数は変わらず、熱運動が激しくなる。',
 '0℃での体積を変えると、同じ圧力での気体の量（粒子数）が変わる。',
 '観察温度を動かして、グラフ上の点とピストンの位置が連動することを確認しよう。理想気体の体積は絶対温度に比例する。',
 '−273.15℃（0 K）では理想モデル上の体積が0になる。破線は低温への外挿であり、実在気体はその前に液化などを起こす。粒子は模式表示で、体積がほぼ0の場合は省略する。'],
 [L('理想気体の関係・外挿',C.blue),L('観察中の状態',C.orange),L('絶対零度',C.green)]);
absoluteZero.canvasHeight=354;

// Draw only the animated chamber each frame.
function particles(d,state,chamber,ps){
 const b=particleBounds(chamber);
 for(const p of ps.slice(0,state.n))d.circle(b.left+p.x*b.width,b.top+p.y*b.height,5,C.blue);
}
export function drawVolumeParticles(d,p,ps){
 const state=gasVolumeState(p.v0,p.obsTemp),{left,right,top,bottom}=volumeChamber(state.V);
 d.rect(left,top,right-left,bottom-top,'#edf6fa',null);
 const b=volumeParticleBounds({left,right,top,bottom});
 if(b.visible)for(const p of ps.slice(0,state.n))d.circle(b.left+p.x*b.width,b.top+p.y*b.height,b.radius,C.blue);
 d.line(left,28,left,bottom,C.slate,3);d.line(right,28,right,bottom,C.slate,3);
 d.line(left,bottom,right,bottom,C.slate,3);
 d.rect(left-3,top-10,right-left+6,10,'#8197aa',C.slate,1);
 d.rect(268,top-34,64,24,'#b6c6d2',C.slate,1);
 d.arrow(231,top-43,231,top-12,C.orange,2.5);
 d.arrow(369,top-43,369,top-12,C.orange,2.5);
 d.text(300,13,'一定の外圧',C.orange,21,'center');
 d.line(448,top,448,bottom,C.green,2);
 d.line(441,top,455,top,C.green,2);d.line(441,bottom,455,bottom,C.green,2);
 d.text(464,(top+bottom)/2,'V',C.green,21);
 d.text(12,91,'可動ピストン',C.muted,19);
 d.line(145,94,172,top-5,C.muted,1.2);
 if(!b.visible)d.text(300,Math.max(50,top-60),state.T===0?'0 K：理想モデル上の体積 0':'体積がほぼ 0（理想モデル）',C.green,20,'center');
 d.text(300,331,'体積 '+fmt(state.V,3)+' L　粒子 '+state.n+' 個（模式）',C.ink,22,'center');
 d.text(300,352,fmt(p.obsTemp)+' ℃ / '+fmt(state.T,2)+' K',C.muted,18,'center');
}
absoluteZero.simulationLabel='① V-T：絶対零度';
absoluteZero.liveMotion={
 height:368,controls:['v0','obsTemp'],caption:'一定圧力・可動ピストン（模式図）',
 create:createGasParticles,
 step:(ps,p,dt)=>{const state=gasVolumeState(p.v0,p.obsTemp),b=volumeParticleBounds(volumeChamber(state.V));if(b.visible)stepGasParticles(ps,state,dt,b.width,b.height)},
 draw:drawVolumeParticles,
};
export function drawPressureParticles(d,p,ps){
 const state=gasPressureState(p.p0,p.t),{left,right,top,bottom}=pressureChamber;
 d.text(300,18,'容器の体積は一定',C.ink,22,'center');
 d.rect(left,top,right-left,bottom-top,'#edf6fa',C.slate,3);
 particles(d,state,pressureChamber,ps);
 d.text(300,187,'粒子 '+state.n+' 個（模式）　圧力 '+fmt(state.P,2)+' kPa',C.ink,22,'center');
 d.text(300,209,fmt(p.t)+' ℃ / '+fmt(state.T,2)+' K',C.muted,18,'center');
}
function drawPressureGraph(d,p){
 const {P}=gasPressureState(p.p0,p.t);
 const left=76,right=568,top=46,bottom=290;
 const X=t=>left+(t+300)/510*(right-left),Y=y=>bottom-y/300*(bottom-top);
 d.text(left,18,'絶対圧力 P [kPa]',C.ink,22);
 for(const t of [-300,-200,-100,0,100,200]){
  d.line(X(t),top,X(t),bottom,C.grid,1);d.text(X(t),bottom+22,String(t),C.muted,18,'center');
 }
 for(const y of [0,100,200,300]){
  d.line(left,Y(y),right,Y(y),C.grid,1);d.text(left-10,Y(y),String(y),C.muted,19,'right');
 }
 d.line(left,top,left,bottom,C.slate,1.5);d.line(left,bottom,right,bottom,C.slate,1.5);
 d.text(right,340,'セ氏温度 t [℃]',C.ink,21,'right');
 d.line(X(-273.15),Y(0),X(0),Y(p.p0),C.blue,2.5,[7,5]);
 d.line(X(0),Y(p.p0),X(200),Y(gasPressureState(p.p0,200).P),C.blue,3);
 d.circle(X(-273.15),Y(0),5,C.green);
 d.text(X(-273.15)+8,bottom-19,'−273.15 ℃',C.green,19);
 d.line(X(p.t),Y(P),X(p.t),bottom,C.orange,1.5,[4,4]);
 d.circle(X(p.t),Y(P),6,C.orange);
}
export const pressureTemperature=sim(29,'温度と圧力（一定体積）',
 '容器の体積を固定して、温度や粒子数による圧力の違いを観察しよう。',
 ['P ∝ T（一定体積・一定量）','P = P₀ (t + 273.15) / 273.15'],
 [s('p0','0℃での圧力（設定値）',50,150,5,100,'kPa'),{...s('t','観察する温度',-KELVIN_OFFSET,200,1,20,'℃'),stepOrigin:0,presets:[-KELVIN_OFFSET,-100,-50,0,50,100]}],
 drawPressureGraph,
 p=>{const z=gasPressureState(p.p0,p.t);return [m('絶対温度 T',z.T,'K',2),m('現在の絶対圧力 P',z.P,'kPa',2),m('粒子数（模式）',z.n,'個'),m('絶対零度（理想気体の外挿）',-273.15,'℃')]},
 ['0℃での圧力を大きくすると、同じ体積に入る粒子が増える（気体の量を変えている）。',
 '0℃での圧力の設定を固定すると粒子数は一定。温度が上がると粒子の速さが大きくなり、圧力が増す。',
 'グラフは理想気体の関係を表す。破線は低温への外挿であり、実在気体が絶対零度まで気体のままであるという意味ではない。粒子の数・速度は模式表示。'],
 [L('理想気体の関係・外挿',C.blue),L('観察中の状態',C.orange),L('絶対零度',C.green)]);
pressureTemperature.simulationLabel='② P-T：熱運動と圧力';
pressureTemperature.canvasHeight=354;
pressureTemperature.liveMotion={
 height:223,controls:['p0','t'],caption:'一定体積の容器（模式図）',create:createGasParticles,
 step:(ps,p,dt)=>{const b=particleBounds(pressureChamber);stepGasParticles(ps,gasPressureState(p.p0,p.t),dt,b.width,b.height)},
 draw:drawPressureParticles,
};
absoluteZero.variants=[pressureTemperature];

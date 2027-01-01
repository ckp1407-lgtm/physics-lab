import {fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {gasExperiment} from '../gas-measurement.js?v=0.14.0';
import {gasVolumeState,gasPressureState,createGasParticles,stepGasParticles,volumeChamber,pressureChamber,particleBounds} from '../gas-particles.js?v=0.14.0';

export function gasPlotLimits(z,extend){
 // Leave room to the left of the inferred intercept when it is shown.
 const zero=z.fit?.zero;
 const xmin=extend&&Number.isFinite(zero)?Math.min(-300,Math.floor((zero-20)/100)*100):-300;
 const xmax=120;
 const largest=Math.max(...z.points.map(p=>p.y),z.fit.a*z.points.at(-1).t+z.fit.b);
 const step=z.pressure?Math.max(10,Math.ceil(largest/40)*10):Math.max(.1,Math.ceil(largest/0.4)*.1);
 return {xmin,xmax,ymax:step*4,step};
}
function drawGas(d,p){
 const z=gasExperiment(p),fit=z.fit,extend=p.stage==='extend',showFit=p.stage!=='points';
 const {xmin,xmax,ymax,step}=gasPlotLimits(z,extend);
 const left=84,right=570,top=48,bottom=318;
 const X=t=>left+(t-xmin)/(xmax-xmin)*(right-left),Y=y=>bottom-y/ymax*(bottom-top);
 d.text(left,19,z.pressure?'気体の圧力 P [kPa]':'気体の体積 V [L]',C.ink,22);
 const delta=Math.max(100,Math.ceil((xmax-xmin)/600)*100);
 for(let t=Math.ceil(xmin/delta)*delta;t<=xmax;t+=delta){
  d.line(X(t),top,X(t),bottom,C.grid,1);
  d.text(X(t),bottom+20,String(t),C.muted,19,'center');
 }
 for(let i=0;i<=4;i++){
  const y=step*i;d.line(left,Y(y),right,Y(y),C.grid,1);
  d.text(left-10,Y(y),fmt(y,2),C.muted,20,'right');
 }
 d.line(left,top,left,bottom,C.slate,1.5);d.line(left,bottom,right,bottom,C.slate,1.5);
 d.text(right,bottom+48,'セ氏温度 t [℃]',C.ink,22,'right');
 const first=z.points[0].t,last=z.points.at(-1).t,line=t=>fit.a*t+fit.b;
 if(showFit){
  d.line(X(first),Y(line(first)),X(last),Y(line(last)),C.blue,3);
  if(extend&&Number.isFinite(fit.zero)){
   d.line(X(fit.zero),Y(0),X(first),Y(line(first)),C.blue,2.5,[7,5]);
   d.circle(X(fit.zero),Y(0),6,C.green);
   d.text(Math.max(left+5,X(fit.zero)),bottom-23,fmt(fit.zero,1)+' ℃',C.green,22,'left');
  }
 }
 for(const point of z.points)d.circle(X(point.t),Y(point.y),5.4,C.orange);
}
export const absoluteZero=sim(29,'熱と温度',
 '温度による気体の体積・圧力の変化を、粒子の熱運動とグラフで調べよう。',
 ['V ∝ T（一定圧力）','V = at + b','V = 0 のとき t = −b/a'],
 [s('v0','0℃での体積（設定値）',.5,2,.1,1,'L'),
 s('obsTemp','観察する温度',-100,100,1,0,'℃'),
 o('range','測定温度の範囲',[['wide','−100 ～ 100 ℃'],['warm','0 ～ 100 ℃'],['narrow','0 ～ 40 ℃']]),
 s('count','測定済みの点数',2,5,1,5,'点'),
 s('error','測定のばらつき（最大）',0,3,.1,0,'%'),
 o('stage','グラフの表示',[['points','① 測定点だけ'],['fit','② 近似直線'],['extend','③ 直線を延長する']],'extend')],
 drawGas,
 p=>{
  const z=gasExperiment(p),f=z.fit,shown=p.stage!=='points',extended=p.stage==='extend';
  const a=shown?fmt(f.a,z.pressure?5:6):'未表示',b=shown?fmt(f.b,z.digits+3):'未表示';
  const zero=extended&&Number.isFinite(f.zero)?fmt(f.zero,2):'未表示';
  return [m('直線の傾き a',a,shown?z.unit+'/℃':''),m('切片 b（0℃）',b,shown?z.unit:''),m('推定した絶対零度 −b/a',zero,extended&&Number.isFinite(f.zero)?'℃':''),m('推定式（整数に丸める）',extended&&Number.isFinite(f.zero)?'T = t '+(f.zero<0?'+ ':'− ')+fmt(Math.abs(Math.round(f.zero))):'未表示'),m('観察中の体積（理想値）',gasVolumeState(p.v0,p.obsTemp).V,'L',3),m('粒子数（模式）',gasVolumeState(p.v0,p.obsTemp).n,'個')];
 },
 ['一定圧力で温度を上げるとピストンが上がる。粒子数は変わらず、熱運動が激しくなる。0℃での体積を変えると、同じ圧力での気体の量（粒子数）が変わる。','「測定点だけ」から「近似直線」に切り替え、温度と体積の関係が直線的になることを確認する。',
 '直線を y = at + b と表し、y = 0 を代入すると t = −b/a。得られた温度を絶対零度と見積もる。',
 '初期データは実験を模した理想気体のデータ。ばらつきは0℃の設定値に対する割合の範囲内で付加し、測定値を丸める。測定範囲や点数を変えて推定結果の違いを確認しよう。',
 '破線は測定範囲外への外挿であり、実際に気体が体積0になるところまで冷やして測定したわけではない。実在気体は低温で液化などを起こす。'],
 [L('模擬測定点',C.orange),L('近似直線・外挿',C.blue),L('推定した絶対零度',C.green)]);
absoluteZero.canvasHeight=388;
absoluteZero.comparison={caption:'模擬実験データ',firstColumn:'セ氏温度 [℃]',columns:['測定値'],rows:p=>{
 const z=gasExperiment(p);return z.points.map(({t,y})=>[String(t),y.toFixed(z.digits)+' '+z.unit]);
}};

// Draw only the animated chamber each frame; data regression stays independent.
function particles(d,state,chamber,ps){
 const b=particleBounds(chamber);
 for(const p of ps.slice(0,state.n))d.circle(b.left+p.x*b.width,b.top+p.y*b.height,5,C.blue);
}
export function drawVolumeParticles(d,p,ps){
 const state=gasVolumeState(p.v0,p.obsTemp),{left,right,top,bottom}=volumeChamber(state.V);
 d.rect(left,top,right-left,bottom-top,'#edf6fa',null);
 particles(d,state,{left,right,top,bottom},ps);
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
 d.text(300,331,'体積 '+fmt(state.V,3)+' L　粒子 '+state.n+' 個（模式）',C.ink,22,'center');
 d.text(300,352,fmt(p.obsTemp)+' ℃ / '+fmt(state.T,2)+' K',C.muted,18,'center');
}
absoluteZero.simulationLabel='① V-T：絶対零度';
absoluteZero.liveMotion={
 height:368,controls:['v0','obsTemp'],caption:'一定圧力・可動ピストン（模式図）',
 create:createGasParticles,
 step:(ps,p,dt)=>{const state=gasVolumeState(p.v0,p.obsTemp),b=particleBounds(volumeChamber(state.V));stepGasParticles(ps,state,dt,b.width,b.height)},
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
 [s('p0','0℃での圧力（設定値）',50,150,5,100,'kPa'),s('t','観察する温度',-273,200,1,20,'℃')],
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

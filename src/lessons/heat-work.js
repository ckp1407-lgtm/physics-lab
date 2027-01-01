import {clamp,fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const waterC=4.2;
const elapsed=p=>clamp(p.progress,0,100)/100;
const lerp=(a,b,t)=>a+(b-a)*t;
const progress=()=>s('progress','実験の進行度（模式）',0,100,.1,0,'%');
const animation={key:'progress',rate:100/6,nearCanvas:true,restartAtEnd:true,restartOnParameterChange:true};
const signed=x=>(x>0?'+':x<0?'−':'')+fmt(Math.abs(x));

// The weights' total mass is m. Each descent transfers mgh to the water;
// rewinding them between drops is idealized as decoupled from the paddles.
export function jouleState(p){
 const n=clamp(Math.round(p.n),1,30),t=elapsed(p),cycles=t*n,cycle=Math.min(n-1,Math.floor(cycles)),u=t===1?1:cycles-cycle;
 const last=cycle===n-1,down=last?u:Math.min(1,u/.8);
 const dropFraction=last?u:u<=.8?down:1-(u-.8)/.2;
 const fraction=(cycle+down)/n,perDrop=p.m*p.g*p.h,total=n*perDrop,current=total*fraction;
 const deltaT=total/(p.mw*waterC);
 return {n,t,cycle,down,dropFraction,fraction,rewinding:!last&&u>.8,perDrop,total,current,deltaT,finalTemp:p.T+deltaT,currentTemp:p.T+current/(p.mw*waterC)};
}
function jouleDraw(d,p){
 const z=jouleState(p),cx=300,yl=100+150*z.dropFraction;
 d.text(cx,19,'おもりの合計質量 '+fmt(p.m)+' kg',C.ink,23,'center');
 d.line(92,61,508,61,C.slate,2.5);
 for(const x of [92,508]){
  d.line(x,61,x,yl,C.slate,2.5);d.circle(x,61,16,'#fff',C.slate);d.circle(x,61,4,C.slate);
  d.rect(x-25,yl,50,45,'#cdd7df',C.slate,2);
 }
 // Height indicator denotes the full selected drop distance.
 d.line(145,100,145,250,C.muted,1.6,[5,5]);d.line(137,100,153,100,C.muted);d.line(137,250,153,250,C.muted);
 d.text(158,174,fmt(p.h)+' m',C.ink,21);
 if(z.t<1){if(z.rewinding)d.arrow(552,yl+39,552,yl+3,C.slate,3);else d.arrow(552,yl+3,552,yl+39,C.green,3);}
 d.line(cx,61,cx,203,C.slate,4);
 d.rect(200,203,200,150,'#fff',C.slate,2.5);
 d.rect(202,237,196,114,'#d9edf7',null);d.line(202,237,398,237,C.blue,2);d.line(cx,203,cx,332,C.slate,4);
 const a=z.fraction*z.n*4*Math.PI;
 for(let j=0;j<3;j++){const y=256+j*33,dx=43*Math.cos(a+j*.9);d.line(cx-dx,y,cx+dx,y,C.green,7);d.line(cx,y-10,cx,y+10,C.slate,3);}
 // A thermometer whose liquid column changes with the calculated temperature.
 const tx=376,top=211,base=306,fill=95*clamp((z.currentTemp-10)/65,0,1);
 d.rect(tx-6,top,12,base-top,'#fff',C.slate,1.5);
 d.rect(tx-3,base-fill,6,fill,C.orange,null);d.circle(tx,base,8,C.orange,C.slate);
 d.text(cx,376,'水 '+fmt(p.mw)+' g　'+fmt(z.currentTemp)+' ℃',C.blue,26,'center');
 d.text(cx,409,z.t===1?'実験終了':z.t===0?'落下前':z.rewinding?'巻き戻し中（仕事なし）':'落下 '+(z.cycle+1)+' / '+z.n+' 回',C.ink,21,'center');
 d.text(cx,443,'水にされた仕事（累計） '+fmt(z.current)+' J',C.green,22,'center');
 d.rect(40,466,520,13,C.light,null);d.rect(40,466,520*z.fraction,13,C.green,null);
}
export const heatWork=sim(32,'熱と仕事','ジュールの実験、熱力学第一法則、熱機関の3種類で熱と仕事のエネルギー収支を確認しよう。',
 ['W = nmgh','ΔU = W','ΔT = W / (mc)'],
 [s('m','おもりの合計質量 m',1,20,.5,10,'kg'),s('h','1回の落下距離 h',.5,3,.1,2,'m'),
 s('n','落下回数 n',1,30,1,20,'回'),s('mw','水の質量',100,1000,10,200,'g'),s('T','水の初めの温度',10,30,1,20,'℃'),
 s('g','重力加速度 g',9.8,10,.01,9.8,'m/s²'),progress()],jouleDraw,
 p=>{const z=jouleState(p);return [m('おもりが失った位置エネルギー（累計）',z.current,'J'),m('水にされた仕事（累計）',z.current,'J'),m('現在の内部エネルギー増加',z.current,'J'),m('現在の水温',z.currentTemp,'℃'),
 m('おもりが失う位置エネルギー',z.total,'J'),m('水にされる仕事 W',z.total,'J'),m('内部エネルギー増加 ΔU',z.total,'J'),m('水の温度上昇 ΔT',z.deltaT,'K'),m('実験後の水温',z.finalTemp,'℃')]},
 ['おもりの位置エネルギーが羽根車を回す仕事を通じて水の内部エネルギーに変わる。おもりの質量は2個分の合計。','落下1回の仕事 mgh に回数 n をかける。水の比熱は4.2 J/(g·K)。質量・回数を変えて水温の上昇を確認しよう。','装置・容器の熱容量と熱損失は無視し、巻き戻し時には水に仕事をしないと仮定する。進行度と装置の動きは模式的。'],
 [L('水・温度',C.blue),L('仕事・内部エネルギー',C.green)],{...animation,rateFor:p=>100/Math.min(20,Math.max(2.5,Math.round(p.n)*.65))});
heatWork.simulationLabel='① ジュールの実験';heatWork.canvasHeight=495;
heatWork.normalize=p=>{p.n=clamp(Math.round(p.n),1,30);};
heatWork.metricSections=[['現在の状態',4],['実験終了時の計算結果',5]];

export function firstLawState(p){
 const t=elapsed(p),du=p.q+p.w,currentQ=p.q*t,currentW=p.w*t,currentU=p.u+du*t,k=du/p.u;
 // Integrate the relative speed sqrt(U/U0) as U varies linearly.
 const phase=7*(Math.abs(k)<1e-9?t:2*((1+k*t)**1.5-1)/(3*k));
 return {t,du,finalU:p.u+du,currentQ,currentW,currentU,currentDU:du*t,phase,speedRatio:Math.sqrt(currentU/p.u)};
}
const particles=Array.from({length:22},(_,j)=>{
 const a=(j*73+17)%101/101,b=(j*47+39)%103/103,ang=j*2.399+.4,speed=.6+(j%5)*.12;
 return [a,b,Math.cos(ang)*speed,Math.sin(ang)*speed];
});
const reflect=z=>{const x=((z%2)+2)%2;return x<=1?x:2-x;};
export function gasParticlePositions(p){
 const z=firstLawState(p);
 return particles.map(([a,b,vx,vy])=>[reflect(a+z.phase*vx),reflect(b+z.phase*vy)]);
}
function firstLawDraw(d,p){
 const z=firstLawState(p),x=50,y=93,h=185,base=376,piston=base-68*(p.w/800)*z.t,heatX=(x+piston)/2;
 d.text(300,20,p.w>0?'圧縮：外部 → 気体':p.w<0?'膨張：気体 → 外部':'仕事の移動なし',C.ink,24,'center');
 d.text(300,51,'仕事 W = '+signed(z.currentW)+' J',C.green,23,'center');
 d.rect(x,y,piston-x,h,'#e4f1fa',null);
 d.path([[558,y],[x,y],[x,y+h],[558,y+h]],C.slate,2.5);
 d.line(base,y-8,base,y+h+8,C.muted,1.5,[6,6]);
 d.rect(piston,y+1,19,h-2,'#cdd7df',C.slate,2);d.line(piston+19,y+h/2,575,y+h/2,C.slate,7);
 for(const [a,b] of gasParticlePositions(p))d.circle(x+13+(piston-x-26)*a,y+13+(h-26)*b,5,C.blue);
 if(p.w!==0){
  const a=piston+27,b=Math.min(piston+112,575);
  if(p.w>0)d.arrow(b,137,a,137,C.green,4);else d.arrow(a,137,b,137,C.green,4);
 }
 if(p.q>0)d.arrow(heatX,346,heatX,288,C.orange,4);
 else if(p.q<0)d.arrow(heatX,288,heatX,346,C.blue,4);
 d.text(heatX,369,(p.q>0?'吸熱 ':p.q<0?'放熱 ':'熱移動なし ')+signed(z.currentQ)+' J',p.q>0?C.orange:p.q<0?C.blue:C.ink,23,'center');
 const cap=Math.max(p.u,z.finalU)*1.15;
 d.text(300,403,'内部エネルギー U = '+fmt(z.currentU)+' J',C.ink,24,'center');
 d.rect(40,429,520,16,C.light,null);d.rect(40,429,520*z.currentU/cap,16,C.green,null);
 const mark=40+520*p.u/cap;d.line(mark,425,mark,449,C.slate,2);
 d.text(300,466,'初め '+fmt(p.u)+' J　→　現在 '+fmt(z.currentU)+' J',C.muted,21,'center');
 d.text(300,495,z.currentDU>1e-8?'熱運動が激しくなる':z.currentDU<-1e-8?'熱運動がゆるやかになる':'内部エネルギーは初めと同じ',C.ink,21,'center');
}
export const firstLaw=sim(32,'熱力学第一法則','熱と仕事が気体の内部エネルギーにどのように影響するかを確認しよう。',
 ['ΔU = Q + W','U = U₀ + ΔU'],
 [s('u','初めの内部エネルギー U₀',1800,5000,100,2000,'J'),s('q','気体が得た熱量 Q',-800,1000,10,500,'J'),
 s('w','気体が外部からされた仕事 W',-800,800,10,200,'J'),progress()],firstLawDraw,
 p=>{const z=firstLawState(p);return [m('現在までの熱量 Q',z.currentQ,'J'),m('現在までの仕事 W',z.currentW,'J'),m('現在の内部エネルギー変化 ΔU',z.currentDU,'J'),m('現在の内部エネルギー U',z.currentU,'J'),m('内部エネルギー変化 ΔU',z.du,'J'),m('変化後の内部エネルギー U',z.finalU,'J')]},
 ['Q は吸熱が正、放熱が負。W は気体が外部からされた仕事（圧縮）が正、気体が外部にした仕事（膨張）が負。','Q と W が打ち消し合えば、内部エネルギーは変わらない。','一定量の理想気体を模式化。粒子の動きは内部エネルギーに応じた相対的な速さ、ピストンの移動距離は仕事の符号と大きさを示す定性的な表示で、実際の状態変化を解くものではない。'],
 [L('吸熱',C.orange),L('放熱・気体粒子',C.blue),L('仕事・内部エネルギー',C.green)],animation);
firstLaw.simulationLabel='② 熱力学第一法則';firstLaw.canvasHeight=515;
firstLaw.metricSections=[['現在の状態',4],['変化後の計算結果',2]];

export function engineState(p){
 const t=elapsed(p),Q0=p.q0,W=p.mode==='work'?clamp(p.w,1,Q0-1):p.mode==='eff'?Q0*clamp(p.eff,.1,99.9)/100:Q0-clamp(p.q,1,Q0-1);
 const Q=Q0-W,eff=100*W/Q0;
 return {t,Q0,Q,W,eff,currentQ0:Q0*t,currentQ:Q*t,currentW:W*t};
}
// Synchronize alternate inputs to the selected mode so switching calculation
// mode preserves the energy balance (within the new input's permitted bounds).
function syncEngine(p){
 const z=engineState(p);
 if(p.mode!=='heat')p.q=z.Q;else p.q=clamp(p.q,1,p.q0-1);
 if(p.mode!=='work')p.w=z.W;else p.w=clamp(p.w,1,p.q0-1);
 if(p.mode!=='eff')p.eff=z.eff;else p.eff=clamp(p.eff,.1,99.9);
}
function flow(d,x,y,u,v,color,t,width){
 d.arrow(x,y,u,v,color,width);
 if(t>0&&t<1)for(let j=0;j<3;j++){const f=(t*5+j/3)%1;d.circle(lerp(x,u,f),lerp(y,v,f),4,'#fff',color);}
}
function engineDraw(d,p){
 const z=engineState(p),cx=174,rx=450;
 d.rect(62,14,224,69,'#fae9db',C.orange,1.8);
 d.text(cx,35,'高温熱源',C.ink,23,'center');d.text(cx,63,fmt(z.currentQ0)+' J',C.orange,23,'center');
 flow(d,cx,86,cx,155,C.orange,z.t,5);d.text(cx+21,120,'Q₀',C.orange,22);
 d.rect(62,158,224,100,'#e8f3f2',C.slate,2);d.text(cx,188,'熱機関',C.ink,25,'center');d.text(cx,224,'η = '+fmt(z.eff)+' %',C.green,24,'center');
 flow(d,cx,260,cx,330,C.blue,z.t,3+4*z.Q/z.Q0);d.text(cx+21,299,'Q',C.blue,23);
 d.rect(62,333,224,70,'#e1f1fa',C.blue,1.8);d.text(cx,355,'低温熱源',C.ink,23,'center');d.text(cx,384,fmt(z.currentQ)+' J',C.blue,23,'center');
 flow(d,290,208,412,208,C.green,z.t,3+4*z.W/z.Q0);
 d.circle(rx,208,35,'#e8f3f2',C.green);for(let j=0;j<6;j++){const a=z.t*8*Math.PI+j*Math.PI/3;d.line(rx,208,rx+29*Math.cos(a),208+29*Math.sin(a),C.green,3);}
 d.circle(rx,208,6,C.green);
 d.text(rx,148,'外部への仕事',C.ink,23,'center');d.text(rx,269,'W = '+fmt(z.currentW)+' J',C.green,22,'center');
 const bw=520,start=40,y=432;
 d.rect(start,y,bw,20,C.light,null);const ww=bw*z.currentW/z.Q0,qw=bw*z.currentQ/z.Q0;
 d.rect(start,y,ww,20,C.green,null);d.rect(start+ww,y,qw,20,C.blue,null);
 d.text(300,478,'供給熱量の内訳（残りは未供給）',C.ink,21,'center');
}
export const heatEngine=sim(32,'熱機関と熱効率','受け取った熱のうち、どれだけが仕事に変わり、どれだけが放熱されるかを確認しよう。',
 ['W = Q₀ − Q','η = W / Q₀（熱効率）'],
 [o('mode','計算モード',[['heat','放出熱量から求める'],['eff','熱効率から求める'],['work','仕事から求める']]),
 s('q0','吸収する熱量 Q₀',100,5000,10,1000,'J'),
 {...s('q','放出する熱量 Q',1,4999,1,600,'J'),maxFor:p=>p.q0-1,hiddenWhen:p=>p.mode!=='heat'},
 {...s('eff','熱効率 η',.1,99.9,.1,40,'%'),hiddenWhen:p=>p.mode!=='eff'},
 {...s('w','外部にする仕事 W',1,4999,1,400,'J'),maxFor:p=>p.q0-1,hiddenWhen:p=>p.mode!=='work'},progress()],engineDraw,
 p=>{const z=engineState(p);return [m('吸収した熱量（累計）',z.currentQ0,'J'),m('外部にした仕事（累計）',z.currentW,'J'),m('放出した熱量（累計）',z.currentQ,'J'),m('吸収熱量 Q₀',z.Q0,'J'),m('放出熱量 Q',z.Q,'J'),m('外部にした仕事 W',z.W,'J'),m('熱効率 η',z.eff,'%')]},
 ['1サイクル後の内部エネルギー変化は0。吸収熱量 Q₀ は仕事 W と放出熱量 Q の和になる。','熱効率は W/Q₀ で求められる。パーセント表示では100をかける。「放出熱量・熱効率・仕事」の3種類から使いたい既知量を選択する。','熱源の温度による効率の上限はここでは扱わない。熱と仕事を同じ進行度で配分する模式アニメーション。'],
 [L('吸収熱量',C.orange),L('放出熱量',C.blue),L('外部にした仕事',C.green)],animation);
heatEngine.simulationLabel='③ 熱機関と熱効率';heatEngine.canvasHeight=495;
heatEngine.normalize=syncEngine;
heatEngine.metricSections=[['現在の状態',3],['1サイクルの計算結果',4]];
heatWork.variants=[firstLaw,heatEngine];

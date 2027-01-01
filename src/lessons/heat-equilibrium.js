import {clamp,fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {SPECIFIC_HEAT} from './heat-capacity.js?v=0.17.0';

const materials={...SPECIFIC_HEAT,copper:.39};
const names={water:'水',oil:'油',iron:'鉄',aluminum:'アルミニウム',copper:'銅',custom:'任意の物質'};
const options=[...Object.entries(materials).map(([key,c])=>[key,names[key]+' ('+fmt(c)+')']),['custom','任意の比熱']];
const metals={A:{name:'鉄',c:.45},B:{name:'アルミニウム',c:.90},C:{name:'銅',c:.39}};
const lerp=(a,b,t)=>a+(b-a)*t;
const fraction=t=>clamp((1-Math.exp(-5*t))/(1-Math.exp(-5)),0,1);
const elapsed=p=>clamp(p.progress,0,100)/100;
export function thermalBalance(ma,ca,ta,mb,cb,tb){
 const C1=ma*ca,C2=mb*cb,tf=(C1*ta+C2*tb)/(C1+C2);
 return {C1,C2,tf,Q:C1*(ta-tf)};
}
export function contactState(p){
 const ca=p.typeA==='custom'?p.customA:materials[p.typeA],cb=p.typeB==='custom'?p.customB:materials[p.typeB];
 const z=thermalBalance(p.mA,ca,p.tA,p.mB,cb,p.tB),t=elapsed(p),f=fraction(t);
 return {...z,ca,cb,t,f,currentA:lerp(p.tA,z.tf,f),currentB:lerp(p.tB,z.tf,f),currentQ:z.Q*f};
}
export const targetMin=p=>p.tB+1;
export const targetMax=p=>p.tA-1;
export function mixingState(p){
 const target=clamp(p.target,targetMin(p),targetMax(p)),mb=p.mode==='inverse'?p.mA*(p.tA-target)/(target-p.tB):p.mB;
 const z=thermalBalance(p.mA,4.2,p.tA,mb,4.2,p.tB),t=elapsed(p);
 return {...z,target,mb,t,total:p.mA+mb,hotRemaining:p.mA*(1-t),coldRemaining:mb*(1-t),mixedMass:(p.mA+mb)*t,currentQ:z.Q*t};
}
export function metalState(p){
 const sample=metals[p.sample],z=thermalBalance(p.mA,sample.c,p.tA,p.mB,4.2,p.tB),t=elapsed(p),f=fraction(clamp((t-.18)/.82,0,1));
 return {...z,c:sample.c,name:sample.name,t,f,currentA:lerp(p.tA,z.tf,f),currentB:lerp(p.tB,z.tf,f),currentQ:z.Q*f,ready:t>=1};
}
const anim={key:'progress',rate:20,nearCanvas:true,restartAtEnd:true,restartOnParameterChange:true};
const progress=()=>s('progress','進行状況（模式）',0,100,1,0,'%');
const mass=(id,label,value,max=1000)=>s(id,label,50,max,1,value,'g');
const temp=(id,label,high)=>s(id,label,high?40:0,high?95:35,1,high?80:20,'℃');
const objectControls=(side,high)=>[
 o('type'+side,'物体'+side+'：物質（比熱） [J/(g·K)]',options,'water'),
 {...s('custom'+side,'物体'+side+'：比熱 c',.1,10,.01,1,'J/(g·K)'),hiddenWhen:p=>p['type'+side]!=='custom'},
 mass('m'+side,'物体'+side+'：質量',high?200:100),temp('t'+side,'物体'+side+'：初期温度',high)
];
function object(d,x,side,type,mass,T,color,fill){
 const w=230,y=47,h=112,center=x+w/2;
 d.rect(x,y,w,h,fill,C.slate,1.7);d.text(center,y+22,'物体'+side+'：'+names[type],C.ink,19,'center');
 d.text(center,y+51,fmt(mass)+' g',C.muted,18,'center');
 d.text(center,y+83,fmt(T)+' ℃',color,29,'center');
 d.rect(x+12,y+h+13,w-24,8,C.light,null);
 d.rect(x+12,y+h+13,(w-24)*clamp(T/100,0,1),8,color,null);
}
function contactDraw(d,p){
 const z=contactState(p);
 d.text(300,18,z.t===0?'接触前':z.t===1?'熱平衡に到達':'熱の移動中',C.ink,21,'center');
 object(d,28,'A',p.typeA,p.mA,z.currentA,C.orange,'#fae9db');
 object(d,342,'B',p.typeB,p.mB,z.currentB,C.blue,'#e1f1fa');
 if(z.t>0&&z.t<1){d.arrow(265,99,335,99,C.orange,3);for(let i=0;i<3;i++){const f=(z.t*7+i/3)%1;d.circle(268+f*64,99,3.7,C.orange);}}
 d.text(300,202,'温度差 '+fmt(z.currentA-z.currentB)+' K',C.ink,21,'center');
 const g=d.graph({xmin:0,xmax:100,ymin:0,ymax:100,xlabel:'熱交換の進行 [%]（模式）',ylabel:'温度 [℃]',left:72,right:562,top:255,bottom:444,xticks:4,yticks:4});
 for(const [start,color] of [[p.tA,C.orange],[p.tB,C.blue]]){
  const T=x=>lerp(start,z.tf,fraction(x/100));
  g.series(T,color,[6,5],0,100,80,1.8);
  if(z.t>0)g.series(T,color,[],0,z.t*100,80,3);
  d.circle(g.X(z.t*100),g.Y(T(z.t*100)),5,color,'#fff');
 }
 d.line(g.left,g.Y(z.tf),g.right,g.Y(z.tf),C.green,1.8,[5,4]);
}
export const heatEquilibrium=sim(31,'熱量の保存','熱移動と熱平衡、お湯と水の混合、未知の比熱測定を通して、熱量保存を理解しよう。',
 ['m₁c₁(t₁−t) = m₂c₂(t−t₂)','t = (m₁c₁t₁ + m₂c₂t₂)/(m₁c₁ + m₂c₂)'],
 [...objectControls('A',true),...objectControls('B',false),progress()],contactDraw,
 p=>{const z=contactState(p);return [m('熱平衡温度',z.tf,'℃'),m('交換する熱量',z.Q,'J'),m('Aの熱容量',z.C1,'J/K'),m('Bの熱容量',z.C2,'J/K'),m('Aの現在の温度',z.currentA,'℃'),m('Bの現在の温度',z.currentB,'℃'),m('Aが放出した熱量（現在）',z.currentQ,'J'),m('Bが吸収した熱量（現在）',z.currentQ,'J')]},
 ['高温側の温度が下がり、低温側の温度が上がる。熱平衡に達するまで、どの時点でも放出熱量と吸収熱量は等しい。','熱容量 C = mc が大きい側の初期温度に熱平衡温度が近づく。','破線は予測、実線は現在までの変化。進行度は模式的で実際の経過秒数ではない。外部との熱交換・状態変化は無視する。'],
 [L('高温物体A',C.orange),L('低温物体B',C.blue),L('熱平衡温度',C.green)],anim);
heatEquilibrium.simulationLabel='① 熱移動と熱平衡';heatEquilibrium.canvasHeight=500;
heatEquilibrium.metricSections=[['計算結果（熱平衡時）',4],['現在の状態',4]];

function cup(d,x,y,w,h,ratio,fill,label,T,mass,color){
 const top=y+49,base=y+h,inner=h-51,level=inner*clamp(ratio,0,1),center=x+w/2;
 d.text(center,y+11,label,C.ink,21,'center');d.text(center,y+33,T===null?'— ℃':fmt(T,2)+' ℃',color,22,'center');
 if(level>0)d.rect(x+2,base-2-level,w-4,level,fill,null);
 d.path([[x,top],[x,base],[x+w,base],[x+w,top]],C.slate,2.5);
 d.text(center,base+22,fmt(mass)+' g',C.ink,21,'center');
}
function mixingDraw(d,p){
 const z=mixingState(p),w=176,t=z.t;
 cup(d,55,7,w,170,.95*z.hotRemaining/z.total,'#f1bca2','お湯',p.tA,z.hotRemaining,C.orange);
 cup(d,369,7,w,170,.95*z.coldRemaining/z.total,'#acdbf2','水',p.tB,z.coldRemaining,C.blue);
 const targetY=257;
 if(t>0&&t<1){for(const [x,color] of [[143,C.orange],[457,C.blue]]){
   const path=Array.from({length:21},(_,i)=>{const u=i/20;return [lerp(x,300,u),lerp(204,targetY+50,u*u)]});
   d.path(path,color,3,[8,5]);for(let j=0;j<3;j++){let f=(t*6+j/3)%1;d.circle(lerp(x,300,f),lerp(204,targetY+50,f*f),4,color);}
 }}
 cup(d,188,targetY,224,147,.95*t,'#a9d9d0','混合後',t>0?z.tf:null,z.mixedMass,C.green);
 d.text(300,454,t===0?'混合前':t===1?'混合完了':'混合中',C.ink,21,'center');
}
export const mixWater=sim(31,'お湯と水の混合','混合後の温度、または目標温度にするために必要な水の量を求めよう。',
 ['m₁(t₁−t) = m₂(t−t₂)','m₂ = m₁(t₁−t)/(t−t₂)'],
 [o('mode','計算モード',[['forward','混合後の温度を求める'],['inverse','必要な水の量を求める']]),
 mass('mA','お湯の質量',200),temp('tA','お湯の初期温度',true),
 {...mass('mB','水の質量',100),hiddenWhen:p=>p.mode==='inverse'},temp('tB','水の初期温度',false),
 {...s('target','目標温度',1,94,1,40,'℃'),minFor:targetMin,maxFor:targetMax,hiddenWhen:p=>p.mode!=='inverse'},progress()],mixingDraw,
 p=>{const z=mixingState(p);return [m('混合後の温度',z.tf,'℃'),m(p.mode==='inverse'?'必要な水の質量':'水の質量',z.mb,'g'),m('混合後の質量',z.total,'g'),m('交換する熱量',z.Q,'J'),m('お湯が失った熱量（現在）',z.currentQ,'J'),m('水が得た熱量（現在）',z.currentQ,'J')]},
 ['水の比熱は4.2 J/(g·K)。同じ物質なので熱量保存の式の両辺から比熱を消去できる。','目標温度は水とお湯の初期温度の間に設定する（操作範囲は各初期温度から1 K以上離れた温度）。','同じ割合で同時に注ぐ模式アニメーション。混ざった部分の温度は一定とし、容器の熱容量・周囲への熱損失・状態変化は無視する。'],
 [L('お湯',C.orange),L('水',C.blue),L('混合後',C.green)],anim);
mixWater.simulationLabel='② お湯と水の混合';mixWater.canvasHeight=480;
mixWater.normalize=p=>{p.target=clamp(p.target,targetMin(p),targetMax(p));};
mixWater.metricSections=[['計算結果（混合後）',4],['現在の状態',2]];

function metalDraw(d,p){
 const z=metalState(p),t=z.t,x=300,w=250,top=105,base=295,waterTop=170;
 d.text(425,33,'水　'+fmt(p.mB)+' g',C.ink,23,'center');
 d.path([[x,top],[x,base],[x+w,base],[x+w,top]],C.slate,2.5);
 d.rect(x+2,waterTop,w-4,base-waterTop-2,'#c1e3f4',null);d.line(x+2,waterTop,x+w-2,waterTop,C.blue,1.8);
 // Move the metal horizontally above the rim first, then lower it into the water.
 const mw=98,mh=42,sx=lerp(90,370,clamp(t/.09,0,1)),sy=lerp(48,241,clamp((t-.09)/.09,0,1));
 d.rect(sx,sy,mw,mh,'#cdd5dc',C.slate,1.5);
 d.text(sx+mw/2,sy+21,'金属 '+p.sample,C.ink,20,'center');
 if(t===0){d.text(139,111,fmt(p.mA)+' g',C.ink,21,'center');d.text(139,137,fmt(p.tA)+' ℃',C.orange,24,'center');}
 const tx=526,th=120,ty=105,level=th*clamp(z.currentB/100,0,1);
 d.rect(tx-6,ty,12,th,'#fff',C.slate,1.5);d.rect(tx-3,ty+th-level,6,level,C.red,null);d.circle(tx,ty+th,8,C.red,C.slate);
 d.text(414,195,fmt(z.currentB,3)+' ℃',C.blue,22,'center');
 if(t>.18&&t<1){d.arrow(360,259,336,210,C.orange,2.3);d.arrow(475,259,493,211,C.orange,2.3);d.text(418,222,'熱が移動中',C.orange,17,'center');}
 d.text(300,335,z.ready?'熱平衡・測定完了':t===0?'測定前':'実験中',C.ink,22,'center');
}
export const measureMetal=sim(31,'未知の物質の比熱測定','温めた金属を水に入れ、測定した熱平衡温度から金属の比熱を求めよう。',
 ['m 金属 × c × (t 金属 − t) = m 水 × 4.2 × (t − t 水)'],
 [o('sample','試料（比熱は未知）',[['A','未知の金属 A'],['B','未知の金属 B'],['C','未知の金属 C']],'B'),
 mass('mA','金属の質量',100,500),temp('tA','金属の初期温度',true),mass('mB','水の質量',150,500),temp('tB','水の初期温度',false),progress()],
 metalDraw,
 p=>{const z=metalState(p);return [m('金属の質量',p.mA,'g'),m('金属の初期温度',p.tA,'℃'),m('水の質量',p.mB,'g'),m('水の初期温度',p.tB,'℃'),m('熱平衡温度',z.ready?z.tf:'未測定','℃',3)]},
 ['水の比熱は4.2 J/(g·K)。実験終了後に、測定した熱平衡温度と初期温度の差から金属の比熱を求めよう。','熱平衡温度は小数第3位まで表示するため、計算結果には丸めによる微小な差が生じる。','容器・温度計の熱容量、外部への熱損失を無視した仮想実験。進行度は模式的なもの。'],
 [L('金属','#8998a4'),L('水',C.blue),L('熱の移動',C.orange)],anim);
measureMetal.simulationLabel='③ 比熱測定';measureMetal.canvasHeight=360;
measureMetal.metricSections=[['測定データ',5]];
measureMetal.normalize=p=>{if(!metalState(p).ready){p.guess='';p.feedback='';p.revealed=false;}};
measureMetal.answerExercise={
 label:'求めた比熱 [J/(g·K)]',
 ready:p=>metalState(p).ready,
 check:p=>{const v=String(p.guess??'').trim();return !v||!Number.isFinite(Number(v))?'比熱を入力してください。':Math.abs(Number(v)-metalState(p).c)<.005?'正解！':'もう一度計算してみよう。';},
 solution:p=>{const z=metalState(p),tf=fmt(z.tf,3);return ['金属が放出した熱量 = 水が吸収した熱量',
  fmt(p.mA)+' × c × ('+fmt(p.tA,3)+' − '+tf+') = '+fmt(p.mB)+' × 4.2 × ('+tf+' − '+fmt(p.tB,3)+')',
  'c ≈ '+fmt(z.c,3)+' J/(g·K)（'+z.name+'）'];}
};
heatEquilibrium.variants=[mixWater,measureMetal];

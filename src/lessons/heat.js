import {equilibrium,fmt,clamp} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim,group} from './common.js';
const materials=[['water','水 (4.2)'],['oil','油（例：2.0）'],['iron','鉄 (0.45)'],['aluminum','アルミニウム (0.90)']];
const heat={water:4.2,oil:2,iron:.45,aluminum:.90};
const mass=(id,label,v)=>s(id,label,50,500,10,v,'g');
const T=(id,label,min,max,v)=>s(id,label,min,max,1,v,'℃');
function thermometer(d,x,y,temp,min=0,max=100){d.rect(x-9,y,18,170,'#f7fafb',C.slate);let f=clamp((temp-min)/(max-min),0,1);d.rect(x-4,y+170-170*f,8,170*f,'#d76d48',null);d.circle(x,y+176,14,'#d76d48',C.slate);d.text(x,y+210,fmt(temp)+' ℃',C.ink,17,'center');}
export default group('熱',[
sim(29,'熱と温度','一定体積における気体の圧力と温度の関係を外挿し、絶対零度を考えよう。',['T [K] = t [℃] + 273','P ∝ T（一定体積の理想気体）'],
 [s('t','セ氏温度 t',-273,150,1,20,'℃'),s('p0','0℃での気体の圧力',50,150,5,100,'kPa')],
 (d,p)=>{const g=d.graph({xmin:-273,xmax:150,ymin:0,ymax:Math.ceil(p.p0*423/273/20)*20,xlabel:'セ氏温度 t [℃]',ylabel:'気体の圧力 [kPa]',xticks:3,yticks:4});g.series(x=>p.p0*(x+273)/273,C.blue,[5,5],-273,0);g.series(x=>p.p0*(x+273)/273,C.blue,[],0,150);d.circle(g.X(p.t),g.Y(p.p0*(p.t+273)/273),6,C.orange);d.text(g.X(-273)+8,g.Y(0)-18,'−273℃',C.green,17);d.text(g.X(p.t),Math.max(g.top+16,g.Y(p.p0*(p.t+273)/273)-18),fmt(p.t)+'℃',C.orange,16,'center');},
 p=>[m('絶対温度',p.t+273,'K'),m('気体の圧力',p.p0*(p.t+273)/273,'kPa')],
 ['温度を下げると圧力が0に向かうことを確認しよう。','破線は理想気体の直線を外挿したもの。実際の気体は低温で液化などを起こし、絶対零度までこの実験を継続できるわけではない。'],[L('理想気体の関係',C.blue),L('選択した温度',C.orange)]),
sim(30,'熱容量と比熱','物質の種類・質量・与える熱量を変えて温度変化を比較しよう。',['Q = mcΔT','C = mc'],
 [o('type','物質',materials),mass('m','質量 m',100),s('Q','与える熱量 Q',0,3000,100,1000,'J'),T('t','初めの温度',10,30,20)],
 (d,p)=>{let c=heat[p.type],dt=p.Q/(p.m*c);let g=d.graph({xmax:3000,ymin:0,ymax:Math.max(20,Math.ceil(3000/(p.m*c)/20)*20),xlabel:'熱量 Q [J]',ylabel:'温度上昇 ΔT [K]',yticks:4,xticks:3});g.series(x=>x/(p.m*c),C.blue);g.series(x=>x/(p.m*4.2),C.green,[5,4]);d.circle(g.X(p.Q),g.Y(dt),6,C.orange);},
 p=>{let c=heat[p.type],dt=p.Q/(p.m*c);return[m('比熱',c,'J/(g·K)'),m('熱容量',p.m*c,'J/K'),m('温度上昇',dt,'K'),m('加熱後の温度',p.t+dt,'℃')]},
 ['質量が等しい水と金属に同じ熱量を与えたとき、温度上昇はどちらが大きい？','比熱を一定とし、状態変化が起きない場合のモデル。'],[L('選んだ物質',C.blue),L('同じ質量の水',C.green),L('設定した熱量',C.orange)]),
sim(31,'熱量の保存','温度の異なる2物体を接触させ、熱平衡の温度を調べよう。',['m₁c₁(t₁−t) = m₂c₂(t−t₂)'],
 [mass('m1','高温側の質量',200),o('type1','高温側の物質',materials),T('t1','高温側の初期温度',40,90,80),mass('m2','低温側の質量',100),o('type2','低温側の物質',materials),T('t2','低温側の初期温度',0,35,20)],
 (d,p)=>{let tf=equilibrium(p.m1,heat[p.type1],p.t1,p.m2,heat[p.type2],p.t2),g=d.graph({xmax:5,ymin:0,ymax:100,xlabel:'熱交換の進行（模式）',ylabel:'温度 [℃]',xticks:5,yticks:5});g.series(x=>tf+(p.t1-tf)*Math.exp(-x*1.25),C.orange);g.series(x=>tf+(p.t2-tf)*Math.exp(-x*1.25),C.blue);d.line(g.left,g.Y(tf),g.right,g.Y(tf),C.green,2,[5,4]);d.text(g.right-10,g.Y(tf)-14,'平衡 '+fmt(tf)+'℃',C.green,18,'right');},
 p=>{let c1=heat[p.type1],c2=heat[p.type2],tf=equilibrium(p.m1,c1,p.t1,p.m2,c2,p.t2);return[m('熱平衡温度',tf,'℃'),m('高温側が放出',p.m1*c1*(p.t1-tf),'J'),m('低温側が吸収',p.m2*c2*(tf-p.t2),'J')]},
 ['同じ物質・同じ質量なら、平衡温度は2つの初期温度の平均になる。','熱容量が大きい方の初期温度に近づく。グラフの横軸は模式的な進行度で、実際の経過秒数ではない。'],[L('高温側',C.orange),L('低温側',C.blue),L('平衡温度',C.green)]),
sim(32,'熱と仕事','熱力学第一法則と熱機関のエネルギー収支を操作して確認する。',['ΔU = Q + W','e = W出力 / Q入力'],
 [o('mode','対象',[['first','熱力学第一法則'],['engine','熱機関（1サイクル）']]),s('Q','気体が得た熱量 Q',-500,1000,25,500,'J'),s('W','気体がされた仕事 W',-500,500,25,-150,'J'),s('qin','熱機関が得た熱',100,1000,50,600,'J'),s('eff','熱効率',.1,.8,.05,.35)],
 (d,p)=>{if(p.mode==='first'){d.box(170,125,260,150,'気体','#e8f3f2');d.arrow(p.Q>=0?95:170,200,p.Q>=0?170:95,200,C.orange,4);d.arrow(p.W>=0?505:430,200,p.W>=0?430:505,200,C.blue,4);d.text(115,166,'Q',C.orange,24,'center');d.text(487,166,'W',C.blue,24,'center');d.text(300,305,'ΔU = '+fmt(p.Q+p.W)+' J',C.green,24,'center');}else{let W=p.qin*p.eff;d.box(214,140,172,110,'熱機関','#e8f3f2');d.arrow(300,40,300,140,C.orange,6);d.arrow(386,195,548,195,C.blue,6);d.arrow(300,250,300,350,C.slate,5);d.text(300,23,'受熱 '+fmt(p.qin)+' J',C.orange,18,'center');d.text(465,160,'出力 '+fmt(W)+' J',C.blue,17,'center');d.text(300,373,'放熱 '+fmt(p.qin-W)+' J',C.slate,18,'center');}},
 p=>p.mode==='first'?[m('気体が得た熱 Q',p.Q,'J'),m('気体がされた仕事 W',p.W,'J'),m('内部エネルギーの変化',p.Q+p.W,'J')]:[m('取り出した仕事',p.qin*p.eff,'J'),m('放出した熱',p.qin*(1-p.eff),'J'),m('熱効率',p.eff*100,'%')],
 ['気体が外部に仕事をする場合、気体がされた仕事 W は負になる。','熱機関は受け取った熱の一部を仕事に変え、残りを放熱する（周期運転のエネルギー収支）。'],[L('熱の入力',C.orange),L('仕事',C.blue),L('内部エネルギー',C.green)])
]);

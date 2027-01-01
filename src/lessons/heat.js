import {equilibrium,fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim,group} from './common.js';
import {absoluteZero} from './absolute-zero.js?v=0.16.0';
import {heating} from './heat-capacity.js?v=0.17.0';
const materials=[['water','水 (4.2)'],['oil','油（例：2.0）'],['iron','鉄 (0.45)'],['aluminum','アルミニウム (0.90)']];
const heat={water:4.2,oil:2,iron:.45,aluminum:.90};
const mass=(id,label,v)=>s(id,label,50,500,10,v,'g');
const T=(id,label,min,max,v)=>s(id,label,min,max,1,v,'℃');
export default group('熱',[
absoluteZero,
heating,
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

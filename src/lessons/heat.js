import {fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim,group} from './common.js';
import {absoluteZero} from './absolute-zero.js?v=0.16.0';
import {heating} from './heat-capacity.js?v=0.17.0';
import {heatEquilibrium} from './heat-equilibrium.js?v=0.18.0';
export default group('熱',[
absoluteZero,
heating,
heatEquilibrium,
sim(32,'熱と仕事','熱力学第一法則と熱機関のエネルギー収支を操作して確認する。',['ΔU = Q + W','e = W出力 / Q入力'],
 [o('mode','対象',[['first','熱力学第一法則'],['engine','熱機関（1サイクル）']]),s('Q','気体が得た熱量 Q',-500,1000,25,500,'J'),s('W','気体がされた仕事 W',-500,500,25,-150,'J'),s('qin','熱機関が得た熱',100,1000,50,600,'J'),s('eff','熱効率',.1,.8,.05,.35)],
 (d,p)=>{if(p.mode==='first'){d.box(170,125,260,150,'気体','#e8f3f2');d.arrow(p.Q>=0?95:170,200,p.Q>=0?170:95,200,C.orange,4);d.arrow(p.W>=0?505:430,200,p.W>=0?430:505,200,C.blue,4);d.text(115,166,'Q',C.orange,24,'center');d.text(487,166,'W',C.blue,24,'center');d.text(300,305,'ΔU = '+fmt(p.Q+p.W)+' J',C.green,24,'center');}else{let W=p.qin*p.eff;d.box(214,140,172,110,'熱機関','#e8f3f2');d.arrow(300,40,300,140,C.orange,6);d.arrow(386,195,548,195,C.blue,6);d.arrow(300,250,300,350,C.slate,5);d.text(300,23,'受熱 '+fmt(p.qin)+' J',C.orange,18,'center');d.text(465,160,'出力 '+fmt(W)+' J',C.blue,17,'center');d.text(300,373,'放熱 '+fmt(p.qin-W)+' J',C.slate,18,'center');}},
 p=>p.mode==='first'?[m('気体が得た熱 Q',p.Q,'J'),m('気体がされた仕事 W',p.W,'J'),m('内部エネルギーの変化',p.Q+p.W,'J')]:[m('取り出した仕事',p.qin*p.eff,'J'),m('放出した熱',p.qin*(1-p.eff),'J'),m('熱効率',p.eff*100,'%')],
 ['気体が外部に仕事をする場合、気体がされた仕事 W は負になる。','熱機関は受け取った熱の一部を仕事に変え、残りを放熱する（周期運転のエネルギー収支）。'],[L('熱の入力',C.orange),L('仕事',C.blue),L('内部エネルギー',C.green)])
]);

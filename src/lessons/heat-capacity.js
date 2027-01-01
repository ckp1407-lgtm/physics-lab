import {clamp,fmt} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

// Constant specific heat, no heat exchange with the surroundings or phase changes.
// The material selection follows the worksheet (oil is a representative example).
export const SPECIFIC_HEAT={water:4.2,oil:2.1,iron:.45,aluminum:.90};
const materialNames={water:'水',oil:'油',iron:'鉄',aluminum:'アルミニウム',custom:'任意の物質'};
const options=[['water','水 (4.2)'],['oil','油 (2.1)'],['iron','鉄 (0.45)'],['aluminum','アルミニウム (0.90)'],['custom','任意の比熱']];
const sampleC={A:.40,B:.90,C:2.10,D:4.20};
const specificHeat=p=>p.type==='custom'?p.custom:SPECIFIC_HEAT[p.type];
const heatCapacity=p=>p.m*specificHeat(p);
const heatLimit=(p,cooling=false)=>Math.max(0,heatCapacity(p)*(cooling?p.t:100-p.t));
export function heatingState(p){
 const c=specificHeat(p),capacity=heatCapacity(p),cooling=p.action==='cool',sign=cooling?-1:1;
 const min=cooling?0:p.t,max=cooling?p.t:100;
 const Q=p.mode==='target'?capacity*Math.abs(clamp(p.target,min,max)-p.t):clamp(p.Q,0,heatLimit(p,cooling));
 const delta=sign*Q/capacity,target=clamp(p.t+delta,0,100);
 const progress=Q>0?clamp(p.progress,0,100)/100:0;
 return {c,capacity,Q,signedQ:sign*Q,delta,target,progress,currentQ:Q*progress,currentT:clamp(p.t+delta*progress,0,100),cooling};
}
const object=(p,suffix)=>({type:p['type'+suffix],custom:p['custom'+suffix],m:p['m'+suffix],t:p['t'+suffix]});
export function compareHeatState(p){
 const a=object(p,'A'),b=object(p,'B'),limit=Math.min(heatLimit(a),heatLimit(b));
 const Q=clamp(p.Q,0,limit),progress=Q>0?clamp(p.progress,0,100)/100:0;
 const solve=x=>{const c=specificHeat(x),capacity=heatCapacity(x),delta=Q/capacity;
  return {...x,c,capacity,delta,target:clamp(x.t+delta,0,100),currentT:clamp(x.t+delta*progress,0,100)}};
 return {a:solve(a),b:solve(b),limit,Q,progress,currentQ:Q*progress};
}
export function experimentState(p){
 const c=sampleC[p.sample],capacity=p.m*c,limit=capacity*(100-p.t)/4;
 const step=clamp(p.step,Math.min(1,limit),limit),count=clamp(Math.round(p.count),1,5);
 const all=Array.from({length:5},(_,i)=>({Q:step*i,t:clamp(p.t+step*i/capacity,0,100)}));
 const points=all.slice(0,count),selected=[...new Set(p.selected??[2,4])].filter(i=>Number.isInteger(i)&&i>=0&&i<count).slice(-2);
 const indices=[...selected].sort((a,b)=>a-b),ready=indices.length===2;
 const dq=ready?points[indices[1]].Q-points[indices[0]].Q:0,dt=ready?points[indices[1]].t-points[indices[0]].t:0;
 return {c,capacity,limit,step,count,all,points,selected,indices,ready:ready&&dt>0,dq,dt};
}
const signLabel=cooling=>cooling?'放出':'吸収';
function tank(d,x,w,p,T,Q,col,caption,cooling){
 const center=x+w/2-15,bodyW=w-58,left=center-bodyW/2,right=center+bodyW/2,top=38,bottom=162;
 const liquid=p.type==='water'||p.type==='oil',thermoX=right+25;
 d.text(center,17,caption,C.ink,22,'center');
 d.path([[left,top],[left,bottom],[right,bottom],[right,top]],C.slate,2.5);
 if(liquid){
  const fill=p.type==='water'?'#c4e8f6':'#f5dfad';
  d.rect(left+2,82,bodyW-4,bottom-84,fill,null);
  d.line(left+2,82,right-2,82,col,1.8);
 }else d.rect(left+10,76,bodyW-20,bottom-78,'#dce5eb',C.slate,1.4);
 d.text(center,104,materialNames[p.type],C.ink,19,'center');
 d.text(center,127,fmt(p.m)+' g',C.muted,18,'center');
 // Both objects use the identical 0–100 °C thermometer scale.
 const tt=42,th=104,level=th*clamp(T/100,0,1),thermoColor=cooling?C.blue:C.red;
 d.rect(thermoX-6,tt,12,th,'#fff',C.slate,1.4);
 d.rect(thermoX-3,tt+th-level,6,level,thermoColor,null);
 d.circle(thermoX,tt+th+5,9,thermoColor,C.slate);
 d.text(thermoX+10,tt,'100',C.muted,15);d.text(thermoX+10,tt+th,'0',C.muted,15);
 const barY=181;
 d.rect(left,barY,bodyW,9,cooling?C.blue:C.orange,null);
 if(Q>0)for(const a of [-1,0,1]){
  const xx=center+a*bodyW*.31;
  d.arrow(xx,cooling?bottom+2:barY-2,xx,cooling?barY-2:bottom+2,cooling?C.blue:C.orange,2.3);
 }
 d.text(center,210,fmt(T)+' ℃',C.ink,24,'center');
 d.text(center,237,signLabel(cooling)+' '+fmt(Q)+' J',C.muted,19,'center');
}
function graph(d,{top=295,bottom=482,xmax,temperatures,xlabel,series,points=[],selection,xticks=3}){
 const left=86,right=565,lo0=Math.min(...temperatures),hi0=Math.max(...temperatures),pad=Math.max(1,(hi0-lo0)*.12);
 const lo=Math.max(0,lo0-pad),hi=Math.min(100,Math.max(lo+1,hi0+pad)),end=Math.max(1,xmax);
 const X=x=>left+x/end*(right-left),Y=y=>bottom-(y-lo)/(hi-lo)*(bottom-top);
 for(let i=0;i<=xticks;i++){
  const v=end*i/xticks,x=X(v);
  d.line(x,top,x,bottom,C.grid,1);d.text(x,bottom+20,fmt(v,2),C.muted,19,i===0?'left':i===xticks?'right':'center');
 }
 for(let i=0;i<=3;i++){
  const v=lo+(hi-lo)*i/3,y=Y(v);
  d.line(left,y,right,y,C.grid,1);d.text(left-8,y,fmt(v,1),C.muted,20,'right');
 }
 d.line(left,top,left,bottom,C.slate,1.6);d.line(left,bottom,right,bottom,C.slate,1.6);
 d.text(left,top-20,'温度 [℃]',C.ink,22);d.text(right,bottom+45,xlabel,C.ink,21,'right');
 for(const {path,color,dash=[]} of series)if(path.length>1)d.path(path.map(([q,t])=>[X(q),Y(t)]),color,2.8,dash);
 if(selection){const [p,q]=selection;d.path([[X(p.Q),Y(p.t)],[X(q.Q),Y(p.t)],[X(q.Q),Y(q.t)]],C.orange,2,[6,4]);}
 for(const p of points)d.circle(X(p.Q),Y(p.t),p.selected?6.5:4.5,p.color||C.blue,'#fff');
}
const pAnim={key:'progress',rate:100/4.5,nearCanvas:true,restartAtEnd:true,restartOnParameterChange:true};
const progress=(maxFor)=>({...s('progress','進行状況',0,100,1,0,'%'),maxFor,disabledWhen:p=>maxFor(p)===0});
const materialControls=(suffix='',mass=200,type='water')=>{
 const tag=suffix?'物体'+suffix+'：':'';
 return [o('type'+suffix,tag+'物質（比熱） [J/(g·K)]',options,type),
  {...s('custom'+suffix,tag+'比熱 c',.1,10,.01,1,'J/(g·K)'),hiddenWhen:p=>p['type'+suffix]!=='custom'},
  s('m'+suffix,tag+'質量 m',50,1000,1,mass,'g'),s('t'+suffix,tag+'初めの温度',0,100,1,20,'℃')];
};
export const heating=sim(30,'熱容量と比熱','加熱・冷却、2物体の比較、仮想実験から熱容量と比熱を理解しよう。',
 ['Q = CΔT = mcΔT','C = mc'],
 [...materialControls(),o('action','操作',[['heat','加熱'],['cool','冷却']]),o('mode','指定する量',[['q','熱量を指定'],['target','目標温度を指定']]),
 {...s('Q','吸収・放出する熱量の大きさ',0,1000000,1,8400,'J'),maxFor:p=>heatLimit(p,p.action==='cool'),hiddenWhen:p=>p.mode!=='q'},
 {...s('target','目標温度',0,100,.1,30,'℃'),minFor:p=>p.action==='cool'?0:p.t,maxFor:p=>p.action==='cool'?p.t:100,hiddenWhen:p=>p.mode!=='target'},
 progress(p=>heatingState(p).Q>0?100:0)],
 (d,p)=>{const z=heatingState(p);tank(d,152,296,p,z.currentT,z.currentQ,C.blue,z.cooling?'冷却中の物体':'加熱中の物体',z.cooling);
  graph(d,{xmax:z.Q,temperatures:[p.t,z.target],xlabel:'熱量の大きさ [J]',series:[{path:[[0,p.t],[z.Q,z.target]],color:C.blue,dash:[7,5]},{path:[[0,p.t],[z.currentQ,z.currentT]],color:C.blue}],points:[{Q:z.currentQ,t:z.currentT,color:C.orange,selected:true}]});},
 p=>{const z=heatingState(p);return [m('比熱 c',z.c,'J/(g·K)'),m('熱容量 C',z.capacity,'J/K'),m('温度変化 ΔT',z.delta,'K'),m('加熱・冷却後の温度',z.target,'℃'),m('熱量 Q（吸収を正）',z.signedQ,'J'),m('現在の温度',z.currentT,'℃'),m('現在までの熱量（大きさ）',z.currentQ,'J')]},
 ['実線は現在まで、破線は設定した熱量までの予測。進行状況は熱量の割合で、実際の経過秒数ではない。','冷却では放出した熱量を負とする。熱量の大きさは正の値で指定する。','一定の比熱、温度0〜100℃（状態変化・周囲への熱損失なし）の理想化モデル。油の比熱は教材に合わせた代表値。'],
 [L('温度変化（破線：予測）',C.blue),L('現在の状態',C.orange)],pAnim);
heating.simulationLabel='① 加熱・冷却';heating.canvasHeight=535;
heating.normalize=p=>{const z=heatingState(p);p.Q=z.Q;p.target=z.target;p.progress=z.Q>0?clamp(p.progress,0,100):0;};
heating.metricSections=[['計算結果',5],['現在の状態',2]];

export const compareHeat=sim(30,'2つの物体の温まりやすさ','物質・質量・初期温度を個別に設定し、等しい熱量で加熱しよう。',
 ['Q = mcΔT','ΔT = Q / C'],
 [...materialControls('A',100,'water'),...materialControls('B',100,'oil'),
 {...s('Q','それぞれに与える熱量',0,1000000,1,840,'J'),maxFor:p=>compareHeatState(p).limit},progress(p=>compareHeatState(p).Q>0?100:0)],
 (d,p)=>{const z=compareHeatState(p);
  tank(d,28,264,z.a,z.a.currentT,z.currentQ,C.blue,'物体A',false);tank(d,308,264,z.b,z.b.currentT,z.currentQ,C.green,'物体B',false);
  graph(d,{xmax:z.Q,temperatures:[z.a.t,z.b.t,z.a.target,z.b.target],xlabel:'各物体への熱量 Q [J]',series:[...[[z.a,C.blue],[z.b,C.green]].flatMap(([a,color])=>[{path:[[0,a.t],[z.Q,a.target]],color,dash:[7,5]},{path:[[0,a.t],[z.currentQ,a.currentT]],color}])],points:[{Q:z.currentQ,t:z.a.currentT,color:C.blue,selected:true},{Q:z.currentQ,t:z.b.currentT,color:C.green,selected:true}]});},
 p=>{const z=compareHeatState(p);return [m('物体Aの現在の温度',z.a.currentT,'℃'),m('物体Bの現在の温度',z.b.currentT,'℃'),m('各物体が吸収した熱量（現在）',z.currentQ,'J')]},
 ['同じ質量なら比熱が小さい物質ほど、同じ熱量で大きく温度が上がる。','同じ物質なら質量が小さいほど温度上昇が大きい。熱容量 C = mc が小さいほど温まりやすい。','破線は設定熱量までの予測。両方の温度が100℃以下になるよう熱量の上限を自動調整する。'],
 [L('物体A',C.blue),L('物体B',C.green)],pAnim);
compareHeat.simulationLabel='② 物体の比較';compareHeat.canvasHeight=535;
compareHeat.normalize=p=>{const z=compareHeatState(p);p.Q=z.Q;p.progress=z.Q>0?clamp(p.progress,0,100):0;};
compareHeat.comparison={caption:'加熱後の計算結果',firstColumn:'物理量',columns:['物体A','物体B'],rows:p=>{
 const {a,b}=compareHeatState(p);return [
  ['比熱 [J/(g·K)]',fmt(a.c),fmt(b.c)],['熱容量 [J/K]',fmt(a.capacity),fmt(b.capacity)],
  ['温度上昇 [K]',fmt(a.delta),fmt(b.delta)],['加熱後の温度 [℃]',fmt(a.target),fmt(b.target)]];
}};

export const measureHeat=sim(30,'仮想実験：比熱を求める','試料に一定の熱量を繰り返し与え、測定点の差から熱容量と比熱を求めよう。',
 ['C = ΔQ / ΔT','c = C / m'],
 [o('sample','試料（比熱は未知）',[['A','試料A'],['B','試料B'],['C','試料C'],['D','試料D']]),s('m','質量 m',50,1000,1,400,'g'),s('t','初めの温度',0,99,1,20,'℃'),
 {...s('step','1回に加える熱量',0,100000,1,800,'J'),minFor:p=>Math.min(1,experimentState(p).limit),maxFor:p=>experimentState(p).limit},
 s('count','測定点数',1,5,1,5,'点')],
 (d,p)=>{const z=experimentState(p);graph(d,{top:48,bottom:302,xmax:z.all[4].Q,temperatures:z.all.map(x=>x.t),xlabel:'与えた熱量 Q [J]',xticks:4,
  series:[{path:z.points.map(x=>[x.Q,x.t]),color:C.blue}],selection:z.ready?z.indices.map(i=>z.points[i]):null,
  points:z.points.map((x,i)=>({...x,selected:z.selected.includes(i),color:z.selected.includes(i)?C.orange:C.blue}))});},
 p=>{const z=experimentState(p);return [m('熱量の差 ΔQ',z.ready?z.dq:'未選択','J',4),m('温度の差 ΔT',z.ready?z.dt:'未選択','K',4),
  ...(p.revealed&&z.ready?[m('熱容量 C = ΔQ / ΔT',z.dq/z.dt,'J/K'),m('比熱 c = C / m',z.dq/z.dt/p.m,'J/(g·K)')]:[])];},
 ['測定開始で5点を順に記録する（0 Jの初期温度を含む）。','表から2点を選び、熱量の差を温度の差で割ると熱容量が求まる。質量で割ると比熱になる。','仮想実験データは一定比熱の理想計算値で、実測値・測定誤差・熱損失を含まない。'],
 [L('測定点',C.blue),L('選択した点',C.orange)],{key:'count',rate:1/.7,discrete:true,nearCanvas:true,restartAtEnd:true,restartOnParameterChange:true,rewindLabel:'測定をリセット'});
measureHeat.simulationLabel='③ 比熱の測定';measureHeat.canvasHeight=360;
measureHeat.normalize=p=>{const z=experimentState(p);p.step=z.step;p.count=z.count;p.selected=z.selected;if(!z.ready)p.revealed=false;};
measureHeat.onParameterChange=(p,key)=>{if(key!=='count'){p.count=5;p.selected=[2,4];p.revealed=false;}};
measureHeat.measurements={
 rows:p=>experimentState(p).points.map((x,i)=>[String(i+1),fmt(x.Q,4),fmt(x.t,4)]),
 selected:p=>experimentState(p).selected,
 select:(p,i)=>{const a=experimentState(p).selected;p.selected=a.includes(i)?a.filter(x=>x!==i):[...a,i].slice(-2);p.revealed=false;},
 canReveal:p=>experimentState(p).ready
};
heating.variants=[compareHeat,measureHeat];

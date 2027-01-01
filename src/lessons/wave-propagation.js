import {fmt,clamp} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

// All x coordinates are metres; displacements are centimetres, as in the examples.
const amplitude=(value,min=.5)=>s('A','最大変位',min,4,.5,value,'cm');
const speed=(max=3)=>s('v','波の速さ',.5,max,.1,1,'m/s');
const time=(max,maxFor)=>({...s('t','経過時間 t',0,max,.05,0,'s'),...(maxFor?{maxFor}:{})});
const anim={key:'t',rate:1,nearCanvas:true,restartAtEnd:true,pauseOnParameterChange:true,rewindLabel:'0秒に戻す'};
const textMetric=(label,value,unit='')=>({label,value,unit});
const labels=['A','B','C','D','E'];
const eps=1e-9;
const clean=v=>Math.abs(v)<eps?0:v;
const sine=(x,A,wavelength)=>clean(A*Math.sin(2*Math.PI*x/wavelength));
export const halfSine=(x,left,right,A)=>x<=left+eps||x>=right-eps?0:A*Math.sin(Math.PI*(x-left)/(right-left));
export const triangle=(x,peak,A)=>clean(A*Math.max(0,1-Math.abs(x-peak)));

// Draw slightly larger ticks for phone-sized plots, with the direction cue
// on its own row; the standard app canvas remains unchanged.
function positionGraph(d,{xmax,ymin=-4,ymax=4,xstep=1,top=56,bottom=298,letters=false,direction=false}){
 const left=58,right=570,X=x=>left+x/xmax*(right-left),Y=y=>bottom-(y-ymin)/(ymax-ymin)*(bottom-top);
 for(let x=0;x<=xmax+eps;x+=xstep){d.line(X(x),top,X(x),bottom,C.grid,1);d.text(X(x),bottom+20,fmt(x),C.muted,20,'center')}
 for(let y=ymin;y<=ymax+eps;y+=2){d.line(left,Y(y),right,Y(y),C.grid,1);d.text(left-10,Y(y),fmt(y),C.muted,20,'right')}
 d.line(left,Y(0),right,Y(0),C.slate,1.7);d.line(left,top,left,bottom,C.slate,1.6);d.line(left,bottom,right,bottom,C.slate,1.4);
 d.text(left,18,'変位 y [cm]',C.ink,21);
 if(direction){d.text(right-104,18,'波の進行方向',C.blue,20,'right');d.arrow(right-90,18,right-8,18,C.blue,2.5)}
 d.text(right,bottom+(letters?70:48),'位置 x [m]',C.ink,21,'right');
 const series=(f,c=C.blue,dash=[],w=3)=>{
  // Sample only the displayed domain. Endpoints and all bounds are finite.
  d.path(Array.from({length:601},(_,j)=>{const x=xmax*j/600;return [X(x),Y(f(x))]}),c,w,dash);
 };
 const poly=(points,c=C.blue,dash=[],w=3)=>d.path(points.map(([x,y])=>[X(x),Y(y)]),c,w,dash);
 const mark=(x,y,c=C.orange,r=7)=>d.circle(X(x),Y(y),r,c);
 const observe=(x,y,label='P')=>{
  d.line(X(x),top,X(x),bottom,C.orange,1.5,[5,4]);mark(x,y);
  if(label)d.text(X(x)+(x>xmax*.8?-13:13),Math.max(top+13,Math.min(bottom-11,Y(y)-16)),label,C.orange,22,x>xmax*.8?'right':'left');
 };
 return {X,Y,top,bottom,series,poly,mark,observe};
}

export function propagationState(p){
 const distance=p.v*p.t, displacement=x=>halfSine(x,distance-2,distance,p.A);
 const points=labels.map((label,x)=>({label,x,arrival:x/p.v,y:displacement(x),started:p.t+eps>=x/p.v}));
 return {distance,displacement,points,started:points.filter(q=>q.started).map(q=>q.label)};
}
function propagationDraw(d,p){
 const z=propagationState(p),g=positionGraph(d,{xmax:6,ymin:0,ymax:4,bottom:270,letters:true,direction:true});
 g.series(z.displacement);
 // A through E have fixed equilibrium positions, not the positions of the crest.
 for(const q of z.points){
  const c=q.label==='B'?C.orange:C.blue;
  d.line(g.X(q.x),g.Y(0),g.X(q.x),g.Y(q.y),c,1.6,[4,4]);
  g.mark(q.x,q.y,c,q.label==='B'?7:6);
  d.text(g.X(q.x),g.bottom+43,q.label,c,22,'center');
 }
 d.text(300,370,'ひもの各点 A〜E は上下にのみ振動する',C.ink,21,'center');
}
export const propagation=sim(33,'波の伝わり方①','4つの例題に合わせて、波形の移動と媒質そのものの振動を確認しよう。',
 ['波形の進行と媒質の振動'],
 [speed(),amplitude(2),time(12,p=>6/p.v)],propagationDraw,
 p=>{const z=propagationState(p);return [m('点Bの変位',z.points[1].y,'cm'),m('波の先端の移動距離',z.distance,'m'),m('点Bの水平移動距離',0,'m'),textMetric('振動を始めた点の順番',z.started.join(' → ')),...z.points.map(q=>m('点'+q.label+'が振動を始める時刻',q.arrival,'s'))]},
 ['例題1：A、B、C、D、Eの順に振動が始まる。波が右へ進んでも点Bは上下にしか動かない。','例題の図は正のパルス波。広がる波形とひもにつけた目印を区別しよう。波が通過した後は変位0に戻る。','A〜Eの間隔は1 m。演習1の0.5秒間隔は波の速さを2 m/sに設定すると確認できる。'],
 [L('ひもの波形・点A/C/D/E',C.blue),L('点B',C.orange)],anim);
propagation.simulationLabel='① 波の伝わり方';propagation.canvasHeight=395;
propagation.metricSections=[['現在の状態',4],['各点が振動を始める時刻',5]];
// Changing wave speed starts a new observation at t = 0; only its time limit follows v.
propagation.onParameterChange=(p,key)=>{if(key==='v')p.t=0};

export function readingState(p){
 const displacement=x=>sine(x,p.A,4);
 return {displacement,y:displacement(p.x),crest:p.A,trough:-p.A,difference:2*p.A,crests:[1,5],troughs:[3,7],zeros:[0,2,4,6,8]};
}
function readingDraw(d,p){
 const z=readingState(p),g=positionGraph(d,{xmax:8,top:45,bottom:294});
 g.series(z.displacement);
 for(let x=0;x<=8;x++)g.mark(x,z.displacement(x),C.blue,4.5);
 g.observe(p.x,z.y);
}
export const displacementReading=sim(33,'波形と変位の読み取り','横軸の位置を指定して、その点の変位を読み取ろう。',
 ['山・谷・変位0の位置'],
 [amplitude(2,1),s('x','観測位置 x',0,8,.5,1,'m')],readingDraw,
 p=>{const z=readingState(p);return [m('観測点の変位',z.y,'cm'),m('山の変位',z.crest,'cm'),m('谷の変位',z.trough,'cm'),m('山と谷の変位の差',z.difference,'cm'),textMetric('山の位置',z.crests.join('、'),'m'),textMetric('谷の位置',z.troughs.join('、'),'m'),textMetric('変位0の位置',z.zeros.join('、'),'m')]},
 ['例題2：x = 1、2、3、4、5 m の変位を順番に読み取ろう。','負の変位は、ひもの元の位置より下にあることを意味する。山から谷までの差は、山の変位から谷の変位を引く。','この図はある瞬間の波形。横軸は時間ではなく位置。'],
 [L('波形',C.blue),L('観測点P',C.orange)]);
displacementReading.simulationLabel='② 波形と変位';displacementReading.canvasHeight=360;
displacementReading.metricSections=[['観測結果',4],['各位置の確認',3]];

const isExample=p=>p.mode==='example';
const isPulse=p=>p.kind==='pulse';
// A crest/trough at a graph boundary is counted once; at a wave front
// the displacement is zero, so no uncreated extrema are counted.
function extrema(xmax,shift,phase,front=Infinity){
 const out=[];
 const kmin=Math.ceil(-shift/3-phase-eps),kmax=Math.floor((xmax-shift)/3-phase+eps);
 for(let k=kmin;k<=kmax;k++){const x=clean(shift+3*(k+phase));if(x<front-eps)out.push(x)}
 return out;
}
export const waveTypeMaxTime=p=>(isExample(p)?(isPulse(p)?7:12):14)/p.v;
export function waveTypeState(p){
 const distance=p.v*p.t,example=isExample(p),pulse=isPulse(p),xmax=example?12:Math.max(12,Math.ceil(distance));
 const initial=pulse?x=>halfSine(x,3,5,p.A):x=>sine(x,p.A,3);
 const displacement=example?x=>initial(x-distance):
  pulse?x=>halfSine(x,distance-2,distance,p.A):x=>x>distance?0:sine(x-distance,p.A,3);
 const candidate=example?4+distance:distance-1;
 const peak=pulse&&candidate>=0&&candidate<=xmax?candidate:null;
 const crests=pulse?[]:extrema(xmax,distance,.25,example?Infinity:distance);
 const troughs=pulse?[]:extrema(xmax,distance,.75,example?Infinity:distance);
 return {distance,example,pulse,xmax,initial,displacement,sourceY:displacement(0),peak,crests,troughs};
}
function typeDraw(d,p){
 const z=waveTypeState(p),g=positionGraph(d,{xmax:z.xmax,xstep:z.xmax<=12?2:3,direction:true});
 if(z.example)g.series(z.initial,C.slate,[6,5],1.8);
 g.series(z.displacement);
 g.mark(0,z.sourceY);
 d.text(g.X(0)+12,Math.max(g.top+13,Math.min(g.bottom-12,g.Y(z.sourceY)-14)),'波源',C.orange,21);
}
export const waveTypes=sim(33,'連続波とパルス波','波源を一度だけ動かす場合と、繰り返し動かす場合を比較しよう。',
 ['波形A：パルス波','波形B：連続波'],
 [o('kind','波の種類',[['pulse','パルス波（波形A）'],['continuous','連続波（波形B）']]),o('mode','観察する場面',[['example','例題の波形から移動'],['source','波源からの発生']]),speed(),amplitude(2),time(28,waveTypeMaxTime)],typeDraw,
 p=>{const z=waveTypeState(p);return [m('波の移動距離',z.distance,'m'),m('波源の変位',z.sourceY,'cm'),...(z.pulse?[z.peak===null?textMetric('山の位置','未到達'):m('山の位置',z.peak,'m')]:[m('表示範囲内の山の個数',z.crests.length,'個',0),m('表示範囲内の谷の個数',z.troughs.length,'個',0)])]},
 ['例題3：初期値の波形Aは x = 3〜5 m にある半正弦のパルス波。初期状態の波形Bには山と谷が各4個ある。','速さ1 m/sで2秒再生すると、波形Aは右に2 m移動する。初期波形（破線）と比較しよう。','「波源からの発生」に切り替えると、ひもの左端（橙色の点）から波が作られる様子が見られる。連続波の場合、波源の振動は初めに負の向きに動く。'],
 [L('現在の波形',C.blue),L('移動前（例題モード）',C.slate),L('波源',C.orange)],anim);
waveTypes.simulationLabel='③ 連続波・パルス波';waveTypes.canvasHeight=360;
waveTypes.onParameterChange=(p,key)=>{if(key==='mode'||key==='kind')p.t=0};

export function translationState(p){
 const distance=p.v*p.t,peak=2+distance,displacement=x=>triangle(x,peak,p.A),xmax=Math.max(7,Math.ceil(3+4*p.v),Math.ceil(peak+1));
 return {distance,peak,displacement,xmax,observedY:displacement(p.x),originalPointY:displacement(2)};
}
function translationDraw(d,p){
 const z=translationState(p),g=positionGraph(d,{xmax:z.xmax,ymin:0,ymax:4,xstep:z.xmax>8?2:1,direction:true});
 // Exact triangle vertices, not a sampled approximation.
 const poly=peak=>[[0,0],[peak-1,0],[peak,p.A],[peak+1,0],[z.xmax,0]];
 g.poly(poly(2),C.slate,[6,5],1.8);g.poly(poly(z.peak));
 g.observe(p.x,z.observedY);
}
export const translation=sim(33,'波形の移動と媒質の変位','三角形のパルス波が進む様子と、一定位置にある媒質の点の変位を観察しよう。',
 ['波形の移動距離 = 速さ × 時間'],
 [speed(2),amplitude(3),s('x','観測位置 P',0,7,.5,4,'m'),time(4)],translationDraw,
 p=>{const z=translationState(p);return [m('波形の移動距離',z.distance,'m'),m('山の位置',z.peak,'m'),m('観測点Pの変位',z.observedY,'cm'),m('観測点Pの水平移動距離',0,'m'),m('初めに x = 2 m にあった点の現在位置',2,'m'),m('その点の現在の変位',z.originalPointY,'cm')]},
 ['例題4：時刻0秒の山の位置は2 m。速さ1 m/sのとき、2秒後に山は4 mに移動する。','観測位置を4 mに固定し、0、1、2、3、4秒の変位を読み取ってみよう。','最初に x = 2 m にあったひもの点は、水平方向に動かない。波の山の位置と区別しよう。'],
 [L('現在の波形',C.blue),L('時刻0秒の波形（破線）',C.slate),L('観測点P',C.orange)],anim);
translation.simulationLabel='④ 波形の移動';translation.canvasHeight=360;
propagation.variants=[displacementReading,waveTypes,translation];

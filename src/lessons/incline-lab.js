import {adaptiveScale,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {C,L} from '../draw.js';
import {fmt} from '../physics.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {inclineDefaults as D,inclineCompare as compare,horizontalRemoval as horizontal,removalGraph,inclineFriction as friction,uphill,inclineDuration as duration,inclineExtent as extent} from '../incline-comparison.js?v=0.21.13';

const E=1e-9,n=x=>fmt(Math.abs(x)<E?0:x,3),rad=t=>t*Math.PI/180;
const anim={key:'t',rate:1,loop:false,nearCanvas:true,restartOnParameterChange:true,restartAtEnd:true};
const mass=(id,label,v)=>s(id,label,.5,10,.5,v,'kg');
const theta=(id,label,v)=>s(id,label,0,60,1,v,'°');
const F=(v=0)=>s('F','引く力 F',0,60,.1,v,'N');
const v=(v0,min=.5)=>s('v0','初速度の大きさ',min,12,.1,v0,'m/s');
const preset=(id,label,k,values={})=>({id,label:()=>label,pauseAnimation:true,run:p=>Object.assign(p,D[k],values,{t:0})});
const time=k=>({...s('t','経過時間',0,k===5?15:k===3?5:3,.01,0,'s'),maxFor:p=>duration(k,p)});
const arrow=(d,x,y,dx,dy,c)=>{if(Math.hypot(dx,dy)>E)d.arrow(x,y,x+dx,y+dy,c,3.3)};
// Draw a true-angle plane, with a common along-plane scale for all compared blocks.
function plane(d,{cx,cy,angle,x,lo,hi,L:len,mass:weight,name,rough=false,velocity=0,frictionForce=null,forceScale=0,velocityScale=0,forces=null}){
 const th=rad(angle),scale=len/Math.max(1,hi-lo),q=(x-(lo+hi)/2)*scale,initial=-(lo+hi)/2*scale,half=len/2+30;
 const c=d.ctx;c.save();c.translate(cx,cy);c.rotate(th);
 if(rough)d.ground(-half,0,2*half);else d.line(-half,0,half,0,C.slate,2);
 d.line(initial,0,initial,10,C.muted,1.5,[3,3]);d.circle(initial,10,3,C.muted);
 d.box(q-26,-34,52,34,'','#d9eaf4');
 if(frictionForce!==null)arrow(d,q,-4,frictionForce*forceScale,0,C.purple);
 arrow(d,q,-47,velocity*velocityScale,0,C.blue);
 if(forces){
  const [f,mg,N]=forces,k=forceScale;
  arrow(d,q,-17,-f*k,0,C.orange);
  arrow(d,q,-17,mg*Math.sin(th)*k,mg*Math.cos(th)*k,C.purple);
  arrow(d,q,-17,0,-N*k,C.green);d.circle(q,-17,3,C.ink);
 }
 c.restore();
 d.text(cx,cy+half*Math.sin(th)+18,n(angle)+'°',C.muted,18,'center');
}
const readSingle=(pairs)=>pairs.map(([label,val,unit])=>m(label,val,unit||'',3));
const compareSim=sim(null,'質量・傾斜角による加速度の比較','3物体を同時に静止状態から滑らせ、質量・角度の影響を比較しよう。',['a = g sinθ','N = mg cosθ','x = ½at²'],
 [...['A','B','C'].flatMap(k=>[mass('m'+k,'物体 '+k+' の質量',D[2]['m'+k]),theta('theta'+k,'斜面 '+k+' の傾斜角',D[2]['theta'+k])]),time(2)],
 (d,p)=>{
  const z=compare(p),ex=extent(2,p),vmax=Math.max(1,...compare({...p,t:3}).map(c=>c.v));
  z.forEach((c,i)=>{const cx=100+i*200;
   d.text(cx,23,c.name+'：'+n(c.m)+' kg',C.ink,22,'center');
   d.text(cx,50,'a = '+n(c.a)+' m/s²',C.green,20,'center');
   plane(d,{cx,cy:175,angle:c.theta,x:c.x,...ex,L:108,mass:c.m,name:c.name,velocity:c.v,velocityScale:34/vmax});
   d.text(cx,296,'v = '+n(c.v)+' m/s',C.ink,18,'center');
   d.text(cx,323,'x = '+n(c.x)+' m',C.ink,18,'center');
  });
  d.text(300,355,'同じ時間・同じ斜面方向の距離縮尺',C.muted,19,'center');
 },
 p=>compare(p).map(z=>m(z.name+' の加速度',z.a,'m/s²',3)),
 ['滑らかな斜面で質量には依存せず、傾斜角で加速度が決まる。','3物体を同時に静止から滑らせる。斜面方向の距離の縮尺は3物体共通で、観察中固定。斜面の長さと物体の大きさは模式的。'],[L('速度',C.blue)],anim);
compareSim.simulationLabel='② 質量・傾斜角の比較';compareSim.canvasHeight=380;
compareSim.actionButtons=[preset('example2','例題2',2),preset('exercise03','演習03',2,{mA:2,mB:4,mC:2,thetaA:30,thetaB:30,thetaC:60})];
compareSim.comparison={caption:'3物体の運動（斜面下向き正）',firstColumn:'物理量',columns:['A','B','C'],rows:p=>{const z=compare(p);return [['斜面方向の重力 [N]',...z.map(c=>n(c.parallel))],['垂直抗力 [N]',...z.map(c=>n(c.N))],['加速度 [m/s²]',...z.map(c=>n(c.a))],['速度 [m/s]',...z.map(c=>n(c.v))],['変位 [m]',...z.map(c=>n(c.x))]]}};

const removal=sim(null,'水平面上の運動と引く力の取り除き','設定時刻で外力を0にし、速度の連続性と加速度の変化を確認しよう。',['N = mg','f′ = μ′N','ma = F − f′（滑走中）'],
 [mass('m','物体の質量',4),s('mu','動摩擦係数',0,1,.05,.25),F(20),v(3),s('removeAt','引く力を取り除く時刻',0,5,.1,1.5,'s'),time(3)],
 (d,p)=>{
  const z=horizontal(p),ex=extent(3,p),x=110+380*z.x/Math.max(1,ex.hi),k=removalForceScale(p);
  d.text(300,22,z.t<z.r?'外力あり':'外力を取り除いた後',C.ink,22,'center');
  d.text(300,49,z.state+'　 a = '+n(z.a)+' m/s²',C.green,20,'center');
  d.ground(22,158,556);d.box(x-35,100,70,58,'m');
  arrow(d,x,113,z.applied*k,0,C.orange);arrow(d,x,150,z.friction*k,0,C.purple);
  if(z.v>0)arrow(d,x,83,z.v*removalVelocityScale(p),0,C.blue);
  d.line(110,160,110,174,C.muted,1.5,[4,3]);d.text(110,189,'初期位置',C.muted,17,'center');
  const pts=removalGraph(p),ymax=Math.max(1,...pts.map(q=>q[1]))*1.1;
  const graph=d.graph({xmin:0,xmax:5,ymin:0,ymax,left:70,right:570,top:246,bottom:445,xlabel:'経過時間 t [s]',ylabel:'速度 v [m/s]',xticks:5,yticks:4});
  graph.poly(pts,C.blue,3.4);
  d.line(graph.X(z.r),graph.top,graph.X(z.r),graph.bottom,C.orange,1.6,[5,4]);
  d.line(graph.X(z.t),graph.top,graph.X(z.t),graph.bottom,C.muted,1.4,[4,3]);d.circle(graph.X(z.t),graph.Y(z.v),5,C.green);
 },
 p=>{const z=horizontal(p);return readSingle([['現在の外力',z.applied,'N'],['垂直抗力',z.N,'N'],['滑走時の動摩擦力',z.f,'N'],['現在の摩擦力（右向き正）',z.friction,'N'],['外力ありの加速度（滑走中）',z.a1,'m/s²'],['取り除いた後の加速度（滑走中）',z.a2,'m/s²'],['現在の加速度',z.a,'m/s²'],['現在の速度',z.v,'m/s'],['変位',z.x,'m'],['状態',z.state]])},
 ['力を取り除く瞬間に加速度は変化するが速度と位置は連続。','右向きに滑っている状態から開始する。減速して停止した場合は、外力が動摩擦力より小さいため静止摩擦力がつり合うと仮定し、逆向きには動かない。静止摩擦係数は動摩擦係数以上とする。','橙の破線：外力を取り除く時刻。緑の点：現在の速度。観察時間は5秒。'],[L('速度',C.blue),L('外力',C.orange),L('摩擦力',C.purple)],anim);
removal.simulationLabel='③ 外力を取り除く';removal.canvasHeight=495;
removal.actionButtons=[preset('example3','例題3',3),...[[10.9,'A'],[4.9,'B'],[2.9,'C']].map(([f,name])=>preset('exercise05'+name,'演習05 '+name,3,{m:2,F:f,removeAt:5}))];

const rough=sim(null,'摩擦力のある斜面と運動方向の比較','同じ斜面で下向き・上向きに滑る物体を同時に比較しよう。',['下り：ma = mg sinθ − f′','上り：ma = mg sinθ + f′','f′ = μ′mg cosθ'],
 [mass('m','物体の質量',2),theta('theta','傾斜角',30),o('frictionMode','摩擦力の指定方法',[['direct','動摩擦力を直接指定'],['coefficient','動摩擦係数を指定']]),{...s('f','動摩擦力',0,40,.1,4,'N'),hiddenWhen:p=>p.frictionMode!=='direct'},{...s('mu','動摩擦係数',0,1,.05,.2),hiddenWhen:p=>p.frictionMode!=='coefficient'},v(3),time(4)],
 (d,p)=>{
  const z=friction(p),ex=extent(4,p),end=friction({...p,t:3}),vmax=Math.max(1,p.v0,...end.cases.map(c=>Math.abs(c.v)));
  z.cases.forEach((c,i)=>{
   const cx=150+i*300;d.text(cx,24,c.name,C.ink,23,'center');d.text(cx,56,'a = '+n(c.a)+' m/s²',C.green,20,'center');
   plane(d,{cx,cy:185,angle:p.theta,x:c.x,...ex,L:156,mass:p.m,name:c.name,rough:true,velocity:c.v,velocityScale:45/vmax,frictionForce:c.friction,forceScale:42/Math.max(1,z.f)});
   d.text(cx,328,'v = '+n(c.v)+' m/s',C.ink,20,'center');
   d.text(cx,358,c.ended?'停止直前で観察終了':'滑走中',c.ended?C.muted:C.ink,18,'center');
  });
 },p=>{const z=friction(p);return readSingle([['重力の平行成分',z.parallel,'N'],['垂直抗力',z.N,'N'],['動摩擦力',z.f,'N'],['下りの加速度',z.cases[0].a,'m/s²'],['上りの加速度',z.cases[1].a,'m/s²']])},
 ['右向き（斜面下向き）を正とする。上向きに滑るときは重力の平行成分と動摩擦力が同じ向き。','動摩擦力を直接指定するか、動摩擦係数から求める。','動摩擦のみを指定しているため、各物体が最初に速度0になる直前までを個別に描画する。停止した側の表示はその時点で固定し、静止摩擦や折り返しは推定しない。'],[L('速度',C.blue),L('動摩擦力',C.purple)],anim);
rough.simulationLabel='④ 摩擦力と運動方向';rough.canvasHeight=385;
rough.actionButtons=[preset('example4','例題4',4),preset('exercise06','演習06',4,{theta:45,frictionMode:'coefficient',mu:.2}),preset('exercise08','演習08',4,{f:3})];
rough.comparison={caption:'運動方向による比較（斜面下向き正）',firstColumn:'物理量',columns:['滑り下り','滑り上り'],rows:p=>{const z=friction(p).cases;return [['動摩擦力 [N]',...z.map(c=>n(c.friction))],['加速度（滑走中） [m/s²]',...z.map(c=>n(c.a))],['速度 [m/s]',...z.map(c=>n(c.v))],['変位 [m]',...z.map(c=>n(c.x))],['各物体の観察時間 [s]',...z.map(c=>n(c.observed))],['状態',...z.map(c=>c.ended?'停止直前で終了':'滑走中')]]}};

const up=sim(null,'斜面を上る物体の運動','滑らかな斜面で、上向きの初速度や外力による加速・減速・折り返しを確かめよう。',['ma = F − mg sinθ','v = v₀ + at','x = v₀t + ½at²'],
 [mass('m','物体の質量',2),theta('theta','傾斜角',30),v(9.8,0),s('F','引く力 F',0,100,.1,0,'N'),time(5)],
 (d,p)=>{
  const z=uphill(p),ex=extent(5,p),end=uphill({...p,t:z.end}),k=42/Math.max(1,p.F,p.m*9.8),vmax=Math.max(1,p.v0,Math.abs(end.v));
  d.text(300,25,z.state,C.ink,23,'center');d.text(300,56,'a = '+n(z.a)+' m/s²　 v = '+n(z.v)+' m/s',C.green,20,'center');
  plane(d,{cx:300,cy:220,angle:p.theta,x:-z.x,...ex,L:230,mass:p.m,name:'m',velocity:-z.v,velocityScale:58/vmax,forceScale:k,forces:[p.F,p.m*9.8,z.N]});
  d.text(300,405,'上向き正：変位 '+n(z.x)+' m',C.ink,21,'center');
 },
 p=>{const z=uphill(p);return readSingle([['重力の平行成分（下向き）',z.parallel,'N'],['垂直抗力',z.N,'N'],['合力（上向き正）',z.net,'N'],['加速度（上向き正）',z.a,'m/s²'],['速度（上向き正）',z.v,'m/s'],['変位（上向き正）',z.x,'m'],['折り返し時刻',Number.isFinite(z.turnTime)?z.turnTime:'折り返さない',Number.isFinite(z.turnTime)?'s':''],['最大上昇距離',Number.isFinite(z.peak)?z.peak:'上限なし',Number.isFinite(z.peak)?'m':''],['等速運動に必要な外力',z.parallel,'N']])},
 ['斜面上向きを正とする。滑らかな斜面を仮定。','初速度9.8 m/s、傾斜角30°、外力なしで2秒後に一瞬静止し、変位9.8 mに達する。','観察時間は5秒を基本とし、折り返しが遅い場合は最長15秒まで延長する。斜面は十分長いと仮定し、端との衝突は扱わない。'],[L('速度',C.blue),L('引く力',C.orange),L('重力',C.purple),L('垂直抗力',C.green)],{...anim,maxFor:p=>duration(5,p)});
up.simulationLabel='⑤ 斜面を上る物体';up.canvasHeight=440;
up.actionButtons=[preset('exercise04','演習04',5),preset('exercise07','演習07',5,{v0:0,F:15.8}),{id:'uniform',label:()=> '等速に必要な力',pauseAnimation:true,run:p=>{p.F=uphill(p).parallel;p.t=0;}}];
const removalForceScale=p=>adaptiveScale([p.F,horizontal(p).f],65);
const removalVelocityScale=p=>adaptiveScale(removalGraph(p).map(q=>q[1]),65);
compareSim.vectorScales=p=>[scaleRuler(34/Math.max(1,...compare({...p,t:3}).map(q=>q.v)),'m/s','速度')];
removal.vectorScales=p=>[scaleRuler(removalForceScale(p)),scaleRuler(removalVelocityScale(p),'m/s','速度')];
rough.vectorScales=p=>[scaleRuler(42/Math.max(1,friction(p).f)),scaleRuler(45/Math.max(1,p.v0,...friction({...p,t:3}).cases.map(c=>Math.abs(c.v))),'m/s','速度')];
up.vectorScales=p=>[scaleRuler(42/Math.max(1,p.F,p.m*9.8)),scaleRuler(58/Math.max(1,p.v0,Math.abs(uphill({...p,t:uphill(p).end}).v)),'m/s','速度')];
export {compareSim,removal,rough,up};

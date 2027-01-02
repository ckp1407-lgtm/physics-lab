import {adaptiveScale,comparisonScale,referenceFor} from '../vector-scale.js?v=0.21.19';
import {C,L} from '../draw.js';
import {fmt,G,clamp} from '../physics.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const EPS=1e-9,clean=n=>Math.abs(n)<EPS?0:n;
const direction=n=>clean(n)>0?'右向き':clean(n)<0?'左向き':'向きなし';
const directNormal=p=>p.normalMode==='normal';
const directFriction=p=>p.frictionMode==='direct';
const massValue=p=>directNormal(p)?p.N/G:p.m;
const visible=(control,hide)=>({...control,hiddenWhen:hide,disabledWhen:hide});
const massControls=()=>[
 o('normalMode','鉛直方向の条件',[['mass','質量を指定する'],['normal','垂直抗力を指定する']]),
 visible(s('m','質量 m',.5,7,.1,2,'kg'),directNormal),
 visible(s('N','垂直抗力 N（＝重力）',.1,70,.1,19.6,'N'),p=>!directNormal(p))
];
const frictionControls=(withKinetic=false)=>[
 o('frictionMode','摩擦の条件',[['coefficient','摩擦係数を指定する'],['direct','摩擦力の大きさを指定する']]),
 visible(staticCoefficient(),directFriction),
 ...(withKinetic?[visible(kineticCoefficient(true),directFriction)]:[]),
 visible(s('limitDirect','最大静止摩擦力',0,70,.1,15,'N'),p=>!directFriction(p)),
 ...(withKinetic?[{...visible(s('kineticDirect','動摩擦力',0,70,.1,10,'N'),p=>!directFriction(p)),maxFor:p=>p.limitDirect}]:[])
];
const applied=(value=6)=>s('F','加える力 F',0,30,.1,value,'N');
const staticCoefficient=()=>s('muS','静止摩擦係数 μ',0,1,.01,.5);
const kineticCoefficient=(limited=false)=>({...s('muK','動摩擦係数 μ′',0,1,.01,.3),...(limited?{maxFor:p=>p.muS}:{})});
const normal=p=>directNormal(p)?p.N:p.m*G;
const staticMax=p=>directFriction(p)?p.limitDirect:p.muS*normal(p);
const kinetic=p=>directFriction(p)?Math.min(p.kineticDirect,p.limitDirect):Math.min(p.muK,p.muS??1)*normal(p);
const normalize=p=>{p.muK=clamp(p.muK,0,p.muS);if(p.kineticDirect!==undefined)p.kineticDirect=clamp(p.kineticDirect,0,p.limitDirect)};
const signedForce=(label,x)=>m(label,fmt(Math.abs(clean(x)),3)+(clean(x)?'（'+direction(x)+'）':''),'N');

export function staticFrictionState(p){
 const N=normal(p),limit=staticMax(p),fails=Math.abs(p.F)>limit+EPS;
 return {N,limit,f:fails?null:clean(-p.F),fails,net:fails?null:0};
}
export function kineticFrictionState(p){
 const N=normal(p),v=Number(p.dir)*p.speed,f=clean(-Math.sign(v)*kinetic(p));
 return {N,v,f,net:clean(p.F+f),a:clean((p.F+f)/massValue(p))};
}
export function frictionGraphState(p){
 const N=normal(p),limit=staticMax(p),fk=kinetic(p);
 const sliding=p.mode==='slide'||p.F>limit+EPS,f=sliding?fk:p.F;
 return {N,limit,fk,sliding,f,net:clean(p.F-f)};
}

// Exact constant-force trajectory with Coulomb friction. Recheck static
// friction at the instant of stopping; an object may remain at rest or reverse.
export function frictionMotion(p){
 const N=normal(p),limit=staticMax(p),fk=kinetic(p),F=p.F,v0=clean(p.v0);
 const fromRest=t=>{
  if(Math.abs(F)<=limit+EPS)return {x:0,v:0,a:0,f:clean(-F),net:0,type:'静止摩擦力',state:'静止'};
  const f=clean(-Math.sign(F)*fk),net=clean(F+f),a=net/massValue(p);
  return {x:.5*a*t*t,v:a*t,a,f,net,type:'動摩擦力',state:t<EPS?'動き出す':'加速中'};
 };
 if(v0===0)return {N,limit,fk,stop:null,sample:t=>{const q=fromRest(Math.max(0,t));return {...q,distance:Math.abs(q.x)}}};
 const f=clean(-Math.sign(v0)*fk),net=clean(F+f),a=clean(net/massValue(p)),stop=v0*a<0?-v0/a:null;
 const sample=time=>{
  const t=Math.max(0,time);
  if(stop!==null&&t>=stop){
   const xs=v0*stop+.5*a*stop*stop,q=fromRest(t-stop);
   return {...q,x:xs+q.x,distance:Math.abs(xs)+Math.abs(q.x),state:q.state==='静止'?'停止・静止':q.state==='動き出す'?'反対向きに動き出す':'反対向きに加速中'};
  }
  const x=v0*t+.5*a*t*t,v=v0+a*t;
  return {x,v,a,f,net,distance:Math.abs(x),type:'動摩擦力',state:a===0?'等速直線運動':a*v<0?'減速中':'加速中'};
 };
 return {N,limit,fk,stop,sample};
}
export function frictionDuration(p){
 const {stop}=frictionMotion(p);
 return stop===null?5:Math.min(30,Math.max(5,Math.ceil(stop+1)));
}
export function frictionTrack(p,info=frictionMotion(p)){
 const duration=frictionDuration(p),ends=[0,info.sample(duration).x];
 if(info.stop!==null&&info.stop<duration)ends.push(info.sample(info.stop).x);
 const lo=Math.min(...ends),hi=Math.max(...ends),span=Math.max(1,hi-lo),pad=.08*span+.15;
 return {lo:lo-pad,hi:hi+pad};
}

// Original force scale in logical canvas pixels (adjusted for larger inputs). The motion position scale is
// selected from the entire time interval and stays unchanged during playback.
const colors={F:C.blue,f:C.orange,mg:C.purple,N:C.green,v:C.red};
const forceLegend=[L('加える力 F',colors.F),L('摩擦力',colors.f),L('重力 mg',colors.mg),L('垂直抗力 N',colors.N)];
const movingLegend=[...forceLegend,L('速度の向き（力ではない）',colors.v)];
function arrow(d,x,y,dx,dy,color,width=3.5,dash=false){
 const length=Math.hypot(dx,dy);if(length<EPS)return;
 if(!dash){d.arrow(x,y,x+dx,y+dy,color,width);return}
 const a=Math.atan2(dy,dx),tipX=x+dx,tipY=y+dy,b=Math.min(12,length*.6);
 d.line(x,y,tipX,tipY,color,width,[5,4]);
 d.path([[tipX-b*Math.cos(a-.5),tipY-b*Math.sin(a-.5)],[tipX,tipY],[tipX-b*Math.cos(a+.5),tipY-b*Math.sin(a+.5)]],color,width);
}
function forceScale(d,y,scale){
 const ref=referenceFor(scale),r=575,l=r-ref*scale;
 d.line(l,y,r,y,C.muted,1.8);d.line(l,y-5,l,y+5,C.muted,1.6);d.line(r,y-5,r,y+5,C.muted,1.6);
 d.text(l-12,y,ref+' N',C.muted,20,'right');
}
function drawForces(d,p,z,{track=null,fail=false}={}){
 const cy=181,floor=221,w=108,cx=track?track.X(z.x):300;
 // Fixed scale covers the full parameter range; motion uses a time-independent bound.
 const sf=track?adaptiveScale([normal(p),p.F,...[0,frictionDuration(p)].map(t=>frictionMotion(p).sample(t).f)],108):comparisonScale(p,[z.N,p.F,z.f??0,z.f===null?z.limit:0],108,108/70);
 d.text(300,24,z.state,C.ink,24,'center');
 d.ground(22,floor,556);
 d.rect(cx-w/2,floor-80,w,80,'#e5eff5',C.slate,1.8);
 arrow(d,cx,cy,0,sf*z.N,colors.mg);arrow(d,cx,cy,0,-sf*z.N,colors.N);
 const same=!fail&&clean(p.F)!==0&&clean(z.f)!==0&&Math.sign(p.F)===Math.sign(z.f);
 if(fail){
  arrow(d,cx,cy,sf*p.F,0,colors.F);
  arrow(d,cx,cy,-Math.sign(p.F)*sf*z.limit,0,colors.f,3.5,true);
 }else if(same){
  // Both vectors lie on the same line. The shorter is dashed over the longer.
  const v=[{n:p.F,c:colors.F},{n:z.f,c:colors.f}].sort((a,b)=>Math.abs(b.n)-Math.abs(a.n));
  arrow(d,cx,cy,sf*v[0].n,0,v[0].c,5);
  arrow(d,cx,cy,sf*v[1].n,0,v[1].c,2.6,true);
 }else{
  arrow(d,cx,cy,sf*p.F,0,colors.F);arrow(d,cx,cy,sf*z.f,0,colors.f);
 }
 d.circle(cx,cy,3,C.ink);
 if(clean(z.v??0)!==0){
  const vx=Math.sign(z.v)*48;
  arrow(d,cx,63,vx,0,colors.v,2.8);
  d.text(cx,44,'運動方向',colors.v,18,'center');
 }
 if(track){
  const y=316,{lo,hi,X}=track;
  d.line(X(lo),y,X(hi),y,C.slate,1.5);
  for(let j=0;j<=3;j++){
   const value=lo+(hi-lo)*j/3,x=X(value);
   d.line(x,y-4,x,y+5,C.slate,1.4);d.text(x,y+20,fmt(value,2),C.muted,17,'center');
  }
  d.line(X(0),floor+10,X(0),y,C.muted,1.3,[4,4]);
  d.circle(X(0),y,3,C.muted);d.circle(cx,y,5,C.blue);
  d.text(300,y+47,'位置 x [m]',C.muted,20,'center');
  d.text(24,379,'質量 '+fmt(massValue(p),3)+' kg',C.muted,20);
  d.text(24,403,'経過時間 '+fmt(p.t??0,2)+' s',C.ink,20);
  forceScale(d,403,sf);
 }else{
  d.text(300,303,fail?'破線：最大静止摩擦力（比較）':'水平合力 '+fmt(z.net,3)+' N（右向き正）',C.ink,23,'center');
  d.text(24,346,'質量 '+fmt(massValue(p),3)+' kg',C.muted,20);
  forceScale(d,346,sf);
 }
}

const staticSim=sim(17,'2つの摩擦力','静止摩擦力・動摩擦力とグラフ、実際の運動を4種類のシミュレーションで確かめよう。',['fₛ ≤ μN','fₛ,max = μN'],
 [...massControls(),applied(),...frictionControls()],
 (d,p)=>{
  const z=staticFrictionState(p),state=z.fails?'最大静止摩擦力を超えた':Math.abs(p.F-z.limit)<EPS&&z.limit>EPS?'動き出す直前（静止可能）':'静止している';
  drawForces(d,p,{...z,state},{fail:z.fails});
 },
 p=>{
  const z=staticFrictionState(p);
  return [m('重力（下向き）',z.N,'N',3),m('垂直抗力（上向き）',z.N,'N',3),m('最大静止摩擦力',z.limit,'N',3),z.fails?m('現在の静止摩擦力','静止不可'):signedForce('現在の静止摩擦力',z.f),z.fails?m('水平方向の合力','動摩擦力で決定'):m('水平方向の合力',0,'N'),m('静止可能な力の余裕',Math.max(0,z.limit-p.F),'N',3)];
 },
 ['静止摩擦力は加える力とつり合うように変化する。最大静止摩擦力 μN を超えるまでは静止可能。','限界を超える場合は最大静止摩擦力を破線で比較表示し、実際の滑走中の摩擦力とは区別する。','水平面で並進だけを考え、回転は扱わない。図中の基準目盛りと共通の縮尺で力を表し、0 Nの矢印は表示しない。'],
 [L('加える力 F',colors.F),L('静止摩擦力（限界は破線）',colors.f),L('重力 mg',colors.mg),L('垂直抗力 N',colors.N)]);
staticSim.simulationLabel='① 静止摩擦力';staticSim.canvasHeight=370;

const kineticSim=sim(17,'動摩擦力','すでに滑っている物体の運動方向と、摩擦力の向きを確認しよう。',['f′ = μ′N','N = mg'],
 [...massControls(),applied(10),kineticCoefficient(),s('speed','物体の速さ',.1,5,.1,2,'m/s'),o('dir','運動方向',[['1','右向き'],['-1','左向き']])],
 (d,p)=>{const z=kineticFrictionState(p);drawForces(d,p,{...z,state:direction(z.v)+'に滑走中'});},
 p=>{const z=kineticFrictionState(p);return [m('重力（下向き）',z.N,'N',3),m('垂直抗力（上向き）',z.N,'N',3),signedForce('動摩擦力',z.f),signedForce('水平方向の合力',z.net),m('速さ',p.speed,'m/s',3),m('動摩擦力の向き',direction(z.f))]},
 ['動摩擦力は物体の速度と反対向きにはたらく。加える力と同じ向きになる場合もある。','理想化したモデルでは垂直抗力と動摩擦係数が一定なら、滑走中の速さや加える力を変えても動摩擦力の大きさは変わらない。','この図は滑走中の瞬間を表示し、停止までの運動は④で確認する。速度の向きの矢印は力の縮尺とは異なる。'],
 movingLegend);
kineticSim.simulationLabel='② 動摩擦力';kineticSim.canvasHeight=370;

const graphSim=sim(17,'静止摩擦力と動摩擦力の関係','2種類の摩擦係数を変え、静止から滑走へ切り替わる境界をグラフで確認しよう。',['fₛ,max = μN','f′ = μ′N'],
 [...massControls(),applied(),...frictionControls(true),o('mode','観察する状態',[['rest','静止から引く'],['slide','すでに右へ滑っている']])],
 (d,p)=>{
  const z=frictionGraphState(p),a=76,b=568,top=105,bottom=325,domain=Math.max(32,Math.ceil(Math.max(z.limit,z.fk,p.F)/10)*10+2),X=f=>a+(b-a)*f/domain,Y=f=>bottom-(bottom-top)*f/domain;
  d.text(300,20,z.sliding?'動摩擦力':Math.abs(p.F-z.limit)<EPS&&z.limit>EPS?'最大静止摩擦力':'静止摩擦力',C.ink,24,'center');
  d.text(a,53,'最大静止 '+fmt(z.limit,3)+' N',C.blue,21);d.text(b,53,'動摩擦 '+fmt(z.fk,3)+' N',C.orange,21,'right');
  d.text(a,84,'摩擦力 [N]',C.ink,19);
  for(let v=0;v<domain;v+=10){
   d.line(a,Y(v),b,Y(v),C.grid,1);d.text(a-10,Y(v),v,C.muted,19,'right');
   d.line(X(v),top,X(v),bottom,C.grid,1);d.text(X(v),bottom+22,v,C.muted,19,'center');
  }
  d.line(a,top,a,bottom,C.slate,1.6);d.line(a,bottom,b,bottom,C.slate,1.6);
  if(z.limit>EPS)d.line(X(0),Y(z.fk),X(z.limit),Y(z.fk),C.orange,3,[6,4]);
  d.line(X(z.limit),Y(z.fk),X(domain),Y(z.fk),C.orange,3);
  d.line(X(0),Y(0),X(z.limit),Y(z.limit),C.blue,3);
  if(z.limit>EPS)d.line(X(z.limit),Y(z.limit),X(z.limit),Y(z.fk),C.muted,1.5,[4,4]);
  d.circle(X(z.limit),Y(z.limit),4,C.blue);
  d.circle(X(p.F),Y(z.f),6,C.green,'#ffffff');
  d.text(b,380,'加える力 F [N]',C.ink,21,'right');
 },
 p=>{const z=frictionGraphState(p);return [m('最大静止摩擦力',z.limit,'N',3),m('動摩擦力の大きさ',z.fk,'N',3),m('現在の摩擦力',z.f,'N',3),m('垂直抗力',z.N,'N',3),signedForce('水平方向の合力',z.net),m('静止から動き出す条件','F > '+fmt(z.limit,3)+' N')]},
 ['静止から引くと、最大静止摩擦力までは摩擦力が加える力と等しい。境界を超えると動摩擦力に切り替わる。','すでに滑っているときは、加える力が最大静止摩擦力以下でも動摩擦力が働く。グラフの橙色の破線はその範囲を表す。','静止摩擦係数と動摩擦係数は個別に設定できる。動摩擦係数は静止摩擦係数以下に制限する。'],
 [L('静止摩擦力',C.blue),L('動摩擦力（破線を含む）',C.orange),L('現在の値',C.green)]);
graphSim.simulationLabel='③ 摩擦力のグラフ';graphSim.canvasHeight=402;graphSim.normalize=normalize;

const motionAnimation={key:'t',rate:1,loop:false,nearCanvas:true,restartOnParameterChange:true,restartAtEnd:true,maxFor:frictionDuration,rewindLabel:'最初に戻す'};
const motionSim=sim(17,'摩擦力を受ける物体の運動','力と摩擦係数、初速度を変え、動き出す・加速する・停止する運動を観察しよう。',['ma = F + fₓ','N = mg','f′ = μ′N'],
 [...massControls(),s('F','加える力 F（右向き正）',-30,30,.1,3,'N'),...frictionControls(true),s('v0','初速度（右向き正）',-5,5,.1,4,'m/s'),s('t','経過時間',0,30,.01,0,'s')],
 (d,p)=>{
  const info=frictionMotion(p),q=info.sample(p.t),{lo,hi}=frictionTrack(p,info),X=x=>135+330*(x-lo)/(hi-lo);
  drawForces(d,p,{...q,N:info.N,state:q.state+' ／ '+q.type},{track:{lo,hi,X}});
 },
 p=>{
  const info=frictionMotion(p),q=info.sample(p.t);
  return [m('最大静止摩擦力',info.limit,'N',3),m('動摩擦力の大きさ',info.fk,'N',3),signedForce('現在の摩擦力',q.f),signedForce('水平方向の合力',q.net),m('加速度（右向き正）',q.a,'m/s²',3),m('速度（右向き正）',q.v,'m/s',3),m('変位（右向き正）',q.x,'m',3),m('移動距離',q.distance,'m',3),m('重力（下向き）',info.N,'N',3),m('垂直抗力（上向き）',info.N,'N',3)];
 },
 ['右向きを正とする。静止からは最大静止摩擦力を超えた場合に動き出し、滑走中は動摩擦力が速度と反対向きにはたらく。','停止した瞬間に静止摩擦の条件を再判定する。静止できなければ外力の向きに反転する。移動距離と変位は反転すると異なる。','時間以外のパラメータを変えると再生を止めて0秒に戻る。観察時間は5秒以上で、停止時刻に応じて最大30秒。位置の縮尺は各条件の再生中に固定する。','力の矢印は図中の基準目盛りと共通の縮尺を使う（再生開始から終了まで同じ縮尺）。速度の向きの矢印は力ではなく方向を表す。'],
 movingLegend,motionAnimation);
motionSim.simulationLabel='④ 摩擦力と運動';motionSim.canvasHeight=430;motionSim.normalize=normalize;
motionSim.metricSections=[['摩擦力・合力',4],['運動の状態',4],['鉛直方向の力',2]];
const presetBase={normalMode:'mass',frictionMode:'coefficient',m:2,muS:.5,muK:.3,t:0};
motionSim.actionButtons=[
 ['rest','静止',{F:6,v0:0}],['start','動き出す',{F:12,v0:0}],['uniform','等速',{F:.3*2*G,v0:2}],['stop','減速して停止',{F:0,v0:4}]
].map(([id,label,preset])=>({id:'friction-'+id,label:()=>label,pauseAnimation:true,run:p=>Object.assign(p,presetBase,preset)}));
staticSim.scalePolicy='toggle';kineticSim.scalePolicy='toggle';
staticSim.variants=[kineticSim,graphSim,motionSim];
export default staticSim;

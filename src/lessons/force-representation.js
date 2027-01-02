import {gridRecommendation} from '../vector-scale.js?v=0.21.19';
import {fmt,vector} from '../physics.js';
import {C,L} from '../draw.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const EPS=1e-9,clean=n=>Math.abs(n)<EPS?0:n;
const components=(f,a)=>{const v=vector(f,a);return {x:clean(v.x),y:clean(v.y)}};
export function resultant(x,y){
 x=clean(x);y=clean(y);
 const net=clean(Math.hypot(x,y)),angle=net===0?null:(Math.atan2(y,x)*180/Math.PI+360)%360;
 return {x,y,net,angle};
}
const angleMetric=(label,a)=>m(label,a===null?'向きなし':Number(a.toFixed(2))%360,a===null?'':'°',2);
const origin={x:300,y:260},scale1=20;
const gridControl=value=>({...s('gridN','方眼1マスの力',.000001,1e9,'any',value,'N/マス'),numericOnly:true});
const gridN=(p,initial)=>p.gridN>0?p.gridN:initial;
const gridText=(p,initial)=>'1マス = '+gridN(p,initial)+' N';
const gridSettings=(mode,required,overflow,initial)=>{
 mode.controls.push(gridControl(initial));
 mode.recommendGrid=p=>{p.gridN=Math.max(.000001,gridRecommendation(required(p)));};
 mode.gridOverflow=p=>overflow(p)>gridN(p,initial)*(1+1e-10);
 mode.actionButtons=[...(mode.actionButtons||[]),{id:'recommend-grid',label:()=> '推奨スケールに設定',run:mode.recommendGrid}];
};
const firstNeed=(p,ratio)=>{const a=components(p.F,p.angle),x=origin.x+p.px*20,y=origin.y-p.py*20;
 return Math.max(Math.abs(a.x)*20/(ratio*(a.x>=0?576-x:x-24)),Math.abs(a.y)*20/(ratio*(a.y>=0?y-35:498-y)));};
const componentNeed=(p,cell,x,y,height,ratio,values)=>Math.max(...values.map(a=>Math.max(Math.abs(a.x)*cell/(ratio*(a.x>=0?576-x:x-24)),Math.abs(a.y)*cell/(ratio*(a.y>=0?y-35:height-22-y)))));

function grid(d,x,y,step,height,axes=true,major=1){
 const x0=24,x1=576,y0=35,y1=height-22;
 for(let i=Math.ceil((x0-x)/step);x+i*step<=x1;i++)d.line(x+i*step,y0,x+i*step,y1,C.grid,i%major===0?1.2:.65);
 for(let i=Math.ceil((y0-y)/step);y+i*step<=y1;i++)d.line(x0,y+i*step,x1,y+i*step,C.grid,i%major===0?1.2:.65);
 if(axes){d.line(x0,y,x1,y,C.slate,1.5);d.line(x,y0,x,y1,C.slate,1.5);d.text(x1,y-16,'x',C.muted,20,'right');d.text(x+13,y0-11,'y',C.muted,20);}
}
function arrow(d,x,y,u,v,color,width=4){
 if(Math.hypot(u-x,v-y)>EPS)d.arrow(x,y,u,v,color,width);
}
// When force vectors share a ray, the solid individual arrows remain visible
// beneath the thinner dashed resultant. They still have an identical origin.
function dashedArrow(d,x,y,u,v,color){
 const l=Math.hypot(u-x,v-y);if(l<EPS)return;
 const a=Math.atan2(v-y,u-x),h=Math.min(12,l*.6);
 d.line(x,y,u,v,color,2.6,[6,5]);
 d.path([[u-h*Math.cos(a-.5),v-h*Math.sin(a-.5)],[u,v],[u-h*Math.cos(a+.5),v-h*Math.sin(a+.5)]],color,3);
}
const quickAngles=[0,90,180,270];
const first=sim(13,'力の表し方','力の三要素・物体が受ける力・力の合成と分解を確認しよう。',['力の三要素：大きさ・向き・作用点'],
 [s('F','力 F',0,20,.1,10,'N'),{...s('angle','力の向き θ',0,360,.1,0,'°'),presets:quickAngles},s('px','作用点の水平位置',-2.5,2.5,.5,0,'マス'),s('py','作用点の鉛直位置',-1,1,.5,0,'マス')],
 (d,p)=>{
  const {x,y}=origin,k=scale1,px=x+p.px*k,py=y-p.py*k,a=components(p.F,p.angle);
  grid(d,x,y,k,520,false);
  d.rect(x-2.5*k,y-1.5*k,5*k,3*k,'#d9eaf4',C.slate,2);
  d.text(x,y+2*k+14,'物体',C.muted,20,'center');
  arrow(d,px,py,px+a.x*k/gridN(p,2),py-a.y*k/gridN(p,2),C.blue,4);
  d.circle(px,py,4.5,C.ink);
  d.text(25,18,gridText(p,2),C.muted,20);
 },
 p=>[m('力の大きさ',p.F,'N'),angleMetric('力の向き',p.F===0?null:p.angle%360),m('作用点（中心基準）','('+fmt(p.px)+', '+fmt(p.py)+')','マス')],
 ['力は矢印で表し、長さは力の大きさ、矢印の向きは力の向き、始点は作用点を表す。','方眼1マスの力を任意に設定できる。推奨スケールでは現在の力と作用点から縮尺を算出する。','右向きが0°、反時計回りが正。作用点の水平位置は右向き、鉛直位置は上向きを正とし、物体の中心を基準にマス数で表す。'],[L('力',C.blue),L('作用点',C.ink)]);
first.simulationLabel='① 力の三要素';first.canvasHeight=520;

// Forces are qualitative. In the three-block sketch the weights are equal,
// and the vertical contact arrows have a common relative length.
export function forceScene(p){
 const stack=p.scene==='stack',focus=stack?p.focus:'A';
 const x=300,bw=180,bh=stack?140:110,blocks=[];
 if(stack){
  for(let i=0;i<3;i++){
   const name=['A','B','C'][i],bottom=488-i*bh;
   blocks.push({name,x:x-bw/2,y:bottom-bh,w:bw,h:bh,cx:x,cy:bottom-bh/2,bottom});
  }
 }else{
  const top=190;blocks.push({name:'A',x:x-bw/2,y:top,w:bw,h:bh,cx:x,cy:top+bh/2,bottom:top+bh});
 }
 const b=blocks.find(z=>z.name===focus),forces=[];
 const push=(name,short,direction,x,y,dx,dy,color)=>forces.push({name,short,direction,x,y,dx,dy,color});
 if(stack){
  const i=['A','B','C'].indexOf(focus),u=16;
  push('重力（地球から）','重力','下向き',b.cx,b.cy,0,u,C.orange);
  const below=i===0?'床':i===1?'A':'B';
  push(below+'からの垂直抗力',below+'からの力','上向き',b.cx,b.bottom,0,-(3-i)*u,C.green);
  if(i<2){const above=i===0?'B':'C';push(above+'から押される力',above+'からの力','下向き',b.cx,b.y,0,(2-i)*u,C.purple)}
 }else{
  const wall=p.scene==='wall',hand=p.scene==='push'||wall;
  push('重力（地球から）','重力','下向き',b.cx,b.cy,0,30,C.orange);
  if(!wall)push('机からの垂直抗力','垂直抗力','上向き',b.cx,b.bottom,0,-30,C.green);
  if(hand)push('手からの力','手からの力','右向き',b.x,b.cy,50,0,C.blue);
  if(wall)push('壁からの垂直抗力','壁からの力','左向き',b.x+b.w,b.cy,-50,0,C.green);
 }
 return {stack,focus,blocks,forces};
}
const discovery=sim(13,'物体にはたらく力','注目する物体がどの物体から力を受けているか考えてから、答えを表示しよう。',['重力・接触力'],
 [o('scene','状況',[['desk','机の上の物体'],['push','机の上で右向きに押す'],['stack','3つの積み重ねた物体'],['wall','壁に押し付ける']]),
 {...o('focus','注目する物体',[['A','物体 A'],['B','物体 B'],['C','物体 C']]),hiddenWhen:p=>p.scene!=='stack',disabledWhen:p=>p.scene!=='stack'}],
 (d,p)=>{
  const q=forceScene(p),wall=p.scene==='wall',hand=p.scene==='push'||wall;
  d.text(300,25,'物体 '+q.focus+' に着目',C.ink,24,'center');
  for(const b of q.blocks){
   const active=b.name===q.focus;
   d.rect(b.x,b.y,b.w,b.h,active?'#d9eaf4':'#f0f3f6',active?C.blue:C.slate,active?3:1.6);
   d.text(b.x+26,b.cy,b.name,C.ink,24,'center');
  }
  if(q.stack){d.ground(68,488,464);d.text(526,514,'床',C.muted,20,'right')}
  else if(!wall){d.ground(65,300,470);d.text(526,329,'机',C.muted,20,'right')}
  if(hand){
   d.rect(150,214,60,62,'#f7e9d7',C.slate,1.8);d.text(180,245,'手',C.ink,23,'center');
   d.text(300,146,'手で右向きに押す',C.muted,22,'center');
  }
  if(wall){d.rect(390,145,43,194,'#e7ebef',C.slate,1.8);d.text(453,167,'壁',C.muted,20)}
  if(p.revealed){
   for(const f of q.forces){
    arrow(d,f.x,f.y,f.x+f.dx,f.y+f.dy,f.color,4.5);d.circle(f.x,f.y,3.2,f.color);
    // Label the separate forces beside their lines rather than shifting their action points.
    if(f.dx===0){if(wall)d.text(300,316,f.short,f.color,21,'center');else d.text(q.stack?402:413,f.y,f.short,f.color,21);}
    else if(f.dx>0)d.text(151,f.y-48,f.short,f.color,19,'center');
    else d.text(445,f.y,f.short,f.color,19);
   }
  }
  d.text(300,540,q.stack?'同じ重さの3物体・静止（模式図）':wall?'摩擦なし・鉛直方向はつり合わない':'摩擦なし・机との接触を保つ',C.muted,20,'center');
 },
 p=>{const q=forceScene(p);return [m('注目する物体',q.focus),m('受ける力の数',p.revealed?q.forces.length:'未表示',p.revealed?'個':''),...(p.revealed?q.forces.map(f=>m(f.name,f.direction)):[])]},
 ['まず注目する物体を決め、地球からの重力と、直接接触している物体から受ける力を考える。','答えを表示する前に、力の数・向き・作用点を考えよう。状況や着目する物体を変えると答えを隠す。','3つの積み重ねでは同じ重さの物体が静止しているものとする。矢印は相対的な大きさの模式図。壁の例では摩擦がないため重力を打ち消す上向きの力はない。'],[]);
discovery.simulationLabel='② 物体にはたらく力';discovery.canvasHeight=565;
discovery.actionButtons=[{id:'reveal-forces',label:p=>p.revealed?'力を隠す':'力を表示する',pressed:p=>!!p.revealed,run:p=>{p.revealed=!p.revealed}}];
discovery.onParameterChange=(p,key)=>{if(key==='scene'||key==='focus')p.revealed=false};

export function combineForces(p){
 const a=components(p.f1,p.a1),b=components(p.f2,p.a2),r=resultant(a.x+b.x,a.y+b.y);
 return {a,b,...r};
}
const composition=sim(13,'力の合成','2つの力を調節し、合力と水平方向・鉛直方向の成分を確かめよう。',['F = F₁ + F₂','F = √(Fₓ² + Fᵧ²)'],
 [s('f1','力 F₁',0,15,.1,4,'N'),s('a1','F₁の向き θ₁',0,360,.1,0,'°'),s('f2','力 F₂',0,15,.1,3,'N'),s('a2','F₂の向き θ₂',0,360,.1,90,'°')],
 (d,p)=>{
  const q=combineForces(p),x=300,y=280,k=16/gridN(p,2);
  grid(d,x,y,16,570);d.text(25,17,gridText(p,2),C.muted,20);
  const A=[x+k*q.a.x,y-k*q.a.y],B=[x+k*q.b.x,y-k*q.b.y],R=[x+k*q.x,y-k*q.y];
  d.line(...A,...R,C.muted,1.6,[5,5]);d.line(...B,...R,C.muted,1.6,[5,5]);
  const coincident=Math.abs(q.a.x*q.b.y-q.a.y*q.b.x)<EPS&&q.a.x*q.b.x+q.a.y*q.b.y>0;
  arrow(d,x,y,...A,C.blue,coincident?7:4);arrow(d,x,y,...B,C.orange,4);
  const overlaps=v=>Math.abs(v.x*q.y-v.y*q.x)<EPS&&v.x*q.x+v.y*q.y>0;
  if(overlaps(q.a)||overlaps(q.b))dashedArrow(d,x,y,...R,C.green);else arrow(d,x,y,...R,C.green,4);
  d.circle(x,y,4,C.ink);
 },
 p=>{const q=combineForces(p);return[m('合力の大きさ',q.net,'N'),angleMetric('合力の角度',q.angle),m('水平成分（右向き正）',q.x,'N'),m('鉛直成分（上向き正）',q.y,'N')]},
 ['2力を同じ作用点から描き、平行四辺形の対角線が合力になる。方眼1マスの力は手動設定または推奨スケールで変更できる。','同方向では大きさを足し、逆方向では引く。直角方向では三平方の定理で求められる。','合力の角度は右向き0°、反時計回りを正として表示する。合力0 Nでは向きはない。矢印が重なる場合、合力は破線で表示する。'],[L('F₁',C.blue),L('F₂',C.orange),L('合力（重なり時は破線）',C.green)]);
composition.simulationLabel='③ 力の合成';composition.canvasHeight=570;
composition.actionButtons=[['same','同方向',0],['opposite','逆方向',180],['perpendicular','直角方向',90]].map(([id,label,a])=>({id,label:()=>label,run:p=>{p.a1=0;p.a2=a},pressed:p=>p.a1===0&&p.a2===a}));

export function splitForce(p){
 const a=p.mode==='components'?{x:p.fx,y:p.fy}:components(p.F,p.angle);
 return resultant(a.x,a.y);
}
const hidePolar=p=>p.mode==='components',hideComponents=p=>p.mode!=='components';
const decomposition=sim(13,'力の分解','1つの力を水平・鉛直方向に分解し、方眼と数値で確認しよう。',['Fₓ = F cosθ','Fᵧ = F sinθ'],
 [o('mode','入力方法',[['polar','力の大きさ・角度'],['components','水平・鉛直成分（整数）']]),
 {...s('F','力 F',0,20,.1,10,'N'),hiddenWhen:hidePolar,disabledWhen:hidePolar},
 {...s('angle','力の向き θ',0,360,.01,53.13,'°'),hiddenWhen:hidePolar,disabledWhen:hidePolar},
 {...s('fx','水平成分 Fₓ',-20,20,1,6,'N'),hiddenWhen:hideComponents,disabledWhen:hideComponents},
 {...s('fy','鉛直成分 Fᵧ',-20,20,1,8,'N'),hiddenWhen:hideComponents,disabledWhen:hideComponents}],
 (d,p)=>{
  const q=splitForce(p),x=300,y=245,k=10/gridN(p,1),u=x+k*q.x,v=y-k*q.y;
  grid(d,x,y,10,490,true,5);d.text(25,17,gridText(p,1),C.muted,20);
  d.line(u,y,u,v,C.muted,1.5,[5,5]);d.line(x,v,u,v,C.muted,1.5,[5,5]);
  arrow(d,x,y,u,y,C.blue,4);arrow(d,x,y,x,v,C.orange,4);
  if(q.x!==0&&q.y!==0)arrow(d,x,y,u,v,C.green,4);else dashedArrow(d,x,y,u,v,C.green);
  d.circle(x,y,4,C.ink);
  if(q.angle!==null&&q.angle>0){
   const a=q.angle*Math.PI/180,pts=Array.from({length:Math.max(2,Math.ceil(q.angle/5)+1)},(_,i)=>{const th=a*i/Math.max(1,Math.ceil(q.angle/5));return [x+25*Math.cos(th),y-25*Math.sin(th)]});
   d.path(pts,C.muted,1.4);
  }
 },
 p=>{const q=splitForce(p);return[m('水平成分 Fₓ',q.x,'N'),m('鉛直成分 Fᵧ',q.y,'N'),m('力の大きさ F',q.net,'N'),angleMetric('角度',q.angle)]},
 ['力の向きは右向きを0°として反時計回りに測る。水平・鉛直成分には符号も含める。','水平成分は F cosθ、鉛直成分は F sinθ。方眼1マスの設定値からも分力を読み取れる。','整数の成分を入力する方法では、三平方の定理で元の力の大きさを求められる。各入力方法の設定値は個別に保持する。'],[L('水平成分',C.blue),L('鉛直成分',C.orange),L('元の力',C.green)]);
decomposition.simulationLabel='④ 力の分解';decomposition.canvasHeight=490;
decomposition.normalize=p=>{p.fx=Math.round(p.fx);p.fy=Math.round(p.fy);};
gridSettings(first,p=>firstNeed(p,.8),p=>firstNeed(p,1),2);
const compositionNeed=(p,r)=>{const q=combineForces(p);return componentNeed(p,16,300,280,570,r,[q.a,q.b,q]);};
gridSettings(composition,p=>compositionNeed(p,.8),p=>compositionNeed(p,1),2);
const decompositionNeed=(p,r)=>componentNeed(p,10,300,245,490,r,[splitForce(p)]);
gridSettings(decomposition,p=>decompositionNeed(p,.8),p=>decompositionNeed(p,1),1);
first.variants=[discovery,composition,decomposition];
export default first;

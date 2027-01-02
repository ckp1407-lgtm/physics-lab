import {scaleRuler} from '../vector-scale.js?v=0.21.19';
import {C,L} from '../draw.js';
import {fmt} from '../physics.js';
import {slider as s,select as o,metric as m,sim} from './common.js';
import {workDefaults as D,workControls,workPresets,workState as state,workDuration as duration,workRate as rate} from '../work-lab-model.js?v=0.21.14';
const EPS=1e-9,n=x=>fmt(Math.abs(x)<EPS?0:x,3),rad=x=>x*Math.PI/180;
const titles=['','仕事の定義と力の向き','物体を持ち上げる仕事','2台の機械の仕事率比較','仕事率と速度の関係','摩擦力がはたらく物体の仕事','斜面上での仕事'];
const labels=['','① 仕事の定義','② 持ち上げる仕事','③ 機械の仕事率','④ 仕事率と速度','⑤ 摩擦力と仕事','⑥ 斜面上の仕事'];
const formulas=[[],['W = Fx cosθ','Fₓ = F cosθ'],['F = mg','W = mgh','P = W/t'],['P = W/t','W = Pt'],['x = vt','W = Fvt','P = Fv'],['F = f′ = μ′mg','W_F = Fx','W_f = −f′x'],['F = mg sinθ','W = Fx = mgh','P = W/t']];
const descriptions=['','力の向きや距離を変えて、特定の力がする仕事の符号を確認しよう。','鉛直上向きに一定の速さで持ち上げる。','仕事量と所要時間から一定の仕事率を求め、同じ目標または時間で比べよう。','一定の速さで移動するときの移動距離・仕事・仕事率の関係。','粗い水平面で等速運動する物体にはたらく力と仕事を比較しよう。','滑らかな斜面に沿って一定の速さで持ち上げる仕事を求めよう。'];
const study=[
 [],
 ['力と移動方向が同じなら正、垂直なら0、逆なら負の仕事。移動距離が0なら力を加えても仕事は0。','物体の移動は指定した距離・時間に従う模式的な運動であり、表示した力だけで運動するとは仮定しない。'],
 ['一定の速さなので加速度0、持ち上げる力と重力がつり合う。持ち上げる力の仕事と重力の仕事は符号が逆。','所要時間と高さから速さを決める。開始・終了時の加減速は扱わない。'],
 ['基準の仕事量と所要時間から仕事率を求め、その仕事率が一定と仮定する。目標仕事量モードでは目標に達した機械から停止する。','仕事率0の機械は正の目標仕事量に到達しない。観察時間は最大3600秒、長い条件は自動早送りする。2分＝120秒、5分＝300秒。'],
 ['一定の速さでの変位は x = vt、仕事は W = Fx = Fvt。したがって P = W/t = Fv。','表示した力だけが合力とは限らない。指定した等速運動の中で対象の力が行う仕事を示す。'],
 ['粗い水平面で右向きに一定の速さで移動する。引く力と動摩擦力がつり合う。引く力の仕事は正、動摩擦力の仕事は負で、合力の仕事は0。','動摩擦のみを扱う。移動距離と所要時間から速さを決める。'],
 ['滑らかな斜面で等速運動するため、引く力は重力の斜面方向成分とつり合う。垂直抗力は仕事をしない。','同じ高さまで鉛直に持ち上げる仕事 mgh と斜面での仕事を比較する。開始・終了時の加減速は扱わない。']
];
const arrow=(d,x,y,dx,dy,c)=>{if(Math.hypot(dx,dy)>EPS)d.arrow(x,y,x+dx,y+dy,c,3.5)};
const metric=(label,val,unit='')=>m(label,val,unit,3);
function controls(k){
 const list=workControls[k].map(([id,label,min,max,step,unit])=>Array.isArray(min)?o(id,label,min,D[k][id]):s(id,label,min,max,step,D[k][id],unit));
 if(k===3){for(const c of list){if(c.id==='target')c.hiddenWhen=p=>p.mode!=='target';if(c.id==='runTime')c.hiddenWhen=p=>p.mode!=='time';}}
 list.push({...s('t','経過時間',0,k===3?3600:60,.01,0,'s'),maxFor:p=>duration(k,p)});
 return list;
}
function drawHorizontal(d,p,k){
 const z=state(k,p),x0=120,x1=x0+350*z.distance/Math.max(k===4?10:3,z.distance),x=x0+(x1-x0)*z.progress,ground=190,bw=76,bh=62;
 d.text(300,24,'仕事 '+n(z.nowW)+' J',C.ink,23,'center');
 d.text(300,53,'変位 '+n(z.x)+' m　　'+(k===1?'角度 '+n(p.theta)+'°':'速度 '+n(z.speed)+' m/s'),C.muted,19,'center');
 if(k===5)d.ground(25,ground,550);else d.line(25,ground,575,ground,C.slate,2);
 d.rect(x0-bw/2,ground-bh,bw,bh,C.light,C.grid);d.box(x-bw/2,ground-bh,bw,bh,k===5?n(p.m)+' kg':'物体');
 if(k===1&&p.x===0&&p.theta===0){d.rect(x0+bw/2,84,12,106,C.grid,C.slate);d.text(x0+bw/2+29,91,'壁',C.muted,18);}
 const y=ground-bh/2,kf=(k===5?44:60)/Math.max(1,k===5?p.m*9.8:z.F);
 if(k===1){
  arrow(d,x,y,z.parallel*kf,-z.vertical*kf,C.blue);
  if(p.theta!==0&&p.theta!==180)d.line(x,y,x+z.parallel*kf,y,C.muted,1.5,[4,4]);
 }else{
  arrow(d,x,y,z.F*kf,0,C.blue);
  if(k===5){arrow(d,x,ground-3,-z.friction*kf,0,C.purple);arrow(d,x,y,0,p.m*9.8*kf,C.orange);arrow(d,x,y,0,-z.normal*kf,C.green);}
 }
 if(z.x>EPS)arrow(d,x0,ground+28,x-x0,0,C.green);else d.circle(x0,ground+28,3,C.green);
 d.text(300,ground+58,'設定移動距離 '+n(z.distance)+' m',C.muted,18,'center');
 if(k===4){const g=d.graph({xmin:0,xmax:z.end,ymin:0,ymax:Math.max(1,z.W)*1.1,xlabel:'経過時間 [s]',ylabel:'仕事 [J]',left:82,right:565,top:295,bottom:470,xticks:4,yticks:4});g.poly([[0,0],[z.end,z.W]],C.blue,3.3);d.circle(g.X(z.t),g.Y(z.nowW),5,C.green);}
 else if(k===5){d.text(300,290,'引く力 '+n(z.nowW)+' J　／　動摩擦力 '+n(z.nowFriction)+' J',C.ink,20,'center');d.text(300,320,'合力がした仕事 0 J',C.green,20,'center');}
 else d.text(300,288,'最終的な仕事 '+n(z.W)+' J',C.ink,22,'center');
}
function drawLift(d,p){
 const z=state(2,p),bottom=260,travel=155*z.H/Math.max(2,z.H),y=bottom-travel*z.progress,k=53/Math.max(1,z.F);
 d.text(300,25,'等速運動（加速度 0）',C.ink,22,'center');
 d.rect(240,bottom-25,70,50,C.light,C.grid);d.box(240,y-25,70,50,n(p.m)+' kg');
 arrow(d,275,y,0,-z.F*k,C.blue);arrow(d,275,y,0,z.F*k,C.orange);
 d.line(310,bottom,427,bottom,C.grid,1.5,[5,4]);d.line(310,y,427,y,C.grid,1.5,[5,4]);
 if(z.h>EPS)arrow(d,420,bottom,0,y-bottom,C.green);d.text(432,(bottom+y)/2,n(z.h)+' m',C.green,20);
 d.text(300,340,'手の仕事 '+n(z.nowW)+' J　／　重力の仕事 '+n(z.nowG)+' J',C.ink,19,'center');
 d.text(300,369,'合力がした仕事 0 J',C.green,20,'center');
}
function drawMachines(d,p){
 const z=state(3,p),end=state(3,{...p,t:z.end}),max=Math.max(1,...end.machines.map(q=>q.W)),cc=[C.blue,C.orange];
 z.machines.forEach((q,i)=>{const yy=40+i*75;d.text(24,yy,'機械 '+q.name+'　'+n(q.P)+' W',cc[i],20);d.rect(24,yy+18,552,21,C.light,null);if(q.W>0)d.rect(24,yy+18,552*q.W/max,21,cc[i],null);d.text(575,yy,n(q.W)+' J',C.ink,19,'right');});
 const g=d.graph({xmin:0,xmax:z.end,ymin:0,ymax:max*1.1,xlabel:'経過時間 [s]',ylabel:'仕事 [J]',left:86,right:565,top:202,bottom:391,xticks:4,yticks:3});
 z.machines.forEach((q,i)=>{const a=end.machines[i],turn=p.mode==='target'?Math.min(z.end,q.targetTime):z.end;g.poly([[0,0],[turn,a.W],[z.end,a.W]],cc[i],3.1);d.circle(g.X(z.t),g.Y(q.W),5,cc[i]);});
 d.line(g.X(z.t),g.top,g.X(z.t),g.bottom,C.muted,1.2,[4,4]);
}
function drawSlope(d,p){
 const z=state(6,p),th=rad(p.theta),scale=225/Math.max(4,z.distance),len=z.distance*scale,h=len*Math.sin(th),base=len*Math.cos(th),ox=100,oy=310,dx=base*z.progress,dy=-h*z.progress,xx=ox+dx,yy=oy+dy;
 d.text(300,25,'一定の速さで斜面を引き上げる',C.ink,22,'center');
 d.line(ox-35,oy,ox+base+36,oy,C.slate,1.5);
 d.line(ox,oy,ox+base,oy-h,C.slate,2.6);d.line(ox+base,oy-h,ox+base,oy,C.grid,1.5,[4,4]);
 const c=d.ctx;c.save();c.translate(xx,yy);c.rotate(-th);d.box(-27,-48,54,48,n(p.m)+' kg');c.restore();
 const bx=xx-24*Math.sin(th),by=yy-24*Math.cos(th),k=48/Math.max(1,p.m*9.8);
 arrow(d,bx,by,z.F*k*Math.cos(th),-z.F*k*Math.sin(th),C.blue);
 arrow(d,bx,by,0,p.m*9.8*k,C.orange);
 arrow(d,bx,by,-z.normal*k*Math.sin(th),-z.normal*k*Math.cos(th),C.green);
 d.text(ox+base+45,oy-h/2,'h = '+n(z.H)+' m',C.green,18);
 d.text(ox+32,oy+24,n(p.theta)+'°',C.muted,18);
 d.text(300,365,'引く力の仕事 '+n(z.nowW)+' J',C.ink,20,'center');
 d.text(300,395,'同じ高さまで鉛直に持ち上げる仕事 '+n(z.direct)+' J',C.green,19,'center');
}
function readout(k,p){
 const z=state(k,p),a=[];
 if(k===3){for(const q of z.machines)a.push(metric('機械 '+q.name+' の仕事率',q.P,'W'),metric('機械 '+q.name+' の現在の仕事量',q.W,'J'),...(p.mode==='target'?[metric('機械 '+q.name+' の目標所要時間',Number.isFinite(q.targetTime)?q.targetTime:'到達しない',Number.isFinite(q.targetTime)?'s':'')]:[]));
 return a.concat(metric('仕事率 A/B',Number.isFinite(z.ratio)?z.ratio:'比較不可',Number.isFinite(z.ratio)?'倍':''));}
 if(k===1)a.push(metric('移動方向の力',z.parallel,'N'));
 if(k===2||k===5||k===6)a.push(metric('必要な力',z.F,'N'),metric('加速度',0,'m/s²'));
 if(k===5||k===6)a.push(metric('垂直抗力',z.normal,'N'));
 if(k===5)a.push(metric('動摩擦力',z.friction,'N'));
 if(k===6)a.push(metric('持ち上げる高さ',z.H,'m'),metric('鉛直に持ち上げる仕事',z.direct,'J'));
 a.push(metric('移動距離（全体）',z.distance,'m'),metric('速さ',z.speed,'m/s'),metric('対象の力がする仕事（全体）',z.W,'J'),metric('対象の力がした仕事（現在）',z.nowW,'J'),metric('仕事率',z.P,'W'));
 if(k===2||k===6)a.push(metric('重力がする仕事（全体）',z.Wg,'J'));
 if(k===5)a.push(metric('動摩擦力がする仕事（全体）',z.Wf,'J'));
 if([2,5,6].includes(k))a.push(metric('合力がする仕事（全体）',z.total,'J'));
 return a;
}
export const workModes=Array.from({length:6},(_,i)=>{
 const k=i+1,draw=k===2?drawLift:k===3?drawMachines:k===6?drawSlope:(d,p)=>drawHorizontal(d,p,k);
 const q=sim(k===1?22:null,k===1?'仕事と仕事率':titles[k],descriptions[k],formulas[k],controls(k),draw,p=>readout(k,p),study[k],
 k===3?[L('機械 A',C.blue),L('機械 B',C.orange)]:[L('対象の力',C.blue),L('移動方向・変位',C.green),...([2,5,6].includes(k)?[L('重力',C.orange)]:[]),...(k===5?[L('動摩擦力',C.purple)]:[])],{key:'t',rate:1,rateFor:p=>rate(k,p),maxFor:p=>duration(k,p),loop:false,nearCanvas:true,restartOnParameterChange:true,restartAtEnd:true});
 q.simulationLabel=labels[k];if(k!==3)q.vectorScales=p=>[scaleRuler(k===2?53/Math.max(1,state(k,p).F):k===6?48/Math.max(1,p.m*9.8):(k===5?44:60)/Math.max(1,k===5?p.m*9.8:state(k,p).F))];q.canvasHeight=[0,320,395,435,520,350,425][k];
 q.actionButtons=workPresets[k].map(([label,overrides={}],i)=>({id:'preset-'+i,label:()=>label,pauseAnimation:true,run:p=>Object.assign(p,D[k],overrides,{t:0})}));
 if(k===3)q.comparison={caption:'機械ごとの比較（一定の仕事率）',firstColumn:'物理量',columns:['A','B'],rows:p=>{const z=state(3,p).machines;return [['基準の仕事量 [J]',...z.map(q=>n(q.referenceW))],['基準の所要時間 [s]',...z.map(q=>n(q.referenceT))],['仕事率 [W]',...z.map(q=>n(q.P))],['現在の仕事量 [J]',...z.map(q=>n(q.W))],...(p.mode==='target'?[['目標所要時間 [s]',...z.map(q=>Number.isFinite(q.targetTime)?n(q.targetTime):'到達しない')]]:[])];}};
 return q;
});

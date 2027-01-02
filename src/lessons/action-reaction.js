import {adaptiveScale,scaleRuler} from '../vector-scale.js?v=0.21.19';
import {C,L} from '../draw.js';
import {fmt} from '../physics.js';
import {slider as s,select as o,metric as m,sim} from './common.js';

const EPS=1e-9,zero=v=>Math.abs(v)<EPS?0:v;
const horizontal=v=>v>0?'右向き':v<0?'左向き':'向きなし';
const vertical=v=>v>0?'上向き':v<0?'下向き':'向きなし';
const ids=['','F₁','F₂','F₃','F₄','F₅','F₆'];
const sub=n=>ids[n];
const forceControl=(id,label,v,min=0,max=30)=>s(id,label,min,max,1,v,'N');
function block(d,x,y,w,h,label,active=false){
 d.rect(x,y,w,h,active?'#d9eaf4':'#edf2f6',active?C.blue:C.slate,active?2.8:1.6);
 d.text(x+w/2,y+23,label,C.ink,22,'center');
}
function arrow(d,x,y,dx,dy,color,label,lx,ly){
 if(Math.hypot(dx,dy)<=EPS)return;
 d.arrow(x,y,x+dx,y+dy,color,4);
 d.circle(x,y,3,color);
 if(label)d.text(lx,ly,label,color,21,'center');
}
function forceMetric(f,direction=vertical){
 return m(sub(f.id)+'：'+f.label+'（'+direction(f.v)+'）',Math.abs(f.v),'N');
}

export function horizontalPair(p){
 const pull=p.mode==='pull',wall=p.mode==='wall',A=wall?'手':'A',B=wall?'壁':'B';
 return [
  {id:2,from:B,to:A,label:A+'が'+B+'から受ける力',v:(pull?1:-1)*p.F,color:C.orange},
  {id:1,from:A,to:B,label:B+'が'+A+'から受ける力',v:(pull?-1:1)*p.F,color:C.blue}
 ];
}
const first=sim(15,'作用・反作用の法則','作用・反作用の大きさと向き、力のつり合いとの違いを確認しよう。',['F(A→B) = −F(B→A)'],
 [o('mode','状況',[['push','物体同士が押し合う'],['pull','物体同士が引き合う（引力）'],['wall','手で壁を押す']]),forceControl('F','物体間の力',6)],
 (d,p)=>{
  const q=horizontalPair(p),pull=p.mode==='pull',wall=p.mode==='wall',x=300,y=158,k=pairScale(p),top=82,h=152;
  const a=pull?{x:60,w:140}:{x:110,w:190},b=pull?{x:400,w:140}:{x:300,w:190};
  block(d,a.x,top,a.w,h,wall?'手（A）':'物体A');
  block(d,b.x,top,b.w,h,wall?'壁（B）':'物体B');
  d.line(25,y,575,y,C.muted,1,[5,5]);
  const ax=pull?a.x+a.w/2:x,bx=pull?b.x+b.w/2:x;
  arrow(d,ax,y,k*q[0].v,0,q[0].color,'F₂',a.x+a.w/2,250);
  arrow(d,bx,y,k*q[1].v,0,q[1].color,'F₁',b.x+b.w/2,250);
  d.text(300,36,'同一直線上に、同じ大きさ・反対の向き',C.muted,22,'center');
  d.text(300,290,'2力は共通縮尺',C.muted,18,'center');
 },
 p=>[...horizontalPair(p).slice().reverse().map(f=>forceMetric(f,horizontal)),m('2力の大きさの差',0,'N')],
 ['作用・反作用は大きさが等しく、向きが反対で、ここでは同一作用線上にある。','作用する物体が異なるので、同じ物体にはたらく力のつり合いとは異なる。','引力の例は物体間に直接働く力（磁力など）の模式図。物体が壁を押すと、壁が動かなくても物体は壁から反作用を受ける。','力の矢印は共通の推奨縮尺。0 Nでは矢印も向きもない。'],[L('F₁：A→B',C.blue),L('F₂：B→A',C.orange)]);
first.simulationLabel='① 大きさと向き';first.canvasHeight=312;

const deskNames=['','物体Aが机から受ける力','物体Aが地球から受ける重力','机が物体Aから受ける力','地球が物体Aから受ける力'];
const deskColors=[null,C.blue,C.orange,C.blue,C.orange];
export function deskForces(W){
 return [1,2,3,4].map(id=>({id,label:deskNames[id],v:([1,4].includes(id)?1:-1)*W,color:deskColors[id]}));
}
export function compareDeskForces(a,b){
 a=Number(a);b=Number(b);
 if(a===b)return {kind:'異なる2つの力を選択',reason:'同じ力を比較することはできない。'};
 const pair=[a,b].sort((a,b)=>a-b).join('');
 if(pair==='13')return {kind:'作用・反作用',reason:'物体Aと机が互いに及ぼす力。'};
 if(pair==='24')return {kind:'作用・反作用',reason:'物体Aと地球が互いに及ぼす力。'};
 if(pair==='12')return {kind:'力のつり合い',reason:'同じ物体Aにはたらく等しい大きさの逆向きの2力。'};
 return {kind:'どちらでもない',reason:'互いに及ぼす力でも、同じ物体のつり合いでもない。'};
}
export function deskShown(p){
 return p.view==='all'?[1,2,3,4]:p.view==='contact'?[1,3]:p.view==='gravity'?[2,4]:p.view==='balance'?[1,2]:[...new Set([Number(p.a),Number(p.b)])];
}
const pairOptions=[1,2,3,4].map(id=>[String(id),sub(id)]);
// All four vectors share the scale regardless of which pair is selected.
// Adapt only when opposing arrows would meet, preserving the common line.
export function deskDiagram(W){
 const top=31,floor=251,mid=(top+floor)/2,earth=385,gap=10;
 const k=Math.min(5,(floor-mid-gap)/(2*Math.max(W,1e-9)),(earth-floor-gap)/(2*Math.max(W,1e-9)));
 return {top,floor,mid,earth,k};
}
const comparison=sim(15,'作用・反作用と力のつり合いの違い','表示する力と、比較したい2つの力を選ぼう。',['作用・反作用：異なる物体','つり合い：同じ物体'],
 [o('view','表示する力',[['all','すべての力（F₁〜F₄）'],['contact','作用・反作用（物体と机）'],['gravity','作用・反作用（物体と地球）'],['balance','力のつり合い（物体A）'],['selected','選択した2つの力']]),
 forceControl('W','物体Aの重力',10,1),o('a','比較する力 1',pairOptions,'1'),o('b','比較する力 2',pairOptions,'3')],
 (d,p)=>{
  const x=300,{top,floor,mid,earth,k}=deskDiagram(p.W);
  block(d,145,top,310,floor-top,'物体A',true);
  d.rect(100,floor,400,16,'#e8e3dc',C.slate,1.5);
  d.line(123,floor+16,123,329,C.slate,5);d.line(477,floor+16,477,329,C.slate,5);
  d.text(145,310,'机',C.ink,22,'left');
  d.circle(x,earth,41,'#d9eaf4',C.slate);d.text(x+59,earth,'地球',C.ink,22);
  d.text(28,17,'静止・模式図',C.muted,19);
  const origins={1:floor,2:mid,3:floor,4:earth},left=[2,4];
  for(const f of deskForces(p.W).filter(f=>deskShown(p).includes(f.id))){
   const y=origins[f.id],dy=-k*f.v,lx=x+(left.includes(f.id)?-64:64);
   arrow(d,x,y,0,dy,f.color,sub(f.id)+'  '+fmt(Math.abs(f.v))+' N',lx,y+Math.sign(dy)*Math.max(15,Math.abs(dy)/2));
  }
  const r=compareDeskForces(p.a,p.b);
  d.text(300,445,sub(Number(p.a))+' と '+sub(Number(p.b))+'：'+r.kind,C.ink,21,'center');
  d.arrow(39,473,39+10*k,473,C.muted,2.5);d.text(49+10*k,473,'10 N（共通縮尺）',C.muted,19);
 },
 p=>[...deskForces(p.W).map(f=>forceMetric(f)),m('比較した2力の関係',compareDeskForces(p.a,p.b).kind),m('判定理由',compareDeskForces(p.a,p.b).reason)],
 ['机の上の物体Aは静止している。物体Aの重力・垂直抗力、机と地球がAから受ける力はすべて同じ大きさ。','F₁とF₃はAと机の作用・反作用。F₂とF₄はAと地球の作用・反作用。F₁とF₂は同じ物体Aにはたらくつり合いの2力。','力を選択すると該当する2つの矢印を表示する。机や地球自身に働く他の力は省略した模式図。','矢印は同じ縮尺で力の大きさに比例する。大きな力で矢印が重ならないよう共通縮尺を調整し、10 Nの目安を表示する。'],[L('机と物体Aの接触力',C.blue),L('物体Aと地球の引力',C.orange)]);
comparison.simulationLabel='② つり合いとの違い';comparison.canvasHeight=492;
comparison.metricSections=[['4つの力',4],['判定',2]];
comparison.onParameterChange=(p,key)=>{if(key==='a'||key==='b')p.view='selected'};

export function gravityPair(W){
 return [
  {id:2,label:'地球が物体Aを引く力',v:-W,color:C.orange},
  {id:4,label:'物体Aが地球を引く力',v:W,color:C.orange}
 ];
}
const gravity=sim(15,'重力の作用・反作用','接触していなくても、物体と地球は互いに引き合う。',['F(地球→A) = −F(A→地球)'],
 [forceControl('W','物体が受ける重力',5,1)],
 (d,p)=>{
  const x=300,a=65,b=340,k=gravityScale(p),q=gravityPair(p.W);
  d.circle(x,a,23,'#edf2f6',C.slate);d.text(x+40,a,'物体A',C.ink,23);
  d.circle(x,b,56,'#d9eaf4',C.slate);
  // Schematic globe, not a geographical map.
  d.path([[265,310],[278,299],[300,310],[306,330],[286,340],[270,328]],C.green,2);
  d.path([[331,305],[344,321],[338,340],[324,349]],C.green,2);
  d.text(x+74,b,'地球',C.ink,23);
  arrow(d,x,a,0,-k*q[0].v,q[0].color,'F₂',x+35,a+Math.max(25,k*p.W/2));
  arrow(d,x,b,0,-k*q[1].v,q[1].color,'F₄',x-35,b-Math.max(25,k*p.W/2));
  d.text(32,19,'距離・大きさは模式図',C.muted,19);
 },
 p=>[...gravityPair(p.W).map(f=>forceMetric(f)),m('2力の大きさの差',0,'N')],
 ['重力の反作用は、地球が物体から引かれる力。物体が受ける垂直抗力ではない。','2力の大きさは等しく、物体と地球を結ぶ直線上で向きは反対。地球と物体のサイズや距離は模式的に表示する。'],[L('万有引力の組（F₂・F₄）',C.orange)]);
gravity.simulationLabel='③ 重力の作用・反作用';gravity.canvasHeight=410;

export function stackForces(p){
 const {WA,WB}=p;
 return [
  {id:1,from:'A',to:'B',v:WB,layer:'above',label:'BがAから受ける力',color:C.blue},
  {id:2,from:'B',to:'A',v:-WB,layer:'above',label:'AがBから受ける力',color:C.blue},
  {id:3,from:'floor',to:'A',v:WA+WB,layer:'below',label:'Aが床から受ける力',color:C.orange},
  {id:4,from:'A',to:'floor',v:-(WA+WB),layer:'below',label:'床がAから受ける力',color:C.orange},
  {id:5,from:'earth',to:'A',v:-WA,layer:'gravityA',label:'Aの重力',color:C.green},
  {id:6,from:'earth',to:'B',v:-WB,layer:'gravityB',label:'Bの重力',color:C.green}
 ];
}
export function stackShown(p){
 return stackForces(p).filter(f=>p.view==='all'||p.view==='contact'&&f.id<=4||p.view==='above'&&f.layer==='above'||p.view==='below'&&f.layer==='below'||p.view==='focus'&&(p.focus==='all'?['A','B'].includes(f.to)&&!['A','B'].includes(f.from):f.to===p.focus));
}
export function stackNet(p){
 const q=stackForces(p);
 if(p.focus==='floor')return {net:null,force:p.WA+p.WB};
 const net=p.focus==='all'?q.filter(f=>['A','B'].includes(f.to)&&!['A','B'].includes(f.from)).reduce((v,f)=>v+f.v,0):q.filter(f=>f.to===p.focus).reduce((v,f)=>v+f.v,0);
 return {net:zero(net),force:null};
}
// Match the compact proportions used in lesson 14. The displayed arrows
// share a single scale, reduced only to keep their endpoints separate and
// inside the available diagram space. Their line of action never moves.
export function stackDiagram(p){
 const top=35,inter=185,floor=385,centerA=(inter+floor)/2,centerB=(top+inter)/2,gap=10;
 const origins={above:inter,below:floor,gravityA:centerA,gravityB:centerB};
 const limits={1:inter-top-gap,2:floor-inter-gap,3:floor-inter-gap,4:85,5:floor-centerA-gap,6:inter-centerB-gap};
 const forces=stackShown(p).filter(f=>Math.abs(f.v)>EPS);
 let k=9;
 for(const f of forces)k=Math.min(k,limits[f.id]/Math.abs(f.v));
 for(const a of forces)for(const b of forces){
  const distance=origins[b.layer]-origins[a.layer];
  if(distance<=0)continue;
  const approach=Math.max(0,-a.v)+Math.max(0,b.v);
  if(approach>0)k=Math.min(k,(distance-gap)/approach);
 }
 return {top,inter,floor,centerA,centerB,origins,k};
}
const stack=sim(15,'積み重ねた物体の作用・反作用','物体の重力を変え、接触力の組と各物体のつり合いを確認しよう。',['N(A→B) = Wᵦ','N(床→A) = Wₐ + Wᵦ'],
 [o('focus','着目する対象',[['all','全体（AとB）'],['A','物体A'],['B','物体B'],['floor','床']]),
 o('view','表示する力',[['contact','接触力のみ'],['all','接触力と重力'],['above','作用・反作用（AとB）'],['below','作用・反作用（Aと床）'],['focus','着目した対象が受ける力']]),
 forceControl('WA','物体Aの重力',12,1),forceControl('WB','物体Bの重力',4,1)],
 (d,p)=>{
  const x=300,{top,inter,floor,origins,k}=stackDiagram(p);
  block(d,180,top,240,inter-top,'',p.focus==='all'||p.focus==='B');
  block(d,145,inter,310,floor-inter,'',p.focus==='all'||p.focus==='A');
  d.text(196,top+24,'物体B',C.ink,22);d.text(161,inter+24,'物体A',C.ink,22);
  d.rect(65,floor,470,16,'#e8e3dc',p.focus==='floor'?C.blue:C.slate,p.focus==='floor'?3:1.5);
  d.text(85,floor+39,'床',C.ink,22);
  for(const f of stackShown(p)){
   const yy=origins[f.layer],dy=-k*f.v,left=f.layer.startsWith('gravity'),side=left?-1:1,ly=yy+Math.sign(dy)*Math.max(15,Math.abs(dy)/2);
   arrow(d,x,yy,0,dy,f.color);
   if(Math.abs(dy)>EPS)d.text(x+side*36,ly,sub(f.id)+'  '+fmt(Math.abs(f.v))+' N',f.color,21,left?'right':'left');
  }
  d.text(300,491,p.focus==='floor'?'床自身の重力・支持力は省略':'物体A・Bは静止',C.muted,19,'center');
  d.arrow(39,518,39+10*k,518,C.muted,2.5);d.text(49+10*k,518,'10 N（共通縮尺）',C.muted,19);
 },
 p=>{
  const q=stackNet(p);
  const outcome=q.net===null?m('床がAから受ける力（下向き）',q.force,'N'):m(p.focus==='all'?'AとBを合わせた合力':p.focus+'の合力',q.net,'N');
  return [...stackForces(p).map(f=>forceMetric(f)),outcome];
 },
 ['上の接触面の2力はBの重力と等しい。下の接触面の2力はAとBの重力の和に等しい。','着目対象を選ぶと、その対象が受ける力を表示する。作用・反作用の組を選ぶと互いに働く2つの矢印を同じ作用線上に表示する。','AとBを全体として見ると2物体間の作用・反作用は内力なので、外力によるつり合いを考える。床の重力や支持力は省略しているため、床全体の合力は判定しない。','表示する力の矢印は共通縮尺で力の大きさに比例する。重なりを避けるため縮尺を調整し、10 Nの目安を表示する。Aの重力だけを変えてもAとBの接触力の値は変化しない。'],[L('AとBの接触力',C.blue),L('Aと床の接触力',C.orange),L('重力',C.green)]);
stack.simulationLabel='④ 積み重ねた物体';stack.canvasHeight=538;
stack.metricSections=[['接触力',4],['重力',2],['着目した対象の力',1]];
stack.onParameterChange=(p,key)=>{if(key==='focus')p.view='focus'};

export function multiForces(mode,L,R){
 const q=mode==='rope'?[['B','A',-L],['A','B',L],['C','A',R],['A','C',-R]]:[['A','B',L],['B','A',-L],['B','C',R],['C','B',-R]];
 return q.map(([from,to,v],i)=>({id:i+1,from,to,v,label:to+'が'+from+'から受ける力',color:i<2?C.blue:C.orange}));
}
export function multiState(p){
 const rope=p.scene==='rope',focus=rope?p.focusRope:p.focusTriple,L=rope?p.Lrope:p.Ltriple,R=rope?p.Rrope:p.Rtriple;
 const forces=multiForces(p.scene,L,R),net=zero(forces.filter(f=>f.to===focus).reduce((sum,f)=>sum+f.v,0));
 return {rope,focus,forces,net,canBalance:!rope||focus==='A'};
}
const only=(control,mode)=>({...control,hiddenWhen:p=>p.scene!==mode,disabledWhen:p=>p.scene!==mode});
const multiple=sim(15,'複数の物体にはたらく力','左右の力を変え、作用・反作用の組と着目した物体の合力を区別しよう。',['ΣF = 右向きの力の和 − 左向きの力の和'],
 [o('scene','状況',[['rope','左右の糸で引っ張る'],['triple','3つの物体が押し合う']]),
 only(o('focusRope','着目する対象',[['A','物体A（中央）'],['B','糸B（左）'],['C','糸C（右）']],'A'),'rope'),
 only(o('focusTriple','着目する対象',[['A','物体A（左）'],['B','物体B（中央）'],['C','物体C（右）']],'B'),'triple'),
 only(forceControl('Lrope','左側の物体間の力',12),'rope'),only(forceControl('Rrope','右側の物体間の力',12),'rope'),
 only(forceControl('Ltriple','左側の物体間の力',10),'triple'),only(forceControl('Rtriple','右側の物体間の力',6),'triple')],
 (d,p)=>{
  const q=multiState(p),x1=205,x2=395,y=156,top=85,h=142,bw=x2-x1,k=multiScale(p);
  if(q.rope){
   block(d,x1,top,bw,h,'物体A',q.focus==='A');
   d.line(20,y,x1,y,q.focus==='B'?C.blue:C.slate,q.focus==='B'?4:2);
   d.line(x2,y,580,y,q.focus==='C'?C.blue:C.slate,q.focus==='C'?4:2);
   d.text(110,108,'糸B'+(q.focus==='B'?'（着目）':''),C.ink,21,'center');
   d.text(490,108,'糸C'+(q.focus==='C'?'（着目）':''),C.ink,21,'center');
  }else ['A','B','C'].forEach((b,i)=>block(d,15+i*bw,top,bw,h,'物体'+b,q.focus===b));
  d.line(15,y,585,y,C.muted,1,[5,5]);
  for(const f of q.forces){
   const xx=f.id<=2?x1:x2,dx=k*f.v;
   arrow(d,xx,y,dx,0,f.color,sub(f.id),xx+Math.sign(dx)*Math.max(22,Math.abs(dx)/2),y+(f.id%2===1?33:58));
  }
  d.text(300,33,'水平方向の力に着目',C.muted,21,'center');
  d.text(300,265,'着目：'+(q.rope&&q.focus!=='A'?'糸':'物体')+q.focus,C.ink,22,'center');
  d.text(300,295,q.canBalance?'合力':'図示した力の合計',C.green,21,'center');
  if(q.net===0)d.circle(300,324,3,C.green);else arrow(d,300,324,k*q.net,0,C.green);
  d.text(300,350,q.net===0?'0 N（向きなし）':(q.net>0?'+':'')+fmt(q.net,2)+' N',C.green,20,'center');
 },
 p=>{
  const q=multiState(p);
  return [...q.forces.map(f=>forceMetric(f,horizontal)),m(q.canBalance?'着目する物体の合力（右向き正）':'図示した力の合計（右向き正）',q.net,'N'),m('合力の向き',horizontal(q.net)),m('水平方向のつり合い',!q.canBalance?'判定不可':q.net===0?'つり合う':'つり合わない')];
 },
 ['糸の例では中央の物体Aの受ける水平合力は右の張力−左の張力。糸の他端にはたらく力は未設定のため、糸全体のつり合いは判定しない。','3物体の例では中央の物体Bの合力は左から押す力−右から押される力。例題・演習と同じく、図示した水平方向の力だけを考える。','各作用・反作用の組は同じ大きさ・逆向き。異なる組の力は異なる大きさでもよい。物体の移動や他の外力は扱わない瞬間的な模式図。','2つの状況の設定は個別に保持し、矢印の縮尺は固定する。'],[L('左側の作用・反作用',C.blue),L('右側の作用・反作用',C.orange),L('着目対象の合力',C.green)]);
multiple.simulationLabel='⑤ 複数の物体';multiple.canvasHeight=375;
multiple.metricSections=[['4つの力',4],['着目した対象',3]];
const pairScale=p=>adaptiveScale([p.F],p.mode==='pull'?140:155);
const gravityScale=p=>adaptiveScale([p.W],110);
const multiScale=p=>{const q=multiState(p);return adaptiveScale([...q.forces.map(f=>f.v),q.net],80)};
first.vectorScales=p=>[scaleRuler(pairScale(p))];
gravity.vectorScales=p=>[scaleRuler(gravityScale(p))];
multiple.vectorScales=p=>[scaleRuler(multiScale(p))];
first.variants=[comparison,gravity,stack,multiple];
export default first;

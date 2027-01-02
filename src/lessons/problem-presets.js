// Problem presets for the existing textbook simulations (lessons 13–21).
// The number in each label corresponds to the printed worksheet, not a new lesson.
// Reset all controls before applying a preset so unrelated previous settings never
// carry over. Numeric values come from the problem; unprovided speeds, heights and
// masses are representative values for visualisation, not additional problem givens.
const r=(F,angle,px=0,py=0)=>({F,angle,px,py});
const c=(f1,a1,f2,a2)=>({f1,a1,f2,a2});
const scene=(scene,focus='A')=>({scene,focus,revealed:false});
const horizontal=(m,f1,f2=0,motion='rest',v0=3)=>({m,F:f1,R:f2,surface:'smooth',motion,v0});
const normal=N=>({normalMode:'normal',N});
const direct=(limit,fk=0)=>({frictionMode:'direct',limitDirect:limit,kineticDirect:fk});
const pair=(m1,m2,F)=>({m1,m2,F,surface:'smooth',motion:'rest'});
const pushSide=(mA,mB,F,side)=>({mA,mB,F,side});
const incline=(m,theta,motion='rest')=>({m,theta,surface:'smooth',F:0,motion});
const rows=(prefix,states)=>states.map((p,i)=>[`${prefix} (${i+1})`,p]);
const body=(rhoObject,load=0,H=.2,S=.01)=>({rhoObject,load,H,S,rho:1000});
// Shared conditions for the printed friction table; mass is unspecified (3 kg is a
// representative choice). Static and kinetic friction magnitudes are given directly.
const frictionTable=[
 [5,'rest'],[10,'rest'],[20,'rest'],[25,'slide'],[15,'slide'],[10,'slide']
];
const frictionTablePreset=([F,mode],motion=false)=>({m:3,...direct(20,15),F,...(motion?{v0:mode==='slide'?4:0}:{mode})});

export const problemPresets={
 13:[
  [...rows('例題1',[r(4,0),r(6,270)]),...rows('演習01',[r(6,0),r(4,180),r(8,90)]),
   ['演習02',r(6,0,2.5,0)],['演習02 (3)',r(12,0,2.5,0)],['演習02 (4)',r(3,0,2.5,0)]],
  [...rows('例題2',[scene('desk'),scene('push')]),['演習03',scene('desk')],
   ...['A','B','C'].map((f,i)=>[`演習04 (${i+1})`,scene('stack',f)]),['演習08',scene('wall')]],
  [...rows('例題3',[c(4,180,7,0),c(6,0,8,90)]),
   ...rows('演習05',[c(4,0,6,0),c(3,180,8,0),c(5,180,5,0),c(12,90,7,270),c(6,270,9,270)]),
   ['演習06 (1・2)',c(4,0,3,90)],['演習06 (3)',c(8,0,6,90)],['演習06 (4)',c(5,0,12,90)]],
  [['例題4',{mode:'components',fx:4,fy:3}],['演習07',{mode:'components',fx:8,fy:6}]]
 ],
 14:[
  [...rows('例題2',[{f1:5,f2:5},{f1:5,f2:3},{f1:5,f2:5,h1:-.25,h2:.25}]),
   ...rows('演習01',[[5,5],[8,3],[4,10],[15,15],[12,7]].map(([f1,f2])=>({f1,f2}))),
   ...[['A',{f1:5,f2:5}],['B',{f1:5,f2:3}],['C',{f1:5,f2:5,dir2:'right',h1:.25,h2:-.25}],['D',{f1:5,f2:5,h1:-.25,h2:.25}],['E',{f1:8,f2:8}]].map(([x,p])=>['演習03 '+x,p])],
  [['例題1 (1) 確認',{f1:9,f2:9,v0:0}],['例題1 (2) 確認',{f1:9,f2:9,v0:2}],
   ...[0,2,-2].map((v0,i)=>[`演習04 (${i+1}) 確認`,{f1:12,f2:12,v0}])],
  [['例題3 (1)',{a:12,b:4,focus:'B'}],['例題3 (2)',{a:12,b:4,focus:'A'}],
   ['演習06 (1・2)',{a:18,b:7,focus:'B'}],['演習06 (3・4)',{a:18,b:7,focus:'A'}],['演習06 (5)',{a:18,b:0,focus:'A'}]],
  [['例題4',{f1:3,f2:4,f3:0,f4:0,mode:'manual'}],['例題4 つり合い確認',{f1:3,f2:4,mode:'auto'}],
   ['演習08',{f1:8,f2:6,f3:0,f4:0,mode:'manual'}],['演習08 つり合い確認',{f1:8,f2:6,mode:'auto'}]]
 ],
 15:[
  [['例題1',{mode:'push',F:6}],['演習02 (1・2)',{mode:'push',F:14}],['演習02 (3)',{mode:'push',F:20}],['演習03',{mode:'wall',F:25}]],
  [['例題2',{W:10,view:'all'}],['演習05',{W:15,view:'all'}],...[[1,2],[1,3],[2,4],[2,3],[3,4],[1,4]].map(([a,b])=>[`演習05 F${a}・F${b}`,{W:15,view:'selected',a:String(a),b:String(b)}])],
  [['例題3',{W:5}],['演習04',{W:8}]],
  [['例題4',{WA:12,WB:4,focus:'all',view:'contact'}],['演習06 (1〜3)',{WA:16,WB:9,focus:'B',view:'focus'}],['演習06 (4〜6)',{WA:16,WB:9,focus:'A',view:'focus'}]],
  [['演習07',{scene:'rope',Lrope:12,Rrope:12,focusRope:'A'}],['演習08',{scene:'triple',Ltriple:10,Rtriple:6,focusTriple:'B'}]]
 ],
 16:[
  [['例題1 (1)',{mode:'custom',g:9.8,m:2}],['例題1 (2)',{mode:'custom',g:9.8,m:6}],['例題2',{mode:'planets',m:6}],
   ...rows('演習01',[3,.5,.15,12].map(m=>({mode:'custom',g:9.8,m}))),['演習03',{mode:'planets',m:12}]],
  [['例題3',{L0:10,L:14,k:50}],...rows('演習04',[20,25,12].map(L=>({L0:15,L,k:40})))],
  [['演習07 (1)',{mode:'stretch',kA:80,kB:120,x:5}],['演習07 (2)',{mode:'force',kA:80,kB:120,F:12}]],
  [['例題4',{m:.5,k:98,extra:0}],['演習08 (1〜4)',{m:1.5,k:98,L0:20,extra:0}],['演習08 (5)',{m:1.5,k:98,L0:20,extra:.5}]]
 ],
 17:[
  [['例題1 (1〜3)',{...normal(40),F:6,muS:.5}],['例題1 (4)',{...normal(40),F:12,muS:.5}],
   ['例題2 (1〜4)',{m:2,muS:.5,F:6}],['例題2 (5)',{m:2,muS:.5,F:12}],
   ...[0,4,9,15].map((F,i)=>[`演習01 表${i+1}`,{frictionMode:'direct',limitDirect:15,F}]),
   ['演習02 (1〜3)',{m:4,muS:.5,F:10}],['演習02 (4)',{m:4,muS:.5,F:22}]],
  [['例題3',{...normal(50),muK:.3,F:0}],['例題3 (3) 確認',{...normal(50),muK:.3,F:15}],
   ['演習03 A',{...normal(40),muK:.3,F:0}],['演習03 B',{...normal(50),muK:.2,F:0}],['演習03 C 確認',{...normal(30),muK:.4,F:0}],
   ['演習04 (1〜3)',{...normal(40),muK:.3,F:18}],['演習04 (4) 確認',{...normal(40),muK:.3,F:12}]],
  [['例題3',{...normal(50),muS:.4,muK:.3,F:0,mode:'slide'}],['演習03 A',{...normal(40),muS:.4,muK:.3,F:0,mode:'slide'}],
   ...frictionTable.map((row,i)=>[`演習07 表${i+1}`,frictionTablePreset(row)])],
  [['演習04 (1〜3)',{...normal(40),muS:.5,muK:.3,F:18,v0:4}],['演習04 (4) 確認',{...normal(40),muS:.5,muK:.3,F:12,v0:4}],
   ...frictionTable.map((row,i)=>[`演習07 表${i+1}`,frictionTablePreset(row,true)])]
 ],
 18:[
  [['例題1 (1)',{mode:'pressure',F:60,S:.03}],['例題1 (2)',{mode:'pressure',F:60,S:.015}],['例題1 (3)',{mode:'density',m:2,V:.002}],
   ['演習01 (1)',{mode:'pressure',F:80,S:.02}],['演習01 (2)',{mode:'pressure',F:20,S:.005}],
   ...['ab','ac','bc'].map((face,i)=>[`演習02 (${i+2})`,{mode:'orientation',mBlock:6,a:10,b:20,c:30,face}])],
  [['例題2 (6)',{h:2,rho:1000,p0:100000}],...rows('演習03',[.5,2,5].map(h=>({h,rho:1000,p0:100000})))],
  [['例題3 (7)',{h:.5,w:.2,area:.01,rho:1000}],['演習04',{h:.5,w:.3,area:.02,rho:1000}],
   ['演習05 (1)',{h:.5,w:.3,area:.01,rho:1000}],['演習05 (2)',{h:.5,w:.3,area:.01,rho:800}],
   ['演習06 A（浅い）',{h:.5,w:.2,area:.01,rho:1000}],['演習06 B（深い）',{h:2,w:.2,area:.01,rho:1000}]],
  [['演習07',{h:.5,w:.2,area:.01,rho:1000,rhoObject:1500}]],
  [['例題4',body(600,0,.1,.01)],['演習08 (1〜4)',body(400)],['演習08 (5)',body(400,.4)]]
 ],
 19:[
  [['例題1',{vA:0,vB:3,vC:-5}]],
  [...[[2,6],[2,12],[4,6],[4,12]].map(([m,F],i)=>[`例題2 (4) 表${i+1}`,{m,F}]),
   ['演習01',{m:3,F:12}],['演習02 (3)',{m:.5,F:4}],
   ...rows('演習03',[[2,8],[2,24],[4,8],[4,16]].map(([m,F])=>({m,F})))],
  [['例題3 (1〜4)',horizontal(4,20,8)],['例題3 (5)',horizontal(4,20,8,'left')],
   ...[['A',6,0,'right'],['B',0,6,'right'],['C',6,0,'left'],['D',0,6,'left']].map(([l,F,R,motion])=>['演習05 '+l,horizontal(2,F,R,motion)]),
   ['演習06',{...horizontal(2,10.9,0,'right'),surface:'rough',muS:.4,muK:.25}]],
  [['例題4 (4)',{mA:3,mB:6,g:9.8}]],
  [['演習07',{m:2,Fx:6,Fy:8}]],
  [['演習08 (1〜4)',{m:2,F:24.6}],['演習08 (6)',{m:2,F:9.6}]]
 ],
 20:[
  [['例題1',pair(4,2,18)],['演習01',pair(2,4,18)]],
  [['例題3 Aから押す',pushSide(3,5,24,'A')],['例題3 Bから押す',pushSide(3,5,24,'B')],['演習02',pushSide(5,3,32,'B')]],
  [],[],
  [['演習08',{mA:2,mB:3,F:15,body:'B',direction:'right'}]]
 ],
 21:[
  [['例題1',incline(2,30)],['演習01',incline(2,60)],['演習02',incline(3,30,'right')]],
  [],[],[],[]
 ]
};

const isProblem=action=>/^(例題|演習)/.test(action.label({}));
export function withProblemPresets(lessons){
 return lessons.map(lesson=>{
  const definitions=problemPresets[lesson.id];
  if(!definitions)return lesson;
  const modes=[lesson,...(lesson.variants||[])].map((mode,i)=>{
   const defaults=Object.fromEntries(mode.controls.map(c=>[c.id,c.value]));
   const additions=(definitions[i]||[]).map(([label,overrides],j)=>({
    id:`problem-${lesson.id}-${i+1}-${j+1}`,label:()=>label,problemPreset:true,pauseAnimation:true,
    run:p=>{Object.assign(p,defaults,overrides,...(mode.animation?[{[mode.animation.key]:0}]:[]));mode.recommendGrid?.(p);}
   }));
   // Leave non-problem actions (e.g. show answers, manual shortcuts) separate.
   const existing=(mode.actionButtons||[]).map(a=>isProblem(a)?{...a,problemPreset:true,run:p=>{a.run(p);mode.recommendGrid?.(p);}}:a);
   return {...mode,actionButtons:[...existing,...additions]};
  });
  return {...modes[0],variants:modes.slice(1)};
 });
}

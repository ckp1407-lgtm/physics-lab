// Work of a specified constant force along a prescribed displacement, or
// constant-speed motions with balanced forces. SI units throughout.
const G=9.8,EPS=1e-9,clean=x=>Math.abs(x)<EPS?0:x;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rad=t=>t*Math.PI/180;
export const workDefaults={
 1:{F:20,x:3,theta:0,T:3,t:0},
 2:{m:5,h:2,T:4,t:0},
 3:{WA:240,TA:6,WB:240,TB:12,mode:'target',target:240,runTime:30,t:0},
 4:{F:30,v:2,T:10,t:0},
 5:{m:5,mu:.2,x:10,T:5,t:0},
 6:{m:10,theta:30,x:4,T:8,t:0}
};
const F=['F','力の大きさ F',0,100,1,'N'],x=['x','移動距離 x',0,20,.1,'m'],T=['T','所要時間',.5,60,.5,'s'],mass=['m','物体の質量',.5,20,.5,'kg'];
export const workControls={
 1:[F,x,['theta','力と移動方向の角度',0,180,1,'°'],T],
 2:[mass,['h','持ち上げる高さ',0,10,.1,'m'],T],
 3:[['WA','機械 A の基準仕事量',0,10000,10,'J'],['TA','機械 A の基準所要時間',.5,300,.5,'s'],['WB','機械 B の基準仕事量',0,10000,10,'J'],['TB','機械 B の基準所要時間',.5,300,.5,'s'],['mode','比較方法',[['target','同じ仕事量に達するまで'],['time','同じ時間だけ動作']]],['target','目標仕事量',1,10000,10,'J'],['runTime','稼働時間',.5,300,.5,'s']],
 4:[F,['v','一定の速さ v',0,10,.1,'m/s'],T],
 5:[mass,['mu','動摩擦係数',0,1,.05,''],['x','移動距離 x',.1,20,.1,'m'],T],
 6:[mass,['theta','傾斜角 θ',0,75,1,'°'],x,T]
};
export const workPresets={
 1:[['例題1 (1)'],['例題1 (2)',{F:50,x:0}],['例題1 (3)',{F:30,x:5,theta:90}],['逆向き',{theta:180}],['演習01',{F:25,x:4}],['演習02 (1)',{F:30,x:6}],['演習02 (2)',{F:40,x:7.5}],['演習04 A',{F:29.4,x:0,theta:90,T:30}],['演習04 B',{F:29.4,x:10,theta:90}]],
 2:[['例題2'],['高さ4 m',{h:4}],['演習05',{m:10,h:3,T:6}],['演習04 C',{m:3,h:2}]],
 3:[['例題3'],['30秒間動作',{mode:'time',runTime:30}],['演習03（5分）',{WA:6000,TA:120,WB:6000,TB:120,mode:'time',runTime:300}],['演習06',{WA:800,TA:4,WB:1200,TB:8,target:2400}]],
 4:[['例題4']],
 5:[['演習07']],
 6:[['演習08']]
};
export function machinePowers(p){
 return [p.WA/p.TA,p.WB/p.TB];
}
export function workDuration(k,p){
 if(k!==3)return p.T;
 if(p.mode==='time')return p.runTime;
 const times=machinePowers(p).filter(v=>v>0).map(P=>p.target/P);
 return times.length?clamp(Math.max(...times),.01,3600):Math.min(30,p.runTime);
}
export function workRate(k,p){return Math.max(1,workDuration(k,p)/10)}
export function workState(k,p){
 const end=workDuration(k,p),t=clamp(p.t??0,0,end),progress=t/end;
 if(k===3){
  const machines=machinePowers(p).map((P,i)=>{
   const targetTime=P>0?p.target/P:Infinity;
   const elapsed=p.mode==='target'?Math.min(t,targetTime):t;
   const W=p.mode==='target'?Math.min(p.target,P*elapsed):P*elapsed;
   return {name:['A','B'][i],P,W,elapsed,targetTime,done:p.mode==='target'&&t>=targetTime,referenceW:i===0?p.WA:p.WB,referenceT:i===0?p.TA:p.TB};
  });
  const [A,B]=machines;return {end,t,progress,machines,ratio:B.P>0?A.P/B.P:Infinity};
 }
 let F=0,distance=0,H=0,normal=0,friction=0,W=0,Wg=0,Wf=0,parallel=0,vertical=0;
 if(k===1){F=p.F;parallel=clean(F*Math.cos(rad(p.theta)));vertical=clean(F*Math.sin(rad(p.theta)));distance=p.x;W=clean(parallel*distance);}
 if(k===2){F=p.m*G;H=distance=p.h;parallel=F;W=F*distance;Wg=-W;}
 if(k===4){F=p.F;parallel=F;distance=p.v*p.T;W=F*distance;}
 if(k===5){normal=p.m*G;F=friction=p.mu*normal;parallel=F;distance=p.x;W=F*distance;Wf=-W;}
 if(k===6){normal=p.m*G*Math.cos(rad(p.theta));F=parallel=clean(p.m*G*Math.sin(rad(p.theta)));distance=p.x;H=distance*Math.sin(rad(p.theta));W=F*distance;Wg=-W;}
 return {end,t,progress,F,distance,H,normal,friction,parallel,vertical,W,Wg,Wf,P:clean(W/end),speed:distance/end,x:distance*progress,h:H*progress,nowW:clean(W*progress),nowG:clean(Wg*progress),nowFriction:clean(Wf*progress),total:clean(W+Wg+Wf),direct:k===6?p.m*G*H:0};
}

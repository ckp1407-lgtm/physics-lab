// The simulator generates ideal-gas-based, rounded *mock* measurements.
// Only the generator uses the reference Kelvin offset; the estimate uses
// the least-squares fit of the recorded measurements, not that offset.
const offsets=[-.62,.8,-.38,.36,-.92];
export const temperatureSets={wide:[-100,-50,0,50,100],warm:[0,25,50,75,100],narrow:[0,10,20,30,40]};
export function fitGasData(points){
 if(points.length<2)return null;
 const n=points.length,mx=points.reduce((s,p)=>s+p.t,0)/n,my=points.reduce((s,p)=>s+p.y,0)/n;
 let xx=0,xy=0,yy=0;
 for(const {t,y} of points){xx+=(t-mx)**2;xy+=(t-mx)*(y-my);yy+=(y-my)**2;}
 if(xx<=0)return null;
 const a=xy/xx,b=my-a*mx;
 return {a,b,zero:a>0?-b/a:null,r2:yy>0?Math.min(1,xy*xy/(xx*yy)):0};
}
export function gasExperiment(p){
 const pressure=p.mode==='pressure',ref=pressure?p.p0:p.v0,unit=pressure?'kPa':'L',symbol=pressure?'P':'V',digits=pressure?1:3;
 const temperatures=temperatureSets[p.range],scale=10**digits;
 const all=temperatures.map((t,i)=>({t,y:Math.round((ref*(1+t/273.15)+ref*offsets[i]*p.error/100)*scale)/scale}));
 const points=all.slice(0,p.count),fit=fitGasData(points);
 return {pressure,ref,unit,symbol,digits,all,points,fit};
}

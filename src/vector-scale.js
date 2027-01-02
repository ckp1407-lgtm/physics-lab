// Canvas coordinates use a common logical width of 600.
export const maxMagnitude=values=>Math.max(0,...values.map(v=>Math.abs(v)));
export const adaptiveScale=(values,span=80)=>{const max=maxMagnitude(values);return span/(max>0?Math.max(.001,max):1);};
export const comparisonScale=(p,values,span,fixed)=>p.recommendedScale?adaptiveScale(values,span):fixed;
export function referenceFor(scale,span=80){
 const target=span/scale,power=10**Math.floor(Math.log10(target));
 return Number((power*([5,2,1].find(n=>n*power<=target*(1+1e-12))||1)).toPrecision(12));
}
export function scaleRuler(scale,unit='N',label='力'){
 const value=referenceFor(scale);
 return {scale,value,length:value*scale,unit,label};
}
export function gridRecommendation(required){
 if(!(required>0))return 1;
 const power=10**Math.floor(Math.log10(required));
 return Number((power*[1,2,5,10].find(n=>n*power>=required*(1-1e-12))).toPrecision(12));
}

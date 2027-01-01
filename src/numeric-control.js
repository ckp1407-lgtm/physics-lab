// Range gestures keep their configured increments; direct input is not rounded.
// A zero-based temperature grid permits exact integral °C and the special 0 K endpoint.
export function normalizeNumber(raw,min,max){
 const text=String(raw).trim();
 if(!text||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(text))return null;
 const n=Number(text);
 return Number.isFinite(n)?Math.min(max,Math.max(min,n)):null;
}
export function sliderValue(raw,c,max){
 const n=Math.min(max,Math.max(c.min,Number(raw)));
 if(c.step==='any'||n===c.min||n===max)return n;
 const anchor=c.stepOrigin??c.min;
 const snapped=Number((anchor+Math.round((n-anchor)/c.step)*c.step).toPrecision(14));
 return Math.min(max,Math.max(c.min,snapped));
}
export function keyboardValue(current,c,max,key){
 if(key==='Home')return c.min;
 if(key==='End')return max;
 const direction=['ArrowLeft','ArrowDown','PageDown'].includes(key)?-1:['ArrowRight','ArrowUp','PageUp'].includes(key)?1:0;
 if(!direction)return null;
 const step=c.step==='any'?(max-c.min)/100:c.step;
 if(step<=0)return c.min;
 const anchor=c.stepOrigin??c.min;
 const index=(current-anchor)/step;
 const nearest=Math.round(index);
 const onGrid=Math.abs(index-nearest)<1e-9;
 const next=(onGrid?nearest+direction:direction>0?Math.ceil(index):Math.floor(index))+(key.startsWith('Page')?9*direction:0);
 return Math.min(max,Math.max(c.min,Number((anchor+next*step).toPrecision(14))));
}

import {fmt} from '../physics.js';
export const slider=(id,label,min,max,step,value,unit='')=>({id,label,min,max,step,value,unit});
export const select=(id,label,options,value=options[0][0])=>({id,label,options,value});
export const metric=(label,value,unit='',digits=2)=>({label,value:fmt(value,digits),unit});
export const group=(name,items)=>items.map(x=>({...x,group:name}));
export const sim=(id,title,subtitle,formula,controls,draw,readout,study,legend=[],animation=null)=>({id,title,subtitle,formula,controls,draw,readout,study,legend,animation});

import {fmt,clamp} from './physics.js';
export const C={ink:'#233b50',muted:'#718599',grid:'#dce5ed',blue:'#2479af',orange:'#d17a2e',green:'#15877d',purple:'#8463a9',red:'#bd4a56',light:'#edf4f8',water:'#e1f3fa',slate:'#6e8498'};
export class Draw {
 constructor(canvas,logicalHeight=400){
  const dpr=Math.min(window.devicePixelRatio||1,2.5),r=canvas.getBoundingClientRect();
  canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.W=600;this.H=logicalHeight;
  this.ctx.setTransform(canvas.width/this.W,0,0,canvas.height/this.H,0,0);
  this.ctx.clearRect(0,0,this.W,this.H);this.ctx.lineJoin='round';this.ctx.lineCap='round';
 }
 text(x,y,s,col=C.ink,n=17,align='left'){let c=this.ctx;c.save();c.font=n+'px -apple-system,BlinkMacSystemFont,"Hiragino Sans",sans-serif';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(String(s),x,y);c.restore();}
 line(x,y,u,v,col=C.ink,w=2,dash=[]){this.path([[x,y],[u,v]],col,w,dash);}
 path(points,col=C.blue,w=3,dash=[]){if(!points.length)return;let c=this.ctx;c.save();c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore();}
 rect(x,y,w,h,fill=C.light,stroke=C.slate,lw=1.5){let c=this.ctx;c.save();c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.strokeRect(x,y,w,h)}c.restore();}
 circle(x,y,r,fill=C.blue,stroke=null){let c=this.ctx;c.save();c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}c.restore();}
 arrow(x,y,u,v,col=C.blue,w=3){this.line(x,y,u,v,col,w);const a=Math.atan2(v-y,u-x),l=Math.hypot(u-x,v-y);if(l<.2)return;const s=Math.min(12,l*.6);this.path([[u-s*Math.cos(a-.5),v-s*Math.sin(a-.5)],[u,v],[u-s*Math.cos(a+.5),v-s*Math.sin(a+.5)]],col,w);}
 box(x,y,w,h,label,fill='#d9eaf4'){this.rect(x,y,w,h,fill,C.slate,2);this.text(x+w/2,y+h/2,label,C.ink,19,'center');}
 ground(x=30,y=290,w=540){this.line(x,y,x+w,y,C.slate,2);for(let i=x+10;i<x+w;i+=18)this.line(i,y,i-8,y+10,C.grid,1.5);}
 spring(x,y,u,v,turns=9,amp=12){let pts=[[x,y]],len=Math.hypot(u-x,v-y),dx=(u-x)/len,dy=(v-y)/len;for(let i=1;i<turns*2;i++){let p=i/(turns*2),off=i%2?amp:-amp;pts.push([x+(u-x)*p-dy*off,y+(v-y)*p+dx*off])}pts.push([u,v]);this.path(pts,C.slate,2.8);}
 graph({xmin=0,xmax=10,ymin=-5,ymax=5,xlabel='',ylabel='',left=70,right=570,top=35,bottom=335,xticks=5,yticks=4,zero=true}={}){
 const X=x=>left+(x-xmin)/(xmax-xmin)*(right-left),Y=y=>bottom-(y-ymin)/(ymax-ymin)*(bottom-top);
 for(let i=0;i<=xticks;i++){let x=xmin+(xmax-xmin)*i/xticks;this.line(X(x),top,X(x),bottom,C.grid,1);this.text(X(x),bottom+18,fmt(x,2),C.muted,15,'center')}
 for(let i=0;i<=yticks;i++){let y=ymin+(ymax-ymin)*i/yticks;this.line(left,Y(y),right,Y(y),C.grid,1);this.text(left-9,Y(y),fmt(y,2),C.muted,15,'right')}
 if(zero&&ymin<=0&&ymax>=0)this.line(left,Y(0),right,Y(0),C.slate,1.7);
 if(xmin<0&&xmax>0)this.line(X(0),top,X(0),bottom,C.slate,1.5);
 this.line(left,top,left,bottom,C.slate,1.6);this.line(left,bottom,right,bottom,C.slate,1.4);
 this.text(right,bottom+44,xlabel,C.ink,16,'right');this.text(left,top-20,ylabel,C.ink,16);
 const series=(f,col=C.blue,dash=[],a=xmin,b=xmax,steps=320,w=3)=>{
  const ctx=this.ctx;ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,bottom-top);ctx.clip();this.path(Array.from({length:steps+1},(_,i)=>{const x=a+(b-a)*i/steps;return [X(x),Y(f(x))]}),col,w,dash);ctx.restore();
 };
 const poly=(pts,col=C.blue,w=3,dash=[])=>this.path(pts.map(([x,y])=>[X(x),Y(y)]),col,w,dash);
 return {X,Y,series,poly,left,right,top,bottom};
 }
 bars(items,y=70,max=null){max=max||Math.max(1,...items.map(i=>Math.abs(i.value)));items.forEach((i,j)=>{const yy=y+j*62,ww=330*Math.abs(i.value)/max;this.text(32,yy+13,i.label,C.ink,16);this.rect(190,yy,330,26,C.light,null);this.rect(190,yy,ww,26,i.color||C.blue,null);this.text(548,yy+13,fmt(i.value)+' '+(i.unit||'J'),C.ink,16,'right')});}
}
export const legend=(...items)=>items;
export const L=(name,color)=>({name,color});
export function forceArrow(d,x,y,dx,dy,label,c=C.blue){d.arrow(x,y,x+dx,y+dy,c,3);d.text(x+dx+(dx>0?8:dx<0?-8:0),y+dy+(dy>0?12:dy<0?-12:-15),label,c,15,dx>0?'left':dx<0?'right':'center');}

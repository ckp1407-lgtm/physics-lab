import mechanics from './lessons/mechanics.js?v=0.1.1';
import energy from './lessons/energy.js';
import heat from './lessons/heat.js';
import waves from './lessons/waves.js';
import {Draw} from './draw.js';
import {fmt,clamp} from './physics.js';
const lessons=[...mechanics,...energy,...heat,...waves];
const $=id=>document.getElementById(id);
let current,values,playing=false,frame=0,last=0,canvas=null,controlsEl=null,observer=null;
const initialValues=lesson=>Object.fromEntries(lesson.controls.map(c=>[c.id,c.value]));
function lessonId(){const n=Number(location.hash.replace(/^#(?:lesson-)?/,''));return lessons.some(l=>l.id===n)?n:13;}
function el(tag,cl,text){const n=document.createElement(tag);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n;}
function renderNav(){
 const nav=$('lesson-nav'),q=$('search').value.trim().toLowerCase();nav.replaceChildren();let groups={};
 for(const l of lessons)if(!q||`${l.id} 第${l.id}講 ${l.title} ${l.group}`.toLowerCase().includes(q))(groups[l.group]??=[]).push(l);
 for(const [group,ls] of Object.entries(groups)){
  nav.append(el('div','group-heading',group));
  for(const l of ls){let a=el('a','nav-link');a.href='#'+l.id;a.append(el('span','num',l.id),el('span','',l.title));if(current?.id===l.id)a.setAttribute('aria-current','page');nav.append(a)}
 }
 if(!Object.keys(groups).length)nav.append(el('div','no-result','該当する講がありません。'));
}
function picker(){
 const p=$('lesson-picker');for(const g of [...new Set(lessons.map(l=>l.group))]){let og=el('optgroup');og.label=g;for(const l of lessons.filter(l=>l.group===g)){let opt=el('option','',`第${l.id}講　${l.title}`);opt.value=l.id;og.append(opt)}p.append(og)}
 p.addEventListener('change',()=>location.hash=p.value);
}
function control(c){
 let w=el('div','control'),line=el('div','control-line'),label=el('label','',c.label);label.htmlFor='control-'+c.id;
 line.append(label);
 const field=c.options?el('select'):el('input');field.id='control-'+c.id;field.dataset.key=c.id;
 if(c.options){for(const [v,l] of c.options){let opt=el('option','',l);opt.value=v;field.append(opt)}}
 else{const out=el('output','',fmt(values[c.id],3)+(c.unit?' '+c.unit:''));out.id='out-'+c.id;out.htmlFor=field.id;line.append(out);field.type='range';field.min=c.min;field.max=c.max;field.step=c.step;field.setAttribute('aria-label',c.label);}
 field.value=values[c.id];field.addEventListener('input',()=>{if(playing&&current.animation?.key===c.id)stop();values[c.id]=c.options?field.value:Number(field.value);refresh();});
 w.append(line,field);if(!c.options){let limits=el('div','limit');limits.append(el('span','',fmt(c.min,3)),el('span','',fmt(c.max,3)+(c.unit?' '+c.unit:'')));w.append(limits)}
 return w;
}
function refresh(){
 if(!current||!canvas)return;
 for(const c of current.controls){
  const input=$('control-'+c.id),out=$('out-'+c.id);
  if(input&&String(input.value)!==String(values[c.id]))input.value=values[c.id];
  if(out)out.textContent=fmt(values[c.id],3)+(c.unit?' '+c.unit:'');
  if(input&&c.options===undefined)input.setAttribute('aria-valuetext',fmt(values[c.id],3)+(c.unit?' '+c.unit:''));
 }
 // Only controls relevant to the selected simulation mode are shown.
 const visibility={21:{theta:values.mode==='slope',F:values.mode==='flat',mu:values.mode==='flat'},28:{H:values.mode==='track',pos:values.mode==='track',v:values.mode==='rough',mu:values.mode==='rough',distance:values.mode==='rough'},32:{Q:values.mode==='first',W:values.mode==='first',qin:values.mode==='engine',eff:values.mode==='engine'}}[current.id]||{};
 for(const [key,show] of Object.entries(visibility)){const child=$('control-'+key)?.closest('.control');if(child)child.hidden=!show}
 const results=current.readout(values),readouts=$('readouts');readouts.replaceChildren();
 for(const r of results){const node=el('div','metric'),v=el('div','metric-value',r.value);if(r.unit)v.append(el('small','',r.unit));node.append(el('div','metric-label',r.label),v);readouts.append(node)}
 canvas.setAttribute('aria-label',current.title+'のグラフ。'+results.map(r=>r.label+'：'+r.value+' '+r.unit).join('、'));
 if(canvas.getBoundingClientRect().width>0)current.draw(new Draw(canvas),values);
}
function stop(){playing=false;cancelAnimationFrame(frame);const b=$('play');if(b){b.textContent='再生';b.setAttribute('aria-pressed','false')}}
function toggle(){
 if(playing){stop();return}playing=true;last=performance.now();$('play').textContent='一時停止';$('play').setAttribute('aria-pressed','true');
 const key=current.animation.key,ctrl=current.controls.find(c=>c.id===key);
 let shown=0;
 const tick=now=>{if(!playing)return;const dt=Math.min(.12,(now-last)/1000);last=now;values[key]+=dt*current.animation.rate;
 if(values[key]>ctrl.max){if(current.animation.loop)values[key]=ctrl.min;else{values[key]=ctrl.max;stop();refresh();return}}
 if(now-shown>32){refresh();shown=now}frame=requestAnimationFrame(tick)};
 frame=requestAnimationFrame(tick);
}
function render(){
 stop();observer?.disconnect();current=lessons.find(l=>l.id===lessonId());values=initialValues(current);
 renderNav();$('lesson-picker').value=current.id;document.title=`第${current.id}講 ${current.title} | 物理ラボ`;
 const view=$('lesson-view');view.replaceChildren();
 const header=el('section','lesson-head'),crumb=el('div','breadcrumb');crumb.append(el('span','',current.group),el('span','',`第${current.id}講`));header.append(crumb,el('h1','',current.title),el('p','',current.subtitle));view.append(header);
 const formula=el('div','formula-strip');for(const f of current.formula)formula.append(el('span','',f));view.append(formula);
 const card=el('section','lab-panel'),head=el('div','lab-header'),h=el('div');h.append(el('h2','','シミュレーション'),el('p','','パラメータを動かして変化を確認'));let reset=el('button','reset','初期値に戻す');reset.type='button';reset.addEventListener('click',()=>{stop();values=initialValues(current);refresh()});head.append(h,reset);card.append(head);
 const body=el('div','lab-body'),viz=el('div','viz');canvas=el('canvas');canvas.setAttribute('role','img');viz.append(canvas);
 const legend=el('div','legend');for(const item of current.legend){let t=el('span'),dot=el('span','dot');dot.style.background=item.color;t.append(dot,document.createTextNode(item.name));legend.append(t)}viz.append(legend);body.append(viz);
 controlsEl=el('div','controls');controlsEl.append(el('h3','','パラメータ'));
 if(current.animation){const row=el('div','play-row'),play=el('button','','再生'),rewind=el('button','','最初から');play.id='play';play.setAttribute('aria-pressed','false');play.addEventListener('click',toggle);rewind.addEventListener('click',()=>{stop();values[current.animation.key]=current.controls.find(c=>c.id===current.animation.key).min;refresh()});row.append(play,rewind);controlsEl.append(row)}
 for(const c of current.controls)controlsEl.append(control(c));body.append(controlsEl);card.append(body);let read=el('div','readouts');read.id='readouts';card.append(read);view.append(card);
 let study=el('section','study');study.append(el('h2','','確認してみよう'));const ol=el('ol');for(const a of current.study)ol.append(el('li','',a));study.append(ol);view.append(study);
 const bottom=el('div','nav-bottom'),idx=lessons.indexOf(current);
 for(const [i,caption] of [[idx-1,'前の講'],[idx+1,'次の講']]){const l=lessons[i];if(l){const a=el('a');a.href='#'+l.id;a.append(el('small','',caption),el('span','',`第${l.id}講　${l.title}`));bottom.append(a)}}view.append(bottom);
 observer=new ResizeObserver(()=>refresh());observer.observe(canvas);refresh();
 window.scrollTo({top:0,behavior:'auto'});
}
picker();$('search').addEventListener('input',renderNav);addEventListener('hashchange',render);render();

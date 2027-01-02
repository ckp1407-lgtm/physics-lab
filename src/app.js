import mechanics from './lessons/mechanics.js?v=0.21.19';
import energy from './lessons/energy.js?v=0.21.19';
import heat from './lessons/heat.js?v=0.19.0';
import waves from './lessons/waves.js?v=0.20.2';
import {Draw} from './draw.js?v=0.10.0';
import {fmt,clamp} from './physics.js';
import {normalizeNumber,sliderValue,keyboardValue} from './numeric-control.js?v=0.16.0';
import {lessonIdFromHash,filterLessons,groupLessons} from './navigation.js?v=0.9.0';
import {installPullRefresh} from './pull-refresh.js?v=0.4.1';
const lessons=[...mechanics,...energy,...heat,...waves];
const $=id=>document.getElementById(id);
let current,active,values,playing=false,frame=0,last=0,canvas=null,controlsEl=null,observer=null,motionCanvas=null,motionState=null;
const initialValues=lesson=>({...Object.fromEntries(lesson.controls.map(c=>[c.id,c.value])),...(lesson.scalePolicy==='toggle'?{recommendedScale:false}:{})});
function lessonId(){return lessonIdFromHash(location.hash,lessons);}
let homeGroup='',homeQuery='';
const groupColors={'力と運動':'mechanics','仕事とエネルギー':'energy','熱':'heat','波':'waves'};
function el(tag,cl,text){const n=document.createElement(tag);if(cl)n.className=cl;if(text!==undefined)n.textContent=text;return n;}
function renderNav(){
 const nav=$('lesson-nav'),q=$('search').value;nav.replaceChildren();
 const home=el('a','nav-link sidebar-home','ホーム / 講一覧');home.href='#home';if(!current)home.setAttribute('aria-current','page');nav.append(home);
 const groups=groupLessons(filterLessons(lessons,'',q));
 for(const [group,ls] of groups){
  nav.append(el('div','group-heading',group));
  for(const l of ls){let a=el('a','nav-link');a.href='#'+l.id;a.append(el('span','num',l.id),el('span','',l.title));if(current?.id===l.id)a.setAttribute('aria-current','page');nav.append(a)}
 }
 if(!groups.size)nav.append(el('div','no-result','該当する講がありません。'));
}
function picker(){
 const p=$('lesson-picker'),home=el('option','','ホーム / 講一覧');home.value='home';p.append(home);
 for(const [g,ls] of groupLessons(lessons)){let og=el('optgroup');og.label=g;for(const l of ls){let opt=el('option','',`第${l.id}講　${l.title}`);opt.value=l.id;og.append(opt)}p.append(og)}
 p.addEventListener('change',()=>location.hash=p.value);
}
function readRecent(){
 try {const n=Number(localStorage.getItem('physics-lab:last-lesson'));return lessons.find(l=>l.id===n)} catch {return null}
}
function saveRecent(id){try {localStorage.setItem('physics-lab:last-lesson',String(id))} catch {}}
function renderHome(view){
 const head=el('section','home-head');
 head.append(el('h1','','物理基礎シミュレーション'),el('p','home-description','学びたい講を選んで、力や波、エネルギーの変化を確かめよう。'));
 const range=el('p','home-range',`第${lessons[0].id}〜${lessons.at(-1).id}講 · 全${lessons.length}講`);head.prepend(range);view.append(head);
 const recent=readRecent();
 if(recent){
  const a=el('a','recent-card');a.href='#'+recent.id;
  const text=el('div');text.append(el('small','','前回開いた講'),el('span','recent-title',`第${recent.id}講　${recent.title}`));
  a.append(text,el('span','recent-action','続きから ›'));view.append(a);
 }
 const tools=el('section','home-tools');const heading=el('h2','','講一覧');tools.append(heading);
 const label=el('label','home-search-label','講番号・キーワードで検索');label.htmlFor='home-search';
 const field=el('input','home-search');field.id='home-search';field.type='search';field.placeholder='例：18、浮力、運動方程式';field.value=homeQuery;tools.append(label,field);
 const filters=el('div','home-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label','分野で絞り込む');
 const options=[['','すべて'],...[...groupLessons(lessons)].map(([group])=>[group,group])];
 let filterButtons=[];
 for(const [key,name] of options){
  const button=el('button','home-filter',name);button.type='button';button.setAttribute('aria-pressed',String(homeGroup===key));
  button.addEventListener('click',()=>{homeGroup=key;paint()});filters.append(button);filterButtons.push([key,button]);
 }
 tools.append(filters);view.append(tools);
 const summary=el('p','home-summary');summary.setAttribute('role','status');view.append(summary);
 const catalog=el('div','home-catalog');view.append(catalog);
 function paint(){
  for(const [key,b] of filterButtons)b.setAttribute('aria-pressed',String(homeGroup===key));
  const list=filterLessons(lessons,homeGroup,homeQuery);catalog.replaceChildren();summary.textContent=`${list.length}講`;
  for(const [group,ls] of groupLessons(list)){
   const section=el('section','home-group '+(groupColors[group]||'mechanics'));
   const title=el('h3','home-group-title',group);const all=lessons.filter(l=>l.group===group);
   title.append(el('span','home-group-range',`第${all[0].id}〜${all.at(-1).id}講`));section.append(title);
   const cards=el('div','home-lesson-grid');
   for(const l of ls){
    const a=el('a','home-lesson-card');a.href='#'+l.id;
    const number=el('span','home-lesson-number');number.append(el('small','','第'),document.createTextNode(l.id),el('small','','講'));
    const txt=el('div','home-lesson-text');txt.append(el('span','home-lesson-title',l.title));if(l.formula[0])txt.append(el('span','home-lesson-formula',l.formula[0]));
    const chevron=el('span','home-lesson-chevron','›');chevron.setAttribute('aria-hidden','true');
    a.append(number,txt,chevron);cards.append(a);
   }
   section.append(cards);catalog.append(section);
  }
  if(!list.length){const empty=el('div','home-empty');empty.append(el('p','','該当する講がありません。'));const clear=el('button','reset','絞り込みを解除');clear.type='button';clear.addEventListener('click',()=>{homeGroup='';homeQuery='';field.value='';paint();field.focus()});empty.append(clear);catalog.append(empty);}
 }
 field.addEventListener('input',()=>{homeQuery=field.value;paint()});paint();
}
function controlMin(c){return c.minFor?c.minFor(values):c.min;}
function controlMax(c){
 return c.maxFor?c.maxFor(values):active.animation?.key===c.id&&active.animation.maxFor?active.animation.maxFor(values):c.max;
}
function applyControl(c,value){
 if(c.disabledWhen?.(values))return;
 if(Object.is(values[c.id],value))return;
 const animation=active.animation;
 if(playing&&(animation?.key===c.id||animation?.restartOnParameterChange||animation?.pauseOnParameterChange))stop();
 values[c.id]=value;
 const restart=animation?.restartOnParameterChange&&animation.key!==c.id;
 if(restart)values[animation.key]=controlMin(active.controls.find(x=>x.id===animation.key));
 active.onParameterChange?.(values,c.id);
 // Reflect an explicit rewind even if the numeric time field still has focus (e.g. iOS).
 // A lesson-specific hook may choose a different initial state, such as the measurement count.
 if(restart){
  const entry=$('out-'+animation.key);
  if(entry){entry.value=String(values[animation.key]);entry.removeAttribute('aria-invalid')}
 }
 refresh();
}
function control(c){
 let w=el('div','control'),line=el('div','control-line'),label=el('label','',c.label);label.htmlFor='control-'+c.id;
 line.append(label);
 const field=c.options?el('select'):el('input');field.id='control-'+c.id;field.dataset.key=c.id;
 if(c.options){for(const [v,l] of c.options){let opt=el('option','',l);opt.value=v;field.append(opt)}}
 else{
  const entry=el('div','number-entry'),number=el('input','number-field');
  number.id='out-'+c.id;number.type='number';number.inputMode=c.min<0?'text':'decimal';number.step='any';number.min=controlMin(c);number.max=controlMax(c);
  number.setAttribute('aria-label',c.label+'（数値入力）');number.value=String(values[c.id]);
  entry.append(number);if(c.unit)entry.append(el('span','number-unit',c.unit));line.append(entry);
  field.type='range';field.min=controlMin(c);field.max=controlMax(c);
  // Any is necessary for faithfully positioning the thumb at a typed off-grid value.
  // The input handler retains the original step increments for gestures.
  field.step='any';field.setAttribute('aria-label',c.label+'（スライダー）');
  let dirty=false;
  const commit=(final=false)=>{
   if(c.disabledWhen?.(values))return;
   if(final&&!dirty){number.value=String(values[c.id]);number.removeAttribute('aria-invalid');return}
   const max=controlMax(c),n=normalizeNumber(number.value,controlMin(c),max);
   const valid=n!==null&&Number(number.value)===n;
   if(!final&&!valid){number.setAttribute('aria-invalid','true');return}
   number.removeAttribute('aria-invalid');
   if(n!==null)applyControl(c,n);
   if(final){dirty=false;number.value=String(values[c.id]);refresh()}
  };
  number.addEventListener('focus',()=>{if(playing&&active.animation?.key===c.id){stop();number.value=String(values[c.id])}});
  number.addEventListener('input',()=>{dirty=true;commit(false)});
  number.addEventListener('change',()=>commit(true));
  number.addEventListener('blur',()=>commit(true));
  number.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();commit(true);number.blur()}});
  field.addEventListener('keydown',e=>{
   const next=keyboardValue(values[c.id],{...c,min:controlMin(c)},controlMax(c),e.key);
   if(next===null||c.disabledWhen?.(values))return;
   e.preventDefault();applyControl(c,next);
  });
 }
 field.value=values[c.id];field.addEventListener('input',()=>{
  if(c.options)applyControl(c,field.value);
  else {applyControl(c,sliderValue(field.value,{...c,min:controlMin(c)},controlMax(c)));refresh()}
 });
 w.append(line,field);if(c.numericOnly){field.hidden=true;label.htmlFor='out-'+c.id;}if(!c.options&&!c.numericOnly){
  let limits=el('div','limit');const upper=el('span','',fmt(controlMax(c),3)+(c.unit?' '+c.unit:''));upper.id='limit-'+c.id;const lower=el('span','',fmt(controlMin(c),3));lower.id='min-'+c.id;limits.append(lower,upper);w.append(limits);
  if(c.presets){
   const group=el('div','parameter-presets');group.setAttribute('role','group');group.setAttribute('aria-label',c.label+'のクイック設定');
   for(const value of c.presets){const b=el('button','parameter-preset',fmt(value,2)+(c.unit?' '+c.unit:''));b.type='button';b.dataset.preset=String(value);b.setAttribute('aria-pressed',String(value===values[c.id]));b.addEventListener('click',()=>applyControl(c,value));group.append(b)}
   w.append(group);
  }
 }
 return w;
}
function refresh(){
 if(!current||!canvas)return;
 active.normalize?.(values);
 for(const c of active.controls){
  const input=$('control-'+c.id),out=$('out-'+c.id);
  if(input){
   input.disabled=Boolean(c.disabledWhen?.(values));
   const wrapper=input.closest?.('.control');wrapper?.classList.toggle('is-disabled',input.disabled);
   if(wrapper&&c.hiddenWhen)wrapper.hidden=Boolean(c.hiddenWhen(values));
  }
  if(input&&!c.options){
   const min=controlMin(c),max=controlMax(c);
   if(String(input.min)!==String(min))input.min=min;
   if(String(input.max)!==String(max))input.max=max;
   values[c.id]=clamp(values[c.id],min,max);
   const lower=$('min-'+c.id);if(lower)lower.textContent=fmt(min,3);
   const limit=$('limit-'+c.id);if(limit)limit.textContent=fmt(max,3)+(c.unit?' '+c.unit:'');
  }
  if(input&&String(input.value)!==String(values[c.id]))input.value=values[c.id];
  if(out){
   out.disabled=Boolean(c.disabledWhen?.(values));out.min=controlMin(c);out.max=controlMax(c);
   if(document.activeElement!==out||out.disabled){
    out.value=String(playing&&active.animation?.key===c.id?Number(values[c.id].toFixed(3)):values[c.id]);out.removeAttribute('aria-invalid');
   }
  }
  if(c.presets&&input){
   const group=input.closest('.control')?.querySelectorAll?.('.parameter-preset')||[];
   for(const b of group){b.setAttribute('aria-pressed',String(Number(b.dataset.preset)===values[c.id]));b.disabled=input.disabled}
  }
  if(input&&c.options===undefined)input.setAttribute('aria-valuetext',fmt(values[c.id],3)+(c.unit?' '+c.unit:''));
 }
 // Only controls relevant to the selected simulation mode are shown.
 const visibility={28:{H:values.mode==='track',L:values.mode==='track',v:values.mode==='rough',mu:values.mode==='rough'}}[current.id]||{};
 for(const [key,show] of Object.entries(visibility)){const child=$('control-'+key)?.closest('.control');if(child)child.hidden=!show}
 for(const action of active.actionButtons||[]){
  const button=$('action-'+action.id);
  if(button){button.textContent=action.label(values);if(action.hiddenWhen)button.hidden=Boolean(action.hiddenWhen(values));if(action.disabledWhen)button.disabled=Boolean(action.disabledWhen(values));if(action.pressed)button.setAttribute('aria-pressed',String(action.pressed(values)))}
 }
 const scaleToggle=$('recommended-scale');if(scaleToggle)scaleToggle.checked=!!values.recommendedScale;
 const warning=$('grid-warning');if(warning)warning.hidden=!active.gridOverflow(values);
 const rulers=$('vector-rulers');
 if(rulers&&active.vectorScales){
  const data=active.vectorScales(values),signature=JSON.stringify(data);
  if(rulers.dataset.signature!==signature){rulers.replaceChildren();for(const r of data){
   const row=el('div','vector-scale-item'),bar=el('span','vector-scale-bar');
   bar.style.width=(r.length/6)+'%';row.append(bar,el('span','',r.label+'：'+String(r.value)+' '+r.unit));rulers.append(row);
  }rulers.dataset.signature=signature;rulers.hidden=!data.length;}
 }
 const play=$('play');
 if(play&&active.animation){const timing=active.controls.find(c=>c.id===active.animation.key);play.disabled=controlMax(timing)<=controlMin(timing);}
 const compare=$('comparison-rows');
 if(compare&&active.comparison){
  const rows=active.comparison.rows(values),signature=JSON.stringify(rows);
  if(compare.dataset.signature!==signature){
   compare.replaceChildren();
   for(const [label,...cells] of rows){const tr=el('tr'),th=el('th','',label);th.setAttribute('scope','row');tr.append(th);for(const value of cells)tr.append(el('td','',value));compare.append(tr)}
   compare.dataset.signature=signature;
  }
 }
 refreshMeasurements();
 refreshAnswerExercise();
 const results=active.readout(values),readouts=$('readouts');readouts.replaceChildren();
 const metricNode=r=>{const node=el('div','metric'),v=el('div','metric-value',r.value);if(r.unit)v.append(el('small','',r.unit));node.append(el('div','metric-label',r.label),v);return node};
 if(active.metricSections){
  let offset=0;
  for(const [title,count] of active.metricSections){
   const section=el('section','metric-section'),grid=el('div','readouts');
   section.append(el('h3','metric-section-title',title));
   for(const r of results.slice(offset,offset+count))grid.append(metricNode(r));
   offset+=count;section.append(grid);readouts.append(section);
  }
 }else for(const r of results)readouts.append(metricNode(r));
 canvas.setAttribute('aria-label',active.title+'のグラフ。'+results.map(r=>r.label+'：'+r.value+' '+r.unit).join('、'));
 const canvasHeight=active.canvasHeightFor?.(values)||active.canvasHeight||400;
 if(active.canvasHeightFor&&canvas.style.aspectRatio!=='600 / '+canvasHeight)canvas.style.aspectRatio='600 / '+canvasHeight;
 if(canvas.getBoundingClientRect().width>0)active.draw(new Draw(canvas,canvasHeight),values);
 if(motionCanvas){motionCanvas.setAttribute('aria-label',active.liveMotion.caption+'。'+results.map(r=>r.label+'：'+r.value+' '+r.unit).join('、'));drawLiveMotion()}
}
function refreshMeasurements(){
 const spec=active.measurements,body=$('measurement-rows'),reveal=$('measurement-reveal');
 if(!spec||!body||!reveal)return;
 const rows=spec.rows(values),picked=spec.selected(values),signature=JSON.stringify([rows,picked]);
 if(body.dataset.signature!==signature){
  body.replaceChildren();
  rows.forEach(([label,q,t],i)=>{
   const tr=el('tr'),td=el('td'),b=el('button','measurement-point',label);
   b.type='button';b.setAttribute('aria-pressed',String(picked.includes(i)));
   b.addEventListener('click',()=>{spec.select(values,i);refresh()});td.append(b);tr.append(td,el('td','',q),el('td','',t));body.append(tr);
  });
  body.dataset.signature=signature;
 }
 reveal.disabled=!spec.canReveal(values);
 reveal.textContent=values.revealed?'計算結果を隠す':'計算結果を表示';
 reveal.setAttribute('aria-expanded',String(Boolean(values.revealed&&spec.canReveal(values))));
}
function refreshAnswerExercise(){
 const spec=active.answerExercise,input=$('answer-input'),check=$('answer-check'),reveal=$('answer-reveal'),feedback=$('answer-feedback'),solution=$('answer-solution');
 if(!spec||!input||!check||!reveal||!feedback||!solution)return;
 const ready=spec.ready(values),shown=ready&&Boolean(values.revealed);
 input.disabled=check.disabled=reveal.disabled=!ready;
 if(document.activeElement!==input||!ready)input.value=values.guess??'';
 feedback.textContent=ready?values.feedback??'':'';
 reveal.textContent=shown?'解答・計算過程を隠す':'解答・計算過程を表示';
 reveal.setAttribute('aria-expanded',String(shown));
 solution.hidden=!shown;
 const lines=shown?spec.solution(values):[],signature=JSON.stringify(lines);
 if(solution.dataset.signature!==signature){
  solution.replaceChildren(...lines.map((line,i)=>el('p',i===lines.length-1?'answer-final':'',line)));
  solution.dataset.signature=signature;
 }
}
function drawLiveMotion(){
 if(motionCanvas?.getBoundingClientRect().width>0)active.liveMotion.draw(new Draw(motionCanvas,active.liveMotion.height),values,motionState);
}
function stop(){playing=false;cancelAnimationFrame(frame);const b=$('play');if(b){b.textContent='再生';b.setAttribute('aria-pressed','false')}}
function toggle(){
 if(playing){stop();return}
 if(active.liveMotion){
  playing=true;last=performance.now();$('play').textContent='一時停止';$('play').setAttribute('aria-pressed','true');
  const tick=now=>{if(!playing)return;const dt=Math.min(.04,Math.max(0,(now-last)/1000));last=now;
   active.liveMotion.step(motionState,values,dt);drawLiveMotion();frame=requestAnimationFrame(tick)};
  frame=requestAnimationFrame(tick);return;
 }
 const animation=active.animation,key=animation.key,ctrl=active.controls.find(c=>c.id===key);
 if(controlMax(ctrl)<=controlMin(ctrl))return;
 if(animation.restartAtEnd&&values[key]>=controlMax(ctrl)){values[key]=controlMin(ctrl);refresh()}
 playing=true;last=performance.now();$('play').textContent='一時停止';$('play').setAttribute('aria-pressed','true');
 let shown=0,position=values[key];
 const tick=now=>{if(!playing)return;const dt=Math.min(.12,Math.max(0,(now-last)/1000));last=now;
 const max=controlMax(ctrl);position+=dt*(animation.rateFor?animation.rateFor(values):animation.rate);
 if(position>=max){if(animation.loop){position=controlMin(ctrl);values[key]=position}else{values[key]=max;stop();refresh();return}}
 else values[key]=animation.discrete?Math.floor(position+1e-9):position;
 if(now-shown>32){refresh();shown=now}frame=requestAnimationFrame(tick)};
 frame=requestAnimationFrame(tick);
}
function render(){
 stop();observer?.disconnect();observer=null;canvas=null;controlsEl=null;motionCanvas=null;motionState=null;active=null;current=lessons.find(l=>l.id===lessonId())||null;
 const view=$('lesson-view');view.replaceChildren();renderNav();
 $('main').classList.toggle('is-home',!current);$('lesson-picker').value=current?String(current.id):'home';
 if(!current){values=null;document.title='物理ラボ';$('home-link').setAttribute('aria-current','page');renderHome(view);window.scrollTo({top:0,behavior:'auto'});return;}
 $('home-link').removeAttribute('aria-current');saveRecent(current.id);document.title=`第${current.id}講 ${current.title} | 物理ラボ`;
 const header=el('section','lesson-head'),crumb=el('div','breadcrumb');crumb.append(el('span','',current.group),el('span','',`第${current.id}講`));header.append(crumb,el('h1','',current.title),el('p','',current.subtitle));view.append(header);
 const modes=[current,...(current.variants||[])],states=new Map(),shared=new Map(),buttons=[];
 if(modes.length>1){
  const switcher=el('div','simulation-switcher');switcher.setAttribute('role','group');switcher.setAttribute('aria-label','シミュレーションを切り替える');
  if(modes.length===3)switcher.classList.toggle('three-choices',true);
  for(const mode of modes){
   const b=el('button','simulation-choice',mode.simulationLabel||mode.title);b.type='button';
   b.addEventListener('click',()=>choose(mode));buttons.push([mode,b]);switcher.append(b);
  }
  view.append(switcher);
 }
 const host=el('div','simulation-host');view.append(host);
 function choose(mode){
  for(const [item,b] of buttons)b.setAttribute('aria-pressed',String(item===mode));
  if(active===mode&&canvas)return;
  if(active?.sharedParameterGroup){const { [active.animation.key]:ignored,...parameters }=values;shared.set(active.sharedParameterGroup,parameters)}
  if(mode.sharedParameterGroup){const parameters=shared.get(mode.sharedParameterGroup)||{};states.set(mode,{...initialValues(mode),...parameters})}
  renderLab(host,mode,states);
 }
 choose(current);
 const bottom=el('div','nav-bottom'),idx=lessons.indexOf(current);
 for(const [i,caption] of [[idx-1,'前の講'],[idx+1,'次の講']]){const l=lessons[i];if(l){const a=el('a');a.href='#'+l.id;a.append(el('small','',caption),el('span','',`第${l.id}講　${l.title}`));bottom.append(a)}}view.append(bottom);
 const home=el('a','return-home','‹　ホーム / 講一覧に戻る');home.href='#home';view.append(home);
 window.scrollTo({top:0,behavior:'auto'});
}
function renderLab(host,mode,states){
 stop();observer?.disconnect();observer=null;canvas=null;controlsEl=null;motionCanvas=null;motionState=null;
 host.replaceChildren();active=mode;
 values=states.get(active)||initialValues(active);active.normalize?.(values);states.set(active,values);
 const formula=el('div','formula-strip');for(const f of active.formula)formula.append(el('span','',f));host.append(formula);
 const card=el('section','lab-panel'),head=el('div','lab-header'),h=el('div');h.append(el('h2','',active===current?'シミュレーション':active.title),el('p','',active===current?'スライダーまたは数値入力で調整':active.subtitle));let reset=el('button','reset','初期値に戻す');reset.type='button';reset.addEventListener('click',()=>{stop();values=active.resetValues?active.resetValues(values):initialValues(active);states.set(active,values);if(active.liveMotion)motionState=active.liveMotion.create();refresh()});head.append(h,reset);card.append(head);
 const body=el('div','lab-body'),viz=el('div','viz');
 if(active.liveMotion){
  // Keep the sliders next to the particle view on small screens.
  const live=el('section','live-motion');
  live.append(el('h3','live-title',active.liveMotion.caption));
  motionCanvas=el('canvas');motionCanvas.style.aspectRatio='600 / '+active.liveMotion.height;motionCanvas.style.minHeight='0';motionCanvas.style.maxHeight='none';motionCanvas.setAttribute('role','img');live.append(motionCanvas);
  motionState=active.liveMotion.create();
  const c=el('div','live-controls'),row=el('div','play-row'),play=el('button','','再生');
  play.id='play';play.type='button';play.setAttribute('aria-pressed','false');play.addEventListener('click',toggle);
  row.append(play);c.append(row);
  for(const param of active.controls.filter(x=>active.liveMotion.controls.includes(x.id)))c.append(control(param));
  live.append(c);viz.append(live);
 }
 canvas=el('canvas');if(active.canvasHeight||active.vectorScales||active.scalePolicy){canvas.style.aspectRatio='600 / '+(active.canvasHeight||400);canvas.style.minHeight='0';canvas.style.maxHeight='none';}canvas.setAttribute('role','img');viz.append(canvas);
 const legend=el('div','legend');for(const item of active.legend){let t=el('span'),dot=el('span','dot');dot.style.background=item.color;t.append(dot,document.createTextNode(item.name));legend.append(t)}if(active.legend.length)viz.append(legend);
 if(active.vectorScales){const rulers=el('div','vector-rulers');rulers.id='vector-rulers';viz.append(rulers);}
 if(active.scalePolicy==='toggle'){
  const label=el('label','scale-option'),checkbox=el('input');checkbox.type='checkbox';checkbox.id='recommended-scale';
  checkbox.addEventListener('change',()=>{stop();values.recommendedScale=checkbox.checked;refresh();});
  label.append(checkbox,document.createTextNode('推奨スケール'));viz.append(label);
  viz.append(el('p','scale-note','オフ：全条件共通の固定縮尺／オン：現在の条件に合わせて調整'));
 }
 let gridSection=null;
 if(active.gridOverflow){gridSection=el('div','grid-scale-controls');gridSection.id='grid-scale-controls';gridSection.append(control(active.controls.find(c=>c.id==='gridN')));viz.append(gridSection);const warning=el('p','scale-note grid-warning','矢印が方眼の範囲を超えています。1マスの値を大きくするか、推奨スケールに設定してください。');warning.id='grid-warning';warning.hidden=true;viz.append(warning);}
 if(active.actionButtons?.length){
  const createActionButton=action=>{
   const b=el('button','',action.label(values));b.id='action-'+action.id;b.type='button';
   b.addEventListener('click',()=>{
    if(action.disabledWhen?.(values)||action.hiddenWhen?.(values))return;
    if(action.problemPreset||action.id==='recommend-grid')document.activeElement?.blur?.();
    if(action.pauseAnimation)stop();action.run(values);refresh();
   });
   return b;
  };
  const problems=active.actionButtons.filter(a=>a.problemPreset),other=active.actionButtons.filter(a=>!a.problemPreset&&a.id!=='recommend-grid');
  const recommendation=active.actionButtons.find(a=>a.id==='recommend-grid');if(recommendation){const row=el('div','play-row');row.append(createActionButton(recommendation));gridSection?.append(row);}
  if(problems.length){
   const section=el('section','problem-presets'),heading=el('h3','problem-presets-title','問題の条件を設定');
   const row=el('div','problem-presets-grid');
   for(const action of problems)row.append(createActionButton(action));
   section.append(heading,row,el('p','problem-presets-note',problems.some(a=>a.label(values).includes('確認'))?'指定のない量は代表値です。「確認」は解答後の確認用です。':'指定のない量は代表値です。'));viz.append(section);
  }
  if(other.length){
   const row=el('div','play-row');for(const action of other)row.append(createActionButton(action));viz.append(row);
  }
 }
 body.append(viz);
 controlsEl=el('div','controls');controlsEl.append(el('h3','','パラメータ'));
 if(active.animation){const row=el('div','play-row'),play=el('button','','再生'),rewind=el('button','',active.animation.rewindLabel||'最初から');play.id='play';play.setAttribute('aria-pressed','false');play.addEventListener('click',toggle);rewind.addEventListener('click',()=>{stop();values[active.animation.key]=controlMin(active.controls.find(c=>c.id===active.animation.key));refresh()});row.append(play,rewind);
  if(active.animation.nearCanvas){const timing=el('div','animation-timing');timing.append(row,control(active.controls.find(c=>c.id===active.animation.key)));viz.append(timing)}
  else controlsEl.append(row)
 }
 for(const c of active.controls)if(c.id!=='gridN'&&!(active.animation?.nearCanvas&&active.animation.key===c.id)&&!active.liveMotion?.controls.includes(c.id))controlsEl.append(control(c));
 if(!active.liveMotion||active.controls.some(c=>!active.liveMotion.controls.includes(c.id)))body.append(controlsEl);
 else body.classList.toggle('motion-only',true);
 card.append(body);
 if(active.measurements){
  const section=el('section','simulation-comparison measurement-section'),title=el('h3','','測定結果');
  section.append(title,el('p','measurement-hint','測定点を2つ選ぶと、熱量と温度の差を確認できます。'));
  const table=el('table','comparison-table measurement-table'),thead=el('thead'),tr=el('tr');
  for(const label of ['測定点','熱量 Q [J]','温度 [℃]']){const th=el('th','',label);th.setAttribute('scope','col');tr.append(th)}
  thead.append(tr);const rows=el('tbody');rows.id='measurement-rows';table.append(thead,rows);section.append(table);
  const reveal=el('button','reset measurement-reveal','計算結果を表示');reveal.id='measurement-reveal';reveal.type='button';reveal.addEventListener('click',()=>{if(active.measurements.canReveal(values)){values.revealed=!values.revealed;refresh()}});section.append(reveal);card.append(section);
 }
 let read=el('div',active.metricSections?'grouped-readouts':'readouts');read.id='readouts';card.append(read);
 if(active.answerExercise){
  const spec=active.answerExercise,section=el('section','simulation-comparison answer-section');
  section.append(el('h3','','答え合わせ'));
  const label=el('label','answer-label',spec.label);label.htmlFor='answer-input';
  const row=el('div','answer-row'),input=el('input','answer-input'),check=el('button','reset','答え合わせ');
  input.id='answer-input';input.type='number';input.inputMode='decimal';input.step='any';input.min=0;input.placeholder='数値を入力';
  input.addEventListener('input',()=>{values.guess=input.value;values.feedback='';$('answer-feedback').textContent=''});
  check.id='answer-check';check.type='button';check.addEventListener('click',()=>{if(spec.ready(values)){values.feedback=spec.check(values);refresh()}});
  row.append(input,check);section.append(label,row);
  const feedback=el('p','answer-feedback');feedback.id='answer-feedback';feedback.setAttribute('aria-live','polite');section.append(feedback);
  const reveal=el('button','reset measurement-reveal','解答・計算過程を表示');reveal.id='answer-reveal';reveal.type='button';reveal.setAttribute('aria-controls','answer-solution');
  reveal.addEventListener('click',()=>{if(spec.ready(values)){values.revealed=!values.revealed;refresh()}});
  const solution=el('div','answer-solution');solution.id='answer-solution';solution.hidden=true;
  section.append(reveal,solution);card.append(section);
 }
 if(active.comparison){
  const comparison=el('section','simulation-comparison'),table=el('table','comparison-table'),caption=el('caption','',active.comparison.caption||'目標到達時の比較'),head=el('thead'),tr=el('tr');
  for(const label of [active.comparison.firstColumn||'項目',...active.comparison.columns]){const th=el('th','',label);th.setAttribute('scope','col');tr.append(th)}
  head.append(tr);const body=el('tbody');body.id='comparison-rows';table.append(caption,head,body);comparison.append(table);card.append(comparison);
 }
 host.append(card);
 let study=el('section','study');study.append(el('h2','','確認してみよう'));const ol=el('ol');for(const a of active.study)ol.append(el('li','',a));study.append(ol);host.append(study);
 observer=new ResizeObserver(()=>refresh());observer.observe(canvas);if(motionCanvas)observer.observe(motionCanvas);refresh();
 if(active.liveMotion&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)toggle();
}
installPullRefresh();picker();$('search').addEventListener('input',renderNav);addEventListener('hashchange',render);render();

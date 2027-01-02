import test from 'node:test';
import assert from 'node:assert/strict';

// Lightweight DOM smoke test: exercises the real app's event handlers without a browser.
class Element {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.attributes={};this.handlers={};this.dataset={};this.style={};this.value='';this.textContent='';this.className='';this.classList={toggle:(name,force)=>{const s=new Set(this.className.split(' ').filter(Boolean));if(force)s.add(name);else s.delete(name);this.className=[...s].join(' ')}}}
 append(...nodes){for(const node of nodes)node.parent=this;this.children.push(...nodes)}
 closest(query){return query.startsWith('.')&&this.className.split(' ').includes(query.slice(1))?this:this.parent?.closest(query)||null}
 prepend(...nodes){this.children.unshift(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 setAttribute(k,v){this.attributes[k]=String(v)}
 removeAttribute(k){delete this.attributes[k]}
 querySelectorAll(q){return findAll(this,n=>q.startsWith('.')&&n.className.split(' ').includes(q.slice(1)))}
 addEventListener(k,fn){this.handlers[k]=fn}
 emit(k){this.handlers[k]?.()}
 focus(){}
 getBoundingClientRect(){return {width:0,height:0}}
}
const findAll=(root,predicate)=>[...(predicate(root)?[root]:[]),...root.children.flatMap(c=>findAll(c,predicate))];
const cls=(root,name)=>findAll(root,n=>n.className.split(' ').includes(name));
test('ホームの実イベント：検索・分野絞り込み・講への遷移と復帰',async()=>{
 const root=new Element(),nodes={};
 for(const id of ['main','lesson-nav','search','lesson-picker','lesson-view','home-link']){
  nodes[id]=new Element();nodes[id].id=id;root.append(nodes[id]);
 }
 globalThis.document={createElement:tag=>new Element(tag),createTextNode:t=>Object.assign(new Element('#text'),{textContent:String(t)}),getElementById:id=>findAll(root,e=>e.id===id)[0]||null,title:''};
 globalThis.window={scrollTo:()=>{}};
 globalThis.location={hash:''};
 let nextFrame=0,frames=new Map();
 globalThis.requestAnimationFrame=fn=>{const id=++nextFrame;frames.set(id,fn);return id};
 globalThis.cancelAnimationFrame=id=>frames.delete(id);
 const tick=now=>{const pending=[...frames.values()];frames.clear();for(const fn of pending)fn(now)};

 globalThis.ResizeObserver=class{observe(){}disconnect(){}};
 const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
 const events={};globalThis.addEventListener=(k,fn)=>events[k]=fn;
 await import('../src/app.js');
 const view=nodes['lesson-view'];
 assert.equal(cls(view,'home-lesson-card').length,27);
 assert.equal(nodes['home-link'].attributes['aria-current'],'page');
 const wave=cls(view,'home-filter').find(b=>b.textContent==='波');wave.emit('click');
 assert.equal(cls(view,'home-lesson-card').length,7);
 const search=document.getElementById('home-search');search.value='自由端反射';search.emit('input');
 assert.deepEqual(cls(view,'home-lesson-card').map(a=>a.href),['#39']);
 search.value='浮力';search.emit('input');assert.equal(cls(view,'home-lesson-card').length,0);
 cls(view,'reset')[0].emit('click');assert.equal(cls(view,'home-lesson-card').length,27);
 // Lesson 13: four approved simulations, numeric entry, reveal, presets, and state retention.
 {
  location.hash='#13';events.hashchange();
  const tabs=cls(view,'simulation-choice'),find=id=>document.getElementById(id);
  const change=(id,v)=>{const field=find('control-'+id);field.value=String(v);field.emit('input')};
  const exact=(id,v)=>{const field=find('out-'+id);field.value=String(v);field.emit('input');field.emit('change')};
  const metrics=()=>Object.fromEntries(cls(view,'metric').map(n=>[n.children[0].textContent,n.children[1].textContent]));
  assert.deepEqual(tabs.map(b=>b.textContent),['① 力の三要素','② 物体にはたらく力','③ 力の合成','④ 力の分解']);
  exact('F',12.34);nearNumber(metrics()['力の大きさ'],12.34);
  exact('angle',135);nearNumber(metrics()['力の向き'],135);
  change('px',2);change('py',-1);assert.equal(metrics()['作用点（中心基準）'],'(2, -1)');
  change('F',0);assert.equal(metrics()['力の向き'],'向きなし');
  tabs[1].emit('click');
  assert.equal(find('control-focus').closest('.control').hidden,true);
  assert.equal(metrics()['受ける力の数'],'未表示');
  find('action-reveal-forces').emit('click');nearNumber(metrics()['受ける力の数'],2);
  assert.equal(find('action-reveal-forces').textContent,'力を隠す');
  change('scene','stack');assert.equal(find('control-focus').closest('.control').hidden,false);
  assert.equal(metrics()['受ける力の数'],'未表示');
  find('action-reveal-forces').emit('click');nearNumber(metrics()['受ける力の数'],3);
  change('focus','C');assert.equal(metrics()['受ける力の数'],'未表示');
  find('action-reveal-forces').emit('click');nearNumber(metrics()['受ける力の数'],2);
  change('scene','wall');assert.equal(find('control-focus').disabled,true);
  find('action-reveal-forces').emit('click');nearNumber(metrics()['受ける力の数'],3);
  assert.equal(metrics()['机からの垂直抗力'],undefined);
  tabs[2].emit('click');nearNumber(metrics()['合力の大きさ'],5);
  nearNumber(metrics()['合力の角度'],36.87);
  find('action-same').emit('click');nearNumber(metrics()['合力の大きさ'],7);
  find('action-opposite').emit('click');nearNumber(metrics()['合力の大きさ'],1);
  exact('f2',4);nearNumber(metrics()['合力の大きさ'],0);assert.equal(metrics()['合力の角度'],'向きなし');
  find('action-perpendicular').emit('click');nearNumber(metrics()['合力の角度'],45);
  tabs[3].emit('click');nearNumber(metrics()['水平成分 Fₓ'],6);nearNumber(metrics()['鉛直成分 Fᵧ'],8);
  assert.equal(find('control-fx').closest('.control').hidden,true);
  change('mode','components');assert.equal(find('control-F').closest('.control').hidden,true);
  assert.equal(find('out-F').disabled,true);assert.equal(find('out-fx').disabled,false);
  exact('fx',-3);exact('fy',-4);nearNumber(metrics()['力の大きさ F'],5);nearNumber(metrics()['角度'],233.13);
  exact('fx',2.7);nearNumber(find('out-fx').value,3);nearNumber(metrics()['力の大きさ F'],5);
  change('mode','polar');nearNumber(find('out-F').value,10);nearNumber(find('out-angle').value,53.13);
  change('mode','components');nearNumber(find('out-fx').value,3);nearNumber(find('out-fy').value,-4);
  tabs[0].emit('click');nearNumber(find('out-F').value,0);nearNumber(find('out-angle').value,135);
  cls(view,'reset')[0].emit('click');nearNumber(find('out-F').value,10);
 }
 // Lesson 15: five simulations, exact entries, comparison filters and separate mode state.
 {
  location.hash='#15';events.hashchange();
  const tabs=cls(view,'simulation-choice'),find=id=>document.getElementById(id);
  const change=(id,v)=>{const field=find('control-'+id);field.value=String(v);field.emit('input')};
  const exact=(id,v)=>{const field=find('out-'+id);field.value=String(v);field.emit('input');field.emit('change')};
  const metrics=()=>Object.fromEntries(cls(view,'metric').map(n=>[n.children[0].textContent,n.children[1].textContent]));
  assert.deepEqual(tabs.map(b=>b.textContent),['① 大きさと向き','② つり合いとの違い','③ 重力の作用・反作用','④ 積み重ねた物体','⑤ 複数の物体']);
  exact('F',6.5);nearNumber(metrics()['F₁：BがAから受ける力（右向き）'],6.5);
  change('mode','pull');nearNumber(metrics()['F₁：BがAから受ける力（左向き）'],6.5);
  change('mode','wall');nearNumber(metrics()['F₁：壁が手から受ける力（右向き）'],6.5);
  tabs[1].emit('click');assert.equal(metrics()['比較した2力の関係'],'作用・反作用');
  change('b','2');assert.equal(find('control-view').value,'selected');assert.equal(metrics()['比較した2力の関係'],'力のつり合い');
  change('a','4');assert.equal(metrics()['比較した2力の関係'],'作用・反作用');
  change('b','4');assert.equal(metrics()['比較した2力の関係'],'異なる2つの力を選択');
  tabs[2].emit('click');exact('W',7.5);nearNumber(metrics()['F₂：地球が物体Aを引く力（下向き）'],7.5);
  nearNumber(metrics()['F₄：物体Aが地球を引く力（上向き）'],7.5);
  tabs[3].emit('click');change('focus','A');assert.equal(find('control-view').value,'focus');
  nearNumber(metrics()['F₂：AがBから受ける力（下向き）'],4);
  change('WA',20);nearNumber(metrics()['F₂：AがBから受ける力（下向き）'],4);
  nearNumber(metrics()['F₃：Aが床から受ける力（上向き）'],24);
  nearNumber(metrics()['Aの合力'],0);
  change('focus','floor');nearNumber(metrics()['床がAから受ける力（下向き）'],24);
  tabs[4].emit('click');assert.equal(find('control-Ltriple').disabled,true);assert.equal(find('control-Ltriple').closest('.control').hidden,true);
  nearNumber(metrics()['着目する物体の合力（右向き正）'],0);
  exact('Lrope',8.5);nearNumber(metrics()['着目する物体の合力（右向き正）'],3.5);
  change('focusRope','B');assert.equal(metrics()['水平方向のつり合い'],'判定不可');
  change('scene','triple');assert.equal(find('control-Lrope').disabled,true);assert.equal(find('out-Ltriple').disabled,false);
  nearNumber(metrics()['着目する物体の合力（右向き正）'],4);
  exact('Rtriple',12.5);nearNumber(metrics()['着目する物体の合力（右向き正）'],-2.5);
  change('scene','rope');nearNumber(find('out-Lrope').value,8.5);assert.equal(find('control-focusRope').value,'B');
  change('scene','triple');nearNumber(find('out-Rtriple').value,12.5);
  tabs[0].emit('click');nearNumber(find('out-F').value,6.5);assert.equal(find('control-mode').value,'wall');
  cls(view,'reset')[0].emit('click');nearNumber(find('out-F').value,6);
 }
 // Lesson 16: four variants, exact entry, mode-specific controls, table and state retention.
 {
  location.hash='#16';events.hashchange();
  const tabs=cls(view,'simulation-choice'),find=id=>document.getElementById(id);
  const change=(id,v)=>{const field=find('control-'+id);field.value=String(v);field.emit('input')};
  const exact=(id,v)=>{const field=find('out-'+id);field.value=String(v);field.emit('input');field.emit('change')};
  const metrics=()=>Object.fromEntries(cls(view,'metric').map(n=>[n.children[0].textContent,n.children[1].textContent]));
  const rows=()=>find('comparison-rows').children.map(r=>r.children.map(c=>c.textContent));
  assert.deepEqual(tabs.map(b=>b.textContent),['① 質量と重力','② 伸び・縮みと弾性力','③ ばね定数の比較','④ 重力と弾性力のつり合い']);
  assert.equal(rows().length,3);nearNumber(rows()[0][2],58.8);nearNumber(rows()[1][2],9.6);
  exact('m',.15);nearNumber(rows()[0][2],1.47);assert.equal(find('control-g').closest('.control').hidden,true);
  change('mode','custom');assert.equal(find('out-g').disabled,false);exact('g',0);assert.equal(rows().length,1);nearNumber(rows()[0][2],0);
  tabs[1].emit('click');nearNumber(metrics()['弾性力の大きさ'],2);assert.equal(metrics()['弾性力の向き'],'左向き');
  exact('L',6.5);nearNumber(metrics()['弾性力の大きさ'],1.75);assert.equal(metrics()['弾性力の向き'],'右向き');
  exact('L',10);assert.equal(metrics()['弾性力の向き'],'向きなし');
  tabs[2].emit('click');nearNumber(rows()[2][1],4);nearNumber(rows()[2][2],6);
  change('mode','force');assert.equal(find('control-x').closest('.control').hidden,true);assert.equal(find('out-F').disabled,false);
  nearNumber(rows()[1][1],15);nearNumber(rows()[1][2],10);
  exact('F',16);nearNumber(rows()[1][1],20);assert.equal(metrics()['硬いばね'],'ばねB');
  change('mode','stretch');nearNumber(find('out-x').value,5);change('mode','force');nearNumber(find('out-F').value,16);
  tabs[3].emit('click');nearNumber(metrics()['重力（下向き）'],14.7);nearNumber(metrics()['ばね全体の長さ'],35);
  const canvas=cls(view,'viz')[0].children.find(n=>n.tagName==='canvas'),height=canvas.style.aspectRatio;
  exact('extra',1.5);nearNumber(metrics()['ばねの伸び'],30);nearNumber(metrics()['おもり追加による伸びの変化'],15);
  exact('m',3);exact('extra',2);exact('k',40);exact('g',10);assert.notEqual(canvas.style.aspectRatio,height);
  nearNumber(metrics()['合力'],0);nearNumber(metrics()['ばねの伸び'],125);
  exact('g',0);nearNumber(metrics()['重力（向きなし）'],0);
  tabs[0].emit('click');nearNumber(find('out-m').value,.15);assert.equal(find('control-mode').value,'custom');
  cls(view,'reset')[0].emit('click');nearNumber(find('out-m').value,6);assert.equal(rows().length,3);
 }
 // Lesson 17: four friction modes, exact entry, presets and time reset.
 {
  location.hash='#17';events.hashchange();
  const tabs=cls(view,'simulation-choice'),find=id=>document.getElementById(id);
  const change=(id,v)=>{const field=find('control-'+id);field.value=String(v);field.emit('input')};
  const exact=(id,v)=>{const field=find('out-'+id);field.value=String(v);field.emit('input');field.emit('change')};
  const metrics=()=>Object.fromEntries(cls(view,'metric').map(n=>[n.children[0].textContent,n.children[1].textContent]));
  assert.deepEqual(tabs.map(b=>b.textContent),['① 静止摩擦力','② 動摩擦力','③ 摩擦力のグラフ','④ 摩擦力と運動']);
  exact('F',9.8);nearNumber(metrics()['最大静止摩擦力'],9.8);assert.equal(metrics()['現在の静止摩擦力'],'9.8（左向き）');
  exact('F',10);assert.equal(metrics()['現在の静止摩擦力'],'静止不可');
  tabs[1].emit('click');assert.equal(metrics()['動摩擦力'],'5.88（左向き）');
  change('speed',5);assert.equal(metrics()['動摩擦力'],'5.88（左向き）');
  change('dir','-1');assert.equal(metrics()['動摩擦力'],'5.88（右向き）');
  tabs[2].emit('click');nearNumber(metrics()['現在の摩擦力'],6);
  exact('muS',.2);nearNumber(find('control-muK').max,.2);nearNumber(find('out-muK').value,.2);
  change('mode','slide');nearNumber(metrics()['現在の摩擦力'],3.92);
  tabs[3].emit('click');find('action-friction-rest').emit('click');nearNumber(metrics()['速度（右向き正）'],0);
  find('action-friction-start').emit('click');exact('t',2);nearNumber(metrics()['速度（右向き正）'],6.12);
  find('play').emit('click');let tm=performance.now();tick(tm+=100);assert.ok(Number(find('out-t').value)>2);
  exact('m',2.5);assert.equal(frames.size,0);nearNumber(find('out-t').value,0);assert.equal(find('play').textContent,'再生');
  find('action-friction-uniform').emit('click');exact('t',2);nearNumber(metrics()['速度（右向き正）'],2);nearNumber(metrics()['変位（右向き正）'],4);
  find('play').emit('click');tm=performance.now();tick(tm+=100);
  find('action-friction-stop').emit('click');assert.equal(frames.size,0);nearNumber(find('out-t').value,0);
  exact('t',5);nearNumber(metrics()['速度（右向き正）'],0);
  exact('muK',.01);nearNumber(find('out-t').value,0);nearNumber(find('control-t').max,30);assert.equal(find('limit-t').textContent,'30 s');
  tabs[0].emit('click');nearNumber(find('out-F').value,10);
  tabs[3].emit('click');nearNumber(find('out-muK').value,.01);
 }
 location.hash='#14';events.hashchange();
 assert.equal(cls(view,'home-lesson-card').length,0);
 assert.equal(nodes['lesson-picker'].value,'14');
 assert.equal(document.title,'第14講 力のつり合い | 物理ラボ');
 assert.equal(cls(view,'return-home')[0].href,'#home');
 // Lesson 14: all four approved variants, with separate saved parameter states.
 {
  const tabs=cls(view,'simulation-choice'),find=id=>document.getElementById(id);
  const change=(id,v)=>{const field=find('control-'+id);field.value=String(v);field.emit('input')};
  const metrics=()=>Object.fromEntries(cls(view,'metric').map(n=>[n.children[0].textContent,n.children[1].textContent]));
  assert.equal(tabs.length,4);
  assert.equal(metrics()['状態'],'つり合っている');
  change('h1',.25);assert.equal(metrics()['回転の向き'],'時計回り');assert.equal(metrics()['合力（右向き正）'],'0');
  tabs[1].emit('click');assert.equal(metrics()['状態'],'等速度直線運動');
  change('t',2);nearNumber(metrics()['変位（右向き正）'],4);
  change('v0',0);nearNumber(find('control-t').value,0);assert.equal(metrics()['状態'],'静止を続ける');
  find('play').emit('click');let tm=performance.now();for(let i=0;i<6;i++)tick(tm+=100);
  assert.ok(Number(find('control-t').value)>0);
  change('f1',9);assert.equal(frames.size,0);nearNumber(find('control-t').value,0);
  change('t',2);nearNumber(metrics()['変位（右向き正）'],4);
  tabs[2].emit('click');nearNumber(metrics()['床からの垂直抗力'],16);
  change('focus','B');nearNumber(metrics()['AがBを押す力（上向き）'],4);
  assert.equal(metrics()['床からの垂直抗力'],undefined);
  change('focus','both');nearNumber(metrics()['注目する物体の重力'],16);
  tabs[3].emit('click');assert.equal(tabs[3].textContent,'④ 力の合成とつり合い');
  assert.equal(find('control-a1'),null);assert.equal(find('control-a2'),null);assert.equal(find('control-a3'),null);
  assert.equal(find('control-mode').value,'manual');
  assert.equal(find('control-f3').disabled,false);assert.equal(find('out-f4').disabled,false);
  nearNumber(metrics()['F₁＋F₂の大きさ'],5);nearNumber(metrics()['F₃＋F₄の大きさ'],5);
  nearNumber(metrics()['全体の合力'],0);assert.equal(metrics()['全体の合力の角度'],'向きなし');
  change('f3',0);nearNumber(metrics()['全体の合力'],3);nearNumber(metrics()['全体の合力の角度'],0);
  change('f4',0);nearNumber(metrics()['全体の合力'],5);nearNumber(metrics()['全体の合力の角度'],53.13);
  change('mode','auto');nearNumber(metrics()['全体の合力'],0);assert.equal(metrics()['全体の合力の角度'],'向きなし');
  assert.equal(find('control-f3').disabled,true);assert.equal(find('out-f4').disabled,true);
  change('f1',20);change('f2',7.5);nearNumber(find('control-f3').value,20);nearNumber(find('control-f4').value,7.5);
  nearNumber(metrics()['全体の合力'],0);
  change('mode','manual');assert.equal(find('control-f3').disabled,false);
  nearNumber(find('control-f3').value,20);nearNumber(find('control-f4').value,7.5);
  change('f4',8);nearNumber(metrics()['鉛直成分（上向き正）'],-.5);nearNumber(metrics()['全体の合力'],.5);nearNumber(metrics()['全体の合力の角度'],270);
  cls(view,'reset')[0].emit('click');assert.equal(find('control-mode').value,'manual');nearNumber(metrics()['全体の合力'],0);
  tabs[0].emit('click');assert.equal(metrics()['回転の向き'],'時計回り');
  cls(view,'reset')[0].emit('click');assert.equal(metrics()['状態'],'つり合っている');
 }

 location.hash='#home';events.hashchange();
 assert.equal(cls(view,'home-lesson-card').length,27);
 assert.equal(cls(view,'recent-card')[0].href,'#14');
 assert.equal(nodes['lesson-picker'].value,'home');
 location.hash='#lesson-39';events.hashchange();
 assert.equal(nodes['lesson-picker'].value,'39');
 assert.equal(cls(view,'lab-panel').length,1);
 // Lesson 18: five simulations in teaching order; existing two are unchanged.
 location.hash='#18';events.hashchange();
 const tabs=cls(view,'simulation-choice');
 assert.deepEqual(tabs.map(b=>b.textContent),['① 圧力と密度','② 水圧の導出','③ 水圧と浮力','④ 浮く・沈む','⑤ おもりを載せた浮体']);assert.equal(tabs[0].attributes['aria-pressed'],'true');
 const find=id=>document.getElementById(id);
 const change=(id,val)=>{const input=find('control-'+id);input.value=String(val);input.emit('input')};
 const metrics=()=>Object.fromEntries(cls(view,'metric').map(n=>[n.children[0].textContent,n.children[1].textContent]));
 const exact18=(id,v)=>{const field=find('out-'+id);field.value=String(v);field.emit('input');field.emit('change')};
 assert.equal(metrics()['圧力 P'],'2,000');
 find('action-half-area').emit('click');assert.equal(metrics()['圧力 P'],'4,000');
 exact18('S',.001);assert.equal(find('action-half-area').disabled,true);
 change('mode','orientation');assert.equal(find('control-F').closest('.control').hidden,true);assert.equal(find('action-half-area').hidden,true);
 assert.equal(metrics()['圧力 P'],'2,940');change('face','ac');assert.equal(metrics()['圧力 P'],'1,960');
 change('face','bc');assert.equal(metrics()['圧力 P'],'980');
 change('mode','density');assert.equal(metrics()['密度 ρ'],'1,000');
 exact18('V',.0005);assert.equal(metrics()['密度 ρ'],'4,000');
 cls(view,'reset')[0].emit('click');assert.equal(find('control-mode').value,'density');assert.equal(metrics()['密度 ρ'],'1,000');
 change('mode','orientation');assert.equal(find('control-face').value,'bc');
 tabs[1].emit('click');assert.equal(metrics()['液体による圧力'],'19,600');assert.equal(metrics()['大気圧を含む圧力'],'119,600');
 exact18('S',.08);assert.equal(metrics()['液体による圧力'],'19,600');
 exact18('h',0);assert.equal(metrics()['液体による圧力'],'0');assert.equal(metrics()['大気圧を含む圧力'],'100,000');
 tabs[4].emit('click');assert.equal(metrics()['水面上の高さ'],'0.08');assert.equal(metrics()['水中の高さ'],'0.12');
 assert.equal(find('action-load-limit'),null);assert.equal(metrics()['載せられる合計おもりの最大質量'],'1.2');
 exact18('load',1.2);assert.equal(metrics()['状態'],'完全水没の限界');assert.equal(metrics()['水面上の高さ'],'0');assert.equal(metrics()['今から追加できるおもり'],'0');
 exact18('load',1.3);assert.equal(metrics()['状態'],'沈む');
 change('rhoObject',1500);assert.equal(metrics()['載せられる合計おもりの最大質量'],'物体単独で沈む');assert.equal(find('action-load-limit'),null);
 tabs[0].emit('click');assert.equal(find('control-mode').value,'orientation');assert.equal(find('control-face').value,'bc');
 tabs[1].emit('click');assert.equal(metrics()['液体による圧力'],'0');
 tabs[4].emit('click');assert.equal(metrics()['状態'],'沈む');
 tabs[2].emit('click');
 change('h',2);
 assert.equal(find('control-rhoObject'),null);
 tabs[3].emit('click');
 assert.equal(tabs[3].attributes['aria-pressed'],'true');
 assert.equal(nodes['lesson-picker'].value,'18');
 assert.equal(metrics()['最終的に水面から出る高さ'],'0.32');
 change('rhoObject',1000);assert.equal(metrics()['状態'],'中性浮力');assert.equal(metrics()['最終的に水面から出る高さ'],'0');
 change('rhoObject',1500);assert.equal(metrics()['状態'],'沈む');
 change('rhoObject',500);assert.equal(metrics()['最終的に水面から出る高さ'],'0.4');
 change('h',3);assert.equal(metrics()['最終的に水面から出る高さ'],'0.4');
 change('area',.2);assert.equal(metrics()['最終的に水面から出る高さ'],'0.4');
 tabs[2].emit('click');assert.equal(Number(find('control-h').value),2);assert.equal(find('control-rhoObject'),null);
 tabs[3].emit('click');assert.equal(Number(find('control-rhoObject').value),500);
 cls(view,'reset')[0].emit('click');assert.equal(Number(find('control-rhoObject').value),600);assert.equal(metrics()['最終的に水面から出る高さ'],'0.32');

 // Animation starts at the initial depth and can be played, paused, scrubbed and rewound.
 assert.equal(Number(find('control-t').value),0);
 assert.equal(metrics()['現在の水面上の高さ'],'0');
 assert.equal(metrics()['現在の浮力'],'784');
 const end=Number(find('control-t').max);
 assert.ok(end>0&&end<10);
 find('play').emit('click');assert.equal(find('play').textContent,'一時停止');
 let time=performance.now();
 for(let i=0;i<12;i++)tick(time+=100);
 assert.ok(Number(find('control-t').value)>0);
 assert.ok(Number(metrics()['現在の速度（上向き正）'])>0);
 find('play').emit('click');assert.equal(frames.size,0);
 const paused=Number(find('control-t').value);tick(time+=100);
 assert.equal(Number(find('control-t').value),paused);
 change('t',end);assert.equal(metrics()['現在の水面上の高さ'],'0.32');
 assert.equal(metrics()['現在の速度（上向き正）'],'0');
 find('play').emit('click');assert.equal(Number(find('control-t').value),0);
 time=performance.now();
 for(let i=0;i<60;i++)tick(time+=100);
 assert.equal(frames.size,0);assert.equal(find('play').textContent,'再生');
 assert.equal(metrics()['現在の水面上の高さ'],'0.32');
 const rewind=cls(view,'play-row')[0].children[1];
 rewind.emit('click');assert.equal(Number(find('control-t').value),0);
 change('t',end);change('rhoObject',1000);assert.equal(Number(find('control-t').value),0);
 assert.equal(Number(find('control-t').max),.01);
 find('play').emit('click');tabs[2].emit('click');assert.equal(frames.size,0);
 tabs[3].emit('click');assert.equal(metrics()['状態'],'中性浮力');

 // Lesson 19: six independent simulations, exact inputs, animation and live readouts.
 {
  location.hash='#19';events.hashchange();
  const modes=cls(view,'simulation-choice');
  assert.deepEqual(modes.map(b=>b.textContent),['① 合力と運動','② 運動方程式の導出','③ 水平面上の運動','④ 自由落下','⑤ 直角に交わる力','⑥ 鉛直方向の運動']);
  const cells=()=>find('comparison-rows').children.map(tr=>tr.children.map(td=>td.textContent));
  const row=label=>cells().find(r=>r[0]===label);
  for(const [idx,param,value] of [[0,'vB',-3.23],[3,'H',14.7],[4,'Fx',-5.3],[5,'F',19.6]]){
   modes[idx].emit('click');
   find('play').emit('click');time=performance.now();for(let i=0;i<5;i++)tick(time+=100);
   assert.ok(Number(find('control-t').value)>0);
   exact18(param,value);nearNumber(find('out-'+param).value,value);
   nearNumber(find('out-t').value,0);assert.equal(frames.size,0);assert.equal(find('play').textContent,'再生');
   exact18('t',.75);nearNumber(find('control-t').value,.75);
  }
  modes[0].emit('click');nearNumber(find('out-vB').value,-3.23);exact18('t',2);
  assert.deepEqual(row('変位 [m]'),['変位 [m]','0','-6.46','-10']);
  modes[1].emit('click');nearNumber(metrics()['加速度 a = F/m'],3);
  find('action-newton-unit').emit('click');nearNumber(find('out-m').value,1);nearNumber(find('out-F').value,1);nearNumber(metrics()['加速度 a = F/m'],1);
  change('mode','mass');exact18('m',2);nearNumber(metrics()['加速度 a = F/m'],.5);
  modes[2].emit('click');assert.equal(find('control-surface').value,'smooth');
  modes[3].emit('click');nearNumber(find('out-H').value,14.7);exact18('g',0);nearNumber(find('control-t').max,5);nearNumber(find('control-t').value,0);assert.deepEqual(row('到達時間 [s]'),['到達時間 [s]','到達しない','到達しない']);
  exact18('g',9.8);const hit=Number(find('control-t').max);nearNumber(hit,Math.sqrt(3));
  exact18('t',hit);assert.equal(metrics()['状態'],'地面到達直前');assert.deepEqual(row('地面からの高さ [m]'),['地面からの高さ [m]','0','0']);
  find('play').emit('click');nearNumber(find('out-t').value,0);modes[4].emit('click');assert.equal(frames.size,0);
  exact18('Fx',-6);exact18('Fy',-8);nearNumber(metrics()['合力の大きさ'],10);nearNumber(metrics()['合力の角度（東 0°・反時計回り）'],233.13);
  exact18('Fx',0);exact18('Fy',0);assert.equal(metrics()['合力の角度（東 0°・反時計回り）'],'向きなし');
  modes[5].emit('click');nearNumber(metrics()['加速度（上向き正）'],0);exact18('v0',2);exact18('t',3);nearNumber(metrics()['変位（上向き正）'],6);
  cls(view,'reset')[0].emit('click');nearNumber(find('out-F').value,24.6);nearNumber(find('out-t').value,0);
 }

 // Both lecture surfaces toggle the actual HTML disabled state, not just the style.
 for(const id of [19,20]){
  location.hash='#'+id;events.hashchange();
  if(id===19)cls(view,'simulation-choice')[2].emit('click');
  const surf=find('control-surface'),muS=find('control-muS'),muK=find('control-muK');
  assert.equal(surf.value,'smooth');assert.equal(muS.disabled,true);assert.equal(muK.disabled,true);assert.equal(find('out-muS').disabled,true);assert.equal(find('out-muK').disabled,true);
  nearNumber(metrics()[id===19?'加速度（右向き正）':'共通の加速度'],4);
  change('surface','rough');
  assert.equal(muS.disabled,false);assert.equal(muK.disabled,false);
  nearNumber(metrics()[id===19?'加速度（右向き正）':'共通の加速度'],1.55);
  change('muS',.8);change('muK',.6);
  assert.equal(metrics()['状態'],'静止');assert.equal(metrics()['摩擦の種類'],'静止摩擦');
  change('motion','right');assert.equal(metrics()['摩擦の種類'],'動摩擦');
  assert.ok(Number(metrics()[id===19?'加速度（右向き正）':'共通の加速度'])<0);
  change('muS',.3);nearNumber(muK.max,.3);nearNumber(muK.value,.3);
  change('surface','smooth');assert.equal(muS.disabled,true);assert.equal(muK.disabled,true);
  nearNumber(metrics()[id===19?'加速度（右向き正）':'共通の加速度'],4);
  change('surface','rough');nearNumber(muS.value,.3);nearNumber(muK.value,.3);
  cls(view,'reset')[0].emit('click');assert.equal(surf.value,'smooth');
  assert.equal(muS.disabled,true);assert.equal(muK.disabled,true);nearNumber(muS.value,.4);
  // The initial-speed slider is inactive at rest, and the timeline starts at 0.
  assert.equal(find('control-v0').disabled,true);
  assert.equal(Number(find('control-t').value),0);
  const velocityKey=id===19?'速度（右向き正）':'共通の速度';
  const positionKey=id===19?'変位（右向き正）':'共通の変位';
  nearNumber(metrics()[velocityKey],0);nearNumber(metrics()[positionKey],0);
  find('play').emit('click');time=performance.now();for(let i=0;i<10;i++)tick(time+=100);
  assert.ok(Number(find('control-t').value)>0);assert.ok(Number(metrics()[positionKey])>0);
  find('play').emit('click');assert.equal(frames.size,0);
  change('t',2);nearNumber(metrics()[velocityKey],8);nearNumber(metrics()[positionKey],8);
  change('motion','right');assert.equal(find('control-v0').disabled,false);
  nearNumber(find('control-t').value,0);nearNumber(metrics()[velocityKey],3);
  change('v0',4);nearNumber(metrics()[velocityKey],4);
  change('surface','rough');change('muS',.8);change('muK',.6);
  change('F',0);if(id===19)change('R',0);
  change('t',2);nearNumber(metrics()[velocityKey],0);assert.equal(metrics()['状態'],'静止');
  const stopped=Number(metrics()[positionKey]);change('t',3);nearNumber(metrics()[positionKey],stopped);
  find('play').emit('click');nearNumber(find('control-t').value,0);
  change('F',2);assert.equal(frames.size,0);nearNumber(find('control-t').value,0);
  change('t',1);cls(view,'animation-timing')[0].children[0].children[1].emit('click');nearNumber(find('control-t').value,0);

 }

 // Lesson 21 is a single incline model, with 0 degrees representing a horizontal plane.
 location.hash='#21';events.hashchange();
 assert.equal(find('control-mode'),null);
 assert.equal(find('control-mu'),null);
 const surface21=find('control-surface'),muS21=find('control-muS'),muK21=find('control-muK');
 assert.equal(surface21.value,'smooth');assert.equal(muS21.disabled,true);assert.equal(muK21.disabled,true);
 const acceleration=()=>metrics()['加速度（右向き正）'];
 nearNumber(acceleration(),4.9);
 change('theta',0);nearNumber(acceleration(),0);nearNumber(metrics()['垂直抗力'],19.6);
 change('F',20);nearNumber(acceleration(),10);
 change('surface','rough');assert.equal(muS21.disabled,false);assert.equal(muK21.disabled,false);
 nearNumber(acceleration(),7.55);
 change('F',5);nearNumber(acceleration(),0);assert.equal(metrics()['摩擦の種類'],'静止摩擦');
 change('motion','right');nearNumber(acceleration(),.05);
 change('motion','left');nearNumber(acceleration(),4.95);
 change('theta',30);change('F',0);change('motion','rest');assert.ok(Number(acceleration())>0);
 change('muS',.8);nearNumber(acceleration(),0);
 change('muK',.7);change('muS',.3);nearNumber(muK21.value,.3);nearNumber(muK21.max,.3);
 change('surface','smooth');assert.equal(muS21.disabled,true);assert.equal(muK21.disabled,true);nearNumber(acceleration(),4.9);
 change('surface','rough');nearNumber(muS21.value,.3);nearNumber(muK21.value,.3);
 cls(view,'reset')[0].emit('click');assert.equal(surface21.value,'smooth');nearNumber(acceleration(),4.9);

 // Playback on an incline, including the horizontal limit and an uphill throw.
 const vel21=()=>metrics()['速度（右向き正）'],pos21=()=>metrics()['変位（右向き正）'];
 assert.equal(find('control-v0').disabled,true);nearNumber(find('control-t').value,0);
 nearNumber(vel21(),0);nearNumber(pos21(),0);
 find('play').emit('click');time=performance.now();for(let i=0;i<10;i++)tick(time+=100);
 assert.ok(Number(vel21())>0);assert.ok(Number(pos21())>0);
 find('play').emit('click');assert.equal(frames.size,0);change('t',2);
 nearNumber(vel21(),9.8);nearNumber(pos21(),9.8);
 change('theta',0);nearNumber(find('control-t').value,0);change('t',3);nearNumber(pos21(),0);
 change('motion','left');assert.equal(find('control-v0').disabled,false);nearNumber(vel21(),-3);
 change('v0',4);change('theta',30);nearNumber(vel21(),-4);
 change('t',.5);nearNumber(vel21(),-1.55);
 change('t',2);nearNumber(vel21(),5.8);nearNumber(pos21(),1.8);
 change('surface','rough');change('theta',5);change('motion','right');change('v0',1);
 change('muS',.8);change('muK',.6);change('t',2);
 nearNumber(vel21(),0);assert.equal(metrics()['状態'],'静止');const x21=pos21();
 change('t',3);assert.equal(pos21(),x21);find('play').emit('click');nearNumber(find('control-t').value,0);
 change('theta',30);assert.equal(frames.size,0);nearNumber(find('control-t').value,0);
 change('t',1);cls(view,'animation-timing')[0].children[0].children[1].emit('click');nearNumber(find('control-t').value,0);

 // Lesson 23 retains the incline and shares parameters between pulley types.
 location.hash='#23';events.hashchange();
 const pulleyTabs=cls(view,'simulation-choice');
 assert.deepEqual(pulleyTabs.map(b=>b.textContent),['① 斜面','② 定滑車','③ 動滑車']);
 nearNumber(find('control-theta').value,30);
 change('theta',45);pulleyTabs[1].emit('click');
 nearNumber(metrics()['引く力'],49);nearNumber(find('control-t').max,2);
 assert.equal(find('comparison-rows').children.length,4);
 change('t',1);nearNumber(metrics()['持ち上がった高さ'],1);nearNumber(metrics()['した仕事'],49);
 find('play').emit('click');time=performance.now();for(let i=0;i<30;i++)tick(time+=100);
 nearNumber(find('control-t').value,2);nearNumber(metrics()['した仕事'],98);
 assert.equal(frames.size,0);find('play').emit('click');nearNumber(find('control-t').value,0);
 change('m',6);assert.equal(frames.size,0);nearNumber(find('control-t').value,0);
 change('h',3);change('v',.7);change('g',9.8);
 nearNumber(find('control-t').max,3/.7);change('t',3/.7);
 nearNumber(metrics()['持ち上がった高さ'],3);nearNumber(metrics()['した仕事'],176.4);
 pulleyTabs[2].emit('click');nearNumber(find('control-m').value,6);nearNumber(find('control-h').value,3);
 nearNumber(find('control-t').max,6/.7);nearNumber(find('control-t').value,0);nearNumber(metrics()['引く力'],29.4);
 change('t',3/.7);nearNumber(metrics()['持ち上がった高さ'],1.5);nearNumber(metrics()['ひもを引いた距離'],3);
 change('t',6/.7);nearNumber(metrics()['した仕事'],176.4);
 pulleyTabs[0].emit('click');nearNumber(find('control-theta').value,45);assert.equal(find('comparison-rows'),null);
 pulleyTabs[1].emit('click');nearNumber(find('control-m').value,6);nearNumber(find('control-t').value,0);
 cls(view,'reset')[0].emit('click');nearNumber(find('control-m').value,5);
 pulleyTabs[2].emit('click');nearNumber(find('control-m').value,5);nearNumber(find('control-t').max,4);
 // Lesson 24: two modes, real playback controls, signed work and stop endpoint.
 location.hash='#24';events.hashchange();
 const kineticTabs=cls(view,'simulation-choice');
 assert.deepEqual(kineticTabs.map(b=>b.textContent),['① 運動エネルギーの比較','② 仕事による加速・減速']);
 nearNumber(metrics()['台車Aの運動エネルギー'],4);nearNumber(metrics()['台車Bの運動エネルギー'],16);
 nearNumber(metrics()['運動エネルギーの比 B/A'],4);
 change('t',2);nearNumber(metrics()['台車Aの移動距離'],4);nearNumber(metrics()['台車Bの移動距離'],8);
 find('play').emit('click');time=performance.now();for(let i=0;i<10;i++)tick(time+=100);
 assert.ok(Number(find('control-t').value)>2);
 change('m',4);assert.equal(frames.size,0);nearNumber(find('control-t').value,0);
 nearNumber(metrics()['運動エネルギーの比 B/A'],8);
 kineticTabs[1].emit('click');nearNumber(metrics()['初めの運動エネルギー K₀'],16);
 change('t',1);nearNumber(metrics()['現在の速さ'],6);nearNumber(metrics()['移動距離'],5);
 nearNumber(metrics()['された仕事 W'],20);nearNumber(metrics()['運動エネルギーの変化 ΔK'],20);
 change('direction','opposite');nearNumber(find('control-t').value,0);nearNumber(find('control-t').max,2);
 find('play').emit('click');time=performance.now();for(let i=0;i<30;i++)tick(time+=100);
 assert.equal(frames.size,0);nearNumber(find('control-t').value,2);
 nearNumber(metrics()['現在の速さ'],0);nearNumber(metrics()['現在の運動エネルギー K'],0);
 nearNumber(metrics()['された仕事 W'],-16);assert.equal(metrics()['状態'],'停止');
 find('play').emit('click');nearNumber(find('control-t').value,0);
 change('v0',0);assert.equal(frames.size,0);assert.equal(find('play').disabled,true);
 assert.equal(find('control-t').disabled,true);find('play').emit('click');assert.equal(frames.size,0);
 change('direction','same');assert.equal(find('play').disabled,false);
 cls(view,'reset')[0].emit('click');nearNumber(find('control-v0').value,4);
 kineticTabs[0].emit('click');nearNumber(find('control-m').value,4);
 // Lesson 25: gravity, signed potential energy, reference arrival, and ground endpoint.
 location.hash='#25';events.hashchange();
 assert.deepEqual(cls(view,'metric-section-title').map(n=>n.textContent),['現在の状態','基準面における結果（初回到達時）','地面における結果（衝突直前）']);
 nearNumber(metrics()['初めの位置エネルギー U₀'],58.8);nearNumber(metrics()['基準面での運動エネルギー'],58.8);
 nearNumber(metrics()['地面での運動エネルギー'],117.6);nearNumber(metrics()['地面での速さ'],10.84);
 nearNumber(metrics()['力学的エネルギー E = U + K'],58.8);
 assert.equal(metrics()['基準面での運動方向'],'下向き');
 find('play').emit('click');time=performance.now();for(let i=0;i<10;i++)tick(time+=100);
 assert.ok(Number(find('control-t').value)>0);assert.ok(Number(metrics()['現在の高さ'])<6);
 nearNumber(metrics()['力学的エネルギー E = U + K'],58.8);
 find('play').emit('click');assert.equal(frames.size,0);
 change('ref',8);nearNumber(find('control-t').value,0);nearNumber(metrics()['初めの位置エネルギー U₀'],-39.2);nearNumber(metrics()['力学的エネルギー E = U + K'],-39.2);
 assert.equal(metrics()['基準面への到達'],'到達できない');assert.equal(metrics()['基準面での速さ'],'到達不可');
 nearNumber(metrics()['地面での運動エネルギー'],117.6);
 change('v0',8);assert.equal(metrics()['基準面への到達'],'到達できる');assert.equal(metrics()['基準面での運動方向'],'上向き');
 change('direction','down');assert.equal(metrics()['基準面への到達'],'到達できない');
 change('direction','up');find('play').emit('click');time=performance.now();for(let i=0;i<80;i++)tick(time+=100);
 assert.equal(frames.size,0);nearNumber(metrics()['現在の高さ'],0);nearNumber(metrics()['現在の運動エネルギー K'],181.6);nearNumber(metrics()['力学的エネルギー E = U + K'],24.8);
 assert.equal(metrics()['状態'],'地面に到達（衝突直前）');
 cls(view,'animation-timing')[0].children[0].children[1].emit('click');nearNumber(find('control-t').value,0);
 change('h',0);change('v0',0);assert.equal(find('play').disabled,true);assert.equal(find('control-t').disabled,true);
 nearNumber(metrics()['地面での速さ'],0);cls(view,'reset')[0].emit('click');nearNumber(find('control-h').value,6);
 // Lesson 26: preserve the horizontal model and animate the vertical spring.
 location.hash='#26';events.hashchange();
 const springTabs=cls(view,'simulation-choice');
 assert.deepEqual(springTabs.map(b=>b.textContent),['① 水平方向のばね','② 鉛直方向のばね']);
 nearNumber(metrics()['弾性エネルギー'],2);
 change('x',.3);nearNumber(metrics()['弾性エネルギー'],4.5);
 springTabs[1].emit('click');
 assert.deepEqual(cls(view,'metric-section-title').map(n=>n.textContent),['エネルギー','現在の状態（下向き正）','運動の特徴']);
 nearNumber(metrics()['つり合いの変位'],.2);nearNumber(metrics()['最低点の変位'],.4);nearNumber(metrics()['最大の速さ'],1.4);
 const springEnd=Number(find('control-t').max);
 nearNumber(springEnd,6*Math.PI/7);change('t',springEnd/12);
 nearNumber(metrics()['現在の変位（下向き正）'],.2);nearNumber(metrics()['現在の速度（下向き正）'],1.4);
 nearNumber(metrics()['重力による位置エネルギー Ug'],-1.96);nearNumber(metrics()['弾性エネルギー Us'],.98);nearNumber(metrics()['運動エネルギー K'],.98);nearNumber(metrics()['力学的エネルギー E = Ug + Us + K'],0);
 find('play').emit('click');time=performance.now();for(let i=0;i<10;i++)tick(time+=100);
 assert.ok(Number(find('control-t').value)>springEnd/12);
 find('play').emit('click');assert.equal(frames.size,0);
 change('x0',.2);nearNumber(find('control-t').value,0);assert.equal(find('play').disabled,true);assert.equal(find('control-t').disabled,true);
 nearNumber(metrics()['力学的エネルギー E = Ug + Us + K'],-.98);
 change('x0',-.4);assert.equal(find('play').disabled,false);nearNumber(metrics()['弾性力（下向き正）'],19.6);
 change('v0',2);change('direction','up');nearNumber(metrics()['現在の速度（下向き正）'],-2);
 cls(view,'reset')[0].emit('click');nearNumber(find('control-x0').value,0);
 find('play').emit('click');time=performance.now();for(let i=0;i<80;i++)tick(time+=100);
 assert.equal(frames.size,0);nearNumber(find('control-t').value,springEnd);nearNumber(metrics()['力学的エネルギー E = Ug + Us + K'],0);
 find('play').emit('click');nearNumber(find('control-t').value,0);
 springTabs[0].emit('click');assert.equal(frames.size,0);nearNumber(find('control-x').value,.3);nearNumber(metrics()['弾性エネルギー'],4.5);
 springTabs[1].emit('click');assert.equal(find('control-t').disabled,false);
 // Lesson 28: physically timed valley and rough-surface models.
 location.hash='#28';events.hashchange();
 nearNumber(find('control-t').value,0);nearNumber(metrics()['力学的エネルギー E'],98);
 assert.equal(find('control-v').closest('.control').hidden,true);
 const trackEnd=Number(find('control-t').max);
 change('t',trackEnd/4);nearNumber(metrics()['現在の高さ'],0);
 nearNumber(metrics()['運動エネルギー K'],98);nearNumber(metrics()['位置エネルギー U'],0);
 find('play').emit('click');time=performance.now();for(let i=0;i<10;i++)tick(time+=100);
 assert.ok(Number(find('control-t').value)>trackEnd/4);
 change('H',8);assert.equal(frames.size,0);nearNumber(find('control-t').value,0);
 change('mode','rough');assert.equal(find('control-H').closest('.control').hidden,true);
 assert.equal(find('control-v').closest('.control').hidden,false);
 nearNumber(metrics()['現在の力学的エネルギー'],36);
 const stopTime=Number(find('control-t').max);
 change('t',stopTime);nearNumber(metrics()['速さ'],0);nearNumber(metrics()['摩擦による減少量'],36);
 assert.equal(metrics()['状態'],'停止');
 find('play').emit('click');nearNumber(find('control-t').value,0);
 time=performance.now();for(let i=0;i<40;i++)tick(time+=100);
 nearNumber(find('control-t').value,stopTime);assert.equal(frames.size,0);
 cls(view,'animation-timing')[0].children[0].children[1].emit('click');nearNumber(find('control-t').value,0);
 // Lesson 29: independent V-T and P-T views, observation point and animation.
 location.hash='#29';events.hashchange();
 const gasTabs=cls(view,'simulation-choice');
 assert.equal(gasTabs.length,2);assert.equal(gasTabs[0].attributes['aria-pressed'],'true');
 assert.equal(find('comparison-rows'),null);
 for(const id of ['range','count','error','stage'])assert.equal(find('control-'+id),null);
 nearNumber(find('control-obsTemp').min,-273.15);nearNumber(find('control-obsTemp').max,100);
 assert.equal(find('control-obsTemp').step,'any');
 const exact=(id,val)=>{const input=find('out-'+id);input.value=String(val);input.emit('input');input.emit('change')};
 exact('obsTemp',-100.25);nearNumber(find('control-obsTemp').value,-100.25);nearNumber(metrics()['絶対温度 T'],172.90);
 change('obsTemp',-99.7);nearNumber(find('control-obsTemp').value,-100);nearNumber(find('out-obsTemp').value,-100);
 cls(view,'parameter-preset').find(b=>b.dataset.preset==='0').emit('click');nearNumber(find('out-obsTemp').value,0);
 nearNumber(metrics()['絶対零度（理想気体の外挿）'],-273.15);
 nearNumber(metrics()['絶対温度 T'],273.15);
 assert.equal(find('control-p0'),null);
 assert.equal(frames.size,1);assert.equal(find('play').textContent,'一時停止');
 time=performance.now();tick(time+=33);assert.equal(frames.size,1);
 change('obsTemp',100);nearNumber(metrics()['観察中の体積（理想値）'],1.366);
 nearNumber(metrics()['粒子数（模式）'],20);
 change('v0',2);nearNumber(metrics()['粒子数（模式）'],40);
 nearNumber(metrics()['観察中の体積（理想値）'],2.732);
 find('play').emit('click');assert.equal(frames.size,0);
 change('obsTemp',-100);nearNumber(metrics()['観察中の体積（理想値）'],1.268);
 assert.equal(frames.size,0);find('play').emit('click');assert.equal(frames.size,1);
 change('obsTemp',-273.15);nearNumber(metrics()['絶対温度 T'],0);
 nearNumber(metrics()['観察中の体積（理想値）'],0);
 nearNumber(metrics()['粒子数（模式）'],40);
 tick(time+=33);assert.equal(frames.size,1);
 change('obsTemp',-100);
 gasTabs[1].emit('click');
 assert.equal(gasTabs[1].attributes['aria-pressed'],'true');
 assert.equal(find('comparison-rows'),null);assert.equal(find('control-v0'),null);
 assert.equal(frames.size,1);
 nearNumber(metrics()['粒子数（模式）'],20);nearNumber(metrics()['絶対温度 T'],293.15);
 exact('t',-273.15);nearNumber(metrics()['絶対温度 T'],0);nearNumber(metrics()['現在の絶対圧力 P'],0);
 exact('t',-300);nearNumber(find('out-t').value,-273.15);
 change('t',20);
 change('p0',50);nearNumber(metrics()['粒子数（模式）'],10);
 change('p0',150);nearNumber(metrics()['粒子数（模式）'],30);
 change('t',100);nearNumber(metrics()['粒子数（模式）'],30);
 nearNumber(metrics()['現在の絶対圧力 P'],204.91);
 gasTabs[0].emit('click');nearNumber(find('control-v0').value,2);nearNumber(find('control-obsTemp').value,-100);
 assert.equal(find('comparison-rows'),null);
 gasTabs[1].emit('click');nearNumber(find('control-p0').value,150);nearNumber(find('control-t').value,100);
 cls(view,'reset')[0].emit('click');assert.equal(frames.size,0);nearNumber(metrics()['粒子数（模式）'],20);
 gasTabs[0].emit('click');cls(view,'reset')[0].emit('click');
 nearNumber(metrics()['絶対温度 T'],273.15);nearNumber(metrics()['観察中の体積（理想値）'],1);assert.equal(frames.size,0);
 find('play').emit('click');assert.equal(frames.size,1);
 // Lesson 30: preserve the three approved variants, exact numerical inputs and thermal limits.
 location.hash='#30';events.hashchange();
 const heatTabs=cls(view,'simulation-choice');
 assert.deepEqual(heatTabs.map(b=>b.textContent),['① 加熱・冷却','② 物体の比較','③ 比熱の測定']);
 assert.equal(find('control-custom').closest('.control').hidden,true);
 nearNumber(metrics()['熱容量 C'],840);nearNumber(metrics()['加熱・冷却後の温度'],30);
 nearNumber(metrics()['現在の温度'],20);find('play').emit('click');
 time=performance.now();for(let i=0;i<24;i++)tick(time+=100);
 assert.ok(Number(find('control-progress').value)>0);assert.ok(Number(metrics()['現在の温度'])>20);
 find('play').emit('click');assert.equal(frames.size,0);
 exact('m',500);exact('Q',84000);nearNumber(metrics()['加熱・冷却後の温度'],60);
 nearNumber(find('out-Q').value,84000);nearNumber(find('control-progress').value,0);
 change('type','custom');assert.equal(find('control-custom').closest('.control').hidden,false);
 exact('custom',.4);exact('m',250);exact('t',80);change('action','cool');change('mode','target');
 assert.equal(find('control-Q').closest('.control').hidden,true);assert.equal(find('control-target').closest('.control').hidden,false);
 nearNumber(find('control-target').max,80);exact('target',30);
 nearNumber(metrics()['熱量 Q（吸収を正）'].replaceAll(',',''),-5000);
 change('progress',100);nearNumber(metrics()['現在の温度'],30);
 change('action','heat');nearNumber(find('control-target').min,80);nearNumber(find('out-target').value,80);
 assert.equal(find('play').disabled,true);exact('target',100);assert.equal(find('play').disabled,false);
 heatTabs[1].emit('click');assert.equal(find('control-typeA').value,'water');
 const thermalRows=()=>find('comparison-rows').children.map(tr=>tr.children.map(c=>c.textContent));
 assert.deepEqual(thermalRows().slice(1),[['熱容量 [J/K]','420','210'],['温度上昇 [K]','2','4'],['加熱後の温度 [℃]','22','24']]);
 change('progress',100);nearNumber(metrics()['物体Aの現在の温度'],22);nearNumber(metrics()['物体Bの現在の温度'],24);
 exact('mA',200);assert.deepEqual(thermalRows().at(-1),['加熱後の温度 [℃]','21','24']);
 heatTabs[2].emit('click');assert.equal(find('measurement-rows').children.length,5);
 nearNumber(metrics()['温度の差 ΔT'],10);assert.equal(metrics()['熱容量 C = ΔQ / ΔT'],undefined);
 find('measurement-reveal').emit('click');nearNumber(metrics()['熱容量 C = ΔQ / ΔT'],160);nearNumber(metrics()['比熱 c = C / m'],.4);
 find('measurement-reveal').emit('click');assert.equal(metrics()['比熱 c = C / m'],undefined);
 find('play').emit('click');assert.equal(find('measurement-rows').children.length,1);assert.equal(find('measurement-reveal').disabled,true);
 time=performance.now();for(let i=0;i<35;i++)tick(time+=100);
 assert.equal(frames.size,0);assert.equal(find('measurement-rows').children.length,5);
 const pick=i=>find('measurement-rows').children[i].children[0].children[0].emit('click');
 pick(0);pick(4);nearNumber(metrics()['温度の差 ΔT'],20);find('measurement-reveal').emit('click');nearNumber(metrics()['比熱 c = C / m'],.4);
 exact('m',800);assert.equal(metrics()['比熱 c = C / m'],undefined);nearNumber(metrics()['温度の差 ΔT'],5);
 heatTabs[0].emit('click');assert.equal(find('control-type').value,'custom');nearNumber(find('out-target').value,100);
 heatTabs[1].emit('click');nearNumber(find('out-mA').value,200);
 heatTabs[2].emit('click');nearNumber(find('out-m').value,800);
 // Lesson 31: all three variants, thermal exchange, inverse mixing, hidden unknown sample.
 location.hash='#31';events.hashchange();
 const eqTabs=cls(view,'simulation-choice');
 assert.deepEqual(eqTabs.map(b=>b.textContent),['① 熱移動と熱平衡','② お湯と水の混合','③ 比熱測定']);
 nearNumber(metrics()['熱平衡温度'],60);nearNumber(metrics()['Aの現在の温度'],80);
 nearNumber(metrics()['Bの現在の温度'],20);
 find('play').emit('click');time=performance.now();for(let i=0;i<25;i++)tick(time+=100);
 assert.ok(Number(metrics()['Aの現在の温度'])<80);assert.ok(Number(metrics()['Bの現在の温度'])>20);
 assert.equal(metrics()['Aが放出した熱量（現在）'],metrics()['Bが吸収した熱量（現在）']);
 find('play').emit('click');assert.equal(frames.size,0);
 change('progress',100);nearNumber(metrics()['Aの現在の温度'],60);nearNumber(metrics()['Bの現在の温度'],60);
 assert.equal(find('control-customA').closest('.control').hidden,true);
 change('typeA','custom');assert.equal(find('control-customA').closest('.control').hidden,false);exact('customA',.8);
 nearNumber(find('out-progress').value,0);
 eqTabs[1].emit('click');nearNumber(metrics()['混合後の温度'],60);
 assert.equal(find('control-target').closest('.control').hidden,true);
 change('mode','inverse');assert.equal(find('control-mB').closest('.control').hidden,true);
 assert.equal(find('control-target').closest('.control').hidden,false);
 nearNumber(metrics()['必要な水の質量'],400);nearNumber(metrics()['混合後の温度'],40);
 nearNumber(find('control-target').min,21);nearNumber(find('control-target').max,79);
 change('progress',100);assert.equal(metrics()['お湯が失った熱量（現在）'],metrics()['水が得た熱量（現在）']);
 exact('tB',35);nearNumber(find('control-target').min,36);exact('target',20);nearNumber(find('out-target').value,36);
 eqTabs[2].emit('click');assert.equal(find('answer-input').disabled,true);
 assert.equal(find('answer-reveal').disabled,true);assert.equal(metrics()['熱平衡温度'],'未測定');
 find('play').emit('click');time=performance.now();for(let i=0;i<55;i++)tick(time+=100);
 assert.equal(frames.size,0);nearNumber(metrics()['熱平衡温度'],27.5);assert.equal(find('answer-input').disabled,false);
 find('answer-input').value='.9';find('answer-input').emit('input');find('answer-check').emit('click');
 assert.equal(find('answer-feedback').textContent,'正解！');
 find('answer-reveal').emit('click');assert.equal(find('answer-solution').hidden,false);
 assert.match(find('answer-solution').children.at(-1).textContent,/0\.9.*アルミニウム/);
 eqTabs[0].emit('click');nearNumber(find('out-customA').value,.8);
 eqTabs[2].emit('click');assert.equal(find('answer-solution').hidden,false);
 find('play').emit('click');assert.equal(find('answer-input').disabled,true);assert.equal(find('answer-solution').hidden,true);
 assert.equal(find('answer-feedback').textContent,'');
 find('play').emit('click');change('progress',100);exact('mA',200);assert.equal(metrics()['熱平衡温度'],'未測定');
 assert.equal(find('answer-reveal').disabled,true);
 // Lesson 32: the three experiments, signed transfers, calculation modes and animation.
 location.hash='#32';events.hashchange();
 const workTabs=cls(view,'simulation-choice');
 assert.deepEqual(workTabs.map(b=>b.textContent),['① ジュールの実験','② 熱力学第一法則','③ 熱機関と熱効率']);
 const val=label=>Number(metrics()[label].replaceAll(',',''));
 nearNumber(val('水にされる仕事 W'),3920);nearNumber(val('実験後の水温'),24.67);
 find('play').emit('click');time=performance.now();for(let i=0;i<25;i++)tick(time+=100);
 assert.ok(val('現在の水温')>20);find('play').emit('click');assert.equal(frames.size,0);
 change('progress',100);nearNumber(val('水にされた仕事（累計）'),3920);nearNumber(val('現在の水温'),24.67);
 exact('n',2);nearNumber(find('out-progress').value,0);change('progress',45);nearNumber(val('水にされた仕事（累計）'),196);
 change('progress',100);nearNumber(val('水にされた仕事（累計）'),392);
 workTabs[1].emit('click');nearNumber(val('変化後の内部エネルギー U'),2700);
 exact('q',-500);exact('w',500);change('progress',100);nearNumber(val('現在の内部エネルギー U'),2000);
 exact('w',-200);find('play').emit('click');time=performance.now();for(let i=0;i<65;i++)tick(time+=100);
 assert.equal(frames.size,0);nearNumber(val('現在の内部エネルギー U'),1300);
 workTabs[2].emit('click');nearNumber(val('熱効率 η'),40);
 assert.equal(find('control-w').closest('.control').hidden,true);
 assert.equal(find('control-eff').closest('.control').hidden,true);
 change('mode','eff');assert.equal(find('control-q').closest('.control').hidden,true);exact('eff',25);
 nearNumber(val('放出熱量 Q'),750);nearNumber(val('外部にした仕事 W'),250);
 change('progress',100);nearNumber(val('吸収した熱量（累計）'),1000);
 change('mode','work');nearNumber(find('out-w').value,250);nearNumber(find('out-progress').value,0);
 exact('q0',100);nearNumber(find('out-w').value,99);nearNumber(find('control-w').max,99);nearNumber(val('放出熱量 Q'),1);
 workTabs[0].emit('click');nearNumber(find('out-n').value,2);nearNumber(find('out-progress').value,100);
 cls(view,'reset')[0].emit('click');nearNumber(find('out-n').value,20);nearNumber(find('out-progress').value,0);
 // Lesson 33: four example-based simulations, typing time, playback and variant retention.
 location.hash='#33';events.hashchange();
 const waveTabs=cls(view,'simulation-choice');
 assert.deepEqual(waveTabs.map(b=>b.textContent),['① 波の伝わり方','② 波形と変位','③ 連続波・パルス波','④ 波形の移動']);
 nearNumber(metrics()['点Bが振動を始める時刻'],1);
 exact('t',2);nearNumber(metrics()['点Bの変位'],2);nearNumber(metrics()['点Bの水平移動距離'],0);
 find('play').emit('click');time=performance.now();tick(time+=100);
 exact('v',2);assert.equal(frames.size,0);nearNumber(metrics()['点Bが振動を始める時刻'],.5);
 nearNumber(find('out-t').value,0);nearNumber(find('control-t').value,0);nearNumber(find('control-t').max,3);nearNumber(find('out-t').max,3);
 assert.equal(find('limit-t').textContent,'3 s');nearNumber(metrics()['波の先端の移動距離'],0);
 exact('t',2.5);change('v',3);nearNumber(find('out-t').value,0);nearNumber(find('control-t').max,2);
 change('v',.5);nearNumber(find('out-t').value,0);nearNumber(find('control-t').max,12);
 exact('t',1);exact('A',3);nearNumber(find('out-t').value,0);

 waveTabs[1].emit('click');exact('x',3);nearNumber(metrics()['観測点の変位'],-2);
 exact('A',3);nearNumber(metrics()['山と谷の変位の差'],6);
 waveTabs[2].emit('click');exact('t',2);nearNumber(metrics()['山の位置'],6);
 change('kind','continuous');nearNumber(find('out-t').value,0);nearNumber(metrics()['表示範囲内の山の個数'],4);
 change('mode','source');exact('t',3);nearNumber(metrics()['表示範囲内の山の個数'],1);
 waveTabs[3].emit('click');exact('t',2);nearNumber(metrics()['山の位置'],4);nearNumber(metrics()['観測点Pの変位'],3);nearNumber(metrics()['初めに x = 2 m にあった点の現在位置'],2);
 find('play').emit('click');time=performance.now();for(let i=0;i<50;i++)tick(time+=100);
 assert.equal(frames.size,0);nearNumber(find('out-t').value,4);
 waveTabs[1].emit('click');nearNumber(find('out-x').value,3);nearNumber(find('out-A').value,3);
 // Wave chapter: each of the 31 non-time parameters across the nine animated modes
 // must stop playback and rewind both time controls, while manual time edits remain valid.
 const waveCases=[
  [33,0,0,['v','A']],
  [33,2,0,['kind','mode','v','A']],
  [33,3,0,['v','A','x']],
  [34,0,1,['A','lambda','T','x']],
  [35,0,0,['A','lambda','T']],
  [36,0,0,['kind','A','lambda','T']],
  [37,0,2,['A1','A2','v','x']],
  [38,0,0,['A','lambda','T']],
  [39,0,.65,['speed','A','width','x']]
 ];
 for(const [id,variant,initial,parameters] of waveCases){
  location.hash='#'+id;events.hashchange();
  if(variant)cls(view,'simulation-choice')[variant].emit('click');
  nearNumber(find('out-t').value,initial);
  assert.equal(frames.size,0);
  for(const key of parameters){
   const field=find('control-'+key),original=field.value;
   const numeric=field.type==='range';
   const next=numeric?(Number(original)===Number(field.max)?Number(field.min):Number(field.max)):field.children.find(o=>o.value!==original).value;
   exact('t',1);nearNumber(find('out-t').value,1);
   // Slider/select change while playing.
   find('play').emit('click');assert.equal(frames.size,1);
   time=performance.now();tick(time+=100);
   change(key,next);
   assert.equal(frames.size,0);assert.equal(find('play').textContent,'再生');
   nearNumber(find('out-t').value,0);nearNumber(find('control-t').value,0);
   if(numeric)nearNumber(field.value,next);else assert.equal(field.value,next);
   // Direct numeric entry (or second selection) while paused.
   exact('t',.65);nearNumber(find('out-t').value,.65);
   if(numeric)exact(key,original);else change(key,original);
   nearNumber(find('out-t').value,0);nearNumber(find('control-t').value,0);
   assert.equal(frames.size,0);
  }
  exact('t',.65);nearNumber(find('out-t').value,.65);
  find('play').emit('click');time=performance.now();tick(time+=100);
  assert.ok(Number(find('out-t').value)>.65);
  exact('t',1.25);nearNumber(find('control-t').value,1.25);assert.equal(frames.size,0);
 }
 // Retain the example time on initial load and explicitly rewind even when
 // a numeric time field remains focused during another parameter change.
 location.hash='#39';events.hashchange();nearNumber(find('out-t').value,.65);
 document.activeElement=find('out-t');change('speed',3);
 nearNumber(find('out-t').value,0);nearNumber(find('control-t').value,0);
 document.activeElement=null;
 // Preserve the approved exception: the pendulum keeps its position and playback.
 location.hash='#27';events.hashchange();nearNumber(find('out-phase').value,.25);
 exact('m',2);nearNumber(find('out-phase').value,.25);
 find('play').emit('click');time=performance.now();tick(time+=100);
 const phaseBefore=Number(find('out-phase').value);
 change('theta',60);nearNumber(find('out-phase').value,phaseBefore);assert.equal(frames.size,1);
 find('play').emit('click');assert.equal(frames.size,0);
 location.hash='#home';events.hashchange();assert.equal(frames.size,0);const q=find('home-search');q.value='鉛直方向のばね';q.emit('input');
 assert.deepEqual(cls(view,'home-lesson-card').map(a=>a.href),['#26']);
 q.value='動滑車';q.emit('input');
 assert.deepEqual(cls(view,'home-lesson-card').map(a=>a.href),['#23']);
 // Every problem preset is rendered as a separate button and executes the real
 // app handler. Replaying before each click must stop the animation and rewind.
 let presetClicks=0;
 for(let id=13;id<=21;id++){
  location.hash='#'+id;events.hashchange();
  const choices=cls(view,'simulation-choice');
  for(const choice of choices){
   choice.emit('click');
   const grid=cls(view,'problem-presets-grid')[0];
   assert.ok(grid&&grid.children.length,id+' '+choice.textContent);
   for(const button of grid.children){
    const play=find('play');
    if(play&&!play.disabled){
     play.emit('click');time=performance.now();tick(time+=100);
    }
    button.emit('click');presetClicks++;
    if(play){
     assert.equal(play.textContent,'再生');assert.equal(frames.size,0);
     nearNumber(find('control-t').value,0);nearNumber(find('out-t').value,0);
    }
    for(const r of findAll(view,n=>n.type==='range'))nearNumber(find('out-'+r.dataset.key).value,r.value);
   }
  }
 }
 assert.equal(presetClicks,191);
 // Restore the question state and keep the existing answer-reveal action separate.
 location.hash='#13';events.hashchange();cls(view,'simulation-choice')[1].emit('click');
 find('action-reveal-forces').emit('click');
 cls(view,'problem-presets-grid')[0].children[0].emit('click');
 assert.equal(find('action-reveal-forces').textContent,'力を表示する');
 // Scale controls exercise the actual app handlers, including reset and presets.
 for(const i of [0,2,3]){
  location.hash='#13';events.hashchange();cls(view,'simulation-choice')[i].emit('click');
  const field=find('out-gridN');assert.ok(field);assert.equal(find('control-gridN').hidden,true);
  field.value='0.12345';field.emit('input');field.emit('change');nearNumber(field.value,.12345);
  const force=find('out-'+(i===2?'f1':'F'));force.value='20';force.emit('input');force.emit('change');
  nearNumber(field.value,.12345); // manual scale stays unchanged when parameters change
  field.value='0.000001';field.emit('input');field.emit('change');assert.equal(find('grid-warning').hidden,false);
  find('action-recommend-grid').emit('click');assert.equal(find('grid-warning').hidden,true);assert.ok(Number(field.value)>.000001);
  field.value='0.000001';field.emit('input');field.emit('change');
  cls(view,'problem-presets-grid')[0].children[0].emit('click');
  assert.ok(Number(field.value)>.000001);assert.equal(find('grid-warning').hidden,true);
  cls(view,'reset')[0].emit('click');nearNumber(field.value,i===3?1:2);
 }
 for(const [id,indices] of [[14,[3]],[16,[0,1,2]],[17,[0,1]],[18,[2,4]],[19,[3,4]],[20,[1]]]){
  location.hash='#'+id;events.hashchange();
  for(const i of indices){
   cls(view,'simulation-choice')[i].emit('click');const box=find('recommended-scale');assert.ok(box);assert.equal(box.checked,false);
   box.checked=true;box.emit('change');assert.equal(box.checked,true);
   cls(view,'problem-presets-grid')[0].children[0].emit('click');assert.equal(box.checked,true);
   box.checked=false;box.emit('change');assert.equal(box.checked,false);
   box.checked=true;box.emit('change');cls(view,'reset')[0].emit('click');assert.equal(box.checked,false);
  }
 }
 // All 27 lectures and all variant modes have one editable number field per range.
 for(let id=13;id<=39;id++){
  location.hash='#'+id;events.hashchange();
  const choices=cls(view,'simulation-choice');
  for(let i=0;i<Math.max(1,choices.length);i++){
   if(i>0)choices[i].emit('click');
   const ranges=findAll(view,n=>n.type==='range');
   for(const r of ranges){
    const n=find('out-'+r.dataset.key);
    assert.equal(n.type,'number');assert.equal(n.disabled,r.disabled);
    nearNumber(n.min,r.min);nearNumber(n.max,r.max);nearNumber(n.value,r.value);
   }
  }
 }
 location.hash='#home';events.hashchange();
 function nearNumber(a,b){assert.ok(Math.abs(Number(a)-b)<1e-8,`${a} != ${b}`)}

});

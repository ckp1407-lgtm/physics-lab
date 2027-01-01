import test from 'node:test';
import assert from 'node:assert/strict';

// Lightweight DOM smoke test: exercises the real app's event handlers without a browser.
class Element {
 constructor(tag='div'){this.tagName=tag;this.children=[];this.attributes={};this.handlers={};this.dataset={};this.style={};this.value='';this.textContent='';this.className='';this.classList={toggle:(name,force)=>{const s=new Set(this.className.split(' ').filter(Boolean));if(force)s.add(name);else s.delete(name);this.className=[...s].join(' ')}}}
 append(...nodes){this.children.push(...nodes)}
 prepend(...nodes){this.children.unshift(...nodes)}
 replaceChildren(...nodes){this.children=[...nodes]}
 setAttribute(k,v){this.attributes[k]=String(v)}
 removeAttribute(k){delete this.attributes[k]}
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
 globalThis.cancelAnimationFrame=()=>{};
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
 location.hash='#14';events.hashchange();
 assert.equal(cls(view,'home-lesson-card').length,0);
 assert.equal(nodes['lesson-picker'].value,'14');
 assert.equal(document.title,'第14講 力のつり合い | 物理ラボ');
 assert.equal(cls(view,'return-home')[0].href,'#home');
 location.hash='#home';events.hashchange();
 assert.equal(cls(view,'home-lesson-card').length,27);
 assert.equal(cls(view,'recent-card')[0].href,'#14');
 assert.equal(nodes['lesson-picker'].value,'home');
 location.hash='#lesson-39';events.hashchange();
 assert.equal(nodes['lesson-picker'].value,'39');
 assert.equal(cls(view,'lab-panel').length,1);
 // The two simulations belong to lesson 18, not to a new lecture.
 location.hash='#18';events.hashchange();
 const tabs=cls(view,'simulation-choice');
 assert.equal(tabs.length,2);assert.equal(tabs[0].attributes['aria-pressed'],'true');
 const find=id=>document.getElementById(id);
 const change=(id,val)=>{const input=find('control-'+id);input.value=String(val);input.emit('input')};
 const metrics=()=>Object.fromEntries(cls(view,'metric').map(n=>[n.children[0].textContent,n.children[1].textContent]));
 change('h',2);
 assert.equal(find('control-rhoObject'),null);
 tabs[1].emit('click');
 assert.equal(tabs[1].attributes['aria-pressed'],'true');
 assert.equal(nodes['lesson-picker'].value,'18');
 assert.equal(metrics()['水面から出る高さ'],'0.32');
 change('rhoObject',1000);assert.equal(metrics()['状態'],'中性浮力');assert.equal(metrics()['水面から出る高さ'],'0');
 change('rhoObject',1500);assert.equal(metrics()['状態'],'沈む');
 change('rhoObject',500);assert.equal(metrics()['水面から出る高さ'],'0.4');
 change('h',3);assert.equal(metrics()['水面から出る高さ'],'0.4');
 change('area',.2);assert.equal(metrics()['水面から出る高さ'],'0.4');
 tabs[0].emit('click');assert.equal(Number(find('control-h').value),2);assert.equal(find('control-rhoObject'),null);
 tabs[1].emit('click');assert.equal(Number(find('control-rhoObject').value),500);
 cls(view,'reset')[0].emit('click');assert.equal(Number(find('control-rhoObject').value),600);assert.equal(metrics()['水面から出る高さ'],'0.32');

});

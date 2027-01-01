import test from 'node:test';
import assert from 'node:assert/strict';
import {installPullRefresh,refreshURL} from '../src/pull-refresh.js';

function fixture({standalone=true,ios=false,href='https://example.github.io/physics-lab/#18'}={}){
 const handlers={},windowHandlers={},classes=new Set(),navigations=[],timers=[],historyChanges=[];
 const indicator={hidden:true,textContent:'',className:'pull-refresh'};
 const doc={documentElement:{scrollTop:0,classList:{add:n=>classes.add(n)}},body:{scrollTop:0},
  getElementById:()=>indicator,addEventListener:(type,fn,options)=>{handlers[type]={fn,options}}};
 const win={navigator:{standalone:ios},matchMedia:()=>({matches:standalone}),scrollY:0,visualViewport:{scale:1},
  location:{href,replace:url=>navigations.push(url)},history:{state:null,replaceState:(state,title,url)=>historyChanges.push(url)},
  addEventListener:(type,fn)=>windowHandlers[type]=fn,setTimeout:fn=>timers.push(fn)};
 installPullRefresh(win,doc);
 function event(type,x=20,y=30,{touches=type==='touchend'||type==='touchcancel'?0:1,interactive=false,cancelable=true}={}){
  const e={touches:Array.from({length:touches},(_,i)=>({clientX:x,clientY:y,identifier:i})),target:{closest:()=>interactive?{}:null},
   cancelable,prevented:false,preventDefault(){this.prevented=true}};
  handlers[type]?.fn(e);return e;
 }
 const flush=()=>{while(timers.length)timers.shift()()};
 return {win,doc,handlers,windowHandlers,classes,indicator,navigations,historyChanges,event,flush};
}
test('ホーム画面アプリ限定：Safari 標準ブラウザには介入しない',()=>{
 const browser=fixture({standalone:false});assert.equal(Object.keys(browser.handlers).length,0);
 const ios=fixture({standalone:false,ios:true});assert.ok(ios.classes.has('standalone-refresh'));
 assert.equal(ios.handlers.touchmove.options.passive,false);
});
test('最上部の下スワイプ：途中・更新可能・実行中の表示と一度だけの更新',()=>{
 const f=fixture();
 f.event('touchstart');assert.ok(f.indicator.hidden);
 assert.equal(f.event('touchmove',20,60).prevented,true);assert.equal(f.indicator.textContent,'下に引っ張って更新');
 f.event('touchmove',20,135);assert.equal(f.indicator.textContent,'指を離して更新');
 f.event('touchend');assert.equal(f.indicator.textContent,'更新中…');
 f.event('touchstart');f.event('touchmove',20,200);f.event('touchend');f.flush();
 assert.equal(f.navigations.length,1);
 const u=new URL(f.navigations[0]);assert.equal(u.pathname,'/physics-lab/');assert.equal(u.hash,'#18');
 assert.match(u.searchParams.get('_refresh'),/^\d+$/);
 f.windowHandlers.pageshow();assert.ok(f.indicator.hidden);
});
test('短いスワイプ、引き戻し、キャンセルでは更新しない',()=>{
 const f=fixture();
 f.event('touchstart');f.event('touchmove',20,60);f.event('touchend');
 f.event('touchstart');f.event('touchmove',20,160);f.event('touchmove',20,80);f.event('touchend');
 f.event('touchstart');f.event('touchmove',20,160);f.event('touchcancel');f.event('touchend');
 f.flush();assert.equal(f.navigations.length,0);assert.ok(f.indicator.hidden);
});
test('途中からのスクロール、上・横動作、入力中、複数指、ズームには介入しない',()=>{
 const f=fixture();
 f.win.scrollY=25;f.event('touchstart');f.win.scrollY=0;assert.equal(f.event('touchmove',20,160).prevented,false);f.event('touchend');
 for(const [x,y,options] of [[20,0,{}],[150,35,{}],[20,160,{interactive:true}],[20,160,{touches:2}]]){
  f.event('touchstart',20,30,options);
  assert.equal(f.event('touchmove',x,y).prevented,false);f.event('touchend');
 }
 f.win.visualViewport.scale=2;f.event('touchstart');assert.equal(f.event('touchmove',20,160).prevented,false);f.event('touchend');
 f.win.visualViewport.scale=1;f.event('touchstart');f.event('touchmove',20,160,{touches:2});f.event('touchend');
 f.event('touchstart');f.event('touchmove',20,160,{cancelable:false});f.event('touchend');
 f.flush();assert.equal(f.navigations.length,0);
});
test('更新用URLは現在の講と既存クエリを保ち、次回起動時に更新用パラメータだけ消す',()=>{
 const href='https://example.github.io/physics-lab/?mode=demo#39';
 assert.equal(refreshURL(href,123),'https://example.github.io/physics-lab/?mode=demo&_refresh=123#39');
 assert.equal(refreshURL(refreshURL(href,123),456),'https://example.github.io/physics-lab/?mode=demo&_refresh=456#39');
 const f=fixture({href:refreshURL(href,123)});assert.deepEqual(f.historyChanges,[href]);assert.equal(f.navigations.length,0);
});

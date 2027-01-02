import test from 'node:test';
import assert from 'node:assert/strict';
import mechanics from '../src/lessons/mechanics.js';
import {workModes} from '../src/lessons/work-lab.js';
import {adaptiveScale,comparisonScale,gridRecommendation,referenceFor,scaleRuler} from '../src/vector-scale.js';
import {Draw} from '../src/draw.js';
const defaults=l=>Object.fromEntries(l.controls.map(c=>[c.id,c.value]));
const modes=n=>{const l=mechanics.find(x=>x.id===n);return [l,...l.variants]};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),a+' != '+b);
function draw(mode,p){
 const arrows=[],labels=[];
 const d=Object.create(Draw.prototype);d.W=600;d.H=mode.canvasHeightFor?.(p)||mode.canvasHeight||400;
 d.ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 d.arrow=(x,y,u,v,color)=>arrows.push({x,y,u,v,color,len:Math.hypot(u-x,v-y)});
 d.text=(x,y,label)=>labels.push(String(label));d.line=()=>{};d.path=()=>{};d.circle=()=>{};d.rect=()=>{};
 mode.draw(d,p);
 for(const a of arrows)for(const key of ['x','y','u','v','len'])assert.ok(Number.isFinite(a[key]),mode.title+' '+key);
 return {arrows,labels};
}
test('推奨目盛りは正の読みやすい1・2・5系、固定と自動の切替は可逆',()=>{
 for(const v of [0,.001,.02,.5,1,100,1e6]){
  const k=adaptiveScale([v,-v/2],80),ref=referenceFor(k);
  assert.ok(k>0&&ref>0&&k*ref<=80+1e-8);
  near(scaleRuler(k).length,k*ref);
  near(comparisonScale({recommendedScale:false},[v],80,2),2);
  near(comparisonScale({recommendedScale:true},[v],80,2),k);
 }
 for(const v of [.0031,.2,.21,1,1.01,5.01,30])assert.ok(gridRecommendation(v)>=v);
});
test('第13講①③④：手動N/マス、作用点・力の比率、推奨スケールと条件プリセット',()=>{
 for(const [i,cell] of [[0,20],[2,16],[3,10]]){
  const mode=modes(13)[i],p={...defaults(mode),gridN:.12345};
  const original=draw(mode,p).arrows;
  const doubled=draw(mode,{...p,gridN:p.gridN*2}).arrows;
  for(let j=0;j<original.length;j++){near(original[j].x,doubled[j].x);near(original[j].y,doubled[j].y);near(original[j].len,2*doubled[j].len);}
  const manual={...p,gridN:1e-6};assert.equal(mode.gridOverflow(manual),true);
  mode.recommendGrid(manual);assert.equal(mode.gridOverflow(manual),false);
  assert.ok(draw(mode,manual).labels.includes('1マス = '+manual.gridN+' N'));
  for(const a of mode.actionButtons.filter(a=>a.problemPreset)){const q={...p,gridN:1e-6};a.run(q);assert.ok(q.gridN>1e-6);assert.equal(mode.gridOverflow(q),false);}
  assert.equal(mode.controls.find(c=>c.id==='gridN').numericOnly,true);
 }
 assert.equal(modes(13)[1].recommendGrid,undefined);
});
test('第13〜22講の固定縮尺比較モードは承認済み11件のみ',()=>{
 const expected=['14-4','16-1','16-2','16-3','17-1','17-2','18-3','18-5','19-4','19-5','20-2'];
 const actual=[];
 for(let n=13;n<=22;n++){
  const list=n===22?workModes:modes(n);
  list.forEach((mode,i)=>{if(mode.scalePolicy==='toggle'){
   actual.push(n+'-'+(i+1));const p=defaults(mode);
   // Default and explicit OFF draw identically; ON is a separate scale; preset retains the toggle.
   assert.deepEqual(draw(mode,p).arrows,draw(mode,{...p,recommendedScale:false}).arrows);
   assert.notDeepEqual(draw(mode,{...p,recommendedScale:true}).arrows,draw(mode,p).arrows);
   for(const a of (mode.actionButtons||[]).filter(a=>a.problemPreset)){const q={...p,recommendedScale:true};a.run(q);assert.equal(q.recommendedScale,true);q.recommendedScale=false;a.run(q);assert.equal(q.recommendedScale,false);}
  }});
 }
 assert.deepEqual(actual,expected);
});
test('第13〜22講：各モードの描画と基準目盛り、再生の開始・終了で縮尺一定',()=>{
 let count=0;
 for(let n=13;n<=22;n++)for(const mode of n===22?workModes:modes(n)){
  count++;const p=defaults(mode),t=mode.animation?.key;
  const end=t?{...p,[t]:mode.animation.maxFor?.(p)??mode.controls.find(c=>c.id===t).max}:p;
  for(const on of mode.scalePolicy==='toggle'?[false,true]:[false]){
   const a={...p,recommendedScale:on},b={...end,recommendedScale:on};
   draw(mode,a);draw(mode,b);
   if(mode.vectorScales){
    const initial=mode.vectorScales(a),last=mode.vectorScales(b);assert.deepEqual(initial,last,mode.title);
    for(const r of initial)assert.ok(Number.isFinite(r.scale)&&r.scale>0&&r.value>0&&r.length<=80+1e-8,mode.title);
   }
  }
 }
 assert.equal(count,48);
});
test('第16講②③：固定モードでは最大条件まで同じ縮尺、推奨では力の比率が一定',()=>{
 const [a,b]=modes(16).slice(1,3),p=defaults(a);
 const small=draw(a,p).arrows[0].len,large=draw(a,{...p,L:18}).arrows[0].len;near(large,small*2);
 const max=draw(a,{...p,L0:5,L:60,k:300}).arrows[0].len;near(max,54);
 const q=defaults(b),r=draw(b,q).arrows;near(r[0].len/r[1].len,4/6);
 near(draw(b,{...q,kA:300,kB:300,x:20}).arrows[0].len,54);
 assert.ok(draw(a,{...p,recommendedScale:true}).arrows[0].len>small);
});

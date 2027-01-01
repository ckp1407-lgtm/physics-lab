import test from 'node:test';
import assert from 'node:assert/strict';
import {KELVIN_OFFSET,gasVolumeState,volumeChamber,volumeParticleBounds,createGasParticles} from '../src/gas-particles.js';
import {C} from '../src/draw.js';
import {absoluteZero,pressureTemperature,drawVolumeGraph,drawVolumeParticles} from '../src/lessons/absolute-zero.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const ref=-KELVIN_OFFSET;
function capture(draw,params,ps){
 const calls={lines:[],circles:[],rects:[],texts:[],arrows:[]};
 const d={line:(...a)=>calls.lines.push(a),circle:(...a)=>calls.circles.push(a),rect:(...a)=>calls.rects.push(a),text:(...a)=>calls.texts.push(a),arrow:(...a)=>calls.arrows.push(a)};
 draw(d,params,ps);return calls;
}
test('V-T has only the two approved controls, exact 0 K lower endpoint and no mock data',()=>{
 assert.deepEqual(absoluteZero.controls.map(c=>c.id),['v0','obsTemp']);
 const t=absoluteZero.controls[1];assert.equal(t.min,ref);assert.equal(t.max,100);
 assert.equal(t.step,1);assert.equal(t.stepOrigin,0);assert.deepEqual(t.presets,[ref,-100,-50,0,50,100]);
 const p=pressureTemperature.controls[1];assert.equal(p.min,ref);assert.equal(p.step,1);assert.equal(p.stepOrigin,0);assert.deepEqual(p.presets,t.presets);
 assert.equal(absoluteZero.comparison,undefined);
});
test('V-T at 0 K: zero volume, collapsed piston, particle number remains a parameter',()=>{
 for(const v0 of [.5,1,2]){
  const z=gasVolumeState(v0,ref);
  assert.equal(z.T,0);assert.equal(z.V,0);assert.equal(z.n,Math.round(20*v0));
  const chamber=volumeChamber(z.V);assert.equal(chamber.top,chamber.bottom);
  assert.equal(volumeParticleBounds(chamber).visible,false);
  const d=capture(drawVolumeParticles,{v0,obsTemp:ref},createGasParticles());
  assert.equal(d.circles.length,0);
  assert.equal(d.rects[0][3],0);near(d.rects[1][1]+d.rects[1][3],chamber.bottom);
  assert.ok(d.texts.some(t=>t[2].includes('0 K：')));
  const ps=createGasParticles(),before=structuredClone(ps);absoluteZero.liveMotion.step(ps,{v0,obsTemp:ref},.04);assert.deepEqual(ps,before);
 }
});
test('V-T near absolute zero: finite particle geometry, no marker crosses chamber walls',()=>{
 for(const v0 of [.5,1,2])for(const obsTemp of [ref,-273.10,-270,-260,-250,-200,-100,0,100]){
  const z=gasVolumeState(v0,obsTemp),ch=volumeChamber(z.V),bounds=volumeParticleBounds(ch),ps=createGasParticles();
  for(let i=0;i<50;i++)absoluteZero.liveMotion.step(ps,{v0,obsTemp},.04);
  const d=capture(drawVolumeParticles,{v0,obsTemp},ps);
  assert.equal(d.circles.length,bounds.visible?z.n:0);
  for(const [x,y,r] of d.circles){assert.ok([x,y,r].every(Number.isFinite));assert.ok(x-r>=ch.left-1e-9&&x+r<=ch.right+1e-9&&y-r>=ch.top-1e-9&&y+r<=ch.bottom+1e-9)}
  for(const [x,y,w,h] of d.rects)assert.ok([x,y,w,h].every(Number.isFinite)&&h>=0&&w>=0);
  for(const p of ps)assert.ok(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1);
 }
});
test('V-T observation point is the exact T,V position on the line and follows both sliders',()=>{
 for(const v0 of [.5,1,2])for(const obsTemp of [ref,-260,-100,0,100]){
  const z=gasVolumeState(v0,obsTemp),d=capture(drawVolumeGraph,{v0,obsTemp});
  const dot=d.circles.find(a=>a[3]===C.orange),zero=d.circles.find(a=>a[3]===C.green);
  near(dot[0],76+(obsTemp+300)/420*492);near(dot[1],290-z.V/3*244);
  if(obsTemp===ref){near(dot[0],zero[0]);near(dot[1],zero[1])}
  assert.equal(d.lines.filter(a=>a[4]===C.orange&&a[6]?.length>0).length,2);
  assert.equal(d.lines.filter(a=>a[4]===C.blue&&a[6]?.length>0).length,1);
 }
});
test('V-T readouts stay in sync across full observation range',()=>{
 for(const v0 of [.5,1,2])for(const obsTemp of [ref,-260,-100,0,100]){
  const z=gasVolumeState(v0,obsTemp),r=absoluteZero.readout({v0,obsTemp});
  near(Number(r[0].value),Number(z.T.toFixed(2)));
  near(Number(r[1].value),Number(z.V.toFixed(3)));
  near(Number(r[2].value),z.n);
  near(Number(r[3].value),ref);
 }
});

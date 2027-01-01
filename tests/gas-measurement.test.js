import test from 'node:test';
import assert from 'node:assert/strict';
import {gasExperiment,fitGasData} from '../src/gas-measurement.js';
import {absoluteZero,gasPlotLimits} from '../src/lessons/absolute-zero.js';
const defaults=Object.fromEntries(absoluteZero.controls.map(c=>[c.id,c.value]));
test('volume defaults reproduce lesson 29 worksheet readings',()=>{
 const z=gasExperiment(defaults);
 assert.deepEqual(z.points,[{t:-100,y:.634},{t:-50,y:.817},{t:0,y:1},{t:50,y:1.183},{t:100,y:1.366}]);
 assert.equal(Math.round(z.fit.zero),-273);
 assert.ok(Math.abs(z.fit.a-.00366)<1e-10);
});
test('absolute-zero estimate is derived from supplied readings, not the ideal offset',()=>{
 assert.equal(fitGasData([{t:0,y:2},{t:10,y:2.1},{t:20,y:2.2}]).zero.toFixed(2),'-200.00');
 assert.equal(fitGasData([{t:0,y:2},{t:10,y:1}]).zero,null);
});
test('pressure mode and changes in measurements produce consistent fit and estimates',()=>{
 const p=gasExperiment({...defaults,mode:'pressure',p0:100});
 assert.equal(p.unit,'kPa');assert.equal(p.points[2].y,100);
 assert.equal(Math.round(p.fit.zero),-273);
 const a=gasExperiment({...defaults,range:'narrow',error:3,count:2});
 const b=gasExperiment({...defaults,range:'narrow',error:3,count:5});
 assert.notEqual(a.fit.zero,b.fit.zero);
 assert.equal(a.points.length,2);assert.equal(b.points.length,5);
});
test('all parameter combinations stay finite and fit the plotting domain',()=>{
 for(const mode of ['volume','pressure'])for(const range of ['wide','warm','narrow'])
 for(let count=2;count<=5;count++)for(const error of [0,.1,1,3])
 for(const v0 of [.5,1,2])for(const p0 of [50,100,150]){
  const z=gasExperiment({...defaults,mode,range,count,error,v0,p0});
  const lim=gasPlotLimits(z,true);
  assert.ok(Number.isFinite(z.fit.zero)&&lim.xmin<=z.fit.zero);
  for(const point of z.points)assert.ok(point.y>=0&&point.y<=lim.ymax);
 }
});
test('the teaching stages progressively disclose regression and extrapolation',()=>{
 const r=stage=>absoluteZero.readout({...defaults,stage});
 assert.equal(r('points')[0].value,'未表示');
 assert.notEqual(r('fit')[0].value,'未表示');
 assert.equal(r('fit')[2].value,'未表示');
 assert.equal(r('extend')[3].value,'T = t + 273');
});

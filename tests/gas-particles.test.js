import test from 'node:test';
import assert from 'node:assert/strict';
import {gasVolumeState,gasPressureState,gasSpeed,createGasParticles,stepGasParticles,volumeChamber,particleBounds,pressureChamber} from '../src/gas-particles.js';
import {drawVolumeParticles,drawPressureParticles,pressureTemperature} from '../src/lessons/absolute-zero.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
test('V-T: fixed pressure, volume proportional to absolute temperature and gas amount',()=>{
 for(const v0 of [.5,1,2]){
  const cold=gasVolumeState(v0,-100),hot=gasVolumeState(v0,100);
  near(cold.V/hot.V,cold.T/hot.T);
  assert.equal(cold.n,hot.n);near(gasVolumeState(v0,0).V,v0);
 }
 near(gasVolumeState(2,0).V,2);assert.equal(gasVolumeState(2,0).n,40);
});
test('P-T: fixed volume, pressure proportional to absolute temperature and gas amount',()=>{
 for(const p0 of [50,100,150]){
  const cold=gasPressureState(p0,-273),hot=gasPressureState(p0,200);
  near(cold.P/hot.P,cold.T/hot.T);near(gasPressureState(p0,0).P,p0);
  assert.equal(cold.n,hot.n);assert.equal(cold.n,p0/5);
  near(gasPressureState(p0,-273.15).P,0);
 }
});
test('Particle speed scales with square root of absolute temperature',()=>{
 near(gasSpeed(400)/gasSpeed(100),2);near(gasSpeed(0),0);
 const particles=createGasParticles(),initial=structuredClone(particles);
 stepGasParticles(particles,{T:0,n:40},1,50,50);
 for(let i=0;i<40;i++){near(particles[i].x,initial[i].x);near(particles[i].y,initial[i].y)}
});
test('Chamber particle motion remains bounded and uses all active particles at parameter extremes',()=>{
 for(const v0 of [.5,1,2])for(const t of [-100,0,100]){
  const state=gasVolumeState(v0,t),bounds=particleBounds(volumeChamber(state.V)),ps=createGasParticles();
  assert.ok(bounds.height>0);assert.ok(volumeChamber(state.V).top>50);
  const initial=structuredClone(ps);
  for(let i=0;i<100;i++)stepGasParticles(ps,state,.04,bounds.width,bounds.height);
  for(const p of ps)assert.ok(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1);
  assert.notDeepEqual(ps.slice(0,state.n),initial.slice(0,state.n));
  assert.deepEqual(ps.slice(state.n),initial.slice(state.n));
 }
 const ps=createGasParticles(),b=particleBounds(pressureChamber);
 stepGasParticles(ps,gasPressureState(150,200),10,b.width,b.height);
 for(const p of ps)assert.ok(p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1);
});
test('Both animated views draw the right number of particles inside the actual chamber',()=>{
 for(const v0 of [.5,1,2])for(const obsTemp of [-100,0,100]){
  const s=gasVolumeState(v0,obsTemp),ch=volumeChamber(s.V);
  const circles=[],d={rect(){},line(){},text(){},arrow(){},circle(...args){circles.push(args)}};
  drawVolumeParticles(d,{v0,obsTemp},createGasParticles());
  assert.equal(circles.length,s.n);
  for(const [x,y,r] of circles)assert.ok(x-r>=ch.left&&x+r<=ch.right&&y-r>=ch.top&&y+r<=ch.bottom);
 }
 for(const p0 of [50,100,150])for(const t of [-273,0,200]){
  const circles=[],d={rect(){},line(){},text(){},circle(...args){circles.push(args)}};
  drawPressureParticles(d,{p0,t},createGasParticles());
  assert.equal(circles.length,p0/5);
  for(const [x,y,r] of circles)assert.ok(x-r>=pressureChamber.left&&x+r<=pressureChamber.right&&y-r>=pressureChamber.top&&y+r<=pressureChamber.bottom);
  assert.ok(pressureTemperature.readout({p0,t}).every(x=>!String(x.value).includes('NaN')));
 }
});

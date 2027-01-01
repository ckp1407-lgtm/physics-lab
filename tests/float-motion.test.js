import test from 'node:test';
import assert from 'node:assert/strict';
import {G} from '../src/physics.js';
import {buildFloatMotion,floatMotion,floatPlaybackRate} from '../src/float-motion.js';
const standard={rho:1000,rhoObject:600,w:.8,area:.1,h:1.5,t:0};
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol, a+' != '+b);
test('浮上：初期位置・初期加速度・水面到達・つり合いで静止',()=>{
 const q=buildFloatMotion(standard),a=q.at(0),b=q.at(.3),end=q.at(q.duration);
 near(a.depth,1.5);near(a.velocity,0);near(a.buoyancy,784);near(a.accel,-G*(1000/600-1));
 assert.ok(b.depth<a.depth&&b.velocity<0&&b.drag<0);
 assert.ok(q.minDepth<=-.32);assert.equal(q.reason,'floating');assert.ok(q.duration<10);
 near(end.depth,-.32);near(end.exposed,.32);near(end.submerged,.48);near(end.velocity,0);near(end.net,0);
});
test('中性浮力は水中で静止し、重い物体は観察範囲の終点まで沈む',()=>{
 const n=buildFloatMotion({...standard,rhoObject:1000});assert.equal(n.reason,'neutral');near(n.at(0).depth,1.5);near(n.at(n.duration).velocity,0);
 const n2=buildFloatMotion({...standard,rhoObject:1000,h:-.5});assert.equal(n2.reason,'neutral');assert.ok(n2.at(n2.duration).depth>=0);near(n2.at(n2.duration).velocity,0);
 const s=buildFloatMotion({...standard,rhoObject:1500});assert.equal(s.reason,'sinking');assert.ok(s.at(s.duration).depth>=4);assert.ok(s.at(s.duration).velocity>0);
 assert.ok(s.at(.1).drag>0);near(s.at(0).exposed,0);
});
test('面積に依らない軌道・経過時間に依らないキャッシュ・長い運動の早送り',()=>{
 const a=buildFloatMotion(standard),b=buildFloatMotion({...standard,area:.2});
 near(a.duration,b.duration);near(a.at(1).depth,b.at(1).depth);
 assert.equal(floatMotion(standard),floatMotion({...standard,t:1}));
 const slow={...standard,rho:1300,rhoObject:1250,h:3,w:.2};
 assert.equal(floatMotion(slow).reason,'floating');assert.ok(floatPlaybackRate(slow)>1);
 assert.ok(floatMotion(slow).duration/floatPlaybackRate(slow)<=12);
});
test('極端なパラメータの組み合わせ：有限値・抵抗の向き・浮力・終端を検証',()=>{
 for(const rho of [800,1300])for(const rhoObject of [100,rho-50,rho,rho+50,2000])for(const w of [.2,1.5])for(const h of [-.5,3]){
  const p={...standard,rho,rhoObject,w,h},q=buildFloatMotion(p);
  assert.notEqual(q.reason,'time',JSON.stringify(p));assert.ok(q.duration<=180);
  for(let i=0;i<=30;i++){
   const a=q.at(q.duration*i/30);
   assert.ok(Object.values(a).filter(v=>typeof v==='number').every(Number.isFinite));
   assert.ok(a.submerged>=0&&a.submerged<=w);
   near(a.buoyancy,p.rho*G*p.area*a.submerged,1e-6);
   near(a.net,a.buoyancy-q.equilibrium.weight+a.drag,1e-6);
   assert.ok(a.drag*a.velocity>=-1e-8);
  }
  if(q.equilibrium.state==='floating')near(q.at(q.duration).exposed,q.equilibrium.exposed);
 }
});

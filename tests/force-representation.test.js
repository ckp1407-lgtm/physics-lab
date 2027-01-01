import test from 'node:test';
import assert from 'node:assert/strict';
import lecture,{forceScene,combineForces,splitForce,resultant} from '../src/lessons/force-representation.js';
import {C} from '../src/draw.js';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
const [discovery,composition,decomposition]=lecture.variants;
function draw(sim,params){
 const arrows=[],lines=[],paths=[],texts=[];
 const d={arrow:(...a)=>arrows.push(a),line:(...a)=>lines.push(a),path:(...a)=>paths.push(a),text:(...a)=>texts.push(a),rect(){},circle(){},ground(){}};
 sim.draw(d,{...Object.fromEntries(sim.controls.map(c=>[c.id,c.value])),...params});
 return {arrows,lines,paths,texts};
}

test('第13講①：作用点・力の向き・固定縮尺・力0',()=>{
 for(const [F,angle,px,py] of [[10,0,0,0],[5,90,2,-1],[20,225,-2,1],[8,270,1,1]]){
  const [a]=draw(lecture,{F,angle,px,py}).arrows;
  near(a[0],300+px*20);near(a[1],260-py*20);
  near(a[2]-a[0],10*F*Math.cos(angle*Math.PI/180));
  near(a[1]-a[3],10*F*Math.sin(angle*Math.PI/180));
 }
 assert.equal(draw(lecture,{F:0}).arrows.length,0);
});

test('第13講②：接触している物体と重力、積み重ね時のつり合い、解答表示',()=>{
 for(const [scene,focus,count] of [['desk','A',2],['push','A',3],['wall','A',3],['stack','A',3],['stack','B',3],['stack','C',2]]){
  const p={scene,focus},q=forceScene(p);
  assert.equal(q.forces.length,count);
  assert.equal(draw(discovery,p).arrows.length,0);
  const a=draw(discovery,{...p,revealed:true}).arrows;
  assert.equal(a.length,count);
  for(let i=0;i<count;i++){
   const f=q.forces[i];near(a[i][2]-a[i][0],f.dx);near(a[i][3]-a[i][1],f.dy);
  }
  if(scene==='stack'||scene==='desk')near(q.forces.reduce((s,f)=>s+f.dy,0),0);
  if(scene==='wall'){near(q.forces.reduce((s,f)=>s+f.dx,0),0);assert.ok(q.forces.reduce((s,f)=>s+f.dy,0)>0)}
  assert.equal(discovery.readout(p)[1].value,'未表示');
  assert.equal(discovery.readout({...p,revealed:true})[1].value,String(count));
 }
 const a=forceScene({scene:'stack',focus:'A'}),b=forceScene({scene:'stack',focus:'B'}),c=forceScene({scene:'stack',focus:'C'});
 near(a.forces[1].dy,-48);near(b.forces[1].dy,-32);near(c.forces[1].dy,-16);
 near(a.forces[2].dy,-b.forces[1].dy);near(b.forces[2].dy,-c.forces[1].dy);
});

test('第13講③：合力の正確な成分と角度、平行四辺形・固定縮尺',()=>{
 for(const [f1,a1,f2,a2,net,angle] of [[4,0,3,90,5,36.86989764584402],[6,180,8,270,10,233.13010235415598],[10,90,10,270,0,null],[3,0,7,0,10,0],[2,0,7,180,5,180]]){
  const p={f1,a1,f2,a2},q=combineForces(p);
  near(q.net,net);if(angle===null)assert.equal(q.angle,null);else near(q.angle,angle);
  const r=draw(composition,p);
  const a=r.arrows.find(a=>a[4]===C.blue),b=r.arrows.find(a=>a[4]===C.orange);
  near(Math.hypot(a[2]-a[0],a[3]-a[1]),8*f1);near(Math.hypot(b[2]-b[0],b[3]-b[1]),8*f2);
  const R=r.arrows.find(a=>a[4]===C.green)||r.lines.find(a=>a[4]===C.green);
  if(net===0)assert.equal(R,undefined);else{near(R[2]-R[0],8*q.x);near(R[1]-R[3],8*q.y)}
 }
});

test('第13講④：入力切替、各象限の符号、固定縮尺と0 N',()=>{
 for(const [fx,fy,net,angle] of [[3,4,5,53.13010235415598],[-3,4,5,126.86989764584402],[-3,-4,5,233.13010235415598],[3,-4,5,306.86989764584405],[0,-20,20,270],[0,0,0,null],[20,20,Math.sqrt(800),45]]){
  const p={mode:'components',fx,fy},q=splitForce(p);
  near(q.net,net);if(angle===null)assert.equal(q.angle,null);else near(q.angle,angle);
  const r=draw(decomposition,p),a=r.arrows.find(a=>a[4]===C.blue),b=r.arrows.find(a=>a[4]===C.orange);
  if(fx===0)assert.equal(a,undefined);else near(a[2]-a[0],10*fx);
  if(fy===0)assert.equal(b,undefined);else near(b[1]-b[3],10*fy);
 }
 const polar=splitForce({mode:'polar',F:10,angle:143});near(polar.net,10);near(polar.angle,143);
 assert.deepEqual(resultant(0,0),{x:0,y:0,net:0,angle:null});
});

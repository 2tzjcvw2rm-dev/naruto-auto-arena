const assert=require('node:assert/strict'),T=require('../test-3d/vendor/three.min.js');
global.createArenaTechniqueFX=()=>({inherited:true});
require('../test-3d/hinata-techniques.js');
const originalFx=global.createArenaTechniqueFX(T,null,{id:'konan'},null,2);
assert.deepEqual(originalFx,{inherited:true});
for(const side of ['allyTeam','foeTeam'])for(let k=0;k<3;k++){
 const scene=new T.Scene(),actor=new T.Group(),fighter=new T.Group(),hand=new T.Object3D();
 actor.add(fighter);fighter.add(hand);hand.name='RightHand';hand.position.set(.12,1.17,.44);
 actor.position.set(-1,.0,.3);
 const caster={id:'hinata',side,fighter,actor,home:actor.position.clone()};
 const target={home:k===2?caster.home:new T.Vector3(1,0,-.3)};
 const effect=global.createArenaTechniqueFX(T,scene,caster,target,k);
 const effectNode=scene.children[0],objects=effect.inspect().objects;assert(objects>12,k);
 const tags=['hinata-gentle-palm','hinata-64-palms','hinata-guard-weave'];
 assert.equal(effect.inspect().kind,tags[k]);
 for(const at of [0,280,550,750,860,1100,1390]){
  assert(effect.update(at,0));assert.equal(effect.inspect().elapsedMs,at);assert.equal(effectNode.children.length,objects);
  for(const obj of effectNode.children)assert(obj.position.toArray().every(Number.isFinite));
 }
 const cleanup={geometry:0,material:0};
 const expected={geometry:new Set(effectNode.children.map(o=>o.geometry)).size,material:new Set(effectNode.children.map(o=>o.material)).size};
 for(const a of new Set(effectNode.children.map(x=>x.geometry)))a.addEventListener('dispose',()=>cleanup.geometry++);
 for(const a of new Set(effectNode.children.map(x=>x.material)))a.addEventListener('dispose',()=>cleanup.material++);
 assert(!effect.update(1400,0));assert(!effect.update(1450,0));effect.dispose();
 assert.equal(scene.children.length,0);assert.deepEqual(cleanup,expected);
}
const beats=HinataTechniques.comboTimes;
assert.equal(beats.length,7);assert.equal(beats[0],450);assert.equal(beats[beats.length-1],932);
for(let i=2;i<beats.length;i++)assert(beats[i]-beats[i-1]<beats[i-1]-beats[i-2]);
for(const [i,ms] of HinataTechniques.comboTimes.entries())assert(HinataTechniques.beat(ms,i%2)>HinataTechniques.beat(ms,1-i%2));
assert.equal(HinataTechniques.beat(0,0),0);
console.log('PASS Hinata: three effects on both teams, hand/ground motion, accelerating alternating visual hits, disposal.');

const assert=require('node:assert/strict');
const THREE=require('../test-3d/vendor/three.min.js');
const inherited=()=>({old:true});
global.createArenaTechniqueFX=inherited;
require('../test-3d/obito-combat.js');
const names=['obito-chain-cast','obito-kamui-rift','obito-izanagi-rewind'];
assert.deepEqual(global.createArenaTechniqueFX(THREE,null,{id:'konan'},null,2),{old:true});
for(const side of ['allyTeam','foeTeam'])for(const index of [0,1,2]){
 const direction=side==='allyTeam'?1:-1;
 const scene=new THREE.Scene(),person=new THREE.Group(),targetActor=new THREE.Group();
 const source=new THREE.Mesh(new THREE.BoxGeometry(.4,1,.3),new THREE.MeshBasicMaterial());
 person.add(source);person.position.set(-2*direction,0,0);targetActor.position.set(2*direction,0,.32);
 const caster={id:'obito',side,actor:person,home:person.position.clone(),bodyMeshes:[source]};
 const target={actor:targetActor,home:targetActor.position.clone()};
 let prematureBaseDisposals=0;source.geometry.addEventListener('dispose',()=>prematureBaseDisposals++);
 const fx=global.createArenaTechniqueFX(THREE,scene,caster,target,index);
 const offset=new THREE.Vector3();
 assert.equal(fx.inspect().kind,names[index]);assert.equal(scene.children.length,1);
 const main=scene.children[0],n=fx.inspect().objects;assert(n>=10);
 for(const ms of [0,160,420,740,910,1280]){
  assert(fx.update(ms,0));assert.equal(fx.inspect().elapsedMs,ms);assert.equal(main.children.length,n);
  fx.motion(target,ms,offset);
  assert(Number.isFinite(offset.x)&&Number.isFinite(offset.z));
  const state=main.children.filter(x=>x.isMesh&&x.visible);
  if(ms===740)assert(state.length>5);
 }
 fx.motion(target,823,offset);
 assert(Math.abs(offset.x)>.02);
 assert(index!==2?offset.x*direction<0:offset.x*direction>0);
 // Opposing sides must mirror the same movement, including the rewind.
 if(index===0){
  fx.motion(target,890,offset);
  assert(offset.x*direction<-.95&&offset.y>.2);
 }else if(index===1){
  // The scene restores base scale and roll before sampling victim motion.
  targetActor.scale.setScalar(1.65);targetActor.rotation.z=0;
  fx.motion(target,890,offset);
  assert(offset.y>.3&&targetActor.scale.x<1.2&&targetActor.rotation.z*direction>.5);
  assert(!main.children.some(o=>o.geometry?.type==='PlaneGeometry'));
  fx.update(560,0);
  const ribbons=main.children.filter(o=>o.geometry?.type==='BufferGeometry');
  assert(ribbons.length>=3);
  for(const strand of ribbons){
   strand.geometry.computeBoundingBox();
   const size=strand.geometry.boundingBox.getSize(new THREE.Vector3());
   assert(size.z>.5&&size.y>.5,'the vortex must extend in depth and height');
  }
 }else{
  fx.motion(caster,420,offset);assert(offset.x*direction>.36);
  fx.motion(caster,940,offset);assert(offset.x*direction<-.8);
 }
 let geometryFreed=0;
 main.children.find(x=>x.isMesh).geometry.addEventListener('dispose',()=>geometryFreed++);
 assert(!fx.update(1400,0));assert.equal(scene.children.length,0);assert.equal(geometryFreed,1);
 assert(!fx.update(1700,0));fx.dispose();assert.equal(prematureBaseDisposals,0);
 fx.motion(target,800,offset);assert.equal(offset.lengthSq(),0);
}
const actor=new THREE.Group();
for(const i of [0,1,2]){
 actor.rotation.set(0,0,0);global.ObitoCombat.posture(actor,.56,i,1);assert(Math.abs(actor.rotation.z)>.01);
 actor.rotation.set(0,0,0);global.ObitoCombat.posture(actor,-1,i,1);assert.equal(actor.rotation.x,0);
}
console.log('PASS Obito: distinctive effects, both teams, movement, fallback and resource cleanup.');

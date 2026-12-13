/* Kakashi: rigged clones and procedural techniques, driven only by battle time. */
(function(){
'use strict';
const T=window.THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ease=T.MathUtils.smoothstep;
const durations=[2800,3000,3200],impactTimes=[1750,2040,2300];
function create(scene,slot,target,technique){
 if(technique===1)return DragonEffects.cast(scene,slot,target,false,durations[1],impactTimes[1]);
 if(technique===2)return kamui(scene,slot,target);
 const root=new T.Group();root.name='kakashi-double-chidori';scene.add(root);
 const resources=new Set(),victims=(slot.targets||[target]).filter(Boolean);
 let disposed=false,hit=false,elapsedMs=0;
 const mat=(color,opacity=1,add=true)=>{const m=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});resources.add(m);return m;};
 const mesh=(geo,m,parent=root)=>{resources.add(geo);const o=new T.Mesh(geo,m);parent.add(o);return o;};
 const ice=mat(0xc9faff),blue=mat(0x269fff,.55),smokeMat=mat(0xe9f4ff,.40,false);
 const clone=instantiateHero(slot.actor);clone.name='kakashi-shadow-clone';root.add(clone);
 // Independent skeleton: sharing geometry/textures does not share bone transforms.
 const clonePose=BattlePose.mount(clone,'kakashi');
 const hands=[new T.Group(),new T.Group()];
 for(const h of hands){root.add(h);mesh(new T.SphereGeometry(.12,12,8),ice,h);mesh(new T.SphereGeometry(.24,12,8),blue,h);}
 const boltGeo=new T.BufferGeometry(),positions=new Float32Array(3*2*96);
 boltGeo.setAttribute('position',new T.BufferAttribute(positions,3));resources.add(boltGeo);
 const boltMat=new T.LineBasicMaterial({color:0xc5f7ff,transparent:true,opacity:1,blending:T.AdditiveBlending,depthWrite:false});resources.add(boltMat);
 const bolt=new T.LineSegments(boltGeo,boltMat);bolt.frustumCulled=false;root.add(bolt);
 const smoke=Array.from({length:16},()=>mesh(new T.SphereGeometry(.19,8,6),smokeMat));
 const rings=victims.map(v=>({v,o:mesh(new T.TorusGeometry(.5,.028,5,28),blue)}));
 const initialScale=slot.actor.scale.clone(),dir=slot.side==='allyTeam'?1:-1;
 const minZ=Math.min(...victims.map(v=>v.home.z))-.65,maxZ=Math.max(...victims.map(v=>v.home.z))+.65;
 const nearX=dir>0?Math.min(...victims.map(v=>v.home.x))-1:Math.max(...victims.map(v=>v.home.x))+1;
 const farX=dir>0?Math.max(...victims.map(v=>v.home.x))+1:Math.min(...victims.map(v=>v.home.x))-1;
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;const p=ms/durations[0];
  if(ms>=impactTimes[0]&&!hit){hit=true;for(const v of victims){v.hitAt=slot.effectAt+impactTimes[0];v.hitFrom=slot.home.clone();}const apply=slot.onImpact;slot.onImpact=null;apply?.();}
  if(p>=1){dispose();return false;}
  const spread=ease(p,.18,.34),dash=ease(p,.36,.69),back=ease(p,.77,1);
  const x=T.MathUtils.lerp(slot.home.x,T.MathUtils.lerp(nearX,farX,dash),spread);
  slot.actor.position.x=T.MathUtils.lerp(x,slot.home.x,back);
  slot.actor.position.z=T.MathUtils.lerp(T.MathUtils.lerp(slot.home.z,minZ,spread),slot.home.z,back);
  slot.actor.rotation.y=dir*Math.PI/2;
  slot.fighter.rotation.x=.28*ease(p,.28,.37)*(1-ease(p,.76,.98));
  clone.position.copy(slot.actor.position);clone.position.z=T.MathUtils.lerp(slot.home.z,maxZ,spread);
  clone.rotation.copy(slot.actor.rotation);clone.visible=p>.11&&p<.82;
  clonePose.update(p,0,slot.effectAt+ms);clone.updateMatrixWorld(true);slot.actor.updateMatrixWorld(true);
  for(let i=0;i<2;i++){
   const actor=i?clone:slot.actor,hand=actor.getObjectByName('RightHand');
   if(hand)hand.getWorldPosition(hands[i].position);else hands[i].position.copy(actor.position).add(V(dir*.4,1,0));
   hands[i].visible=p>.22&&p<.77;hands[i].scale.setScalar(.85+.15*Math.sin(ms*.05));
  }
  const a=hands[0].position,b=hands[1].position;
  bolt.visible=p>.30&&p<.76;
  for(let i=0;i<96;i++){
   const branch=Math.floor(i/32),n=i%32,t=n/32,t2=(n+1)/32;
   for(let j=0;j<2;j++){
    const f=j?t2:t,w=Math.sin(f*Math.PI),k=i*6+j*3;
    const jitter=Math.sin((n+j)*7.3+ms*.045+branch*2.1)*(.065+branch*.05)*w;
    positions[k]=T.MathUtils.lerp(a.x,b.x,f)+jitter;
    positions[k+1]=T.MathUtils.lerp(a.y,b.y,f)+Math.cos((n+j)*5+ms*.04)*.09*w;
    positions[k+2]=T.MathUtils.lerp(a.z,b.z,f)+jitter;
   }
  }
  boltGeo.attributes.position.needsUpdate=true;
  for(let i=0;i<smoke.length;i++){
   const out=p>.74,age=out?(p-.74)/.16:(p-.08)/.18,o=smoke[i],angle=i*2.4;
   o.visible=age>0&&age<1;
   o.position.copy(out?clone.position:slot.actor.position);o.position.y=ground+.6+age*.6;
   o.position.x+=Math.cos(angle)*age*.7;o.position.z+=Math.sin(angle)*age*.7;
   o.scale.setScalar(.3+Math.sin(Math.max(0,age)*Math.PI)*1.6);
  }
  for(const {v,o} of rings){const age=(ms-impactTimes[0])/600;o.visible=age>=0&&age<1;o.position.copy(v.home).setY(ground+.7);o.rotation.set(ms*.005,ms*.007,0);o.scale.setScalar(.3+Math.max(0,age)*1.7);}
  return true;
 }
 function dispose(){if(disposed)return;disposed=true;slot.onImpact=null;slot.fighter.rotation.x=0;slot.actor.scale.copy(initialScale);slot.actor.position.x=slot.home.x;slot.actor.position.z=slot.home.z;clonePose.dispose();clone.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.dispose();});scene.remove(root);resources.forEach(r=>r.dispose());}
 return {update,dispose,inspect:()=>({id:'kakashi',technique,kind:'double-chidori',elapsedMs,hit,disposed,victims:victims.length,clone:clone.visible,rig:clonePose.inspect()})};
}
function portal(scene,target,returning=false){
 const root=new T.Group();root.name=returning?'kamui-return':'kamui-distortion';scene.add(root);
 const resources=new Set(),materials=[],spirals=[];
 const dark=new T.MeshBasicMaterial({color:0x080314,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false});resources.add(dark);
 const diskGeo=new T.CircleGeometry(.58,48);resources.add(diskGeo);const disk=new T.Mesh(diskGeo,dark);root.add(disk);
 for(let i=0;i<5;i++){
  const g=new T.BufferGeometry(),p=new Float32Array(80*3);g.setAttribute('position',new T.BufferAttribute(p,3));resources.add(g);
  const m=new T.LineBasicMaterial({color:i%2?0x6a3aa7:0xb997ff,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending});resources.add(m);materials.push(m);
  const line=new T.Line(g,m);line.frustumCulled=false;root.add(line);spirals.push({g,p,line});
 }
 let disposed=false;
 function update(ms,ground){
  if(disposed)return false;const p=ms/(returning?1200:3200);
  if(p>=1){dispose();return false;}
  const size=returning?(1-ease(p,.4,1)):(ease(p,.18,.48)*(1-ease(p,.78,1)));
  root.position.copy(target.home).setY(ground+.9);root.rotation.x=-.25;root.scale.setScalar(.03+1.55*size);root.rotation.z=(returning?-1:1)*ms*.007;
  for(let i=0;i<spirals.length;i++){
   const s=spirals[i];for(let j=0;j<80;j++){const t=j/79,a=t*t*7.4+i*Math.PI*.4,r=.025+t*.89;
    s.p[j*3]=Math.cos(a)*r;s.p[j*3+1]=Math.sin(a)*r;s.p[j*3+2]=-.49*(1-t)+.06*Math.sin(a*3);}
   s.g.attributes.position.needsUpdate=true;
  }
  disk.scale.setScalar(.72+.24*size);
  dark.opacity=.9*size;materials.forEach(m=>m.opacity=.85*size);
  return true;
 }
 function dispose(){if(disposed)return;disposed=true;scene.remove(root);resources.forEach(r=>r.dispose());}
 return {update,dispose};
}
function kamui(scene,slot,target){
 const vortex=portal(scene,target),root=new T.Group();root.name='kakashi-mangekyo';scene.add(root);
 const resources=new Set(),red=new T.MeshBasicMaterial({color:0xff263b,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}),black=new T.MeshBasicMaterial({color:0x180517,side:T.DoubleSide});resources.add(red);resources.add(black);
 const geo=new T.CircleGeometry(.09,32);resources.add(geo);const eye=new T.Mesh(geo,red);root.add(eye);
 const pupilGeo=new T.CircleGeometry(.028,16);resources.add(pupilGeo);const pupil=new T.Mesh(pupilGeo,black);pupil.position.z=.002;root.add(pupil);
 for(let i=0;i<3;i++){const g=new T.TorusGeometry(.038,.008,5,16,Math.PI*1.4);resources.add(g);const tomoe=new T.Mesh(g,black);const a=i*Math.PI*2/3;tomoe.position.set(Math.cos(a)*.035,Math.sin(a)*.035,.003);tomoe.rotation.z=a;root.add(tomoe);}
 let hit=false,disposed=false,elapsedMs=0;
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;const p=ms/durations[2];
  if(ms>=impactTimes[2]&&!hit){hit=true;const f=slot.onImpact;slot.onImpact=null;f?.();}
  if(p>=1){dispose();return false;}
  const head=slot.actor.getObjectByName('Head');slot.actor.updateMatrixWorld(true);
  if(head){head.getWorldPosition(root.position);root.position.z+=.08;}else root.position.copy(slot.actor.position).add(V(0,1.45,.1));
  root.visible=p>.05&&p<.45;root.rotation.z=ms*.002;
  target.kamuiWarp=1-ease(p,.40,.72)*.995;
  vortex.update(ms,ground);
  return true;
 }
 function dispose(){if(disposed)return;disposed=true;slot.onImpact=null;target.kamuiWarp=1;vortex.dispose();scene.remove(root);resources.forEach(r=>r.dispose());}
 return {update,dispose,inspect:()=>({id:'kakashi',technique:2,kind:'kamui',ultimate:'space-time-banishment',victims:1,elapsedMs,hit,disposed})};
}

window.KakashiCombat={durations,impactTimes,create,portal};
})();

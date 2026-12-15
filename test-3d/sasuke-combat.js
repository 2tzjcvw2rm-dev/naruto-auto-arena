/* Sasuke's three original battle techniques. Everything uses the arena battle clock.
   No downloaded effects, extra GLBs, 2D sprites or separate render loops. */
(function(){
'use strict';
const T=window.THREE, smooth=T.MathUtils.smoothstep;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const durations=[2100,2300,3400],impactTimes=[1281,1495,2516];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function create(scene,slot,target,technique){
 if(technique===2)return DragonEffects.cast(scene,slot,target,true,durations[2],impactTimes[2]);
 const root=new T.Group();root.name=['sasuke-goukakyuu','sasuke-chidori','sasuke-kirin'][technique];
 scene.add(root);
 const resources=new Set();
 function material(color,opacity=.85,additive=true){
  const m=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,
   side:T.DoubleSide,blending:additive?T.AdditiveBlending:T.NormalBlending});
  resources.add(m);return m;
 }
 function mesh(geo,mat,parent=root){
  resources.add(geo);const obj=new T.Mesh(geo,mat);parent.add(obj);return obj;
 }
 function line(points,color=.85){
  const geo=new T.BufferGeometry(),positions=new Float32Array(points*6);
  geo.setAttribute('position',new T.BufferAttribute(positions,3));resources.add(geo);
  const mat=new T.LineBasicMaterial({color:color===.85?0xb8f2ff:color,transparent:true,opacity:.94,depthWrite:false,blending:T.AdditiveBlending});
  resources.add(mat);const obj=new T.LineSegments(geo,mat);root.add(obj);
  return {obj,positions,geo};
 }
 const orange=material(0xff6c16,.86),gold=material(0xffc342,.86),
       blue=material(0x37aaff,.82),ice=material(0xc4faff,.94),
       aura=material(0x289bff,.20),embers=material(0x8b2530,.42,false);
 const duration=durations[technique],impactTime=impactTimes[technique];
 const victims=(technique===1?[target]:(slot.targets||[target])).filter(Boolean);
 const origin=V(),destination=V(),toward=V();
 let phase='Prepare',elapsedMs=0,disposed=false,hit=false;
 function midpoint(){
   if(!victims.length){destination.copy(target.home);return destination;}
   destination.set(0,0,0);
   for(const v of victims)destination.add(v.home);
   return destination.multiplyScalar(1/victims.length);
 }
 const group=new T.Group();group.name='sasuke-fireball-body';root.add(group);
 // A coherent spherical flame, not 22 disjointed cones. Two warm cores and
 // a softly displaced procedural shell preserve the silhouette from any angle.
 const fireTrail=[],shock=[],fireParts=[];
 let fireShell=null,fireCore=null,fireMid=null,fireBlast=null,fireShockRing=null,fireBlastCore=null;
 let shellClock=null;
 if(technique===0){
  fireCore=mesh(new T.SphereGeometry(.34,18,14),gold,group);
  fireMid=mesh(new T.SphereGeometry(.57,24,18),orange,group);
  const shellUniforms={uTime:{value:0},uOpacity:{value:1}};
  shellClock=shellUniforms;
  const shellMaterial=new T.ShaderMaterial({
   uniforms:shellUniforms,transparent:true,depthWrite:false,side:T.FrontSide,
   vertexShader:[
    'uniform float uTime;',
    'varying vec3 vLocal; varying vec3 vNormalV; varying vec3 vEye;',
    'void main(){',
    '  vLocal=position;',
    '  float r=sin(position.y*10.0+uTime*3.5+sin(position.x*9.0))*0.025',
    '          +sin(position.z*14.0-uTime*4.1)*0.019;',
    '  vec3 displaced=position+normal*r;',
    '  vec4 eye=modelViewMatrix*vec4(displaced,1.0);',
    '  vNormalV=normalize(normalMatrix*normal);',
    '  vEye=normalize(-eye.xyz);',
    '  gl_Position=projectionMatrix*eye;',
    '}'
   ].join('\n'),
   fragmentShader:[
    'uniform float uTime; uniform float uOpacity;',
    'varying vec3 vLocal; varying vec3 vNormalV; varying vec3 vEye;',
    'void main(){',
    '  float ripple=sin(vLocal.x*13.0+uTime*3.1+sin(vLocal.y*10.0))',
    '          *cos(vLocal.y*11.0-uTime*3.7+vLocal.z*7.0);',
    '  float edge=1.0-max(0.0,dot(normalize(vNormalV),normalize(vEye)));',
    '  float heat=clamp(0.78-edge*0.46+ripple*0.16,0.0,1.0);',
    '  vec3 crimson=vec3(0.66,0.065,0.014);',
    '  vec3 orangeFire=vec3(1.0,0.30,0.022);',
    '  vec3 warmGold=vec3(1.0,0.69,0.18);',
    '  vec3 color=mix(crimson,orangeFire,smoothstep(0.06,0.69,heat));',
    '  color=mix(color,warmGold,smoothstep(0.55,1.0,heat)*0.5);',
    '  float opacity=clamp((0.72-edge*0.28+ripple*0.09)*uOpacity,0.0,0.92);',
    '  gl_FragColor=vec4(color,opacity);',
    '}'
   ].join('\n')
  });
  resources.add(shellMaterial);
  fireShell=mesh(new T.SphereGeometry(.75,28,20),shellMaterial,group);
  // A faint surrounding heat halo keeps the projectile large, but not spiky.
  const haze=mesh(new T.SphereGeometry(.86,18,12),embers,group);
  haze.material.depthTest=true;
  // Six overlapping soft tongues trail backwards; they never protrude as sharp spikes.
  const tailMaterial=material(0xff8a1c,.23);
  for(let i=0;i<6;i++){
   const tail=mesh(new T.SphereGeometry(.26,10,8),tailMaterial);
   tail.name='sasuke-fire-wake';
   fireTrail.push(tail);
  }
  fireBlast=new T.Group();fireBlast.name='sasuke-fireball-impact';root.add(fireBlast);
  const bloom=material(0xff6813,.22),impactGold=material(0xffe1a0,.56);
  const blastGlow=mesh(new T.SphereGeometry(1,16,12),bloom,fireBlast);
  fireBlastCore=mesh(new T.SphereGeometry(1,14,10),impactGold,fireBlast);
  fireBlastCore.name='sasuke-fireball-burst';
  fireShockRing=mesh(new T.TorusGeometry(1,.07,6,36),orange,fireBlast);
  fireShockRing.rotation.x=-Math.PI/2;
  shock.push(blastGlow,fireBlastCore);
 }
 const orb=new T.Group();root.add(orb);
 let lightning=null;
 const streaks=[];
 if(technique===1){
  mesh(new T.IcosahedronGeometry(.15,2),ice,orb);
  mesh(new T.SphereGeometry(.24,12,8),aura,orb);
  const halos=[];
  for(let i=0;i<5;i++){const h=mesh(new T.TorusGeometry(.20+i*.036,.008,4,24),i%2?blue:ice,orb);h.rotation.set(i*.73,i*.54,i*.31);halos.push(h);}
  lightning=line(144);lightning.obj.frustumCulled=false;
  for(let i=0;i<11;i++)streaks.push(mesh(new T.IcosahedronGeometry(.035,0),i%2?ice:blue));
  shock.push(...halos);
 }
 const rings=[];
 const burstMat=material(technique===0?0xff9c34:0x76dfff,.42);
 const targets=technique===1?[target]:victims;
 for(let i=0;i<targets.length;i++){
  const g=new T.Group();root.add(g);
  const ring=mesh(new T.TorusGeometry(1,.046,5,32),technique===0?orange:blue,g);
  ring.rotation.x=-Math.PI/2;
  const flash=mesh(new T.IcosahedronGeometry(1,1),burstMat,g);
  const halo=mesh(new T.TorusGeometry(1,.024,4,28),technique===0?gold:ice,g);
  halo.rotation.set(Math.PI/2,.4,.3);rings.push({g,ring,flash,halo,slot:targets[i]});
 }
 const light=new T.PointLight(technique===0?0xff701a:0x69caff,.85,3.4,2);
 group.add(light);
 const scratch=V();
 function hitOnce(){
  if(hit)return;hit=true;
  for(const v of victims){v.hitAt=slot.effectAt+impactTime;v.hitFrom=slot.home.clone();}
  const apply=slot.onImpact;slot.onImpact=null;
  apply?.();
 }
 function update(ms,ground){
  if(disposed)return false;
  elapsedMs=Math.max(0,ms);const p=elapsedMs/duration;
  // Apply any skipped hit event exactly once at the real impact frame.
  if(elapsedMs>=impactTime)hitOnce();
  if(p>=1){dispose();return false;}
  midpoint();
  const span=scratch.copy(destination).sub(slot.actor.position);span.y=0;
  if(span.lengthSq()<.0001)span.set(slot.side==='allyTeam'?1:-1,0,0);
  span.normalize();toward.copy(span);
  phase=p<.18?'Prepare':p<.50?'Attack':p<.75?'Impact':'Return';
  const end=destination.clone().setY(ground+1.12);
  const wind=smooth(p,.08,.25)*(1-smooth(p,.64,.79));
  if(technique===0){
   // Sasuke's face is about 1.45 units above the visual ground in the
   // existing normalized 1.65-unit rig. The projectile starts JUST in front
   // of the face rather than spawning at his feet or from his chest.
   const mouth=origin.copy(slot.actor.position);
   mouth.y=ground+1.45;
   mouth.addScaledVector(toward,.34);
   const progress=smooth(p,.27,.61);
   const growth=smooth(p,.12,.30);
   const size=(.28+.90*growth)*(1+.018*Math.sin(ms*.012));
   // The projectile touches the enemy team at the SAME moment as the AoE damage.
   group.visible=p>=.09&&p<impactTime/duration;
   group.position.copy(mouth).lerp(end,progress);
   group.scale.setScalar(size);
   group.rotation.y=ms*.00065;group.rotation.x=.025*Math.sin(ms*.005);
   if(shellClock){
    shellClock.uTime.value=ms*.001;
    shellClock.uOpacity.value=clamp(smooth(p,.08,.16)*(1-smooth(p,.585,.62)));
   }
   fireCore.scale.setScalar(1+.035*Math.sin(ms*.010));
   fireMid.rotation.y=-ms*.0008;
   const wakeProgress=Math.max(0,progress);
   for(let i=0;i<fireTrail.length;i++){
    const wake=fireTrail[i],falloff=(i+1)/fireTrail.length;
    wake.visible=p>.28&&p<impactTime/duration&&wakeProgress>.06;
    wake.position.copy(mouth).lerp(group.position,clamp(wakeProgress*(1-falloff*.32)));
    wake.position.addScaledVector(toward,-.18*falloff);
    const scale=(.38+(1-falloff)*.62)*(1+.05*Math.sin(ms*.013+i));
    wake.scale.set(scale,scale*.75,scale*1.14);
   }
   const blastAge=clamp((p-impactTime/duration)/.24);
   fireBlast.visible=p>=impactTime/duration&&p<.88;
   if(fireBlast.visible){
    fireBlast.position.copy(end);
    fireBlast.scale.setScalar(.10+1.60*smooth(blastAge,0,1));
    fireBlastCore.scale.setScalar(.32+(.24*Math.sin(blastAge*Math.PI)));
    fireShockRing.scale.setScalar(.30+1.6*smooth(blastAge,.03,.90));
    fireBlast.rotation.y=ms*.0005;
    const fade=1-smooth(p,.72,.88);
    fireBlastCore.material.opacity=.56*fade;
    shock[0].material.opacity=.22*fade;
    fireShockRing.visible=fade>.01;
   }
   light.intensity=(p<impactTime/duration?.68:1.5)*(1+.08*Math.sin(ms*.016))*(1-smooth(p,.78,.91));
   light.distance=technique===0?5.5:light.distance;
    }else if(technique===1){
   const hand=slot.motion?.palm?slot.motion.palm(origin):slot.actor.localToWorld(V(-.38,.25,.27));
   if(!slot.motion?.palm)hand.y=ground+1.04;
   orb.visible=p>.08&&p<.72;
   orb.position.copy(hand);orb.scale.setScalar(.22+.78*smooth(p,.08,.29)*(1-smooth(p,.69,.76)));
   orb.rotation.set(ms*.017,ms*.025,ms*.011);
   const pos=lightning.positions;
   // Each fork shares a branch node. Alternate grounding, streaming
   // backwards during the approach, then arcing across the target.
   const tick=Math.floor(ms/53),load=smooth(p,.11,.28),rush=smooth(p,.24,.34)*(1-smooth(p,.46,.59));
   const strike=smooth(p,.54,.65),discharge=1-smooth(p,.67,.79);
   for(let j=0,n=0;j<12;j++){
    const angle=j*2.4+.36*Math.sin(tick+j),r=load*discharge*(.52+.14*Math.sin(j+tick)+strike*.55);
    const dx=toward.x*(strike*.92-1.74*rush+.36*Math.cos(angle));
    const dy=j%3===0&&p<.31?ground+.05-hand.y:r*Math.sin(angle);
    const dz=r*Math.cos(angle)+toward.z*(strike*.92-1.74*rush);
    let x=hand.x,y=hand.y,z=hand.z;
    for(let i=1;i<=9;i++){
     const f=i/9,t=tick*31+j*35+i*17,w=.15*load*discharge;
     pos[n++]=x;pos[n++]=y;pos[n++]=z;
     pos[n++]=x=hand.x+dx*f+w*Math.sin(t);
     pos[n++]=y=hand.y+dy*f+w*Math.cos(t*3.4);
     pos[n++]=z=hand.z+dz*f+w*Math.sin(t*1.8);
     if(i%3===2){
      pos[n++]=x;pos[n++]=y;pos[n++]=z;
      pos[n++]=x+dx*.15;pos[n++]=y+w*2*Math.sin(t);pos[n++]=z+w*2*Math.cos(t);
     }
    }
   }
   lightning.obj.visible=p>.11&&p<.79;lightning.geo.attributes.position.needsUpdate=true;
   for(let i=0;i<streaks.length;i++){
    const t=i*.13+ms*.012,v=streaks[i];
    v.visible=p>.24&&p<.76;
    v.position.set(hand.x-toward.x*(i%5)*.29,hand.y+Math.sin(t*1.4)*.14,hand.z+Math.cos(t)*.18);
    v.rotation.z=.22*Math.cos(t);
    v.scale.set(1+6*rush,.74,.74);
   }
   light.intensity=load*discharge*(1.1+.35*Math.sin(ms*.030)+strike*1.7);
   group.position.copy(hand); // light stays near the Chidori hand
  }
  for(const v of rings){
   const a=smooth(p,impactTime/duration,(impactTime+300)/duration);
   const fade=1-smooth(p,(impactTime+310)/duration,.99);
   v.g.visible=p>=impactTime/duration;
   v.g.position.copy(v.slot.home).setY(ground+.15);
   v.ring.scale.setScalar(.12+1.35*a);
   v.halo.scale.setScalar(.12+.83*a);
   burstMat.opacity=.48*(1-a)+.09*fade;
   v.flash.position.y=.92;v.flash.scale.setScalar(.01+(.36+.18*wind)*fade);
   v.ring.rotation.z=ms*.0012;v.flash.rotation.y=ms*.005;
  }
  return true;
 }
 function dispose(){
  if(disposed)return;disposed=true;slot.onImpact=null;
  scene.remove(root);resources.forEach(r=>r.dispose());resources.clear();
 }
 return {update,dispose,inspect:()=>({id:'sasuke',technique,
  kind:['fireball','chidori','kirin'][technique],
  ultimate:technique===2?'lightning-dragon':null,
  victims:victims.length,phase,elapsedMs,hit,disposed,
  fireball:technique===0?{shape:'solid-procedural-sphere',tongues:0,wake:6,mouthHeight:1.45}:null})};
}
window.SasukeCombat={durations,impactTimes,create};
})();
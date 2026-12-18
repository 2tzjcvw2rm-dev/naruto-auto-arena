/* Sasuke's three original battle techniques. Everything uses the arena battle clock.
   No downloaded effects, extra GLBs, 2D sprites or separate render loops. */
(function(){
'use strict';
const T=window.THREE, smooth=T.MathUtils.smoothstep;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const durations=[2100,2300,3400],impactTimes=[1281,1495,2516];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function createKatonFlame(){
  // The long axis follows the cast. The cross-section faces the battle camera.
  // Distort the outline as well as the heat bands so the flame actually curls.
  const uniforms={time:{value:0},trail:{value:0},burst:{value:0},fade:{value:1}};
  const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms,
   vertexShader:`
    varying vec2 q;
    void main(){
     q=position.xy;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 q;
    uniform float time,trail,burst,fade;
    float hash(vec2 p){
     vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
     h+=dot(h,h.yzx+33.33);
     return fract((h.x+h.y)*h.z);
    }
    float noise(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
    }
    void main(){
     vec2 p=q;
     float back=max(0.,-p.x);
     p.y-=.035*back*back+.08*sin(6.*p.x+time*10.)*min(back,1.);
     vec2 stream=p*vec2(2.6,4.8)+vec2(time*5.,-time*2.);
     float billow=noise(stream);
     float eddy=noise(stream*2.3+billow*1.8-time);
     float churn=(billow-.5)*.48+(eddy-.5)*.32+(noise(stream*5.)-.5)*.13;
     float angle=atan(p.y,p.x+.0001);
     float tips=pow(.5+.5*sin(angle*13.+time*9.+billow*6.),3.);
     float radius=length(p);
     float body=.87-radius+churn+tips*(.14+.32*burst);
     float wake=.69-abs(p.y)-.21*back+churn*1.46;
     wake=min(wake,min(-p.x-.12,trail-back+.09*eddy));
     float heat=max(body,wake);
     float alpha=smoothstep(-.065,.015,heat);
     float halo=.36*exp(-5.*abs(heat))*smoothstep(-.55,0.,heat);
     vec3 col=mix(vec3(.84,.075,.012),vec3(1.,.37,.015),smoothstep(.0,.18,heat));
     col=mix(col,vec3(1.,.72,.045),smoothstep(.15,.36,heat));
     col=mix(col,vec3(1.,.97,.57),smoothstep(.34,.57,heat));
     col=mix(col,vec3(1.,1.,.91),smoothstep(.55,.85,heat));
     float edge=min(min(q.x+3.6,1.8-q.x),1.8-abs(q.y));
     gl_FragColor=vec4(col,fade*max(alpha,halo)*smoothstep(0.,.28,edge));
    }`
  });

  const flame=new T.Mesh(new T.PlaneBufferGeometry(5.4,3.6).translate(-.9,0,0),mat);
  flame.name='katon-flame';
  return flame;
}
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
       aura=material(0x289bff,.20);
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
 const shock=[];
 let flame,embers,flash;
 const pose=new T.Object3D();
 if(technique===0){
  flame=createKatonFlame();
  resources.add(flame.geometry);resources.add(flame.material);group.add(flame);
  const sparkMat=material(0xffad24,1,false);
  sparkMat.color.convertSRGBToLinear();
  const shard=new T.OctahedronBufferGeometry(1);
  embers=new T.InstancedMesh(shard,sparkMat,44);
  resources.add(shard);resources.add(embers);root.add(embers);embers.frustumCulled=false;
  flash=mesh(new T.CircleBufferGeometry(1,32),material(0xffe5a1));
  flash.name='sasuke-fireball-impact';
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
   const mouth=origin.copy(slot.actor.position).setY(ground+1.45).addScaledVector(toward,.28);
   const flight=smooth(ms,490,impactTime);
   const grow=smooth(ms,406,866);
   const age=clamp((ms-impactTime)/525);
   const fade=1-smooth(age,.28,1);
   phase=ms<290?'Prepare':ms<620?'Exhale':ms<impactTime?'Flight':age<1?'Impact':'Return';
   const radius=.09+.93*grow+.6*smooth(age,0,.8);
   group.visible=ms>=290&&age<1;
   group.position.copy(mouth).lerp(end,flight).addScaledVector(toward,1.05*smooth(ms,295,650)*(1-flight));
   group.rotation.y=Math.atan2(-toward.z,toward.x);
   flame.rotation.x=-.36*Math.sign(toward.x||1);
   flame.scale.set(radius,radius*(.6+.4*grow),1);
   const u=flame.material.uniforms;
   u.time.value=ms*.001;
   u.trail.value=Math.min(3.1,group.position.distanceTo(mouth)/radius)*(1-smooth(age,0,.42));
   u.burst.value=smooth(age,0,.4);u.fade.value=fade;
   flash.visible=hit&&age<.29;
   flash.position.copy(end);flash.scale.setScalar(.45+age*3);
   flash.material.opacity=.54*(1-smooth(age,0,.29));
   embers.visible=ms>340&&age<1;
   for(let i=0;i<embers.count;i++){
    const a=i*2.4,life=(i*.618+ms*.00165)%1;
    const drift=(.2+life)*radius;
    pose.position.copy(group.position);
    if(hit){
     const reach=.55+age*(1.5+i%7*.39);
     pose.position.x+=reach*Math.cos(a);
     pose.position.y+=reach*Math.sin(a)+age*.53;
     pose.position.z+=Math.cos(i)*reach*.67;
    }else{
     pose.position.addScaledVector(toward,-radius*u.trail.value*life);
     pose.position.y+=Math.sin(a)*drift+life*grow*.59;
     pose.position.z+=Math.cos(a)*drift;
    }
    const size=(.018+.023*(i%4)/3)*fade*grow;
    pose.scale.set(size*(hit?5:3),size,size);
    pose.rotation.z=hit?a:-.31*Math.sign(toward.x)+.34*Math.sin(a);
    pose.updateMatrix();embers.setMatrixAt(i,pose.matrix);
   }
   embers.instanceMatrix.needsUpdate=true;
   light.intensity=(hit?1.1:.68)*grow*fade;light.distance=5.5;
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
   burstMat.opacity=technique===0?.17*(1-a):.48*(1-a)+.09*fade;
   v.flash.position.y=.92;v.flash.scale.setScalar(.01+(technique===0?.24:.36+.18*wind)*fade);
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
  fireball:technique===0?{shape:'turbulent-flame',heatBands:5,tongues:13,sparks:embers.count,mouthHeight:1.45}:null})};
}
window.SasukeCombat={durations,impactTimes,create,createKatonFlame};
})();
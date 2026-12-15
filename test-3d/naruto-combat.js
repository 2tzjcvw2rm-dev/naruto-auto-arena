/* Naruto's original unskinned mesh: baked articulated poses, shared by clones.
   Eight position targets fit the existing Three.js WebGL1 morph budget.
   No texture/source geometry changes; no per-vertex work during a frame. */
(function(){
'use strict';
const T=window.THREE, V=(x,y,z)=>new T.Vector3(x,y,z), smooth=T.MathUtils.smoothstep;
const names=['guard','seal','runA','runB','punch','kick','hold','throw'];
const cache=new WeakMap();
function arm(side,hand){
 const shoulder=V(side*.174,1.473,-.010),elbow=V(side*.369,1.241,-.012),wrist=V(side*.532,1.050,-.008);
 const end=V(...hand),line=end.clone().sub(shoulder),len=line.length();line.normalize();
 const upper=shoulder.distanceTo(elbow),lower=elbow.distanceTo(wrist);
 const along=(len*len+upper*upper-lower*lower)/(2*len);
 const bend=V(side,-.5,-.7);bend.addScaledVector(line,-bend.dot(line)).normalize();
 const joint=shoulder.clone().addScaledVector(line,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)));
 const q1=new T.Quaternion().setFromUnitVectors(elbow.clone().sub(shoulder).normalize(),joint.clone().sub(shoulder).normalize());
 const q2=new T.Quaternion().setFromUnitVectors(wrist.clone().sub(elbow).normalize(),end.clone().sub(joint).normalize());
 return {shoulder,elbow,wrist,end,joint,q1,q2};
}
function spec(name){
 let hands=[[-.23,1.29,.32],[.23,1.30,.33]],legs=[.10,-.10],knees=[.15,.15];
 if(name==='seal')hands=[[-.045,1.36,.31],[.045,1.36,.33]];
 if(name==='runA'||name==='runB'){
  const s=name==='runA'?1:-1;hands=[[-.26,1.15,s*.35],[.26,1.15,-s*.35]];legs=[s*.60,-s*.60];knees=[s>0?.8:.18,s>0?.18:.8];
 }
 if(name==='punch')hands=[[-.22,1.30,.22],[.20,1.39,.55]];
 if(name==='kick'){legs=[.05,-1.15];knees=[.18,.12];hands=[[-.35,1.27,.10],[.30,1.32,.26]];}
 if(name==='hold')hands=[[-.20,1.33,.33],[.24,1.22,.46]];
 if(name==='throw'){hands=[[-.37,1.31,.24],[.24,1.98,.08]];legs=[.34,-.25];knees=[.38,.15];}
 return {arms:[arm(-1,hands[0]),arm(1,hands[1])],legs,knees};
}
function bake(source){
 if(cache.has(source))return cache.get(source);
 const geo=source.clone(),src=source.attributes.position;
 geo.morphAttributes={position:[]};
 for(const name of names){
  const pose=spec(name),out=new Float32Array(src.count*3),p=V(0,0,0),a=V(0,0,0),b=V(0,0,0);
  for(let i=0;i<src.count;i++){
   p.fromBufferAttribute(src,i);const original=p.clone(),x=Math.abs(p.x),side=p.x<0?-1:1,k=side<0?0:1;
   const weight=smooth(x,.14,.25)*smooth(p.y,.87,1.02)*(1-smooth(p.y,1.49,1.64));
   if(weight>0){const r=pose.arms[k];a.copy(p).sub(r.shoulder).applyQuaternion(r.q1).add(r.shoulder);
    b.copy(p).sub(r.elbow).applyQuaternion(r.q2).add(r.joint);
    a.lerp(b,smooth(x,.31,.41));p.lerp(a,weight);}
   const leg=(1-smooth(original.y,.83,1.01))*smooth(x,.035,.10);
   if(leg>0){a.copy(original);const hip=V(side*.12,.96,0),knee=V(side*.14,.52,.01);
    if(original.y<.57){b.copy(a).sub(knee).applyAxisAngle(V(1,0,0),pose.knees[k]).add(knee);a.lerp(b,1-smooth(original.y,.47,.59));}
    a.sub(hip).applyAxisAngle(V(1,0,0),pose.legs[k]).add(hip);p.lerp(a,leg);}
   out.set([p.x,p.y,p.z],i*3);
  }
  geo.morphAttributes.position.push(new T.Float32BufferAttribute(out,3));
 }
 geo.morphTargetsRelative=false;geo.computeBoundingBox();geo.computeBoundingSphere();cache.set(source,geo);cache.set(geo,geo);return geo;
}
function mount(figure){
 const meshes=[],materials=[];figure.traverse(m=>{if(!m.isMesh||!m.geometry.attributes.position)return;
  const material=source=>{const result=source.clone();result.morphTargets=true;result.needsUpdate=true;materials.push(result);return result;};
  m.material=Array.isArray(m.material)?m.material.map(material):material(m.material);
  m.geometry=bake(m.geometry);m.updateMorphTargets();m.frustumCulled=false;meshes.push(m);});
 const scale=figure.scale.y;
 function blend(a,b,t){for(const m of meshes){m.morphTargetInfluences.fill(0);m.morphTargetInfluences[names.indexOf(a)]=1-t;m.morphTargetInfluences[names.indexOf(b)]+=t;}}
 // Keep the weights normalized when blending the stride over a hand pose.
 function stride(amount,cycle){
  const lead=.5+.5*Math.sin(cycle);
  for(const m of meshes){
   const w=m.morphTargetInfluences;
   for(let i=0;i<w.length;i++)w[i]*=1-amount;
   w[2]+=amount*lead;w[3]+=amount*(1-lead);
  }
 }
 const motion=function(dt,now,active,p=-1,technique=0){
  blend('guard','guard',0);
  if(p>=0&&technique<2){
   const orb=technique===1;
   if(orb)blend('guard','hold',smooth(p,.02,.18)*(1-smooth(p,.76,.92)));
   else blend('guard','seal',smooth(p,0,.10)*(1-smooth(p,.16,.24)));
   if(p>=.51&&p<.77)blend(orb?'hold':'guard','punch',orb?
     smooth(p,.53,.62)*(1-smooth(p,.67,.76)):smooth(p,.62,.70)*(1-smooth(p,.71,.77)));
   const rush=orb?smooth(p,.28,.33)*(1-smooth(p,.46,.51)):smooth(p,.22,.26)*(1-smooth(p,.39,.43));
   const retreat=smooth(p,.77,.82)*(1-smooth(p,.94,.99));
   stride((orb?.54:1)*rush+retreat,p*durations[technique]*.032);
  }
  if(p>=0&&technique===2){
   if(p<.18)blend('guard','seal',smooth(p,.01,.08)*(1-smooth(p,.13,.18)));
   else if(p<.45)blend('guard','hold',smooth(p,.18,.25));
   else if(p<.56)blend('hold','throw',smooth(p,.45,.555));
   else if(p<.70)blend('throw','punch',smooth(p,.56,.635));
   else blend('punch','guard',smooth(p,.70,.94));
  }
  figure.scale.y=scale*(1+.004*Math.sin(now*.002));figure.rotation.x=.012*Math.sin(now*.0014);figure.rotation.y=.018*Math.sin(now*.0011);
  if(p>=0&&technique===1){
   const draw=smooth(p,0,.23)*(1-smooth(p,.46,.6)),drive=smooth(p,.47,.62)*(1-smooth(p,.69,.94));
   figure.rotation.y+=.42*draw-.55*drive;
   figure.rotation.x+=.16*draw+.22*drive-.14*Math.sin(Math.PI*smooth(p,.77,.98));
  }
  if(p>=0&&technique===2){figure.rotation.y+=.57*smooth(p,.43,.55)-.87*smooth(p,.56,.63)+.30*smooth(p,.70,.96);figure.rotation.x+=.10*smooth(p,.58,.65)*(1-smooth(p,.70,.96));}
 };
 motion.stride=stride;
 const palms=names.map(name=>{const a=spec(name).arms[1];return V(.579,.999,-.006).sub(a.elbow).applyQuaternion(a.q2).add(a.joint)});
 motion.hand=out=>{
  out.set(0,0,0);const weights=meshes[0]?.morphTargetInfluences||[1];
  for(let i=0;i<names.length;i++){if(!weights[i])continue;out.addScaledVector(palms[i],weights[i]);}
  // Original model coordinates, through the normalizing offset and actor yaw.
  const model=figure.children[0]?.children[0];figure.updateWorldMatrix(true,true);if(model)model.localToWorld(out);else figure.localToWorld(out);return out;
 };
 motion.blend=blend;motion.dispose=()=>materials.forEach(m=>m.dispose());motion.inspect=()=>({id:'naruto',articulated:true,poses:names});
 return motion;
}
const durations=[2400,2300,3600],comboTimes=[1152,1416,1680];
function createClones(scene,slot,target){
 const root=new T.Group();root.name='naruto-kage-bunshin';scene.add(root);
 const clones=[];for(let i=0;i<2;i++){
  const actor=new T.Group(),figure=slot.fighter.clone(true);actor.add(figure);actor.scale.copy(slot.actor.scale);root.add(actor);
  clones.push({actor,figure,motion:mount(figure),side:i?1:-1});
 }
 const geo=new T.IcosahedronGeometry(1,1),mat=new T.MeshBasicMaterial({color:0xf5faff,transparent:true,opacity:.65,depthWrite:false});
 const smoke=Array.from({length:24},()=>{const m=new T.Mesh(geo,mat);root.add(m);return m;});
 const hitMat=new T.MeshBasicMaterial({color:0xfff0b5,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending});
 const ringGeo=new T.TorusGeometry(1,.035,5,24),ring=new T.Mesh(ringGeo,hitMat);root.add(ring);
 let disposed=false,next=0,phase='Prepare',elapsedMs=0;
 const hits=comboTimes.map(t=>t/durations[0]),direction=new T.Vector3().subVectors(target.home,slot.home).setY(0).normalize();
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;const p=ms/2400;
  // Consume every crossed event even when a slow frame skips several hits.
  while(next<hits.length&&p>=hits[next]){target.hitAt=slot.effectAt+hits[next]*2400;target.hitFrom=slot.home.clone();slot.onImpact?.(1/3);next++;}
  if(p>=1){slot.onImpact=null;dispose();return false;}
  phase=p<.22?'Prepare':p<.43?'Attack':p<.74?'Hit':'Return';
  for(let i=0;i<2;i++){
   const c=clones[i],hit=hits[i],advance=smooth(p,.22+i*.025,.43+i*.025);
   c.actor.visible=p>=.16&&p<.79;c.actor.quaternion.copy(slot.actor.quaternion);
   const start=slot.home.clone().add(new T.Vector3(0,0,c.side*.65));
   const end=target.home.clone().addScaledVector(direction,-.62).add(new T.Vector3(0,0,c.side*.38));
   c.actor.position.copy(start).lerp(end,advance);c.actor.position.y=slot.actor.position.y;
   c.motion(0,ms+i*95,false);
   const run=smooth(p,.17,.23)*(1-smooth(p,hit-.11,hit-.052));
   c.motion.blend('guard',i?'kick':'punch',smooth(p,hit-.055,hit)*(1-smooth(p,hit+.015,hit+.085)));
   c.motion.stride(run,ms*.032+i*2);
   c.figure.rotation.x=.17*run;c.figure.rotation.y=(i?-.22:.22)*Math.sin(Math.PI*smooth(p,hit-.055,hit+.08));
  }
  const spawn=p<.4,age=spawn?(p-.13)/.16:(p-.76)/.17;
  mat.opacity=.7*(1-Math.max(0,age));
  smoke.forEach((m,i)=>{m.visible=age>=0&&age<=1;const c=clones[i%2],angle=i*2.399;
   m.position.copy(c.actor.position);m.position.y=ground+.5+(i%4)*.22+age*.45;
   m.position.x+=Math.cos(angle)*(.12+age*.65);m.position.z+=Math.sin(angle)*(.12+age*.65);m.scale.setScalar(.15+age*.23);});
  const last=next?hits[next-1]:-1,ageHit=(p-last)/.085;ring.visible=next>0&&ageHit>=0&&ageHit<1;
  ring.position.copy(target.home);ring.position.y=ground+1;ring.rotation.y=Math.atan2(direction.x,direction.z);ring.scale.setScalar(.08+ageHit*.5);hitMat.opacity=1-ageHit;
  return true;
 }
 function dispose(){if(disposed)return;disposed=true;scene.remove(root);geo.dispose();mat.dispose();ringGeo.dispose();hitMat.dispose();clones.forEach(c=>c.motion.dispose());}
 return {update,dispose,inspect:()=>({id:'naruto',kind:'clones',technique:0,phase,elapsedMs,clones:2,disposed})};
}
function createRasengan(scene,slot,target){
 const root=new T.Group();root.name='naruto-rasengan';scene.add(root);const resources=new Set();
 function material(color,opacity){const m=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending});resources.add(m);return m;}
 function mesh(geo,mat,parent){resources.add(geo);const m=new T.Mesh(geo,mat);parent.add(m);return m;}
 const blue=material(0x38bfff,.65),white=material(0xdfffff,.9),mist=material(0x5bcfff,.12);
 blue.blending=T.NormalBlending;blue.color.setHex(0x078dd7);
 const orb=new T.Group();root.add(orb);
 mesh(new T.SphereGeometry(.14,16,12),blue,orb);mesh(new T.SphereGeometry(.075,12,8),white,orb);mesh(new T.SphereGeometry(.23,16,12),mist,orb);
 const streams=[];for(let i=0;i<7;i++){const r=mesh(new T.TorusGeometry(.11+i*.015,.008,5,32),i%3?blue:white,orb);r.rotation.set(i*.63,i*.87,i*.4);streams.push(r);}
 const light=new T.PointLight(0x35bfff,.8,2.4,2);orb.add(light);
 const burst=new T.Group();root.add(burst);mesh(new T.SphereGeometry(1,16,12),mist,burst);
 // A clone shapes the sphere while Naruto holds the core. Reuse the
 // baked targets, then draw both counter-rotating wakes in one buffer.
 const helper=slot.fighter.clone(true),helperMotion=mount(helper),partner=new T.Group();
 root.add(partner);partner.add(helper);partner.scale.copy(slot.actor.scale);
 const dir=target.home.x>slot.home.x?1:-1,palm=V(),tail=V();
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(6*5*36),3);
 resources.add(geo);geo.setAttribute('position',pos);
 const thread=new T.LineBasicMaterial({color:0xb4faff,transparent:true,depthWrite:false});
 resources.add(thread);
 const helix=new T.LineSegments(geo,thread);helix.frustumCulled=false;root.add(helix);
 const winds=Array.from({length:4},(_,i)=>mesh(new T.TorusGeometry(.84,.025,5,32),i%2?blue:white,burst));
 let disposed=false,hit=false,elapsedMs=0,phase='Prepare';
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;const p=ms/2300;
  if(!hit&&p>=.62){hit=true;target.hitAt=slot.effectAt+1426;target.hitFrom=slot.home.clone();slot.onImpact?.();slot.onImpact=null;}
  if(p>=1){dispose();return false;}
  phase=p<.28?'Prepare':p<.62?'Attack':p<.76?'Hit':'Return';
  orb.visible=p>.04&&p<.68;slot.motion.hand(orb.position);orb.scale.setScalar(.1+1.34*smooth(p,.04,.22));
  const form=smooth(p,0,.09)*(1-smooth(p,.23,.32)),spin=ms*.017;
  partner.visible=form>0;
  if(partner.visible){
   partner.position.copy(slot.actor.position);partner.position.x+=dir*.87;partner.position.z-=.47;
   partner.rotation.y=-dir*1.08;
   helperMotion.blend('seal','punch',.52+.36*Math.sin(spin));
   helper.rotation.x=.21*form;helper.rotation.z=.13*Math.cos(spin);
   partner.scale.copy(slot.actor.scale).multiplyScalar(form);
   helperMotion.hand(palm);
  }
  const wave=smooth(p,.62,.88);
  thread.opacity=smooth(p,.01,.08)*(1-smooth(p,.71,.91));
  for(let j=0,n=0;j<5;j++)for(let i=0;i<=36;i++){
   const t=i/36,angle=j*1.257+spin*(j%2?1:-1)+9*t;
   const r=(.22+wave*(.31+t))*Math.sin(t*Math.PI);
   tail.copy(orb.position);
   if(p<.3)tail.lerp(palm,form*t);
   tail.x+=dir*(wave*1.6-.62)*t;tail.y+=r*Math.sin(angle);tail.z+=r*Math.cos(angle);
   if(i)pos.setXYZ(n++,tail.x,tail.y,tail.z);
   if(i<36)pos.setXYZ(n++,tail.x,tail.y,tail.z);
  }
  pos.needsUpdate=true;
  streams.forEach((r,i)=>{r.rotation.x=ms*.009+i*.63;r.rotation.y=ms*.013+i*.87;r.rotation.z=-ms*.011+i*.4;});
  light.intensity=.7+.15*Math.sin(ms*.03);
  burst.visible=p>=.62;burst.position.copy(target.home);burst.position.y=ground+.95;
  const a=1-(1-smooth(p,.62,.88))**3,fade=1-smooth(p,.72,1);burst.scale.setScalar(.1+a*1.05);
  winds.forEach((r,i)=>{r.rotation.set(ms*.014+i,.5*Math.PI,.1*Math.sin(i+ms*.01),'YXZ');
   r.position.x=dir*(a*1.4-.4)*i/3;r.scale.setScalar(1-i*.16);});
  blue.opacity=.65*fade;white.opacity=.9*fade;mist.opacity=.12*fade;
  return true;
 }
 function dispose(){if(disposed)return;disposed=true;helperMotion.dispose();scene.remove(root);resources.forEach(r=>r.dispose());resources.clear();}
 return {update,dispose,inspect:()=>({id:'naruto',kind:'rasengan',technique:1,phase,elapsedMs,disposed})};
}
function createRasenshuriken(scene,slot,target){
 const root=new T.Group();root.name='naruto-futon-rasenshuriken';scene.add(root);const resources=new Set();
 function material(color,opacity,additive=true){const m=new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,blending:additive?T.AdditiveBlending:T.NormalBlending});resources.add(m);return m;}
 function mesh(geo,mat,parent=root){resources.add(geo);const m=new T.Mesh(geo,mat);parent.add(m);return m;}
 const blue=material(0x39c6ff,.65),white=material(0xe9ffff,.9),mist=material(0x65d8ff,.13),smokeMat=material(0xf3f9ff,.7,false);
 const orb=new T.Group(),disk=new T.Group();root.add(orb);orb.add(disk);disk.rotation.x=.65;
 // Shade the core by surface angle so the spinning filaments survive bright backgrounds.
 function energy(parent,radius){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},alpha:{value:0}},
   vertexShader:`varying vec3 n;varying vec3 v;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:`uniform float t,alpha;varying vec3 n;varying vec3 v;
    void main(){
     vec3 q=normalize(n);float z=max(0.,dot(q,normalize(v)));
     float swirl=atan(q.y,q.x+.0001)+z*4.-t*7.;
     float bands=pow(.5+.5*sin(swirl*7.+sin(q.y*19.+t*6.)*.9),6.);
     float rim=pow(1.-z,2.);
     vec3 c=mix(vec3(.045,.46,.94),vec3(.52,.96,1.),z*z);
     c+=vec3(.57,.45,.24)*(rim+bands*.73+pow(z,12.));
     gl_FragColor=vec4(c,alpha*(.55+.35*rim+.25*bands));
    }`});
  resources.add(mat);mesh(new T.SphereBufferGeometry(radius,26,18),mat,parent);return mat.uniforms;
 }
 const nucleus=energy(orb,.22);
 const bladeMat=material(0xa8f1ff,.77,false);
 const rings=[];for(let i=0;i<6;i++){const r=mesh(new T.TorusGeometry(.17+i*.023,.009,5,32),i%2?white:blue,orb);rings.push(r);}
 // Four tapered triangular prisms, not a billboard or a flat image.
 const points=[[-.13,.15,-.035],[.13,.15,-.035],[0,.91,0],[-.13,.15,.035],[.13,.15,.035]];
 const indices=[0,1,2,3,2,4,0,3,4,0,4,1,0,2,3,1,4,2];
 const bladeGeo=new T.BufferGeometry();bladeGeo.setAttribute('position',new T.Float32BufferAttribute(indices.flatMap(i=>points[i]),3));bladeGeo.computeVertexNormals();
 const blades=[];for(let i=0;i<4;i++){const pivot=new T.Group();pivot.rotation.z=i*Math.PI/2;disk.add(pivot);mesh(bladeGeo,bladeMat,pivot);blades.push(pivot);}
 const light=new T.PointLight(0x67dfff,1,3,2);orb.add(light);
 const clones=[];for(let i=0;i<2;i++){const actor=new T.Group(),figure=slot.fighter.clone(true);actor.scale.copy(slot.actor.scale);actor.add(figure);root.add(actor);clones.push({actor,figure,motion:mount(figure),side:i?1:-1});}
 const smokeGeo=new T.IcosahedronGeometry(1,1),smoke=Array.from({length:20},()=>mesh(smokeGeo,smokeMat));
 const trailGeo=new T.SphereGeometry(.09,6,5),trail=Array.from({length:10},()=>mesh(trailGeo,blue));
 const burst=new T.Group();root.add(burst);const sphere=energy(burst,1);
 const winds=[];for(let i=0;i<12;i++){const r=mesh(new T.TorusGeometry(.48+i*.044,.010,5,40),i%4?blue:white,burst);winds.push(r);}
 const flash=mesh(new T.SphereGeometry(.52,12,8),mist,burst);
 const particleGeo=new T.BufferGeometry(),positions=new Float32Array(64*3);particleGeo.setAttribute('position',new T.BufferAttribute(positions,3));resources.add(particleGeo);
 const particleMat=new T.PointsMaterial({color:0xdfffff,size:.045,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});resources.add(particleMat);const particles=new T.Points(particleGeo,particleMat);burst.add(particles);
 let disposed=false,hit=false,phase='Prepare',elapsedMs=0,released=false;const release=V(0,0,0),destination=V(0,0,0),hand=V(0,0,0);
 const shot=new T.PerspectiveCamera(),focus=V(),eye=V(),axis=V(),from=V(),to=V();
 const sign=slot.side==='allyTeam'?1:-1;
 const fog=window.ArenaCuts?.cloud(root,target.home,false);
 const waveMat=material(0x94efff,0),wave=mesh(new T.RingGeometry(.956,1,64),waveMat);
 wave.rotation.x=-Math.PI/2;
 // A single dynamic buffer feeds two braids of wind from the clones' moving palms.
 const streamGeo=new T.BufferGeometry(),streamPos=new Float32Array(2*4*30*6);
 streamGeo.setAttribute('position',new T.BufferAttribute(streamPos,3));resources.add(streamGeo);
 const streamMat=new T.LineBasicMaterial({color:0x8cefff,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 resources.add(streamMat);const streams=new T.LineSegments(streamGeo,streamMat);
 streams.frustumCulled=false;root.add(streams);
 const arcMat=material(0x63cfff,.35);
 for(const b of blades){
  const arc=mesh(new T.RingGeometry(.54,.57,22,1,.48,1.09),arcMat,b);
  arc.rotation.x=.08;
 }
 const dustMat=material(0xac895f,.65,false);
 const debris=new T.InstancedMesh(new T.OctahedronBufferGeometry(1),dustMat,72);
 root.add(debris);resources.add(debris.geometry);debris.frustumCulled=false;
 const matrix=new T.Matrix4();
 function path(out,u){
  out.copy(release).lerp(destination,u);out.y+=.47*Math.sin(u*Math.PI);return out;
 }
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;const p=ms/durations[2],e=(a,b)=>smooth(p,a,b);
  if(!hit&&ms>=2664){hit=true;target.hitAt=slot.effectAt+2664;target.hitFrom=slot.home.clone();slot.onImpact?.();slot.onImpact=null;}
  if(p>=1){dispose();return false;}
  phase=p<.18?'Prepare':p<.60?'Cast':p<.74?'Attack':p<.90?'Hit':'Return';
  const raise=e(.39,.56),grow=e(.16,.44),flight=e(.60,.74),contact=e(.74,.805),fade=1-e(.855,1);
  slot.motion.hand(hand);hand.y+=.11+.24*raise;
  destination.copy(target.home);destination.y=ground+1.05;
  if(p<.60||!released){release.copy(hand);released=p>=.60;}
  path(orb.position,flight);
  orb.visible=p>.16&&p<.77;orb.scale.setScalar(.001+grow*(.82+.61*raise)*(1-e(.736,.77)));
  disk.rotation.set(.93+.28*flight,.34*Math.sin(ms*.004),ms*.018+flight*8);
  blades.forEach(b=>b.scale.setScalar(.001+e(.28,.48)));
  rings.forEach((r,i)=>r.rotation.set(ms*.007+i*.8,ms*.012+i*.9,-ms*.011+i*.6));
  light.intensity=grow*(1.24+.22*Math.sin(ms*.035))*(1-contact);
  const appear=e(.095,.175)*(1-e(.435,.53));
  let n=0;
  for(let i=0;i<2;i++){
   const c=clones[i],side=c.side;
   c.actor.visible=appear>0;c.actor.scale.copy(slot.actor.scale).multiplyScalar(.001+.999*appear);
   axis.set(side*(.52+.29*appear),0,.45).applyQuaternion(slot.actor.quaternion);
   c.actor.position.copy(slot.actor.position).add(axis);
   c.actor.rotation.y=Math.atan2(hand.x-c.actor.position.x,hand.z-c.actor.position.z);
   c.motion(0,ms+i*130,false);c.motion.blend('hold','punch',.44+.4*Math.sin(ms*.011+i*Math.PI));
   c.figure.rotation.x=.12+.09*Math.sin(ms*.009+i);c.figure.rotation.y=.22*Math.sin(ms*.009+i);
   c.motion.hand(from);
   for(let j=0;j<4;j++)for(let k=0;k<30;k++)for(let h=0;h<2;h++){
    const u=(k+h)/30,a=u*11-ms*.013+j*1.57,r=.13*Math.sin(Math.PI*u);
    to.copy(from).lerp(hand,u);to.x+=Math.sin(a)*r;to.y+=Math.cos(a)*r;to.z+=Math.sin(a)*side*r;
    to.toArray(streamPos,n);n+=3;
   }
  }
  streamGeo.attributes.position.needsUpdate=true;streamMat.opacity=.7*e(.155,.24)*(1-e(.4,.485));
  const age=p<.3?(p-.09)/.135:(p-.411)/.118;
  smokeMat.opacity=.37*Math.sin(Math.PI*Math.max(0,Math.min(1,age)));
  smoke.forEach((m,i)=>{m.visible=age>=0&&age<=1;m.position.copy(clones[i%2].actor.position);m.position.y=ground+.4+(i%4)*.23+age*.4;m.position.x+=Math.cos(i*2.4)*(.1+age*.49);m.position.z+=Math.sin(i*2.4)*(.1+age*.49);m.scale.setScalar(.11+age*.155);});
  trail.forEach((m,i)=>{
   const q=p-i*.004;m.visible=q>=.6&&q<=.74;path(m.position,smooth(q,.60,.74));
   m.scale.setScalar((1.35-i*.1)*smooth(q,.60,.62)*(1-smooth(q,.72,.74)));
  });
  burst.visible=p>=.74;burst.position.copy(destination);burst.scale.setScalar(.04+1.52*contact+.51*e(.805,.94));
  winds.forEach((r,i)=>r.rotation.set(ms*.005+i*.71,-ms*.008+i*.83,ms*.011+i*.31));
  for(let i=0;i<64;i++){const angle=i*2.399+ms*.005,r=.5+(i%7)*.115;positions[i*3]=Math.cos(angle)*r;positions[i*3+1]=Math.sin(angle*1.7)*r;positions[i*3+2]=Math.sin(angle)*r;}
  particleGeo.attributes.position.needsUpdate=true;
  flash.scale.setScalar(.001+Math.sin(Math.PI*e(.74,.84)));
  nucleus.t.value=sphere.t.value=ms*.001;
  nucleus.alpha.value=.99;sphere.alpha.value=fade*.89;
  blue.opacity=.34*fade;white.opacity=.52*fade;mist.opacity=.19*fade;particleMat.opacity=.8*fade;
  const blast=e(.74,.96);
  wave.position.copy(destination).setY(ground+.025);wave.scale.setScalar(.03+3.1*blast);waveMat.opacity=.71*Math.sin(Math.PI*blast);
  fog?.update(ms-1170,ground);
  debris.visible=p>.74;dustMat.opacity=.83*fade;
  if(debris.visible){
   for(let j=0;j<72;j++){
    const u=Math.min(1,(ms-2664)/(530+j%17*21)),a=j*2.4,r=.26+(1.6+j%9*.18)*u;
    const size=(.018+.012*(j%5))*Math.sin(Math.PI*u);
    matrix.makeRotationZ(a+u*9).scale(axis.set(size,size*1.6,size));
    matrix.setPosition(destination.x+r*Math.cos(a),ground+u*(1-u)*(2+j%8*.56),destination.z+r*Math.sin(a));
    debris.setMatrixAt(j,matrix);
   }
   debris.instanceMatrix.needsUpdate=true;
  }
  return true;
 }
 function camera(base){
  const t=elapsedMs,e=(a,b)=>smooth(t,a,b),raise=e(1320,2050),follow=e(2050,2730);
  const w=e(0,345)*(1-e(3000,3600)),angle=sign*(1.26-.89*raise-.48*follow);
  focus.copy(slot.home).setY(destination.y+.04+.67*raise).lerp(orb.position,.30+.70*follow);
  const d=(3.3+1.22*e(300,900)+2.42*raise+2.67*e(2390,2890))*Math.max(1,1.15/base.aspect);
  eye.set(Math.sin(angle),.18-.34*raise+.35*follow,Math.cos(angle)).multiplyScalar(d).add(focus);
  shot.copy(base,false);shot.position.lerp(eye,w);shot.lookAt(focus);shot.quaternion.slerp(base.quaternion,1-w);
  const recoil=.105*e(2664,2690)*(1-e(2690,3050));
  shot.position.x+=recoil*Math.cos(t*.062);shot.position.y+=recoil*Math.sin(t*.077);
  return shot;
 }
 function dispose(){if(disposed)return;disposed=true;scene.remove(root);fog?.dispose();debris.dispose?.();clones.forEach(c=>c.motion.dispose());resources.forEach(r=>r.dispose());resources.clear();}
 return {update,dispose,camera,inspect:()=>({id:'naruto',kind:'wind',ultimate:'rasenshuriken',technique:2,phase,elapsedMs,clones:2,blades:4,disposed})};
}
window.NarutoCombat={mount,names,durations,comboTimes,create(scene,slot,target,technique){return technique===0?createClones(scene,slot,target):technique===1?createRasengan(scene,slot,target):createRasenshuriken(scene,slot,target)}};
})();

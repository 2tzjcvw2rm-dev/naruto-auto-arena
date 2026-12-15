/* Kakashi: rigged clones and procedural techniques, driven only by battle time. */
(function(){
'use strict';
const T=window.THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ease=T.MathUtils.smoothstep;
const durations=[2800,3000,3650],impactTimes=[1750,2040,2300];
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
 // Solve segment directions in world space. The imported rig's axes
 // differ between bones, so an Euler X offset can twist a knee sideways.
 const axis=V(),goal=V(),q=new T.Quaternion(),rot=new T.Quaternion();
 function point(bone,end,x,y,z,w){
  if(!bone||!end||!w)return;
  bone.parent.getWorldQuaternion(q);
  goal.set(x,y,z).normalize().applyQuaternion(q.invert());
  axis.copy(end.position).normalize().applyQuaternion(bone.quaternion);
  rot.setFromUnitVectors(axis,goal).multiply(bone.quaternion);
  bone.quaternion.slerp(rot,w);
 }
 function runner(actor,lane){
  const limbs=['Right','Left'].map((side,i)=>{
   const get=name=>actor.getObjectByName(side+name);
   return {i,hip:get('UpLeg'),knee:get('Leg'),foot:get('Foot'),toe:get('ToeBase'),
    arm:get('Arm'),elbow:get('ForeArm'),hand:get('Hand')};
  });
  const dx=nearX-slot.home.x,dz=lane-slot.home.z,len=Math.hypot(dx,dz)||1;
  return (p,spread,dash,back)=>{
   const distance=len*spread+Math.abs(farX-nearX)*dash;
   const launch=ease(p,.15,.205)*(1-ease(p,.31,.36));
   const drive=ease(p,.33,.38)*(1-ease(p,.65,.71));
   const land=ease(p,.76,.82)*(1-ease(p,.93,1));
   const w=ease(p,.13,.19)*(1-ease(p,.92,1));
   const speed=Math.min(1,launch+drive),angle=Math.atan2(dz,dir*dx)*launch;
   const fx=dir*Math.cos(angle),fz=Math.sin(angle);
   const reach=ease(p,.32,.53)*(1-ease(p,.7,.79));
   for(const {i,hip,knee,foot,toe,arm,elbow,hand} of limbs){
    // Ground stroke spans 0.78 units of a 2.6-unit stride. A single
    // backwards bound returns to formation after the cable breaks.
    const u=(distance/2.6+i*.5)%1, swing=Math.max(0,(u-.30)/.70);
    const lift=Math.sin(Math.PI*swing)*speed;
    const stride=(u<.30?.39-u*2.6:-.39+.78*ease(swing,0,1))*speed;
    const bend=.11+.33*lift+.12*land;
    const thigh=stride+bend+(i?1:-1)*(.09+.19*land);
    const shin=thigh-2*bend;
    point(hip,knee,fx*Math.sin(thigh),-Math.cos(thigh),fz*Math.sin(thigh),w);
    point(knee,foot,fx*Math.sin(shin),-Math.cos(shin),fz*Math.sin(shin),w);
    point(foot,toe,fx,-.18-.44*lift,fz,w);
    const sweep=i?-.58-stride:.14+.85*reach;
    point(arm,elbow,dir*sweep,i?-.58:-.92+.91*reach,i?-.22:.19,w);
    point(elbow,hand,dir*(i?-.38-stride:1),i?.15-stride:.08,.04,w);
   }
   actor.position.y+=.035*speed*Math.abs(Math.sin(distance*Math.PI/1.3))+.43*Math.sin(back*Math.PI);
  };
 }
 const initialScale=slot.actor.scale.clone(),dir=slot.side==='allyTeam'?1:-1;
 const minZ=Math.min(...victims.map(v=>v.home.z))-.65,maxZ=Math.max(...victims.map(v=>v.home.z))+.65;
 const nearX=dir>0?Math.min(...victims.map(v=>v.home.x))-1:Math.max(...victims.map(v=>v.home.x))+1;
 const farX=dir>0?Math.max(...victims.map(v=>v.home.x))+1:Math.min(...victims.map(v=>v.home.x))-1;
 const lead=runner(slot.actor,minZ),follow=runner(clone,maxZ);
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;const p=ms/durations[0];
  if(ms>=impactTimes[0]&&!hit){hit=true;for(const v of victims){v.hitAt=slot.effectAt+impactTimes[0];v.hitFrom=slot.home.clone();}const apply=slot.onImpact;slot.onImpact=null;apply?.();}
  if(p>=1){dispose();return false;}
  const spread=ease(p,.18,.34),dash=ease(p,.36,.69),back=ease(p,.77,1);
  const x=T.MathUtils.lerp(slot.home.x,T.MathUtils.lerp(nearX,farX,dash),spread);
  slot.actor.position.x=T.MathUtils.lerp(x,slot.home.x,back);
  slot.actor.position.z=T.MathUtils.lerp(T.MathUtils.lerp(slot.home.z,minZ,spread),slot.home.z,back);
  slot.actor.rotation.y=dir*Math.PI/2;
  const lean=.19*ease(p,.12,.23)*(1-ease(p,.68,.8))-.09*Math.sin(back*Math.PI);
  slot.fighter.rotation.x=lean;if(clone.children[0])clone.children[0].rotation.x=lean;
  clone.position.copy(slot.actor.position);clone.position.z=T.MathUtils.lerp(slot.home.z,maxZ,spread);
  clone.rotation.copy(slot.actor.rotation);clone.visible=p>.11&&p<.82;
  clonePose.update(p,0,slot.effectAt+ms);
  lead(p,spread,dash,back);follow(p,spread,dash,back);
  clone.updateMatrixWorld(true);slot.actor.updateMatrixWorld(true);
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
 const root=new T.Group(),shot=new T.PerspectiveCamera(),aim=V(),point=V();
 root.name='kamui-collapse';scene.add(root);
 const sign=slot.side==='allyTeam'?1:-1,head=slot.actor.getObjectByName('Head');
 const light=new T.PointLight(0xff243c,0,3);root.add(light);
 // Two radial fields. Keep the outer filaments translucent around the opaque throat.
 function field(fragment){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},strength:{value:0}},
   vertexShader:'varying vec2 pos;void main(){pos=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 pos;uniform float time,strength;
   void main(){float r=length(pos),a=atan(pos.y,pos.x+.00001); ${fragment} }`});
  const mesh=new T.Mesh(new T.PlaneBufferGeometry(2,2),mat);root.add(mesh);return mesh;
 }
 const iris=field(`
  float blade=sin(3.*(a-time*3.+r*2.2));
  float ink=smoothstep(.12,.16,r)*(1.-smoothstep(.4,.44,r))*
   smoothstep(-.6,-.48,blade-abs(r-.27)*6.);
  vec3 col=mix(vec3(.055,.002,.018),vec3(1.,.03,.055),ink);
  col+=vec3(1.,.055,.025)*smoothstep(.42,.51,r);
  gl_FragColor=vec4(col,strength*(1.-smoothstep(.45,1.,r)));`);
 iris.material.depthTest=false;iris.renderOrder=15;
 const gate=field(`
  float phi=a+time*4.+5.*log(.15+r);
  float arm=.5+.5*cos(5.*phi+.31*sin(8.*a+time));
  float silk=pow(arm,5.)*(.6+.4*cos(39.*phi+r*18.));
  float rim=exp(-36.*abs(r-.31));
  vec3 col=vec3(.019,.009,.061)+vec3(.31,.16,.58)*arm*r+
   vec3(.72,.79,1.)*(silk+rim)+vec3(.42,.36,.78)*pow(.5+.5*cos(19.*phi),16.);
  col*=smoothstep(.18,.34,r);
  gl_FragColor=vec4(col,strength*(1.-smoothstep(.49+.32*arm,1.,r)));`);
 const wave=new T.Mesh(new T.RingGeometry(.96,1,64),new T.MeshBasicMaterial({color:0xbbeaff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
 root.add(wave);wave.rotation.x=-Math.PI/2;
 const dust=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0xdbedff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),144);
 root.add(dust);dust.frustumCulled=false;
 const m=new T.Matrix4(),face=V(),offset=V();
 let hit=false,disposed=false,elapsedMs=0;
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;
  if(ms>=impactTimes[2]&&!hit){hit=true;const f=slot.onImpact;slot.onImpact=null;f?.();}
  if(ms>=durations[2]){dispose();return false;}
  const e=(a,b)=>ease(ms,a,b),charge=e(60,780)*(1-e(970,1490)),open=e(810,1620)*(1-e(2120,2640)),blast=e(2260,3190);
  if(head){head.getWorldPosition(face);face.add(offset.set(.039,.083,.118).applyQuaternion(slot.actor.quaternion))}
  else face.copy(slot.actor.position).add(offset.set(0,1.43,0));
  iris.position.copy(face);iris.scale.setScalar(.046*charge);
  gate.position.copy(target.home).setY(ground+.93);gate.position.z-=.19;
  gate.scale.setScalar(1.69*open);
  for(const o of [gate,iris]){
   o.material.uniforms.time.value=ms*.001;o.material.uniforms.strength.value=o===gate?open:charge;
  }
  wave.position.copy(target.home).setY(ground+.04);wave.scale.setScalar(.05+blast*3);
  wave.material.opacity=.8*Math.sin(blast*Math.PI);
  light.position.copy(face).lerp(gate.position,e(870,1390));light.position.z+=.52;
  light.color.set(ms<1150?0xff243c:0x967aff);
  light.intensity=charge*.8+open*2+4*e(2160,2290)*(1-e(2290,2580));
  for(let i=0;i<144;i++){
   const t=(i*.618+ms*(.00079+.0001*(i%6)))%1;
   const a=i*2.4+9*t,r=(1-t)*(i<48?.69:1.92),k=.014*Math.sin(t*Math.PI);
   const origin=i<48?face:gate.position,w=i<48?charge:open;
   m.makeRotationZ(a).scale(offset.set(k*w,k*w*3,k*w));
   m.setPosition(origin.x+r*Math.cos(a),origin.y+r*Math.sin(a)-(i<48?1-t:0),origin.z+.39*Math.sin(a*.8)*r);
   dust.setMatrixAt(i,m);
  }
  dust.instanceMatrix.needsUpdate=true;
  return true;
 }
 const upright=new T.Quaternion();
 let warped=false;
 function restore(){if(warped)target.actor.quaternion.copy(upright);warped=false}
 function pull(v,ms,bounds,ground){
  if(v!==target)return;
  const twist=ease(ms,1140,2300),s=ease(ms,1560,2300),r=.32*Math.sin(Math.PI*twist);
  const roll=twist*twist*4.2*sign;
  // Spin about the torso in world space regardless of team yaw.
  if(!twist)return;
  upright.copy(v.actor.quaternion);warped=true;
  bounds.getCenter(point);point.y+=ground-bounds.min.y;
  v.actor.position.sub(point).applyAxisAngle(offset.set(0,0,1),roll).multiplyScalar(1-.997*s);
  v.actor.rotateOnWorldAxis(offset,roll);
  point.lerp(aim.copy(v.home).setY(ground+.93),s);
  v.actor.position.add(point);
  v.actor.position.x+=r*Math.sin(7*twist);v.actor.position.y+=r*.4;
  v.actor.scale.multiplyScalar(1-.997*s);
  v.shadow.visible=twist<.5;
 }
 function camera(base){
  const t=elapsedMs,pan=ease(t,850,1530),w=ease(t,0,440)*(1-ease(t,2560,durations[2]));
  const dist=(1.96+4.63*pan+2*ease(t,2100,2670))*Math.max(1,.94/base.aspect);
  aim.copy(face);aim.y-=.17;aim.lerp(gate.position,pan);
  const angle=sign*(1.36-1.06*pan-.00014*t);
  point.set(Math.sin(angle),.13+.14*pan,Math.cos(angle)).multiplyScalar(dist).add(aim);
  point.y+=.077*Math.sin(t*.083)*ease(t,2270,2300)*(1-ease(t,2300,2620));
  shot.copy(base,false);shot.position.lerp(point,w);shot.lookAt(aim);shot.quaternion.slerp(base.quaternion,1-w);
  iris.quaternion.copy(shot.quaternion);gate.quaternion.copy(shot.quaternion);
  return shot;
 }
 function dispose(){
  if(disposed)return;restore();disposed=true;slot.onImpact=null;scene.remove(root);
  root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose?.()});
 }
 return {update,dispose,pull,restore,camera,inspect:()=>({id:'kakashi',technique:2,kind:'kamui',ultimate:'space-time-banishment',victims:1,elapsedMs,hit,disposed})};
}
window.KakashiCombat={durations,impactTimes,create,portal};
})();

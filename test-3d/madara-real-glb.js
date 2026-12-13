/* User-selected GLB, CC BY 4.0: Madara Perfect Susano Sktech, cgpixel3d.
   https://sketchfab.com/3d-models/madara-perfect-susano-sktech-04f78e93ac864f7fb33608305b6e7840
   Only override the ultimate: keep MadaraSusanoo.build(false) for skill 2/profile. */
(function(){
'use strict';
const T=window.THREE, S=window.MadaraSusanoo, E=T?.MathUtils?.smoothstep;
if(!T||!T.GLTFLoader||!S){console.error('[Madara GLB] Loader missing');return;}
const url=new URL('models/madara_perfect_susano_sktech.glb?v=20261113-original',document.currentScript.src).href;
let gltf=null,state='loading',error=null;const listeners=new Set();
new T.GLTFLoader().load(url,x=>{gltf=x;state='ready';for(const cb of listeners)cb();listeners.clear();},undefined,e=>{error=String(e?.message||e);state='error';listeners.clear();console.error('[Madara GLB] Missing original asset, no procedural replacement',url,error);});
// Native Sketchfab coordinates after applying the GLB node transforms.
// Blend rigid segments in the vertex shader. The source buffers stay shared.
const vertex=`
 uniform mat4 bindPose, torso, head, upper, lower, support;
 uniform float part, time, lift, spread;
 varying vec3 vN,vP;
 void main(){
   vec3 p=(bindPose*vec4(position,1.)).xyz;
   vP=p;
   float x=abs(p.x);
   mat4 bone=mat4(1.);
   if(part==3.){
     p.z-=(spread+.06*sin(time*4.+p.y*3.))*x;
     p.x*=1.+spread*.48;
   }else{
     float neck=smoothstep(2.94,3.13,p.y)*(1.-smoothstep(.32,.55,x));
     float arm=smoothstep(.53,.79,x)*(1.-smoothstep(2.56,2.72,p.y));
     float elbow=smoothstep(.90,1.09,x);
     mat4 joint=p.x>0.?upper*(1.-elbow)+lower*elbow:support;
     bone=bone*(1.-neck)+head*neck;
     bone=bone*(1.-arm)+joint*arm;
     if(part==2.||part==6.||part==4.||part==5.){
       p.y+=lift*x*.17;
       p.x*=1.+lift*.08;
     }
   }
   float waist=smoothstep(1.36,2.12,p.y);
   mat4 rig=(mat4(1.)*(1.-waist)+torso*waist)*bone;
   vN=normalMatrix*mat3(rig)*mat3(bindPose)*normal;
   gl_Position=projectionMatrix*modelViewMatrix*rig*vec4(p,1.);
 }`;
const fragment=`
 varying vec3 vN,vP;
 uniform float part, time, fill, glow, alpha;
 void main(){
   float ripple=sin(vP.x*14.+time*6.)*.085+sin(vP.z*26.-time*9.+vP.y*5.)*.055;
   float edge=fill-vP.y+ripple;
   if(edge<0.)discard;
   vec3 n=normalize(vN);
   float rim=pow(1.-abs(n.z),2.);
   float light=max(0.,dot(n,normalize(vec3(.4,.75,.54))));
   float band=.5+.5*sin(12.*vP.y-time*6.+ripple*8.);
   vec3 col=mix(vec3(.025,.09,.32),vec3(.10,.57,1.),.16+.58*light+.22*step(.48,light));
   col+=vec3(.07,.57,.88)*(rim+.18*glow+.08*band);
   if(part==3.)col*=vec3(.65,.83,1.);
   if(part==1.||part==7.)col=vec3(1.,.71,.39);
   col+=vec3(.55,.95,1.)*(1.-smoothstep(0.,.18,edge));
   gl_FragColor=vec4(col,alpha*(part==3.?.69:.94));
 }`;
const V=T.Vector3,M=T.Matrix4;
function pivot(out,x,y,z,rx,ry,rz){
 out.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
 const a=out.elements;
 out.setPosition(x-a[0]*x-a[4]*y-a[8]*z,y-a[1]*x-a[5]*y-a[9]*z,z-a[2]*x-a[6]*y-a[10]*z);
}
S.duration=5000; // Visual duration only; the existing impact/damage frame stays at 3318ms.
S.cast=function(scene,slot,target){
 const root=new T.Group();root.name='madara-user-susanoo-glb';scene.add(root);
 const fx=new T.Group();scene.add(fx);const owned=[];
 const dir=slot.side==='foeTeam'?-1:1;
 const victims=(slot.targets||[target]).filter(Boolean);
 const center=victims.reduce((p,v)=>p.add(v.home||v.actor.position),new T.Vector3()).multiplyScalar(1/Math.max(1,victims.length));
 const material=(color,opacity)=>{let m=new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide});owned.push(m);return m;};
 const torso=new M(),head=new M(),upper=new M(),lower=new M(),support=new M();
 const uniforms={};
 for(const [key,value] of Object.entries({torso,head,upper,lower,support,time:0,fill:0,glow:0,lift:0,spread:0,alpha:0}))uniforms[key]={value};
 let model=null,hit=false,disposed=false,elapsedMs=0;
 function attach(){
  if(disposed||model||!gltf?.scene)return;
  model=new T.Group();model.name='madara_perfect_susano_sktech.glb';root.add(model);
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(o=>{
   if(!o.isMesh)return;
   // Object_4 … Object_11 in the selected, unmodified GLB.
   const part=Number(o.name.split('_')[1])-4;
   const mat=new T.ShaderMaterial({uniforms:{...uniforms,part:{value:part},bindPose:{value:o.matrixWorld}},
    vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:true,side:o.material.side});
   owned.push(mat);
   const mesh=new T.Mesh(o.geometry,mat);mesh.name=o.name;mesh.frustumCulled=false;
   mesh.renderOrder=part===3?-2:-1;model.add(mesh);
  });
 }
 if(gltf)attach();else if(state==='loading')listeners.add(attach);
 root.scale.set(dir*1.94,1.94,1.94);root.rotation.y=dir*.85;
 // Indexed strips for the blade, pressure front and rising chakra.
 function strip(parent,n,color){
  const geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(6*(n+1)),3);
  const indices=[];
  for(let i=0;i<2*n;i+=2)indices.push(i,i+1,i+2,i+2,i+1,i+3);
  geometry.setIndex(indices);geometry.setAttribute('position',positions);owned.push(geometry);
  const mesh=new T.Mesh(geometry,material(color,1));mesh.frustumCulled=false;parent.add(mesh);
  return (alpha,point)=>{
   mesh.visible=alpha>.001;if(!mesh.visible)return;
   mesh.material.opacity=alpha;
   for(let i=0;i<=n;i++)point(i/n,positions,i*2);
   positions.needsUpdate=true;
  };
 }
 const sword=[strip(root,18,0x107aff),strip(root,18,0xe3ffff)];
 const pressure=strip(fx,40,0xb9faff);
 const fronts=[strip(fx,32,0x165aff),strip(fx,32,0x4aeaff),strip(fx,32,0xffffff)];
 const streams=Array.from({length:6},(_,i)=>strip(fx,24,i%2?0x89faff:0x168aff));
 const grip=new V(),axis=new V(),normal=new V();
 const sparksGeo=new T.BufferGeometry(),sparksPos=new T.BufferAttribute(new Float32Array(54*3),3);
 sparksGeo.setAttribute('position',sparksPos);
 const sparksMat=new T.PointsMaterial({color:0x93faff,size:.065,transparent:true,depthWrite:false});
 const sparks=new T.Points(sparksGeo,sparksMat);sparks.frustumCulled=false;fx.add(sparks);owned.push(sparksGeo,sparksMat);
 const light=new T.PointLight(0x48bcff,2,8,2);fx.add(light);
 const quake=new T.Group();fx.add(quake);quake.name='madara-susanoo-destruction';
 // Ground fissures converge on the enemy team's center: geometry is effect only.
 const paths=[];
 for(let a=0;a<14;a++){
   const theta=a*Math.PI*2/14;let px=0,pz=0;
   for(let n=1;n<=4;n++){
     const radius=n/4*(1.6+(a%4)*.20),bend=.12*Math.sin(a*3.3+n*2.1);
     const x=Math.cos(theta+bend)*radius,z=Math.sin(theta+bend)*radius;
     paths.push(px,.014,pz,x,.014,z);
     if(n===3&&a%2===0){
       const side=theta+(a%4===0?.66:-.66);
       paths.push(x,.014,z,x+.50*Math.cos(side),.014,z+.50*Math.sin(side));
     }
     px=x;pz=z;
   }
 }
 const crackGeo=new T.BufferGeometry();crackGeo.setAttribute('position',new T.Float32BufferAttribute(paths,3));owned.push(crackGeo);
 const crackMat=material(0x192335,.0),cracks=new T.LineSegments(crackGeo,crackMat);quake.add(cracks);
 const ringGeo=new T.TorusGeometry(1,.065,6,48),ringMat=material(0xb4ecff,.0);
 const craterRing=new T.Mesh(ringGeo,ringMat);craterRing.rotation.x=Math.PI/2;quake.add(craterRing);owned.push(ringGeo);
 const lowRingGeo=new T.RingGeometry(.78,1.23,48),lowRingMat=material(0xc6aa81,0);
 const dustRing=new T.Mesh(lowRingGeo,lowRingMat);dustRing.rotation.x=-Math.PI/2;quake.add(dustRing);owned.push(lowRingGeo);
 // One GPU draw for all 22 pieces of shattered ground (mobile-friendly).
 const fragmentGeo=new T.TetrahedronGeometry(.14,0),fragmentMat=material(0x665845,.78);
 const fragments=new T.InstancedMesh(fragmentGeo,fragmentMat,22);fragments.frustumCulled=false;quake.add(fragments);owned.push(fragmentGeo);
 const dummy=new T.Object3D();
 const puff=document.createElement('canvas');puff.width=puff.height=64;
 const ctx=puff.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
 gradient.addColorStop(0,'white');gradient.addColorStop(.48,'rgba(255,255,255,.62)');gradient.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const dustGeo=new T.PlaneGeometry(1,1),dustMat=material(0xc4a985,0);
 dustMat.map=new T.CanvasTexture(puff);owned.push(dustMat.map);
 const dust=new T.InstancedMesh(dustGeo,dustMat,16);dust.frustumCulled=false;fx.add(dust);owned.push(dustGeo);
 const trail=strip(root,18,0x42cfff);
 let lift,reach,coil,follow,rest;
 function poseBlade(ms){
  const ease=(a,b)=>E(ms,a,b);
  const wind=ease(1580,2730);
  // Hold tension, lead with the hips, then let elbow and wrist overtake.
  const hips=ease(2840,3280),swing=ease(2970,3350),snap=ease(3010,3390);rest=ease(3460,4620);
  coil=wind*(1-hips),follow=hips*(1-rest),lift=wind*(1-swing),reach=swing*(1-rest);
  pivot(torso,0,1.65,0,-.13*coil+.29*follow,.53*coil-.74*follow,.06*coil-.11*follow);
  pivot(upper,.55,2.59,0,0,-.29*lift-1.83*reach,.96*lift+.53*reach);
  pivot(lower,1,2.23,0,0,-.4*lift-.85*reach,.66*lift+.32*reach);
  lower.premultiply(upper);
  grip.set(1.29,1.89,-.035).applyMatrix4(lower).applyMatrix4(torso);
  const yaw=.65+1.38*snap,tilt=.47*lift-.26*reach-.45*rest;
  axis.set(Math.cos(yaw)*Math.cos(tilt),Math.sin(tilt),Math.sin(yaw)*Math.cos(tilt)).transformDirection(torso);
 }
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;
  const age=ms-3318;
  if(age>=0&&!hit){hit=true;for(const v of victims){v.hitAt=slot.effectAt+3318;v.hitFrom=slot.actor.position.clone();}const cb=slot.onImpact;slot.onImpact=null;cb?.();}
  if(ms>=5000){dispose();return false;}
  const ease=(a,b)=>E(ms,a,b),t=ms*.001;
  const rise=ease(420,1900),vanish=ease(3820,4880);
  // Sample the actual wrist path, independent of display FPS and battle speed.
  trail(model ? .42*ease(2990,3170)*(1-ease(3340,3520)):0,(u,pos,i)=>{
   poseBlade(ms-185*(1-u));
   const inner=2.74-2.28*u;
   pos.setXYZ(i,grip.x+axis.x*inner,grip.y+axis.y*inner+.14*u*u,grip.z+axis.z*inner);
   pos.setXYZ(i+1,grip.x+axis.x*2.74,grip.y+axis.y*2.74+.14,grip.z+axis.z*2.74);
  });
  poseBlade(ms);
  const glow=ease(0,380)*(1-ease(1360,2190))+.8*vanish*(1-ease(4630,4980));
  fx.position.copy(slot.actor.position).setY(ground);
  root.position.copy(fx.position);root.position.x-=dir*.72;root.position.z-=.6;
  const dx=center.x-fx.position.x,dz=center.z-fx.position.z;
  uniforms.time.value=t;uniforms.fill.value=-.24+4.9*(rise-vanish);
  uniforms.alpha.value=ease(420,750)*(1-ease(4500,4860));
  uniforms.glow.value=glow+lift;uniforms.lift.value=coil+.42*reach;
  uniforms.spread.value=.28*rise+.35*lift+.25*ease(3210,3530)*(1-rest);
  pivot(head,0,3,0,.22*rise-.13*follow,-.34*coil+.42*follow,.08*lift);
  pivot(support,-.55,2.59,0,0,1.21*coil-.46*follow,-.48*coil-.71*follow);
  normal.set(0,1,0).addScaledVector(axis,-axis.y).normalize();
  sword.forEach((draw,k)=>draw((model?1:0)*ease(1450,1980)*(1-ease(3710,4270))*(k?.98:.62),(u,pos,i)=>{
   const d=(u*2.98-.25)*ease(1450,2200),w=(k?.062:.129)*(1-u**9),curve=.14*u*u;
   const x=grip.x+axis.x*d,y=grip.y+axis.y*d+curve,z=grip.z+axis.z*d;
   pos.setXYZ(i,x-w*normal.x,y-w*normal.y,z-w*normal.z);
   pos.setXYZ(i+1,x+w*normal.x,y+w*normal.y,z+w*normal.z);
  }));
  const height=1.3+6.9*(rise-vanish);
  streams.forEach((draw,k)=>draw(.62*glow,(u,pos,i)=>{
   const a=k*1.047+u*3.7-t*4,r=(.76+u*1.32)*(.95+.13*Math.sin(9*u+t*6+k));
   const x=r*Math.cos(a)-dir*.6*u,z=r*Math.sin(a)-.6*u,y=u*height,w=.18*Math.sin(Math.PI*u);
   pos.setXYZ(i,x-w,y,z);pos.setXYZ(i+1,x+w,y,z+.6*w);
  }));
  sparksMat.opacity=glow;sparks.visible=glow>.01;
  for(let i=0;i<54;i++){
   const u=(i*.618+t*(.55+i%4*.14))%1,a=i*2.4+t*3+u,r=.55+u*1.7;
   sparksPos.setXYZ(i,r*Math.sin(a),u*(height+vanish*6),r*Math.cos(a));
  }
  sparksPos.needsUpdate=true;
  light.position.set(0,1.9,1);light.intensity=3*glow+lift+4*ease(3130,3318)*(1-ease(3318,3640));
  const travel=age<=0?ease(3040,3318):1+.86*ease(3318,3760);
  const burst=ease(3030,3210)*(1-ease(3430,3810));
  pressure(.44*burst,(u,pos,i)=>{
   const v=u*2-1,z=dz*travel+3*v,x=dx*travel+dir*(.53-2.2*v*v);
   const y=2.5+2.43*v+.08*Math.sin(30*v+t*62);
   pos.setXYZ(i,x,y,z);pos.setXYZ(i+1,x-dir*.13,y+.08,z);
  });
  fronts.forEach((draw,k)=>draw(burst*(k===0?.53:k===1?.84:1),(u,pos,i)=>{
   const v=u*2-1,arc=1-v*v,z=dz*travel+v*(1+3.5*travel);
   const x=dx*travel-dir*2.35*v*v,y=2.26+2.42*v+.28*Math.sin(v*4+t*17)*(1-k*.5);
   const w=[2.09,.96,.16][k]*arc;
   pos.setXYZ(i,x,y+w*.75,z);pos.setXYZ(i+1,x-dir*w,y-w*.58,z);
  }));
  const summon=ms<2000,local=summon?ms-320:age;
  quake.visible=local>=0;
  quake.position.set(summon?0:dx,.045,summon?0:dz);
  const fade=1-E(local,850,1650),expand=E(local,0,760);
  cracks.visible=craterRing.visible=!summon;
  cracks.scale.set(1.65*expand,1,1.35*expand);crackMat.opacity=.98*fade;
  craterRing.scale.setScalar(.1+3.7*expand);ringMat.opacity=.91*(1-expand);
  dustRing.scale.setScalar(.3+(summon?1.5:3)*expand);lowRingMat.opacity=.32*(1-expand);
  fragmentMat.opacity=.96*fade;
  for(let i=0;i<22;i++){
   const a=i*2.39996,u=E(local,0,780+i%5*155),r=(summon?.54:1)*(.65+(i%5)*.48)*u;
   dummy.position.set(Math.cos(a)*r,.06+(summon?2:7)*u*(1-u),Math.sin(a)*r);
   dummy.rotation.set(a+u*5,i+u*6,u*3);
   dummy.scale.setScalar((summon?.34:.73)*(1+i%4*.33));
   dummy.updateMatrix();fragments.setMatrixAt(i,dummy.matrix);
  }
  fragments.instanceMatrix.needsUpdate=true;
  dust.visible=summon?local>=0:ms>3040;
  dustMat.opacity=(summon?.31:.58)*fade;
  for(let i=0;i<16;i++){
   const q=i/15,u=E(local+(summon?0:278*(1-q)),0,1420),a=i*2.4,r=(summon?1:2.6)*u;
   dummy.position.set((summon?0:q*dx)+r*Math.cos(a),.12+1.7*u*(1-u),(summon?0:q*dz)+r*Math.sin(a));
   dummy.rotation.set(-.2,0,a);dummy.scale.set(3*u,6*u*(1-u),1);dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
  }
  dust.instanceMatrix.needsUpdate=true;
  return true;
 }
 const baseAim=new V(0,.85,0),shot=new T.PerspectiveCamera(),aim=new V(),eye=new V(),up=new V();
 function camera(base){
  const m=elapsedMs,close=E(m,0,370)*(1-E(m,4330,4970)),low=E(m,460,1730);
  const wide=E(m,1840,3010),impact=E(m,3050,3510),settle=E(m,3570,4330);
  const shake=E(m,3280,3318)*(1-E(m,3330,3650));
  const pan=.39*wide+.24*impact+.15*settle;
  aim.copy(fx.position).lerp(center,pan);
  aim.y=fx.position.y+1.6+2.93*low-1.29*impact-1.72*settle;
  aim.x+=dir*(.37*wide-.38*low)+.14*Math.sin(m*.087)*shake;
  aim.y+=.11*Math.cos(m*.119)*shake;
  const span=Math.max(3.35+7.05*low+2.2*wide-2.4*settle,(3.05+5.25*low+6*wide-3*settle)/base.aspect);
  const dist=span/(2*Math.tan(base.fov*Math.PI/360));
  up.set(dir*(.69*(1-low)+.22*(low-wide)),.04-.32*low+.44*wide+.38*settle,1).normalize();
  eye.copy(aim).addScaledVector(up,dist);
  shot.copy(base,false);shot.position.lerp(eye,close);
  aim.lerp(baseAim,1-close);shot.lookAt(aim);shot.updateMatrixWorld(true);
  return shot;
 }
 function dispose(){
  if(disposed)return;disposed=true;listeners.delete(attach);slot.onImpact=null;
  scene.remove(root,fx);fragments.dispose?.();dust.dispose?.();
  for(const obj of owned)obj.dispose();
 }
 return {camera,update,dispose,inspect:()=>({id:'madara',technique:2,kind:'original-glb',file:url,loaded:!!model,status:state,error,animations:gltf?.animations?.length||0,hit,elapsedMs,disposed,victims:victims.length})};
};
window.MadaraRealSusanoo={get status(){return state},get url(){return url},inspect(){return {status:state,error,animations:gltf?.animations?.length||0,model:'madara_perfect_susano_sktech.glb'}}};
})();
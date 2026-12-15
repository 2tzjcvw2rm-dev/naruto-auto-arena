/* Original 3D jutsu for the shared mobile battlefield.
 * Small GPU footprint; no imported art, GLB mutation, or extra render loop.
 * Timed entirely by the battle clock so manual 1x/2x/3x affects every phase. */
(function(){
'use strict';

/* Itachi-only 3D battle choreography. This module is battle-clock driven,
   keeps the GLB unmodified and owns/disposes its effect geometries. */
function createItachiBattleFX(THREE,scene,slot,target,technique){
  const root=new THREE.Group();root.name=technique===1?'itachi-fireball':'itachi-crows';scene.add(root);
  const resources=new Set(),flames=[],birds=[],feathers=[];
  function mat(color,opacity=1,additive=true){
    const m=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,
      blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,side:THREE.DoubleSide});
    resources.add(m);return m;
  }
  function add(geometry,material,parent=root){
    resources.add(geometry);const m=new THREE.Mesh(geometry,material);parent.add(m);return m;
  }
  const hot=mat(0xf4480c,.85,false),white=mat(0xffef91,.92),black=mat(0x17121e,.98,false);
  const purple=mat(0x9d43dd,.77),shade=mat(0x141326,.98,false);
  const smooth=(v,a,b)=>THREE.MathUtils.smoothstep(v,a,b);
  const origin=new THREE.Vector3(),destination=new THREE.Vector3();
  let orb=null,core=null,quills;
  const batches=[];
  if(technique===1){
    orb=add(new THREE.SphereGeometry(.37,18,12),hot);
    core=add(new THREE.SphereGeometry(.25,12,10),white);
    for(let i=0;i<16;i++)flames.push(add(new THREE.ConeGeometry(.12,.53,6),i%4?hot:white));
  }else{
    const wing=new THREE.BufferGeometry();
    // Layered primary feathers and an elbow ridge. Each anatomical
    // part is submitted once for the flock, independent of bird count.
    const vertices=[0,0,0,-.25,.1,.08,-.23,.04,-.18];
    for(let j=0;j<6;j++){
      const z=.08-j*.054;
      vertices.push(-.24,.095,z,-.63+.034*j,0,z-.16,-.22,.04,z-.11);
    }
    wing.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    function batch(geo,m,n=12){
      const obj=new THREE.InstancedMesh(geo,m,n);obj.frustumCulled=false;
      resources.add(geo);resources.add(obj);root.add(obj);batches.push(obj);return obj;
    }
    batch(new THREE.SphereGeometry(.12,8,6).scale(.7,.55,1.55),black);
    batch(new THREE.SphereGeometry(.075,7,5).translate(0,.055,.15),black);
    batch(new THREE.ConeGeometry(.033,.12,5).rotateX(Math.PI/2).translate(0,.045,.24),black);
    batch(new THREE.ConeGeometry(.08,.23,5).rotateX(-Math.PI/2).translate(0,0,-.23),black);
    batch(wing,shade);batch(wing.clone().scale(-1,1,1),shade);
    quills=batch(new THREE.OctahedronGeometry(1),black,20);
    for(let i=0;i<12;i++){
      const bird=new THREE.Group();
      const left=new THREE.Group(),right=new THREE.Group();
      left.position.x=-.055;right.position.x=.055;
      bird.add(left,right);

      birds.push({bird,left,right});
    }
    for(let i=0;i<20;i++)feathers.push(new THREE.Object3D());
  }
  const ring=add(new THREE.TorusGeometry(1,.055,6,38),technique===1?hot:purple);
  ring.rotation.x=-Math.PI/2;
  const blast=add(new THREE.SphereGeometry(.35,12,8),technique===1?white:purple);
  let disposed=false,elapsedMs=0,phase='charge';
  return {
    update(ms,ground){
      if(disposed)return false;
      elapsedMs=ms;const p=Math.max(0,ms/1400);
      if(p>=1){this.dispose();return false;}
      phase=p<.28?'charge':p<.53?'release':p<.77?'impact':'fade';
      origin.set(slot.actor.position.x,ground+1.38,slot.actor.position.z);
      destination.set(target.actor.position.x,ground+1.12,target.actor.position.z);
      const toward=destination.clone().sub(origin);toward.y=0;
      if(toward.lengthSq()>.0001)origin.addScaledVector(toward.normalize(),.37);
      const head=slot.fighter.getObjectByName('Head');
      if(head){origin.set(0,.028,.081);head.localToWorld(origin);}
      const hit=smooth(p,.62,.72)*(1-smooth(p,.82,1));
      ring.visible=hit>.015;ring.position.set(destination.x,ground+.12,destination.z);
      ring.scale.setScalar(.03+hit*(technique===1?1.2:1.5));
      blast.visible=hit>.015;blast.position.copy(destination);
      blast.scale.setScalar(.02+hit*(technique===1?2.2:.53));
      if(technique===1){
        const power=smooth(p,.23,.33)*(1-smooth(p,.61,.62));
        const pos=origin.clone().lerp(destination,smooth(p,.33,.62));
        const swell=(.26+.28*power)*(1+.09*Math.sin(ms*.035));
        orb.position.copy(pos);core.position.copy(pos);
        orb.scale.setScalar(swell/.37);core.scale.setScalar(swell/.29);
        orb.visible=core.visible=power>.02;
        for(let i=0;i<flames.length;i++){
          const f=flames[i],angle=i*2.39996+ms*.014;
          f.position.set(pos.x-toward.x*(.13+(i%4)*.09)+Math.cos(angle)*swell*.75,
            pos.y+Math.sin(angle)*swell*.75,pos.z-toward.z*(.13+(i%4)*.09));
          f.rotation.set(angle*.17,angle*.23,Math.cos(angle)*.32);
          f.scale.setScalar((.55+power*.7)*(1+.13*Math.sin(angle)));
          f.visible=power>.02;
        }
      }else{
        const flight=smooth(p,.23,.62),fade=smooth(p,.1,.25)*(1-smooth(p,.84,1));
        const face=Math.atan2(destination.x-origin.x,destination.z-origin.z);
        for(let i=0;i<birds.length;i++){
          const o=birds[i],a=i*2.39996+ms*.007;
          const dive=smooth(p,.21+(i%4)*.048,.62+(i%3-1)*.037);
          const split=(i%2?1:-1)*Math.sin(dive*Math.PI),scatter=smooth(p,.64,.96);
          o.bird.position.copy(origin).lerp(destination,dive);
          o.bird.position.y+=Math.sin(dive*Math.PI)*(.32+.38*(i%4))+.36*split+scatter*(.5+i%4*.44);
          o.bird.position.x+=Math.cos(a)*(.37+.61*(1-flight));
          o.bird.position.y+=Math.sin(a*1.3)*(.19+(i%4)*.145);
          o.bird.position.z+=Math.sin(a)*(.2+.36*(1-flight))+split*1.23;
          o.bird.rotation.set(Math.sin(a)*.19,face+Math.sin(a)*.24+scatter*Math.cos(a)*1.52,Math.cos(a)*.18+split*.47);
          o.bird.position.x+=Math.cos(a)*scatter*1.58;
          o.bird.position.z+=Math.sin(a)*scatter*1.58;
          o.bird.scale.setScalar((.85+(i%4)*.1)*fade);
          o.bird.visible=fade>.02;
          const flap=Math.sin(ms*(.028+.002*(i%4))+i*.82)*.94;
          o.left.rotation.z=flap;o.right.rotation.z=-flap;
          o.left.rotation.y=.31*flap;o.right.rotation.y=-.31*flap;
          o.bird.updateMatrixWorld(true);
          for(let j=0;j<6;j++)batches[j].setMatrixAt(i,(j<4?o.bird:j===4?o.left:o.right).matrixWorld);
        }
        for(let i=0;i<feathers.length;i++){
          const f=feathers[i],a=i*2.39996+ms*.003;
          f.position.set(destination.x+Math.cos(a)*(.16+(i%4)*.1),
            ground+.27+Math.abs(Math.sin(ms*.013+i))*.16,
            destination.z+Math.sin(a)*(.16+(i%4)*.1));
          f.rotation.z=.26*Math.sin(ms*.012+i);
          f.position.lerp(origin,1-flight);f.position.y+=.5+Math.sin(a)*.55;
          f.rotation.set(a,a*.4,a*.7);f.scale.set(.025*fade,.12*fade,.009*fade);
          f.position.y+=(1-smooth(p,.59,1))*(i%4)*.37;
          f.updateMatrix();quills.setMatrixAt(i,f.matrix);
        }
        for(const part of batches)part.instanceMatrix.needsUpdate=true;
      }
      return true;
    },
    inspect(){return {kind:technique===1?'itachi-fireball':'itachi-crows',
      technique:technique===1?0:1,phase,elapsedMs,disposed,objects:root.children.length};},
    dispose(){if(disposed)return;disposed=true;scene.remove(root);
      for(const resource of resources)resource.dispose();resources.clear();}
  };
}
// Shared lifetime for 1.4 s techniques. All positions use arena space.
function secondary(T,scene,slot,target,kind,build){
 const root=new T.Group(),owned=new Set(),E=T.MathUtils.smoothstep;
 root.name=kind;scene.add(root);
 const tmp=new T.Object3D();
 function part(g,color,count=0,alpha=1){
  const m=new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide});
  const o=count?new T.InstancedMesh(g,m,count):new T.Mesh(g,m);
  owned.add(g);owned.add(m);if(count)owned.add(o);
  o.frustumCulled=false;root.add(o);return o;
 }
 function put(o,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
  tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz);tmp.rotation.set(rx,ry,rz,'YXZ');
  tmp.updateMatrix();o.setMatrixAt(i,tmp.matrix);
 }
 const light=new T.PointLight(0xa9efff,0,3);root.add(light);
 const frame=build({T,slot,target,E,part,put,light});
 let disposed=false,elapsedMs=0;
 function dispose(){
  if(disposed)return;disposed=true;scene.remove(root);
  for(const o of owned)o.dispose();
  owned.clear();
 }
 return {update(ms,y){
  if(disposed)return false;
  elapsedMs=ms;
  if(ms>=1400){dispose();return false}
  frame(ms/1400,y,ms);
  for(const child of root.children)if(child.isInstancedMesh)child.instanceMatrix.needsUpdate=true;
  return true;
 },dispose,inspect:()=>({id:slot.id,technique:1,elapsedMs,kind,disposed})};
}
function trigrams({T,slot,target,E,part,put,light}){
 const ring=part(new T.RingBufferGeometry(.97,1,64),0x86ffed,2);
 const bars=part(new T.BoxBufferGeometry(1,1,1),0xcafffb,36);
 const sparks=part(new T.OctahedronBufferGeometry(1),0xa4ecff,64);
 const disk=part(new T.CircleBufferGeometry(1,48),0x113760,0,.43);
 disk.rotation.x=-Math.PI/2;
 const palms=['LeftHand','RightHand'].map(name=>slot.fighter.getObjectByName(name));
 const point=new T.Vector3(),center=slot.home.clone().lerp(target.home,.86);
 return (p,y,ms)=>{
  const w=E(p,0,.23)*(1-E(p,.71,.98)),r=2.08*w,hit=E(p,.49,.63);
  disk.position.copy(center).setY(y+.019);disk.scale.setScalar(r);
  for(let i=0;i<2;i++){
   const size=r*(i?.62+.3*hit:1);
   put(ring,i,center.x,y+.04,center.z,size,size,1,-Math.PI/2);
  }
  let n=0;
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4+1.3*(1-w),c=Math.cos(a),s=Math.sin(a);
   for(let j=0;j<3;j++){
    const split=(i>>j)&1,d=r*(.7+j*.103);
    for(let b=0;b<=split;b++){
     const x=split?(b-.5)*r*.23:0;
     put(bars,n++,center.x+s*d+c*x,y+.052,center.z+c*d-s*x,r*(split?.17:.4),.018,r*.048,0,a);
    }
   }
  }
  const end=target.home;
  for(let i=0;i<64;i++){
   const u=E(p,.24+i*.006,.34+i*.006),theta=i*2.4,fade=1-E(p,.4+i*.006,.59+i*.006);
   if(palms[i%2])palms[i%2].getWorldPosition(point);else point.copy(slot.actor.position);
   const size=.079*Math.sin(u*2.7)*fade;
   put(sparks,i,point.x+(end.x-point.x)*u,point.y+(y+1-point.y)*u+.47*Math.sin(theta)*u,
    point.z+(end.z-point.z)*u+.38*Math.cos(theta)*u,size*2.1,size,size,0,theta,theta);
  }
  light.position.copy(end).setY(y+1);light.intensity=w*(.9+.67*Math.sin(ms*.046)+hit);
 };
}
function blossom({T,slot,E,part,put,light}){
 const team=slot.recipients||[slot],n=team.length;
 const petals=part(new T.OctahedronBufferGeometry(1),0xff9fd3,10*n);
 const stream=part(new T.SphereBufferGeometry(1,6,4),0x74ffd7,22*n);
 const seals=part(new T.RingBufferGeometry(.89,1,28),0xc0ffe4,n);
 const mark=part(new T.OctahedronBufferGeometry(1),0x8833bf,n);
 light.color.setHex(0x69ffad);
 return (p,y,ms)=>{
  const origin=slot.actor.position,charge=E(p,0,.21)*(1-E(p,.48,.8));
  light.position.copy(origin).setY(y+1.29);light.intensity=charge*2;
  for(let j=0;j<n;j++){
   const dst=team[j].home,w=E(p,.3+j*.034,.54+j*.034)*(1-E(p,.79,1));
   const a=ms*.004,rad=.68*w;
   put(seals,j,dst.x,y+.06,dst.z,rad,rad,1,-Math.PI/2);
   put(mark,j,dst.x,y+1.71+w*.15,dst.z,.091*w,.16*w,.08*w,0,a);
   for(let i=0;i<10;i++){
    const theta=i*Math.PI/5+a,r=rad*(i%2?.76:.54);
    put(petals,10*j+i,dst.x+r*Math.sin(theta),y+.1+w*(.32+.24*Math.cos(theta*3)),dst.z+r*Math.cos(theta),
      .115*w,.053*w,.32*w,.47,theta);
   }
   for(let i=0;i<22;i++){
    const phase=p-j*.023-i*.009,t=E(phase,.09,.51),arc=Math.sin(t*Math.PI);
    const theta=a+i*.31+j*2.4,r=(1-t)*charge*.41+arc*.16;
    const size=.066*E(phase,0,.12)*(1-E(phase,.49,.71));
    put(stream,j*22+i,origin.x+(dst.x-origin.x)*t+r*Math.cos(theta),
     y+1.26+arc*(.74+j*.11)-.89*t+r*Math.sin(theta),origin.z+(dst.z-origin.z)*t+r*Math.sin(theta),size,size,size);
   }
  }
 };
}
function spiralEye({T,slot,target,E,part,put,light}){
 const eye=slot.fighter.getObjectByName('Object_4');
 const focus=new T.Vector3(),end=new T.Vector3(),center=new T.Vector3();
 const iris=part(new T.SphereBufferGeometry(.071,10,7),0xff1837);
 const voidCore=part(new T.SphereBufferGeometry(1,20,12),0x120d20);
 // Five tapered curved strips rotate into the pupil, with a second
 // narrow highlight following the leading edge of each fold.
 const strips=[];
 for(let layer=0;layer<2;layer++){
  const points=[],idx=[];
  for(let j=0;j<5;j++)for(let i=0;i<=42;i++){
   const t=i/42,r=.08+t*.92,a=j*Math.PI*.4+5*t,n=points.length/3;
   for(let edge=0;edge<2;edge++){
    const angle=a+(layer?.08:.68)*edge*(1-t*t);
    points.push(r*Math.cos(angle),r*Math.sin(angle),-.32*t+.01*layer);
   }
   if(i)idx.push(n-2,n-1,n,n,n-1,n+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx);
  strips.push(part(g,layer?0xe6cdfc:0x281945,0,layer?.94:.89));
 }
 const motes=part(new T.TetrahedronBufferGeometry(1),0x473168,56);
 const pulse=part(new T.RingBufferGeometry(.97,1,48),0xbd9bfe);
 pulse.rotation.x=-Math.PI/2;light.color.setHex(0xfc4c89);
 return (p,y,ms)=>{
  const glow=E(p,0,.14)*(1-E(p,.34,.61)),travel=E(p,.19,.48);
  const open=E(p,.06,.37)*(1-E(p,.59,.7)),out=E(p,.55,.87);
  if(eye){focus.set(-.08,-.21-.24*glow,4.14-.17*glow);eye.updateWorldMatrix(true,false);eye.localToWorld(focus);}
  else focus.copy(slot.actor.position).setY(y+1.48);
  iris.position.copy(focus);iris.scale.setScalar(glow);
  end.copy(target.home).setY(y+.99);
  center.copy(focus).lerp(end,travel);center.z+=.36;
  light.position.copy(center);light.intensity=1.4*glow+1.2*open;
  voidCore.position.copy(center);voidCore.scale.setScalar(.31*open);
  for(const fold of strips){
   fold.position.copy(center);fold.rotation.set(-.26,.31,-ms*.013,'YXZ');
   fold.scale.setScalar((.57+.93*travel)*open);
  }
  pulse.position.copy(end).setY(y+.05);pulse.scale.setScalar(1.86*out);
  pulse.material.opacity=1-E(p,.62,.89);
  for(let i=0;i<56;i++){
   const u=(i*.618+ms*.0015)%1,a=i*2.4-u*7;
   const r=(1-u)*open*(.8+travel)+out*(.41+i%11*.12);
   const size=.084*E(p,.08,.28)*(1-E(p,.69,.94))*(1-u*.7);
   put(motes,i,center.x+r*Math.cos(a),center.y+r*Math.sin(a),center.z+.25*Math.cos(i*3),
     size,size*2.45,size,0,0,a);
  }
 };
}
window.createArenaTechniqueFX=function(THREE,scene,slot,target,technique,kind,color){
  if(slot.id==='obito'&&technique===1)return secondary(THREE,scene,slot,target,'spiral-eye',spiralEye);
  if(slot.id==='sakura'&&technique===1)return secondary(THREE,scene,slot,target,'chakra-blossom',blossom);
  if(slot.id==='hinata'&&technique===1)return secondary(THREE,scene,slot,target,'eight-trigrams',trigrams);
  if(slot.id==='itachi'&&technique===2)return createItachiSusanoo(THREE,scene,slot,target);
  if(slot.id==='itachi')
    return createItachiBattleFX(THREE,scene,slot,target,technique===0?1:2);
  const root=new THREE.Group();root.name='jutsu-'+slot.id+'-'+technique;scene.add(root);
  const resources=new Set(),mats=[];
  const mat=(c,alpha=1)=>{
    const m=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:alpha,
      depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
    m.userData.baseAlpha=alpha;resources.add(m);mats.push(m);return m;
  };
  const primary=mat(color,.9),white=mat('#ffffff',.87),ghost=mat(color,.28);
  const mesh=(geometry,material,parent=root)=>{
    resources.add(geometry);const object=new THREE.Mesh(geometry,material);parent.add(object);return object;
  };
  const heal=kind==='heal'||kind==='support',melee=technique===0||kind==='melee';
  const charge=mesh(new THREE.IcosahedronGeometry(.28,1),primary);
  const center=mesh(new THREE.SphereGeometry(.12,10,8),white);
  const halos=[];
  for(let i=0;i<(kind==='orb'||kind==='lightning'?3:2);i++){
    const h=mesh(new THREE.TorusGeometry(.32+i*.11,.025,5,28),i%2?white:primary);
    h.rotation.set(i*.6,i*.9,0);halos.push(h);
  }
  const impact=new THREE.Group();root.add(impact);
  const ring=mesh(new THREE.TorusGeometry(1,.046,5,32),primary,impact);
  const flash=mesh(new THREE.TorusGeometry(1,.026,5,32),white,impact);
  const floor=mesh(new THREE.TorusGeometry(1,.03,5,32),ghost,impact);floor.rotation.x=-Math.PI/2;
  const sparkCount=18,particlePositions=new Float32Array(sparkCount*3);
  const sparkGeo=new THREE.BufferGeometry();
  sparkGeo.setAttribute('position',new THREE.BufferAttribute(particlePositions,3));resources.add(sparkGeo);
  const sparkMat=new THREE.PointsMaterial({color,size:.09,transparent:true,opacity:.85,
    depthWrite:false,blending:THREE.AdditiveBlending});resources.add(sparkMat);
  root.add(new THREE.Points(sparkGeo,sparkMat));
  const extras=[];
  const paper=slot.id==='konan';
  if(kind==='fire'||kind==='bomb'){
    for(let i=0;i<6;i++)extras.push(mesh(new THREE.ConeGeometry(.12,.5,6),i%3?primary:white));
  }else if(paper||kind==='clones'){
    for(let i=0;i<9;i++)extras.push(mesh(paper?new THREE.PlaneGeometry(.22,.33):new THREE.OctahedronGeometry(.17,0),
      i%3?ghost:white));
  }else if(kind==='shadow'){
    for(let i=0;i<3;i++){
      const e=mesh(new THREE.TorusGeometry(.3+i*.19,.024,5,28),ghost);
      e.rotation.x=-Math.PI/2;extras.push(e);
    }
  }
  let bolts=null,boltPositions=null;
  if(kind==='lightning'){
    boltPositions=new Float32Array(12*6);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(boltPositions,3));resources.add(geometry);
    const m=new THREE.LineBasicMaterial({color:'#c8f2ff',transparent:true,opacity:.9,depthWrite:false});
    resources.add(m);bolts=new THREE.LineSegments(geometry,m);root.add(bolts);
  }
  const start=new THREE.Vector3(),end=new THREE.Vector3();
  const ease=(v,a,b)=>THREE.MathUtils.smoothstep(v,a,b);
  let disposed=false,elapsedMs=0,phase='charge';
  return {
    update(ms,ground){
      if(disposed)return false;
      elapsedMs=ms;
      const p=ms/1400;
      if(p>=1){this.dispose();return false}
      phase=p<.36?'charge':p<.54?'projectile':p<.77?'impact':'fade';
      start.set(slot.actor.position.x,ground+1.08,slot.actor.position.z);
      end.set(target.actor.position.x,ground+(heal?.93:1.08),target.actor.position.z);
      root.position.copy(start).lerp(end,heal?1:melee?ease(p,.42,.53):ease(p,.34,.60));
      const power=ease(p,.09,.30)*(1-ease(p,.68,.9));
      const hit=ease(p,.52,.61)*(1-ease(p,.79,.99));
      charge.visible=center.visible=power>.025;
      charge.scale.setScalar((technique===2?1.8:1)*(.6+power*.8));
      center.scale.setScalar(.65+power);
      for(let i=0;i<halos.length;i++){
        const h=halos[i];h.rotation.x+=.085+i*.02;h.rotation.y-=.07+i*.014;
        h.scale.setScalar(.65+power*.55);h.visible=power>.03;
      }
      impact.position.copy(end).sub(root.position);
      ring.visible=flash.visible=floor.visible=p>=.51;
      ring.scale.setScalar(.05+hit*(technique===2?1.25:.76));
      flash.scale.setScalar(.04+hit*(technique===2?.83:.53));
      floor.scale.setScalar(.04+hit*(technique===2?1.65:1.08));
      floor.position.y=ground+.09-end.y;
      for(let i=0;i<sparkCount;i++){
        const a=i*2.39996+ms*.004,r=.15+(i%5)*.08;
        particlePositions[i*3]=Math.cos(a)*r*(1+hit*2.3);
        particlePositions[i*3+1]=Math.sin(a*1.7)*.19+hit*(i%4)*.11;
        particlePositions[i*3+2]=Math.sin(a)*r*(1+hit*2.3);
      }
      sparkGeo.attributes.position.needsUpdate=true;
      sparkMat.opacity=power*(1-ease(p,.87,1));
      for(let i=0;i<extras.length;i++){
        const e=extras[i],a=i*2.39996+ms*.0028,r=.25+(i%3)*.15;
        e.position.set(Math.cos(a)*r,Math.sin(a*1.3)*.19,Math.sin(a)*r);
        if(kind==='fire'||kind==='bomb')e.position.y+=.23+power*.22*(i%3);
        if(kind==='shadow')e.position.y=-.68;
        e.rotation.set(a*.7,a,a*.45);
        e.scale.setScalar(.65+power*.65);e.visible=power>.05;
      }
      if(bolts){
        for(let i=0;i<12;i++){
          const a=i*2.39996+Math.floor(ms/80)*.85,r=.14+(i%3)*.11,k=i*6;
          boltPositions[k]=Math.cos(a)*r;boltPositions[k+1]=Math.sin(a)*r;boltPositions[k+2]=Math.sin(a*1.6)*r;
          boltPositions[k+3]=Math.cos(a+1.2)*(r+.32);
          boltPositions[k+4]=Math.sin(a+1.2)*(r+.32);
          boltPositions[k+5]=Math.sin(a*1.6+1)*(r+.32);
        }
        bolts.geometry.attributes.position.needsUpdate=true;
        bolts.visible=power>.05;
      }
      const fade=1-ease(p,.87,1);
      for(const m of mats)m.opacity=m.userData.baseAlpha*fade;
      return true;
    },
    inspect(){return {kind,technique,phase,elapsedMs,disposed,objects:root.children.length}},
    dispose(){
      if(disposed)return;disposed=true;scene.remove(root);
      for(const r of resources)r.dispose();
      resources.clear();
    }
  };
};
})();

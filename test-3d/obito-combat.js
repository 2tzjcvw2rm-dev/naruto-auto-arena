/* Obito: separate, reusable 3D choreography. No combat rules or audio. */
(function(root){
'use strict';
const duration=1400,limit=(x)=>Math.max(0,Math.min(1,x));
const smooth=(x,a,b)=>{const t=limit((x-a)/(b-a));return t*t*(3-2*t)};
const stage=(p,a,b,c,d)=>smooth(p,a,b)*(1-smooth(p,c,d));
const face=(left)=>left?1:-1;
function create(T,scene,slot,target,i){
 const group=new T.Group(),resources=new Set(),a=new T.Vector3(),b=new T.Vector3(),dir=new T.Vector3(),up=new T.Vector3(0,1,0);
 const po=new T.Vector3(),axis=new T.Vector3(1,0,0);
 group.name=['obito-chain-cast','obito-kamui-rift','obito-izanagi-rewind'][i];scene.add(group);
 const g=new T.TorusGeometry(1,.205,6,15),ball=new T.OctahedronGeometry(1,0);resources.add(g);resources.add(ball);
 function basic(color,additive=false){
  const m=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,
   blending:additive?T.AdditiveBlending:T.NormalBlending});
  m.color.convertSRGBToLinear();resources.add(m);return m;
 }
 function item(geometry,m,owned=false){const o=new T.Mesh(geometry,m);o.frustumCulled=false;group.add(o);if(owned)resources.add(geometry);return o;}
 function ring(color,width=.04,add=false){return item(new T.TorusGeometry(1,width,6,48),basic(color,add),true);}
 function fade(o,v){o.visible=v>.008;if(o.visible)o.material.opacity=v;}
 function chip(color){return item(ball,basic(color));}
 function locate(y){
  a.copy(slot.actor.position).setY(y+1.20);b.copy(target.home).setY(y+1.04);
  dir.subVectors(b,a).setY(0);if(dir.lengthSq()<1e-5)dir.set(face(slot.side==='allyTeam'),0,0);else dir.normalize();
 }
 function flecks(n,cols){return Array.from({length:n},(_,j)=>chip(cols[j%cols.length]));}
 function shift(p,caster){
  if(i===0&&!caster)return 1.02*stage(p,.48,.63,.68,.94);
  if(i===1&&!caster)return .87*stage(p,.33,.63,.69,.94);
  if(i===2&&caster)return .43*stage(p,.05,.29,.4,.57)-.93*stage(p,.41,.67,.77,.99);
  if(i===2&&!caster)return -.24*stage(p,.56,.70,.73,1);
  return 0;
 }
 // Match the arena recoil even if the caster updates before the victim.
 function recoil(p){return .26*mountain(p,760/duration,1180/duration);}
 function chain(){
  const links=Array.from({length:34},(_,j)=>item(g,basic(j%2?0x26324c:0xb8cedd)));
  const flash=ring(0xffc279,.045,true),shock=ring(0xf4ddbe,.026,true);
  const grit=flecks(14,[0xd8a162,0xfcdb99,0xfbbd67]);
  const held=new T.Vector3(),tangent=new T.Vector3();
  return (p,y)=>{
   locate(y);a.addScaledVector(dir,.31+.12*stage(p,.18,.33,.47,.63));
   b.addScaledVector(dir,recoil(p)-shift(p,false));
   const throwP=smooth(p,.14,.49),wrap=smooth(p,.31,.50),pull=smooth(p,.47,.64);
   const active=1-smooth(p,.78,.98),radius=.54-.17*pull;
   held.copy(a).addScaledVector(dir,.04);
   held.y-=.22;
   tangent.set(-dir.z,0,dir.x);
   for(let j=0;j<links.length;j++){
    const o=links[j],t=j/(links.length-1),deploy=smooth(throwP,t-.075,t+.018),coil=1-deploy;
    o.position.copy(held).addScaledVector(tangent,.20*Math.sin(t*18)).addScaledVector(up,.21*Math.cos(t*18));
    if(t<.45){
     const k=t/.45;
     po.copy(a).lerp(b,k).addScaledVector(dir,-radius*k);
     po.y+=.46*Math.sin(Math.PI*k)*(1-pull);
     po.addScaledVector(tangent,.36*Math.sin(k*4.7)*(1-pull)*Math.sin(throwP*Math.PI));
     o.position.lerp(po,deploy);o.quaternion.setFromUnitVectors(axis,dir);o.rotateX(j%2?1.35:.12);
    }else{
     const k=(t-.45)/.55,theta=Math.PI+9.8*k*wrap;
     po.copy(b).addScaledVector(dir,radius*Math.cos(theta)).addScaledVector(tangent,radius*Math.sin(theta));
     po.y+=.72*k-.32;o.position.lerp(po,deploy);
     po.copy(dir).multiplyScalar(-Math.sin(theta)).addScaledVector(tangent,Math.cos(theta)).normalize();
     o.quaternion.setFromUnitVectors(axis,po);o.rotateX(j%2?1.38:.16);
    }
    o.scale.set(t<.45?Math.max(.064,(a.distanceTo(b)-radius)/23):.165-.046*pull,.072,.078);
    fade(o,active*(deploy+coil*stage(p,.015,.14,.30,.50)*.88));
   }
   const hit=smooth(p,.47,.65),f=stage(p,.47,.52,.57,.70),w=stage(p,.53,.58,.65,.86);
   flash.position.copy(b);flash.scale.setScalar(.32+.46*hit);fade(flash,.24*f);
   shock.position.copy(b).setY(y+.052);shock.rotation.x=-Math.PI/2;shock.scale.setScalar(.3+1.35*hit);fade(shock,.19*w);
   grit.forEach((o,j)=>{
    const angle=j*2.399+hit*.18,dist=.36+hit*(.58+j%4*.26);
    o.position.copy(b).addScaledVector(dir,Math.cos(angle)*dist).addScaledVector(tangent,Math.sin(angle)*dist);
    o.position.y=y+.07+(j%3*.11+.19)*Math.sin(hit*Math.PI);o.rotation.set(angle,hit*9,angle*.5);
    o.scale.set(.035,.035,.09+.04*(j%3));fade(o,w);
   });
  };
 }
 function kamui(){
  // Three tapering ribbons spiral from the far side of the target to the palm.
  const strands=Array.from({length:3},(_,j)=>{
   const geo=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(98*3),3),idx=[];
   for(let n=0;n<96;n+=2)idx.push(n,n+1,n+2,n+1,n+3,n+2);
   geo.setAttribute('position',buf);geo.setIndex(idx);
   return {o:item(geo,basic([0x241831,0x8565cb,0xd7d1ff][j]),true),buf};
  });
  const center=new T.Vector3(),side=new T.Vector3(),depth=new T.Vector3();
  const bits=flecks(20,[0x45354a,0x8267ac,0xe3c7ff,0x2a2837]);
  const ray=chip(0xff5963),eye=chip(0xff3840),focus=ring(0xff5144,.11,true);
  const throat=item(new T.SphereGeometry(1,16,10),basic(0x20182d),true);
  return (p,y)=>{
   locate(y);
   // Tilt the funnel out of the battle plane so both its opening and depth read.
   depth.copy(dir);depth.z+=dir.z<0?-.84:.84;depth.normalize();
   side.crossVectors(depth,up);
   const reach=smooth(p,.10,.36),w=stage(p,.09,.34,.65,.84);
   const pinch=1-smooth(p,.57,.83);
   a.addScaledVector(dir,.18).setY(y+1.49);
   ray.position.copy(a).lerp(b,.12+.32*reach);
   ray.quaternion.setFromUnitVectors(axis,po.subVectors(b,a).normalize());
   ray.scale.set(.36*a.distanceTo(b)*mountain(p,.04,.37),.036,.036);
   fade(ray,stage(p,.05,.14,.25,.36));
   eye.position.copy(a);eye.position.z+=.11;eye.scale.setScalar(.081);
   focus.position.copy(eye.position);focus.scale.setScalar(.1+.22*reach);
   fade(eye,stage(p,0,.09,.43,.62));fade(focus,stage(p,0,.08,.2,.36));
   center.copy(a).lerp(b,reach).addScaledVector(dir,recoil(p)-shift(p,false));
   center.y+=.23*mountain(p,.32,.84);
   throat.position.copy(center).addScaledVector(depth,-.45);
   throat.scale.set(.18*w,.33*w,.32*w);fade(throat,.83*w);
   strands.forEach(({buf,o},j)=>{
    fade(o,w*(j===2?.86:.94));
    for(let n=0;n<=48;n++){
     const t=n/48,angle=j*2.094+t*8.6-p*17;
     const r=(.055+1.05*t)*pinch*reach;
     const width=(j===2?.048:.135)*Math.sin(Math.PI*t)*w;
     for(let edge=0;edge<2;edge++){
      const radial=r+(edge?width:-width);
      po.copy(center).addScaledVector(depth,(t*1.54-.68)*pinch)
       .addScaledVector(side,radial*Math.cos(angle)).addScaledVector(up,radial*Math.sin(angle));
      buf.setXYZ(n*2+edge,po.x,po.y,po.z);
     }
    }
    buf.needsUpdate=true;
   });
   bits.forEach((o,j)=>{
    const q=smooth(p,.18+(j%5)*.027,.76),theta=j*2.399+q*8;
    o.position.copy(center).addScaledVector(depth,.94-1.59*q)
     .addScaledVector(side,Math.cos(theta)*1.38*(1-q)).addScaledVector(up,Math.sin(theta)*1.31*(1-q));
    o.rotation.set(q*8,theta,q*11);o.scale.set(.065,.048,.11);fade(o,w*reach*(1-smooth(q,.81,1)));
   });
  };
 }
 function mountain(p,a,b){return Math.sin(Math.PI*limit((p-a)/(b-a)));}
 function izanagi(){
  const eye=item(new T.SphereGeometry(1,40,16),basic(0xf33b50),true);
  const pupil=item(new T.CircleGeometry(.24,28),basic(0x210a16),true);
  const iris=ring(0x350e1b,.018);
  const marks=Array.from({length:3},()=>new T.Group());
  const tailShape=new T.Shape();tailShape.moveTo(-.11,.04);tailShape.quadraticCurveTo(-.08,.29,.19,.27);
  tailShape.quadraticCurveTo(.023,.16,.078,.036);tailShape.closePath();
  const tail=new T.ShapeGeometry(tailShape,7);resources.add(tail);
  for(const mark of marks){
   group.add(mark);const m=basic(0x240814),dot=item(new T.CircleGeometry(.121,16),m,true),blade=item(tail,m);
   mark.add(dot,blade);mark.userData.ink=m;
  }
  const bands=[ring(0xff5e72,.020,true),ring(0xff937e,.032,true),ring(0xff465c,.018,true)];
  const grit=flecks(18,[0xff918b,0xf83b56,0xf3c0a2]);
  const lashes=Array.from({length:3},(_,j)=>{
   const geo=new T.BufferGeometry(),buf=new T.BufferAttribute(new Float32Array(44*3),3),idx=[];
   for(let k=0;k<42;k+=2)idx.push(k,k+1,k+2,k+1,k+3,k+2);
   geo.setAttribute('position',buf);geo.setIndex(idx);
   return {o:item(geo,basic([0xff7383,0xff394d,0xfbbaa2][j],true),true),buf};
  });
  // Reuse the actual fighter geometry for two red afterimages. Never dispose shared geometry.
  const ghostMats=[basic(0xef506b,true),basic(0x7d3149)];
  for(const m of ghostMats)m.morphTargets=true;
  const ghosts=ghostMats.map(mat=>slot.bodyMeshes.filter(m=>!m.isSkinnedMesh).map(source=>{
   const o=item(source.geometry,mat);o.matrixAutoUpdate=false;return {o,source};
  }));
  const center=new T.Vector3(),rewind=new T.Vector3();
  return (p,y)=>{
   locate(y);slot.actor.updateMatrixWorld(true);
   const w=stage(p,.08,.26,.58,.82),lid=1-.94*smooth(p,.49,.66);
   const reveal=.1+.71*smooth(p,.07,.28),cancel=stage(p,.3,.49,.69,.88);
   const sign=face(slot.side==='allyTeam');
   center.copy(slot.home).setY(y+2.21).addScaledVector(dir,-1.35);center.z+=.14;
   eye.position.copy(center);eye.scale.set(reveal,reveal*.59*lid,.13);fade(eye,w*.88);
   pupil.position.copy(center);pupil.position.z+=.145;pupil.scale.set(reveal,reveal*.59*lid,1);fade(pupil,w);
   iris.position.copy(center);iris.position.z+=.14;iris.scale.set(reveal*.71,reveal*.42*lid,1);fade(iris,w*.92);
   marks.forEach((m,j)=>{
    const theta=j*2.094-p*6.8;m.position.copy(center);m.position.x+=Math.cos(theta)*reveal*.55;
    m.position.y+=Math.sin(theta)*reveal*.33*lid;m.position.z+=.15;
    m.rotation.z=theta+.65;m.scale.set(reveal,reveal*lid,1);m.userData.ink.opacity=w;m.visible=w>.01;
   });
   ghosts.forEach((arr,j)=>{
    const faded=cancel*(j?.37:.72);
    ghostMats[j].opacity=faded;
    // Keep the abandoned pose in world space as the caster snaps back.
    rewind.subVectors(slot.home,slot.actor.position).addScaledVector(dir,.59-j*.62);
    rewind.multiplyScalar(smooth(p,.30,.56));
    rewind.y=.03*j;
    for(const {o,source} of arr){
     o.visible=faded>.008;if(!o.userData.before||p<=.41)o.userData.before=source.matrixWorld.clone();
     o.matrix.copy(o.userData.before);o.matrix.elements[12]=source.matrixWorld.elements[12]+rewind.x;
     o.matrix.elements[13]+=rewind.y;o.matrix.elements[14]=source.matrixWorld.elements[14]+rewind.z;
     if((p<=.41||!o.userData.captured)&&source.morphTargetInfluences&&o.morphTargetInfluences)
      for(let k=0;k<source.morphTargetInfluences.length;k++)o.morphTargetInfluences[k]=source.morphTargetInfluences[k];
     o.userData.captured=true;o.matrixWorldNeedsUpdate=true;
    }
   });
   bands.forEach((ring,j)=>{
    const q=limit((p-.19-j*.053)/.61),pulse=stage(p,.22+j*.05,.36+j*.05,.64+j*.023,.91);
    ring.position.copy(slot.home).setY(y+.075+j*.055);ring.rotation.x=-Math.PI*.5;ring.rotation.y=sign*.04*j;
    ring.scale.setScalar(.28+1.78*(1-q));fade(ring,pulse*.32);
   });
   lashes.forEach(({o,buf},j)=>{
    const phase=stage(p,.18+j*.035,.33+j*.028,.55+j*.038,.80),q=smooth(p,.25,.78);
    fade(o,phase*.44);if(!o.visible)return;
    for(let k=0;k<22;k++){
     const t=k/21,r=.37+(1-q)*1.22-.25*t,angle=j*2.094+t*4.2+7.5*q;
     const x=slot.home.x+Math.cos(angle)*r,z=slot.home.z+Math.sin(angle)*r;
     const h=y+.1+1.99*t+.20*q;
     const edge=.086*Math.sin(t*Math.PI)*phase;
     buf.setXYZ(k*2,x+Math.cos(angle)*edge,h-edge,z+Math.sin(angle)*edge);
     buf.setXYZ(k*2+1,x-Math.cos(angle)*edge,h+edge,z-Math.sin(angle)*edge);
    }
    buf.needsUpdate=true;
   });
   grit.forEach((o,j)=>{
    const q=smooth(p,.26+j%4*.028,.76),theta=j*2.399-q*5;
    const radius=.28+1.69*(1-q);
    o.position.copy(slot.home).setY(y+.23+q*1.18+j%3*.07);
    o.position.x+=radius*Math.cos(theta);o.position.z+=radius*Math.sin(theta);
    o.rotation.set(theta,q*10,j);o.scale.set(.051,.026,.103);fade(o,stage(p,.26,.38,.65,.86));
   });
  };
 }
 const draw=[chain,kamui,izanagi][i]();
 let elapsed=-1,disposed=false;
 return {
  update(ms,y){if(disposed)return false;if(ms>=duration){this.dispose();return false}elapsed=ms;draw(limit(ms/duration),y);return true;},
  dispose(){if(disposed)return;disposed=true;scene.remove(group);for(const o of resources)o.dispose();resources.clear();},
  motion(actor,ms,out){
   out.set(0,0,0);if(disposed||ms<0||ms>=duration||(actor!==slot&&actor!==target))return;
   const rx=target.home.x-slot.home.x,rz=target.home.z-slot.home.z;
   const n=Math.hypot(rx,rz);if(n<1e-4)return;
   const self=actor===slot,offset=shift(ms/duration,self)*(self?1:-1);
   out.set(rx/n*offset,0,rz/n*offset);
   // Actor scale and roll are reset each frame by battle-scene before motion.
   const p=ms/duration;
   if(!self&&i===0)out.y=.26*stage(p,.48,.61,.64,.81);
   if(!self&&i===1){
    const twist=stage(p,.33,.63,.69,.9);
    out.y=.39*twist;
    actor.actor.scale.multiplyScalar(1-.36*twist);
    actor.actor.rotation.z+=.65*twist*Math.sign(rx);
   }
  },
  inspect(){return {kind:group.name,technique:i,elapsedMs:elapsed,disposed,objects:group.children.length};}
 };
}
function posture(actor,p,index,sign){
 const a=p<0?0:stage(p,.03,.23,.41,.74);
 const b=p<0?0:stage(p,.40,.59,.67,.97);
 actor.rotation.x=0;
 if(p<0)return;
 if(index===0){actor.rotation.z+=sign*(.26*a-.36*b);actor.rotation.x=-.10*a;}
 if(index===1){actor.rotation.z+=sign*(-.15*a+.075*b);actor.rotation.x=.10*a-.04*b;}
 if(index===2){actor.rotation.z+=sign*(.32*a-.30*b);actor.rotation.x=-.10*a+.16*b;}
}
root.ObitoCombat=Object.freeze({create,posture,duration});
const previous=root.createArenaTechniqueFX;
if(previous)root.createArenaTechniqueFX=function(T,scene,slot,target,index,...args){
 if(slot.id==='obito'&&index>=0&&index<=2)return create(T,scene,slot,target,index);
 return previous(T,scene,slot,target,index,...args);
};
})(typeof window==='undefined'?globalThis:window);

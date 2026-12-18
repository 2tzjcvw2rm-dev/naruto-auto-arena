// Loaded after battle-visual-upgrade. Slot order, damage and timing belong to the game.
(()=>{
 const draws={
  sakura:[smash,seal,heal],
  obito:[chain,null,rewrite],
  hinata:[palm,null,guard]
 };
 const prior=window.createArenaTechniqueFX;
 window.createArenaTechniqueFX=function(T,scene,slot,target,index,...args){
  const draw=draws[slot.id]?.[index];
  if(!draw)return prior(T,scene,slot,target,index,...args);
  const kind=window.ArenaTechniques.get(slot.id,index).id;
  const root=new T.Group();root.name=kind;scene.add(root);
  function mesh(geometry,color){
   const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,
    depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending}));
   m.material.color.convertSRGBToLinear();root.add(m);return m;
  }
  const ring=(c,t=.04)=>mesh(new T.TorusBufferGeometry(1,t,5,48),c);
  const frame=draw({T,mesh,ring,slot,target,E:T.MathUtils.smoothstep});
  let elapsedMs=0,disposed=false;
  function dispose(){
   if(disposed)return;
   disposed=true;scene.remove(root);
   root.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
  }
  return {dispose,inspect:()=>({kind,technique:index,id:slot.id,elapsedMs,disposed}),
   update(ms,y){
    if(disposed||ms>=1400){dispose();return false}
    elapsedMs=ms;frame(ms/1400,y);return true;
   }};
 };
 function smash({T,mesh,ring,target,E}){
  const wave=ring(0xffbb94,.055);
  const cracks=[];
  for(let i=0;i<9;i++){
   const a=i*2.4;
   const pt=(r,b)=>new T.Vector3(r*Math.cos(b),0,r*Math.sin(b));
   const path=[pt(.04,a),pt(.4,a+.23),pt(.59,a-.05),pt(.96+i%3*.12,a+.11)];
   cracks.push(mesh(new T.TubeBufferGeometry(new T.CatmullRomCurve3(path),9,.018,3,false),0x583723));
  }
  const rubble=Array.from({length:12},(_,i)=>{
   const rock=mesh(new T.OctahedronBufferGeometry(1),i%2?0x9c704f:0x75543f);
   return rock;
  });
  return (p,y)=>{
   const t=E(p,.45,.88),w=E(p,.43,.5)*(1-t);
   wave.rotation.x=Math.PI/2;wave.position.copy(target.home).setY(y+.07);
   wave.scale.setScalar(.16+1.45*t);wave.material.opacity=w;
   cracks.forEach(o=>{
    o.position.copy(target.home).setY(y+.029);
    o.scale.setScalar(E(p,.43,.62));o.material.opacity=1-E(p,.72,.98);
   });
   rubble.forEach((rock,i)=>{
    const a=i*2.4,r=.22+t*(.65+i%4*.22);
    rock.position.set(target.home.x+Math.cos(a)*r,y+.06+4*t*(1-t)*(.4+i%5*.23),target.home.z+Math.sin(a)*r);
    rock.scale.setScalar((.085+i%4*.035)*w);rock.rotation.set(a,t*8,a+t);rock.material.opacity=w;
   });
  };
 }
 // Reuse strip vertices for the entire cast.
 function stroke(T,mesh,color,width){
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(150),3),idx=[];
  for(let j=0;j<48;j+=2)idx.push(j,j+1,j+2,j+1,j+2,j+3);
  g.setAttribute('position',pos);g.setIndex(idx);
  const strip=mesh(g,color),pt=new T.Vector3();strip.frustumCulled=false;
  return (opacity,path)=>{
   strip.visible=opacity>.003;if(!strip.visible)return;
   strip.material.opacity=opacity;
   for(let j=0;j<=24;j++){
    const t=j/24,r=width*Math.sin(t*Math.PI);
    path(pt,t);
    pos.setXYZ(j*2,pt.x-r*.4,pt.y-r,pt.z-r);
    pos.setXYZ(j*2+1,pt.x+r*.4,pt.y+r,pt.z+r);
   }
   pos.needsUpdate=true;
  };
 }
 function hands(T,slot,y,p){
  return new T.Vector3(0,0,.4+.15*p).applyQuaternion(slot.actor.quaternion)
   .add(slot.actor.position).setY(y+1.26-.21*p);
 }
 function seal({T,mesh,slot,E}){
  const diamond=mesh(new T.OctahedronBufferGeometry(1),0xc759ff);
  const blooms=(slot.recipients||[slot]).map(unit=>({
   unit,flow:stroke(T,mesh,0xffbbdc,.052),
   petals:Array.from({length:5},()=>mesh(new T.OctahedronBufferGeometry(1),0xff9abe))
  }));
  return (p,y)=>{
   const w=E(p,0,.19)*(1-E(p,.48,.74));
   diamond.position.copy(slot.home).setY(y+1.96+.17*w);
   diamond.scale.set(.16*w,.24*w,.12*w);
   const start=hands(T,slot,y,E(p,.22,.44));
   blooms.forEach(({unit,flow,petals},j)=>{
    const q=p-j*.029,b=E(q,.39,.57)*(1-E(q,.73,.88));
    const head=E(q,.18,.49),tail=E(q,.36,.65);
    flow(.95*E(q,.17,.25)*(1-E(q,.55,.65)),(pt,t)=>{
     const u=tail+t*(head-tail);
     pt.copy(start).lerp(unit.home,u);pt.y=start.y+(y+.12-start.y)*u+.4*Math.sin(Math.PI*u);
    });
    petals.forEach((o,i)=>{
     const a=i*Math.PI*.4+q*1.7;
     o.position.copy(unit.home).setY(y+.09+.13*b);
     o.position.x+=.35*b*Math.sin(a);o.position.z+=.35*b*Math.cos(a);
     o.rotation.set(-.32,a,0,'YXZ');o.scale.set(.14*b,.055*b,.34*b);o.material.opacity=.92*b;
    });
   });
  };
 }
 function heal({T,mesh,slot,target,E}){
  const bands=[-1,1].map(side=>({side,flow:stroke(T,mesh,0x4affae,.065),
   core:stroke(T,mesh,0xdeffea,.024),curl:stroke(T,mesh,0x62ffab,.054)}));
  return (p,y)=>{
   const start=hands(T,slot,y,E(p,.22,.44));
   const w=E(p,.06,.26)*(1-E(p,.54,.79)),head=E(p,.19,.47);
   bands.forEach(({side,flow,core,curl})=>{
    const path=(pt,t)=>{
     const u=t*head;
     pt.copy(start).lerp(target.home,u);pt.z+=side*(.09+.33*u);
     pt.y=start.y+(y+.34-start.y)*u+(.52+side*.14)*Math.sin(Math.PI*u);
    };
    flow(.82*w,path);core(w,path);
    curl(E(p,.35,.5)*(1-E(p,.8,1)),(pt,t)=>{
     const a=t*4.9+p*9;
     pt.copy(target.home);pt.x+=side*.5*Math.cos(a);pt.z+=side*.5*Math.sin(a);
     pt.y=y+.12+t*.86+.84*E(p,.41,.91);
    });
   });
  };
 }
 function chain({T,ring,slot,target,E}){
  const links=Array.from({length:23},(_,i)=>ring(i%2?0x243045:0x8895a7,.29));
  const start=new T.Vector3(),axis=new T.Vector3(1,0,0),along=new T.Vector3();
  return (p,y)=>{
   const throwEnd=E(p,.14,.48),pull=E(p,.43,.61),release=E(p,.69,.9);
   start.copy(slot.actor.position).setY(y+1.03+.14*pull);
   const radius=.64-.31*pull+.23*release;
   links.forEach((o,i)=>{
    const t=i/22,w=E(throwEnd,t-.06,t+.01)*(1-E(release,1-t,1.06-t));
    const a=(t-.25)*8.6-Math.PI;
    o.position.copy(target.home).setY(y+.91+.32*(t-.25));
    o.position.x+=radius*Math.cos(Math.max(-Math.PI,a));o.position.z+=radius*Math.sin(Math.max(-Math.PI,a));
    if(t<.25){
     along.subVectors(o.position,start).normalize();
     o.position.lerp(start,1-t*4);o.position.y+=.28*(1-pull)*Math.sin(t*4*Math.PI);
    }else along.set(-Math.sin(a),.08,Math.cos(a)).normalize();
    o.quaternion.setFromUnitVectors(axis,along);o.rotateX(i%2?1.21:.14);
    o.scale.set(t<.25?.103:radius*.25,.063,.09);o.material.opacity=w;o.visible=w>.01;
   });
  };
 }
 function rewrite({T,mesh,ring,slot,target,E}){
  // Closing eye and a reversing pulse signify the brief immunity.
  const iris=mesh(new T.CircleBufferGeometry(1,40),0xe13b46);
  const pupil=mesh(new T.CircleBufferGeometry(.38,24),0x21172c);
  const marks=Array.from({length:3},()=>mesh(new T.CircleBufferGeometry(.145,12),0x21172c));
  const lids=[-1,1].map(side=>({side,line:stroke(T,mesh,0x261629,.044)}));
  const rewind=[-1,1].map(side=>({side,line:stroke(T,mesh,0xff695a,.052)}));
  return (p,y)=>{
   const w=E(p,.02,.22)*(1-E(p,.63,.82)),s=.31*w;
   [iris,pupil,...marks].forEach((o,i)=>{
    const a=i*2*Math.PI/3+3*p;
    o.renderOrder=5+i;o.material.opacity=w;
    o.position.copy(slot.home).setY(y+1.49);o.position.x+=slot.side==='allyTeam'?-.6:.6;o.position.z+=.43+i*.013;
    if(i>=2){o.position.x+=.69*s*Math.cos(a);o.position.y+=.69*s*w*Math.sin(a)}
    o.scale.set(s,s*w,1);
   });
   lids.forEach(({side,line})=>line(w,(pt,t)=>{
    pt.copy(iris.position);pt.x+=(t-.5)*1.12;pt.y+=side*.32*w*Math.sin(Math.PI*t);pt.z+=.1;
   }));
   rewind.forEach(({side,line})=>line(E(p,.1,.25)*(1-E(p,.62,.85)),(pt,t)=>{
    const u=E(p-.22*t,.12,.63);
    pt.copy(target.home).lerp(iris.position,u);
    pt.y=y+1+.49*u+side*.51*Math.sin(Math.PI*u);
    pt.z+=.4*Math.sin(6*u)*side;
   }));
  };
 }
 function palm({T,mesh,ring,slot,target,E}){
  const hand=slot.fighter.getObjectByName('RightHand');
  const glow=mesh(new T.IcosahedronBufferGeometry(.145,1),0x8ccafa);
  const pulse=ring(0xb4faff,.075),dot=ring(0xe6d6ff,.22);
  const contact=target.home.clone().lerp(slot.home,.055);
  return (p,y)=>{
   if(hand)hand.getWorldPosition(glow.position);
   else glow.position.copy(slot.actor.position).setY(y+1.15);
   glow.material.opacity=E(p,.12,.38)*(1-E(p,.52,.72));
   const u=E(p,.48,.8);
   for(const o of [pulse,dot]){
    o.position.copy(contact).setY(y+1.14);
    o.scale.setScalar(o===dot?.09:.06+.47*u);
    o.material.opacity=E(p,.43,.53)*(1-u);
   }
  };
 }
 function guard({T,mesh,ring,slot,target,E}){
  const arcs=Array.from({length:8},(_,i)=>ring(i%2?0x55b7ff:0xa0ecff,.018));
  const rim=ring(0x6ce1ff),thread=mesh(new T.CylinderBufferGeometry(.023,.023,1,6),0xb9e8ff);
  const axis=new T.Vector3(0,1,0),delta=target.home.clone().sub(slot.home);
  thread.quaternion.setFromUnitVectors(axis,delta.clone().normalize());
  thread.scale.y=delta.length();
  return (p,y)=>{
   const reach=E(p,0,.3),w=E(p,.15,.43)*(1-E(p,.75,1));
   thread.position.copy(slot.home).lerp(target.home,.5).setY(y+1);
   thread.material.opacity=slot===target?0:reach*(1-E(p,.27,.56));
   rim.position.copy(target.home).setY(y+.05);rim.rotation.x=Math.PI/2;
   rim.scale.setScalar(.92*w);rim.material.opacity=w;
   arcs.forEach((o,i)=>{
    o.position.copy(target.home).setY(y+.77);
    o.rotation.set(.28*Math.sin(i+p*11),i*Math.PI/8+p*4,0,'YXZ');
    o.scale.set(.95*w,1.22*w,.95*w);o.material.opacity=.68*w;
   });
  };
 }
})();

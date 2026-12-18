// Loaded after battle-visual-upgrade. Slot order, damage and timing belong to the game.
(()=>{
 const catalogue={
  sakura:[
   ['okasho','桜花衝','Удар цветущей сакуры','Ōkashō',smash],
   ['byakugo','百豪の印','Печать сотни сил','Byakugō no In',seal],
   ['shosen','掌仙術','Мистическая ладонь','Shōsen Jutsu',heal]
  ],
  obito:[
   ['kusari','鎖','Захват цепью','Kusari',chain],
   ['kamui','神威','Камуи','Kamui'],
   ['izanagi','伊邪那岐','Идзанаги','Izanagi',rewrite]
  ],
  hinata:[
   ['juken','柔拳','Мягкий кулак','Jūken',palm],
   ['hakke-64','八卦六十四掌','Восемь триграмм · 64 ладони','Hakke Rokujūyon Shō'],
   ['shugo-hakke-64','守護八卦六十四掌','Защита восьми триграмм · 64 ладони','Shugo Hakke Rokujūyon Shō',guard]
  ]
 };
 const prior=window.createArenaTechniqueFX;
 window.PalmChainTechniques={};
 for(const [hero,entries] of Object.entries(catalogue)){
  window.PalmChainTechniques[hero]=entries.map(([slug,ja,name,romaji],i)=>{
   skills[hero][i]=name;
   const status=['kusari','byakugo','shugo-hakke-64','izanagi'].includes(slug)?'adaptation':'named';
   return {key:hero+'/'+slug,name,romaji,ja,status};
  });
 }
 window.createArenaTechniqueFX=function(T,scene,slot,target,index,...args){
  const draw=catalogue[slot.id]?.[index]?.[4];
  if(!draw)return prior(T,scene,slot,target,index,...args);
  const kind=window.PalmChainTechniques[slot.id][index].key;
  const root=new T.Group();root.name=kind;scene.add(root);
  function mesh(geometry,color){
   const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,
    depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending}));
   m.material.color.convertSRGBToLinear();root.add(m);return m;
  }
  const ring=(c,t=.04)=>mesh(new T.TorusBufferGeometry(1,t,5,48),c);
  // Retain the existing team-wide chakra streams under the seal.
  const streams=draw===seal?prior(T,scene,slot,target,index,...args):null;
  const frame=draw({T,mesh,ring,slot,target,E:T.MathUtils.smoothstep});
  let elapsedMs=0,disposed=false;
  function dispose(){
   if(disposed)return;
   disposed=true;streams?.dispose();scene.remove(root);
   root.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});
  }
  return {dispose,inspect:()=>({kind,technique:index,id:slot.id,elapsedMs,disposed}),
   update(ms,y){
    if(disposed||ms>=1400){dispose();return false}
    elapsedMs=ms;streams?.update(ms,y);frame(ms/1400,y);return true;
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
 function seal({T,mesh,ring,slot,E}){
  const diamond=mesh(new T.OctahedronBufferGeometry(1),0xc759ff);
  const outline=mesh(new T.RingBufferGeometry(.78,1,4),0xfbb7ff);
  return (p,y)=>{
   const w=E(p,0,.19)*(1-E(p,.48,.74));
   for(const o of [diamond,outline]){
    o.position.copy(slot.home).setY(y+1.87+.23*w);
    const s=o===diamond?.15:.29;
    o.scale.set(s*w,s*1.45*w,s*w);o.material.opacity=w;
   }
  };
 }
 function heal({T,mesh,ring,slot,target,E}){
  const palms=[-1,1].map(()=>mesh(new T.SphereBufferGeometry(.19,12,8),0x54ffac));
  const waves=[ring(0x19e890,.065),ring(0x74ffb9,.062)];
  const strands=[-1,1].map(side=>{
   const points=Array.from({length:32},(_,i)=>{
    const t=i/31,a=t*5.6;
    return new T.Vector3(.41*Math.cos(a)*side,t*1.3,.41*Math.sin(a)*side);
   });
   return mesh(new T.TubeBufferGeometry(new T.CatmullRomCurve3(points),32,.025,5,false),0x22da88);
  });
  return (p,y)=>{
   const w=E(p,.05,.29)*(1-E(p,.74,.98)),travel=E(p,.18,.52);
   palms.forEach((o,i)=>{
    o.position.copy(slot.actor.position).lerp(target.home,travel);
    o.position.x+=(i-.5)*.47;o.position.y=y+1.18+.44*Math.sin(travel*Math.PI);
    o.scale.set(w,.56*w,w);o.material.opacity=.69*w;
    const ribbon=strands[i];ribbon.position.copy(target.home).setY(y+.12);
    ribbon.rotation.y=p*7;ribbon.scale.setScalar(w*travel);ribbon.material.opacity=w*travel;
    const t=E(p,.31+i*.16,.81+i*.16);
    const r=waves[i];r.rotation.x=Math.PI/2;r.position.copy(target.home).setY(y+1.24-1.1*t);
    r.scale.setScalar(.24+.44*Math.sin(t*Math.PI));r.material.opacity=Math.sin(t*Math.PI);
   });
  };
 }
 function chain({T,ring,slot,target,E}){
  const links=Array.from({length:15},(_,i)=>ring(i%2?0x394358:0x787477,.25));
  const point=new T.Vector3();
  return (p,y)=>{
   const w=E(p,.17,.46)*(1-E(p,.64,.9));
   links.forEach((o,i)=>{
    const t=i/14,a=t*Math.PI*2;
    point.copy(target.home);point.x+=.48*Math.cos(a);point.z+=.48*Math.sin(a);
    o.position.copy(slot.actor.position).lerp(point,w);
    o.position.y=y+1-.28*Math.sin(Math.PI*w)+.18*Math.sin(a);
    o.rotation.set(i%2?.95:.28,Math.PI/2-a,.4);
    o.scale.set(.145*w,.084*w,.12*w);o.material.opacity=w;
   });
  };
 }
 function rewrite({T,mesh,ring,slot,target,E}){
  // Closing eye and a reversing pulse signify the brief immunity.
  const iris=mesh(new T.CircleBufferGeometry(1,40),0xe13b46);
  const pupil=mesh(new T.CircleBufferGeometry(.38,24),0x21172c);
  const marks=Array.from({length:3},()=>mesh(new T.CircleBufferGeometry(.145,12),0x21172c));
  const rewind=ring(0xffd9ab),hit=ring(0xff6655);
  return (p,y)=>{
   const w=E(p,.02,.22)*(1-E(p,.63,.82)),s=.5*w;
   [iris,pupil,...marks].forEach((o,i)=>{
    const a=i*2*Math.PI/3+3*p;
    o.renderOrder=5+i;o.material.opacity=w;
    o.position.copy(slot.home).setY(y+1.65);o.position.z+=.43+i*.013;
    if(i>=2){o.position.x+=.69*s*Math.cos(a);o.position.y+=.69*s*w*Math.sin(a)}
    o.scale.set(s,s*w,1);
   });
   rewind.position.copy(slot.home).setY(y+1);rewind.scale.setScalar(1.4*(1-E(p,.23,.72)));
   rewind.material.opacity=w;
   const u=E(p,.48,.93);
   hit.position.copy(target.home).setY(y+1);hit.scale.setScalar(u);hit.material.opacity=Math.sin(Math.PI*u);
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

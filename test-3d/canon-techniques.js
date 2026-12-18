// Loaded after battle-visual-upgrade. Slot order, damage and timing belong to the game.
(()=>{
 const catalogue={
  hinata:[
   ['juken','Мягкий кулак','Jūken',palm],
   ['hakke-64','Восемь триграмм · 64 ладони','Hakke Rokujūyon Shō'],
   ['shugo-hakke-64','Защита восьми триграмм · 64 ладони','Shugo Hakke Rokujūyon Shō',guard]
  ]
 };
 const prior=window.createArenaTechniqueFX;
 window.CanonTechniques={};
 for(const [hero,entries] of Object.entries(catalogue)){
  window.CanonTechniques[hero]=entries.map(([slug,name,romaji],i)=>{
   skills[hero][i]=name;
   return {key:hero+'.'+slug,name,romaji};
  });
 }
 window.createArenaTechniqueFX=function(T,scene,slot,target,index,...args){
  const draw=catalogue[slot.id]?.[index]?.[3];
  if(!draw)return prior(T,scene,slot,target,index,...args);
  const kind=window.CanonTechniques[slot.id][index].key;
  const root=new T.Group();root.name=kind;scene.add(root);
  function mesh(geometry,color){
   const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,
    depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}));
   root.add(m);return m;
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

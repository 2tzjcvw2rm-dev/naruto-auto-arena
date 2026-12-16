/* Hybrid battlefield: original textured ground and local CC0 Quaternius GLBs. */
(()=>{
'use strict';
const files={tree:'tree.glb',bush:'bush.glb',rock:'rock.glb',grass:'grass.glb'};
const base=new URL('assets/arena/',document.currentScript?.src||new URL('./test-3d/arena-maps-v41.js',location.href));
const palettes=[
 ['#7e925e','#b1ad76','#465d40','#b8aa79',true],
 ['#69845a','#9cab70','#3b583d','#ac9c6d',true],
 ['#869b68','#bcc58a','#526b4e','#b8b28b',true],
 ['#928271','#c0ab8c','#655d58','#b9a58b',false],
 ['#536772','#84918b','#283c52','#7f8a87',true],
 ['#c39b61','#e6c28b','#92703f','#dcb582',false]
];
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function placements(map,quality){
 const green=palettes[map][4],out=[],r=rng(917+map),n=quality===0?2:quality===1?3:5;
 for(const side of [-1,1]){
  if(green&&map!==2)out.push({key:'tree',x:side*6.7,z:-4.9,h:3.9,yaw:side*.6});
  for(let i=0;i<n;i++){
   out.push({key:i%2===0?'rock':'bush',x:side*(5.9+r()*2.4),z:-3.1+r()*5.2,h:.32+r()*.36,yaw:r()*6.28});
   if(green)out.push({key:'grass',x:side*(5.8+r()*2),z:-3+r()*6,h:.2+r()*.14,yaw:r()*6.28})
  }
 }
 return out.filter(o=>green||o.key==='rock')
}
function groundTexture(T,map){
 const [soil,light,dark,path]=palettes[map],c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d');if(!g)return null;
 const r=rng(3781+map);
 g.fillStyle=soil;g.fillRect(0,0,1024,512);
 g.fillStyle=path;g.beginPath();g.moveTo(190,0);g.bezierCurveTo(240,120,80,300,0,512);g.lineTo(1024,512);g.bezierCurveTo(910,300,810,120,830,0);g.closePath();g.fill();
 for(let i=0;i<16000;i++){g.globalAlpha=.05+r()*.14;g.fillStyle=i%2?light:dark;g.fillRect(r()*1024,r()*512,.6+r()*4,.5+r()*2)}
 for(let i=0;i<180;i++){const x=r()*1024,y=r()*512,w=2+r()*9;g.fillStyle=dark;g.globalAlpha=.1+r()*.15;g.beginPath();g.ellipse(x,y,w,w*.32,r(),0,Math.PI*2);g.fill()}
 g.globalAlpha=1;g.globalCompositeOperation='destination-in';
 const fade=g.createLinearGradient(0,0,0,512);fade.addColorStop(0,'rgba(255,255,255,0)');fade.addColorStop(.14,'rgba(255,255,255,.97)');fade.addColorStop(.82,'#fff');fade.addColorStop(1,'rgba(255,255,255,.18)');g.fillStyle=fade;g.fillRect(0,0,1024,512);g.globalCompositeOperation='source-over';
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=2;return tex
}
function create(T,scene){
 const root=new T.Group(),props=new T.Group(),floor=new T.Mesh(new T.PlaneGeometry(33,15),new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false}));
 floor.rotation.x=-Math.PI/2;floor.position.set(0,-.025,2.1);floor.renderOrder=-1;root.add(floor,props);scene.add(root);
 let key=-1,detail=-1,serial=0,disposed=false;
 const models=new Map(),pending=new Map();
 function load(id){
  if(models.has(id))return Promise.resolve(models.get(id));
  if(pending.has(id))return pending.get(id);
  const p=new Promise(resolve=>{if(!T.GLTFLoader){resolve(null);return}new T.GLTFLoader().load(new URL(files[id],base).href,g=>{models.set(id,g.scene);resolve(g.scene)},undefined,()=>resolve(null))});
  pending.set(id,p);p.then(()=>pending.delete(id));return p
 }
 function select(map,quality){
  map=Number.isInteger(map)&&palettes[map]?map:0;quality=Math.max(0,Math.min(3,quality|0));
  if(key===map&&detail===quality)return;
  key=map;detail=quality;const ticket=++serial;props.clear();
  floor.material.map?.dispose();floor.material.map=groundTexture(T,map);floor.material.needsUpdate=true;floor.visible=!!floor.material.map;
  const list=placements(map,quality);
  for(const id of new Set(list.map(o=>o.key)))load(id).then(source=>{
   if(!source||ticket!==serial||disposed)return;
   for(const p of list.filter(o=>o.key===id)){
    const model=source.clone(true),box=new T.Box3().setFromObject(model),height=box.max.y-box.min.y;if(!(height>0))continue;
    const center=box.getCenter(new T.Vector3()),holder=new T.Group();model.position.sub(center);model.position.y+=height/2;
    holder.add(model);holder.scale.setScalar(p.h/height);holder.rotation.y=p.yaw;holder.position.set(p.x,0,p.z);props.add(holder)
   }
  })
 }
 return {update(map,quality,y,visible){root.visible=!!visible;if(!visible)return;root.position.y=y;select(map,quality)},inspect(){return {map:key,quality:detail,props:props.children.length,groundY:root.position.y}},dispose(){disposed=true;serial++;root.removeFromParent();floor.geometry.dispose();floor.material.map?.dispose();floor.material.dispose();props.clear()}}
}
window.ArenaMapsV41={create,placements};
})();
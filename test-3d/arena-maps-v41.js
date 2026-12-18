/* Hybrid battlefield: original textured ground and local CC0 Quaternius GLBs. */
(()=>{
'use strict';
const files={tree:'tree.glb',bush:'bush.glb',rock:'rock.glb',grass:'grass.glb'};
const base=new URL('assets/arena/',document.currentScript?.src||new URL('./test-3d/arena-maps-v41.js',location.href));
const palettes=[
 ['#799455','#ded4b8','#595846','#c4bda6',true],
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
  // Large trees already belong to the painted landscape. Keep real props low and at ground level.
  for(let i=0;i<n;i++){
   out.push({key:i%2===0?'rock':'bush',x:side*(6.3+r()*2.1),z:-1.7+r()*4.1,h:.22+r()*.27,yaw:r()*6.28});
   if(green)out.push({key:'grass',x:side*(6.1+r()*2),z:-1.5+r()*4.5,h:.12+r()*.10,yaw:r()*6.28})
  }
 }
 return out.filter(o=>green||o.key==='rock')
}
function groundTexture(T,map){
 const [soil,light,dark,path]=palettes[map],c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d');if(!g)return null;
 const r=rng(3781+map);
 // Broad colour variation followed by fine, directional stone/dirt marks.
 g.fillStyle=soil;g.fillRect(0,0,1024,512);
 function patch(x,y,rx,ry,color,alpha){
  g.save();g.translate(x,y);g.scale(rx,ry);const v=g.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,color);v.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=alpha;g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(let i=0;i<95;i++)patch(r()*1024,r()*512,35+r()*145,10+r()*63,i%3===0?dark:light,.15+r()*.32);
 g.globalAlpha=map===0 ? .95 : .6;g.fillStyle=path;g.beginPath();g.moveTo(140,0);g.bezierCurveTo(210,160,110,310,-60,512);g.lineTo(1084,512);g.bezierCurveTo(930,300,810,130,862,0);g.closePath();g.fill();g.globalAlpha=1;
 for(let i=0;i<240;i++)patch(r()*1024,r()*512,8+r()*49,2+r()*13,i%2?light:dark,.06+r()*.13);
 for(let i=0;i<22000;i++){g.globalAlpha=.08+r()*.19;g.fillStyle=i%2?light:dark;g.fillRect(r()*1024,r()*512,.7+r()*3.6,.5+r()*1.7)}
 for(let i=0;i<360;i++){const x=r()*1024,y=r()*512,w=1+r()*6;g.fillStyle=dark;g.globalAlpha=.18+r()*.16;g.beginPath();g.ellipse(x,y,w,w*.27,r(),0,Math.PI*2);g.fill();g.fillStyle=light;g.globalAlpha=.20;g.fillRect(x-w*.6,y-1,w,1)}
 // Ground texture is composited with the backdrop, not an opaque painted sheet.
 g.globalAlpha=1;g.globalCompositeOperation='destination-in';
 if(map===0){
  g.fillStyle="rgba(255,255,255,.94)";g.fillRect(0,0,1024,512);
 }else{
 const fade=g.createLinearGradient(0,0,0,512);fade.addColorStop(0,'rgba(255,255,255,0)');fade.addColorStop(.25,'rgba(255,255,255,.38)');fade.addColorStop(.60,'rgba(255,255,255,.87)');fade.addColorStop(.88,'rgba(255,255,255,.87)');fade.addColorStop(1,'rgba(255,255,255,.22)');g.fillStyle=fade;g.fillRect(0,0,1024,512);}
 g.globalCompositeOperation='source-over';
 if(map===0){
  // Paint contact shade into the ground under the shops and the gate.
  g.fillStyle='#688149';g.fillRect(0,0,1024,74);
  for(let i=0;i<450;i++)patch(r()*1024,r()*78,5+r()*26,2+r()*9,i%2?soil:dark,.48);
  for(const x of [295,730])patch(x,34,93,39,'#15251d',.95);
  for(let i=0;i<160;i++)patch(r()*1024,70+r()*24,12+r()*39,6+r()*21,i%2?soil:dark,.72);
  for(const x of [410,512,614])patch(x,54,99,45,'#182119',.96);
 }
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=2;return tex
}
function create(T,scene){
 const root=new T.Group(),props=new T.Group(),floor=new T.Mesh(new T.PlaneGeometry(33,15),new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false}));
 floor.rotation.x=-Math.PI/2;floor.position.set(0,-.025,2.1);floor.renderOrder=-1;root.add(floor,props);scene.add(root);
 let courtyard;
 let key=-1,detail=-1,serial=0,disposed=false;
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const sc=shadowCanvas.getContext('2d');const sg=sc.createRadialGradient(32,32,1,32,32,31);sg.addColorStop(0,'rgba(23,28,21,.45)');sg.addColorStop(1,'rgba(23,28,21,0)');sc.fillStyle=sg;sc.fillRect(0,0,64,64);
 const shadowTexture=new T.CanvasTexture(shadowCanvas),shadowGeometry=new T.PlaneGeometry(1,1),shadowMaterial=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false});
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
  if(map===0&&!courtyard&&window.KonohaCourtyard){
   courtyard=window.KonohaCourtyard(T);root.add(courtyard);
  }
  if(courtyard)courtyard.visible=map===0;
  const list=placements(map,quality);
  for(const id of new Set(list.map(o=>o.key)))load(id).then(source=>{
   if(!source||ticket!==serial||disposed)return;
   for(const p of list.filter(o=>o.key===id)){
    const model=source.clone(true),box=new T.Box3().setFromObject(model),height=box.max.y-box.min.y;if(!(height>0))continue;
    const center=box.getCenter(new T.Vector3()),holder=new T.Group();model.position.sub(center);model.position.y+=height/2;
    holder.add(model);holder.scale.setScalar(p.h/height);holder.rotation.y=p.yaw;holder.position.set(p.x,0,p.z);props.add(holder);
    const shadow=new T.Mesh(shadowGeometry,shadowMaterial);shadow.rotation.x=-Math.PI/2;shadow.scale.set(p.h*2.3,p.h*1.4,1);shadow.position.set(p.x,.006,p.z);shadow.renderOrder=1;holder.userData.contactShadow=true;props.add(shadow)
   }
  })
 }
 return {update(map,quality,y,visible){root.visible=!!visible;if(!visible)return;root.position.y=y;select(map,quality)},inspect(){return {map:key,quality:detail,props:props.children.filter(o=>o.userData.contactShadow).length,groundY:root.position.y,courtyard:!!courtyard?.visible}},dispose(){disposed=true;courtyard?.geometry.dispose();courtyard?.material.dispose();serial++;scene.remove(root);floor.geometry.dispose();floor.material.map?.dispose();floor.material.dispose();shadowTexture.dispose();shadowGeometry.dispose();shadowMaterial.dispose();props.clear()}}
}
window.ArenaMapsV41={create,placements};
})();
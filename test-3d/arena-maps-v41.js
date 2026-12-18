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
function courtyardSurface(T,fine){
 const canvas=document.createElement('canvas'),W=canvas.width=1024,H=canvas.height=512;
 const g=canvas.getContext('2d');if(!g)return null;
 const r=rng(43702);
 function wash(x,y,rx,ry,color,strength){
  g.save();g.translate(x,y);g.scale(rx,ry);
  const fade=g.createRadialGradient(0,0,0,0,0,1);
  fade.addColorStop(0,color);fade.addColorStop(1,'rgba(0,0,0,0)');
  g.globalAlpha=strength;g.fillStyle=fade;g.fillRect(-1,-1,2,2);g.restore();
 }
 const bed=g.createLinearGradient(0,0,0,H);
 bed.addColorStop(0,'#79805d');bed.addColorStop(.23,'#ada98f');bed.addColorStop(1,'#bcb8a4');
 g.fillStyle=bed;g.fillRect(0,0,W,H);
 // Weathered court, not a repeating tile: irregular stone cells share their edges.
 const sites=[];
 const rows=fine?13:8,cols=fine?24:13;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  sites.push({x:(i+.50+(r()-.5)*.92)*W/cols,y:77+(j+.50+(r()-.5)*.95)*(H-77)/rows,tone:r()});
 }
 function cell(site){
  let poly=[[0,76],[W,76],[W,H],[0,H]];
  for(const p of sites){
   if(p===site)continue;
   const dx=p.x-site.x,dy=p.y-site.y,mx=(site.x+p.x)/2,my=(site.y+p.y)/2;
   const dist=v=>(v[0]-mx)*dx+(v[1]-my)*dy,next=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
    if(da<=0)next.push(a);
    if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);next.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
   }
   poly=next;
  }
  return poly;
 }
 for(const s of sites){
  const p=cell(s);if(p.length<3)continue;
  const shade=Math.round((fine?153:170)+s.tone*(fine?16:22));
  g.fillStyle='rgb('+shade+','+(shade-1)+','+(shade-16)+')';
  g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);g.closePath();g.fill();
  for(let i=0;i<p.length;i++){
   const a=p[i],b=p[(i+1)%p.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(len<9||r()<.48||(a[1]===76&&b[1]===76))continue;
   const mid=[(a[0]+b[0])*.5,(a[1]+b[1])*.5];
   const start=r()*.37,end=.63+r()*.37;
   const x=a[0]+(b[0]-a[0])*start,y=a[1]+(b[1]-a[1])*start;
   const ex=a[0]+(b[0]-a[0])*end,ey=a[1]+(b[1]-a[1])*end;
   g.lineCap='round';g.lineJoin='round';
   g.beginPath();g.moveTo(x,y+1.05);g.lineTo(mid[0]+1.8,mid[1]+.45);g.lineTo(ex,ey+1.05);
   g.strokeStyle='rgba(235,226,199,.40)';g.lineWidth=1.8;g.stroke();
   g.beginPath();g.moveTo(x,y);g.lineTo(mid[0]+1.8,mid[1]-.6);g.lineTo(ex,ey);
   g.strokeStyle='rgba(65,64,53,'+(.20+r()*.24)+')';g.lineWidth=.65+r()*1.25;g.stroke();
   if(len>36&&r()<.24){
    g.beginPath();g.moveTo(...mid);g.lineTo(mid[0]+(s.x-mid[0])*.48,mid[1]+(s.y-mid[1])*.48);
    g.lineWidth=.7;g.stroke();
   }
  }
 }
 for(let i=0;i<200;i++)wash(r()*W,90+r()*(H-90),14+r()*78,9+r()*39,i%3?'#e8dbbf':'#646851',.03+r()*.12);
 // Natural worn verges and moss at the gate; keep the center uncluttered.
 for(let i=0;i<270;i++)wash(r()*W,73+10*Math.sin(i*1.8)+r()*36,6+r()*30,5+r()*18,i%3?'#70814c':'#acaa7c',.25+r()*.38);
 for(const x of [292,730])wash(x,44,104,49,'#233326',.72);
 wash(512,55,141,43,'#273a29',.77);
 for(let i=0;i<6300;i++){
  const x=r()*W,y=72+r()*(H-72),a=.025+r()*.19;
  g.fillStyle=i%2?'rgba(55,60,47,'+a+')':'rgba(242,227,203,'+a+')';
  g.fillRect(x,y,.5+r()*2.9,.5+r()*1.6);
 }
 const tex=new T.CanvasTexture(canvas);tex.encoding=T.sRGBEncoding;tex.anisotropy=2;return tex;
}
function groundTexture(T,map,fine){
 if(map===0)return courtyardSurface(T,fine);
 const [soil,light,dark,path]=palettes[map],c=document.createElement('canvas');c.width=1024;c.height=512;
 const g=c.getContext('2d');if(!g)return null;
 const r=rng(3781+map);
 // Broad colour variation followed by fine, directional stone/dirt marks.
 g.fillStyle=soil;g.fillRect(0,0,1024,512);
 function patch(x,y,rx,ry,color,alpha){
  g.save();g.translate(x,y);g.scale(rx,ry);const v=g.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,color);v.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=alpha;g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(let i=0;i<95;i++)patch(r()*1024,r()*512,35+r()*145,10+r()*63,i%3===0?dark:light,.15+r()*.32);
 g.globalAlpha=.6;g.fillStyle=path;g.beginPath();g.moveTo(140,0);g.bezierCurveTo(210,160,110,310,-60,512);g.lineTo(1084,512);g.bezierCurveTo(930,300,810,130,862,0);g.closePath();g.fill();g.globalAlpha=1;
 for(let i=0;i<240;i++)patch(r()*1024,r()*512,8+r()*49,2+r()*13,i%2?light:dark,.06+r()*.13);
 for(let i=0;i<22000;i++){g.globalAlpha=.08+r()*.19;g.fillStyle=i%2?light:dark;g.fillRect(r()*1024,r()*512,.7+r()*3.6,.5+r()*1.7)}
 for(let i=0;i<360;i++){const x=r()*1024,y=r()*512,w=1+r()*6;g.fillStyle=dark;g.globalAlpha=.18+r()*.16;g.beginPath();g.ellipse(x,y,w,w*.27,r(),0,Math.PI*2);g.fill();g.fillStyle=light;g.globalAlpha=.20;g.fillRect(x-w*.6,y-1,w,1)}
 // Ground texture is composited with the backdrop, not an opaque painted sheet.
 g.globalAlpha=1;g.globalCompositeOperation='destination-in';
 const fade=g.createLinearGradient(0,0,0,512);fade.addColorStop(0,'rgba(255,255,255,0)');fade.addColorStop(.25,'rgba(255,255,255,.38)');fade.addColorStop(.60,'rgba(255,255,255,.87)');fade.addColorStop(.88,'rgba(255,255,255,.87)');fade.addColorStop(1,'rgba(255,255,255,.22)');g.fillStyle=fade;g.fillRect(0,0,1024,512);
 g.globalCompositeOperation='source-over';
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=2;return tex
}
function create(T,scene){
 const root=new T.Group(),props=new T.Group(),floor=new T.Mesh(new T.PlaneGeometry(33,15),new T.MeshLambertMaterial({color:0xffffff,transparent:true,depthWrite:false}));
 floor.rotation.x=-Math.PI/2;floor.position.set(0,-.025,2.1);floor.renderOrder=-1;root.add(floor,props);scene.add(root);
 let courtyard;
 let alternateFloor=null;
 let fineCourt=false,key=-1,detail=-1,serial=0,disposed=false;
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const sc=shadowCanvas.getContext('2d');const sg=sc.createRadialGradient(32,32,1,32,32,31);sg.addColorStop(0,'rgba(23,28,21,.45)');sg.addColorStop(1,'rgba(23,28,21,0)');sc.fillStyle=sg;sc.fillRect(0,0,64,64);
 const shadowTexture=new T.CanvasTexture(shadowCanvas),shadowGeometry=new T.PlaneGeometry(1,1),shadowMaterial=new T.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false});
 const models=new Map(),pending=new Map();
 function load(id){
  if(models.has(id))return Promise.resolve(models.get(id));
  if(pending.has(id))return pending.get(id);
  const p=new Promise(resolve=>{if(!T.GLTFLoader){resolve(null);return}new T.GLTFLoader().load(new URL(files[id],base).href,g=>{models.set(id,g.scene);resolve(g.scene)},undefined,()=>resolve(null))});
  pending.set(id,p);p.then(()=>pending.delete(id));return p
 }
 function select(map,quality,fine){
  map=Number.isInteger(map)&&palettes[map]?map:0;quality=Math.max(0,Math.min(3,quality|0));
  if(key===map&&detail===quality&&fineCourt===fine)return;
  const reloadProps=key!==map||detail!==quality;
  // Keep the other framing's surface for Paper Ocean. Props stay in place.
  if(key!==map){
   alternateFloor?.dispose();alternateFloor=null;
   floor.material.map?.dispose();floor.material.map=groundTexture(T,map,fine);
   floor.material.needsUpdate=true;floor.visible=!!floor.material.map;
  }else if(fineCourt!==fine){
   const previous=floor.material.map;
   floor.material.map=alternateFloor||groundTexture(T,map,fine);
   alternateFloor=previous;
  }
  fineCourt=fine;key=map;detail=quality;
  if(map===0&&!courtyard&&window.KonohaCourtyard){
   courtyard=window.KonohaCourtyard(T);root.add(courtyard);
  }
  if(courtyard){
   courtyard.visible=map===0;
   courtyard.scale.y=fine?.91:1;
   courtyard.position.z=fine?-.37:0;
  }
  if(!reloadProps)return;
  const ticket=++serial;props.clear();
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
 return {update(map,quality,y,visible,fine=false){root.visible=!!visible;if(!visible)return;root.position.y=y;select(map,quality,fine)},inspect(){return {map:key,quality:detail,props:props.children.filter(o=>o.userData.contactShadow).length,groundY:root.position.y,courtyard:!!courtyard?.visible}},dispose(){disposed=true;courtyard?.geometry.dispose();courtyard?.material.dispose();serial++;scene.remove(root);floor.geometry.dispose();alternateFloor?.dispose();floor.material.map?.dispose();floor.material.dispose();shadowTexture.dispose();shadowGeometry.dispose();shadowMaterial.dispose();props.clear()}}
}
window.ArenaMapsV41={create,placements};
})();
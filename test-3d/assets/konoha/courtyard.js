// Original scenery. Bake the static pieces into one vertex-coloured mesh.
window.KonohaCourtyard = function(T) {
 const positions=[], normals=[], colors=[];
 const cube=new T.BoxBufferGeometry(), crown=new T.DodecahedronBufferGeometry(1);
 const pose=new T.Object3D(), v=new T.Vector3(), normal=new T.Matrix3();
 function part(hex,x,y,z,w,h,d,tilt=0,shape=cube){
  const color=new T.Color(hex).convertSRGBToLinear();
  pose.position.set(x,y,z);
  pose.scale.set(w,h,d);
  pose.rotation.set(tilt,0,0);
  pose.updateMatrix();
  normal.getNormalMatrix(pose.matrix);
  const {position,normal:n}=shape.attributes;
  for(let i=0;i<(shape.index?.count??position.count);i++){
   const j=shape.index?shape.index.getX(i):i;
   v.fromBufferAttribute(position,j).applyMatrix4(pose.matrix).toArray(positions,positions.length);
   v.fromBufferAttribute(n,j).applyNormalMatrix(normal).toArray(normals,normals.length);
   colors.push(color.r,color.g,color.b);
  }
 }
 const wood=0x604436, slate=0x354455, stone=0x898873, plaster=0xd9cba2;
 // Front-facing surfaces for the fixed battle camera. Use a repeatable
 // sequence so changing battle quality never consumes gameplay randomness.
 let seed=12473;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function face(hex,a,b,c,d){
  const tint=new T.Color(hex).convertSRGBToLinear();
  const n=new T.Vector3().fromArray(b).sub(v.fromArray(a))
   .cross(new T.Vector3().fromArray(c).sub(v.fromArray(a))).normalize();
  for(const point of d?[a,b,c,a,c,d]:[a,b,c]){
   positions.push(...point);normals.push(n.x,n.y,n.z);
   colors.push(tint.r,tint.g,tint.b);
  }
 }
 function roof(x,y,z,w,tile){
  // A dark underlay shows through narrow gaps between the overlapping rows.
  part(tile,x,y,z-.58,w,.12,1.28,-.32);
  part(slate,x,y,z+.58,w,.09,1.28,.32);
  part(wood,x,y-.26,z+1.14,w,.13,.12);
  part(slate,x,y+.24,z,w+.28,.15,.21);
  part(0x718191,x,y+.32,z,w+.3,.035,.22);
  const columns=19,step=w/columns;
  function point(i,t,lift=0){
   const edge=(i/columns-.5)*2;
   return [x+w*edge*.5,y+.28-.55*t+.13*t*t+.12*edge**6*t+lift,z+t*1.23];
  }
  for(let i=0;i<columns;i++){
   for(let j=0;j<5;j++){
    const t=j/5,u=t+.198;
    const color=[tile,0x596d7a,0x50616d,0x607480][Math.floor(random()*4)];
    face(color,point(i,u,.022),point(i+.99,u,.022),point(i+.99,t),point(i,t));
   }
   for(let j=0;j<2;j++){
    const t=j/2,u=t+.5;
    face(0x80919a,point(i,u,.03),point(i+.16,u,.066),point(i+.16,t,.066),point(i,t,.03));
    face(0x384c5a,point(i+.16,u,.066),point(i+.33,u,.03),point(i+.33,t,.03),point(i+.16,t,.066));
   }
   const [px,py,pz]=point(i+.16,1);
   part(slate,px,py-.015,pz,step,.085,.08);
   part(0x78828a,px,py+.015,pz+.047,.075,.065,.034);
  }
 }
 function foliage(x,y,z,r){
  // Stagger small pointed leaf sprays in depth, with shade below each branch.
  const tones=[0x193f3c,0x24544c,0x38664c,0x497e50,0x699550,0x90ac5d];
  for(let k=0;k<10;k++){
   const angle=k*2.4,dist=Math.sqrt(k/10);
   const cx=x+r*dist*Math.cos(angle),cy=y+r*dist*Math.sin(angle)*.76;
   const cz=z+r*(1-dist)*.52;
   for(let j=0;j<7;j++){
    const a=j*.898,dx=Math.cos(a),dy=Math.sin(a);
    const size=r*(.28+random()*.34);
    const color=tones[Math.max(0,Math.min(5,Math.floor(1.6+(cy-y)/r*2+dy*.8+random()*2)))];
    face(color,[cx,cy,cz],[cx+size*(dx+dy*.85),cy+size*(dy-dx*.85),cz+.04],
     [cx+size*1.34*dx,cy+size*1.34*dy,cz+.075],
     [cx+size*(dx-dy*.85),cy+size*(dy+dx*.85),cz+.04]);
   }
  }
 }
 for(const side of [-1,1]){
  // Recessed shops with latticed shutters and canvas awnings.
  const x=side*3.15,z=side>0?-5.15:-5.55;
  part(plaster,x,1,z,3.3,2,1.8);
  part(stone,x,.13,z,3.5,.32,2);
  part(wood,x,.95,z+.92,3.25,1.45,.08);
  part(0x383536,x,1,z+.97,2.84,1.1,.04);
  for(let i=-5;i<=5;i++)part(0x92694a,x+i*.25,1,z+1,.055,1.15,.05);
  part(wood,x,.49,z+1,3,.1,.12);
  roof(x,2.12,z,3.75,0x627180);
  for(const dx of [-1.45,1.45])part(wood,x+dx,.74,z+1.65,.08,1.48,.08);
  // Draped canvas, with a stitched hem and a sag between support posts.
  const cloth=side>0?[0x899744,0x94a34d]:[0x496769,0x526f70];
  function canopy(i,t){
   const span=i/14-1;
   return [x+span*1.58,1.8-.67*t+.35*t*t+.16*span*span*t,z+.95+t*.86];
  }
  for(let i=0;i<28;i++){
   for(let row=0;row<4;row++){
    const a=row/4,b=a+.25;
    face(cloth[(i>>2)%2],canopy(i,b),canopy(i+1,b),canopy(i+1,a),canopy(i,a));
   }
   const a=canopy(i,1),b=canopy(i+1,1);
   const hem=([u,h,d])=>[u,h-.14+.026*Math.cos(14*(u-x)),d+.022];
   face(cloth[(i>>2)%2],hem(a),hem(b),b,a);
   face(0xc8b67d,canopy(i,1),canopy(i+1,1),canopy(i+1,.961),canopy(i,.961));
  }
  for(const h of [.72,1.13])part(wood,x,h,z+1.04,3,.062,.06);
  for(let i=0;i<5;i++){
   const tx=side*(5.14+i*.9),tz=-4.52+random()*.55;
   part(wood,tx,.96,tz,.2,2.17,.2);
   foliage(tx,.38,tz,.57);
   for(let j=0;j<4;j++)
    foliage(tx+.37*Math.sin(i+j*3),1+j*.56+.43*random(),tz+.32*random(),.72+random()*.18);
  }
  for(let i=0;i<27;i++){
   const r=.16+.09*Math.sin(i*13.7);
   part([0x45602e,0x70863f,0x587238][i%3],side*(1.75+i*.24),.06,-3.17+.16*Math.cos(i),r*1.65,r,r*1.3,i,crown);
  }
 }
 // Gatehouse with stone steps, split curtains and hanging paper lanterns.
 part(plaster,0,1.1,-4.62,3.45,2.2,1.85);
 part(wood,0,.99,-3.66,1.9,2,.12);
 for(const side of [-1,1]){
  // Folded curtains with a dark split and a slightly uneven lower edge.
  for(let i=0;i<24;i++){
   const pleat=j=>[side*(.016+.034*j),.21+.024*Math.sin(j*.86),-3.53+.021*Math.sin(j*1.05)];
   const a=pleat(i),b=pleat(i+1);
   const [l,r]=side<0?[b,a]:[a,b];
   face([0x77355f,0x924776,0x9d5086,0x96497b,0x823969,0x693259][i%6],
    l,r,[r[0],1.84,r[2]],[l[0],1.84,l[2]]);
  }
  part(0x49352e,side*.91,1,-3.55,.11,1.92,.14);
  part(0x806e56,side*1.21,.22,-3.68,.52,.34,.15);
  for(const h of [1.75,1.61])part(wood,side*1.47,h,-3.48,.39,.087,.33);
 }
 for(const side of [-1,1]){
  part(wood,side*1.52,1,-3.64,.17,2,.22);
  part(stone,side*1.52,.18,-3.64,.32,.36,.34);
  part(0xb04c34,side*1.16,1.39,-3.4,.19,.28,.19,0,crown);
  for(const y of [1.15,1.64])part(wood,side*1.16,y,-3.4,.21,.06,.21);
 }
 part(wood,0,1.91,-3.6,3.8,.18,.32);
 roof(0,2.26,-4.55,4.13,0x536376);
 for(let i=0;i<3;i++)part(i%2?stone:0xa3a08a,0,.025+i*.067,-3.01-i*.22,2.85-i*.14,.095,.29);
 cube.dispose(); crown.dispose();
 const geometry=new T.BufferGeometry();
 for(const [key,data] of Object.entries({position:positions,normal:normals,color:colors}))
  geometry.setAttribute(key,new T.Float32BufferAttribute(data,3));
 const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true}));
 mesh.name='Konoha courtyard';
 return mesh;
};

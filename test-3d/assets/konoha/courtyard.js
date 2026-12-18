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
 function roof(x,y,z,w,tile){
  for(const side of [-1,1]){
   part(tile,x,y,z+side*.58,w,.12,1.28,side*.32);
   part(slate,x,y-.2,z+side*1.18,w+.12,.11,.13);
   for(let i=-8;i<=8;i++)part(slate,x+i*w/17,y+.06,z+side*.58,.034,.055,1.29,side*.32);
  }
  part(slate,x,y+.23,z,w+.25,.15,.18);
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
  for(let i=-3;i<=3;i++){
   const cloth=side>0?0x929644:0x456769;
   part(cloth,x+i*.45,1.61,z+1.31,.448,.05,.89,.32);
   part(cloth,x+i*.45,1.39,z+1.73,.44,.17,.05);
  }
  // Stepped tree silhouettes and low planting along the rear verge.
  for(let i=0;i<7;i++){
   const tx=side*(5.15+i*.66),tz=-4.45-Math.sin(i*3.7)*.42;
   part(wood,tx,.96,tz,.2,2.17,.2);
   part(0x345031,tx,.11,tz,.69,.35,.56,i,crown);
   for(let j=0;j<3;j++)part([0x294f43,0x46714b,0x668644][j],tx+.36*Math.sin(i+j),1.35+j*.6+.32*Math.cos(i),tz,.95,.91,.89,i+j,crown);
  }
  for(let i=0;i<27;i++){
   const r=.16+.09*Math.sin(i*13.7);
   part([0x45602e,0x70863f,0x587238][i%3],side*(1.75+i*.24),.06,-3.17+.16*Math.cos(i),r*1.65,r,r*1.3,i,crown);
  }
 }
 // Gatehouse with stone steps, split curtains and hanging paper lanterns.
 part(plaster,0,1.1,-4.62,3.45,2.2,1.85);
 part(wood,0,.99,-3.66,1.9,2,.12);
 for(let i=-6;i<=6;i++)part(i%2?0x77416b:0x854b79,i*.127,.99,-3.56,.126,1.66,.08);
 part(0x402639,0,.99,-3.51,.038,1.7,.04);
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

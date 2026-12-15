/* Unrigged original model; procedural solid paper, driven solely by arena game time. */
(function(){
'use strict';
const T=window.THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ease=T.MathUtils.smoothstep;
const durations=[1750,1900,3550],impactTimes=[1250,1200,2630];
// Original OBJ axes are Z up, -Y forward. Bake once per shared geometry.
// Move skin and sleeves with the same shoulder/elbow weights.
const paperPoses=new WeakMap();
function foldGeometry(source,wing){
 if(paperPoses.has(source))return paperPoses.get(source);
 const geometry=source.clone(),pos=geometry.attributes.position;
 geometry.morphAttributes.position=[0,1,2].map(pose=>{
  const out=pos.clone();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),s=Math.sign(x),u=Math.abs(x);
   if(wing){
    const span=Math.max(0,u-13),angle=[.54,.16,.68][pose];
    out.setXYZ(i,x-s*span*(1-Math.cos(angle)),y+span*Math.sin(angle),z+span*[-.04,.09,.14][pose]);
    continue;
   }
   if(pose===2){
    const head=ease(z,132,148),foot=1-ease(z,0,64);
    out.setXYZ(i,x,y+(z-139)*.16*head+foot*s*9,z-y*.16*head+foot*(s>0?6:1));
   }
   const weight=ease(u,16,29)*ease(z,78,96)*(1-ease(z,143,150));
   if(!weight)continue;
   const a=[.23,.91,.49][pose],b=[.23,1.94,1.32][pose];
   const upper=Math.min(21,Math.max(0,u-17)),lower=Math.max(0,u-38);
   const dx=upper*(Math.cos(a)-1)+lower*(Math.cos(b)-1);
   const forward=upper*Math.sin(a)+lower*Math.sin(b);
   out.setXYZ(i,x+s*weight*dx,y-weight*forward,z+weight*(u-17)*[-.18,.48,.89][pose]);
  }
  return out;
 });
 paperPoses.set(source,geometry);return geometry;
}
function pose(fighter){
 const rest=fighter.rotation.clone(),parts=[];
 fighter.traverse(o=>{
  if(!o.isMesh||!/^Object_(6|8|10|12|14|16|18)$/.test(o.name))return;
  const wing=o.name==='Object_16',source=o.geometry,material=o.material;
  o.geometry=foldGeometry(source,wing);o.material=material.clone();o.material.morphTargets=true;
  const reveal={value:1};
  if(wing)o.material.onBeforeCompile=shader=>{
   shader.uniforms.reveal=reveal;
   shader.vertexShader='varying float wingSpan;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n wingSpan=abs(position.x)/212.;');
   shader.fragmentShader='varying float wingSpan; uniform float reveal;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
    '#include <clipping_planes_fragment>\n if(wingSpan>reveal)discard;');
  };
  o.updateMorphTargets();parts.push({o,wing,source,material,reveal});
 });
 function update(p,k,time=0){
  fighter.rotation.copy(rest);
  const breathe=.5+.5*Math.sin(time*.0022);
  const gather=ease(p,0,.21)*(1-ease(p,.31,.5));
  const cast=ease(p,.31,.51)*(1-ease(p,k===2?.78:.73,1));
  for(const {o,wing,reveal} of parts){
   const ult=k===2&&p>=0;
   if(wing)reveal.value=ult?1.01-.80*ease(p,0,.07)+.8*ease(p,.07,.32)-.65*ease(p,.78,.915)+.65*ease(p,.915,1):1;
   if(!(k===1&&p>=0)&&!ult&&!wing&&!['Object_6','Object_10'].includes(o.name)){o.morphTargetInfluences.fill(0);continue;}
   const w=o.morphTargetInfluences;
   if(k===1&&p>=0){
    const bind=ease(p,.37,.64)*(1-ease(p,.67,.95));
    const reach=ease(p,.14,.32)*(1-ease(p,.33,.55));
    w[2]=wing?.72*reach:.94*reach+.14*bind;
    w[1]=(1-w[2])*Math.max(gather,bind);
    w[0]=(1-w[1]-w[2])*(wing?.83:.38+.1*breathe);
    continue;
   }
   w[0]=(wing?.83:.38+.1*breathe)*(1-gather-cast);
   w[1]=gather+(k===0?cast:0);
   w[2]=k===2?cast*(wing?.63+.27*Math.sin(p*18):1):k===1?.7*cast:0;
  }
  if(k===1){
   const snap=ease(p,.26,.48)*(1-ease(p,.69,.97));
   fighter.rotation.y+=.42*gather-.48*snap;
   fighter.rotation.z+=.15*gather-.12*snap;
  }
  fighter.rotation.y+=.18*gather-(k===0?.24:.09)*cast;
  fighter.rotation.x+=(k===2?-.11:.10)*cast;
 }
 return {update,dispose(){fighter.rotation.copy(rest);for(const {o,source,material} of parts){
  o.material.dispose();o.material=material;o.geometry=source;o.updateMorphTargets();
 }},inspect:()=>({rigged:false,mode:'paper-folds',parts:parts.length})};
}
function folded(length,width){
 const g=new T.BufferGeometry(),a=[],c=[];
 const ring=[[0,width,0],[0,0,width*.35],[0,-width,0],[0,0,-width*.35]];
 for(let i=0;i<4;i++){a.push(length*.65,0,0,...ring[i],...ring[(i+1)%4],-length*.35,0,0,...ring[(i+1)%4],...ring[i]);const shade=i%2?.64:.96;for(let j=0;j<6;j++)c.push(shade,shade,shade*.98);}
 g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;
}
// A single static instance buffer. The vertex shader folds each page along its
// spine, assembles the pinions and routes the remaining pages into the trench.
function paperFlight(root,slot,victims,cx,cz,width,depth){
 const count=window.innerWidth<700?2048:3584;
 const geo=new T.PlaneBufferGeometry(1,1,2,2);
 let state=76193;
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 const seeds=new Float32Array(count*4),dest=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const v=victims[i%victims.length]?.home||slot.home;
  seeds.set([i,random(),random(),random()],4*i);
  dest.set([v.x,0,v.z],3*i);
 }
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));
 geo.setAttribute('dest',new T.InstancedBufferAttribute(dest,3));
 const uniforms={time:{value:0},origin:{value:slot.home},sea:{value:new T.Vector4(cx,cz,width,depth)},yaw:{value:0}};
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader:`
  attribute vec4 seed;
  attribute vec3 dest;
  uniform float time,yaw;
  uniform vec3 origin;
  uniform vec4 sea;
  varying vec2 page;
  varying float seal,light,heat;
  mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
   float i=seed.x,u=seed.y,v=seed.z,w=seed.w,t=time;
   float s=mod(i,2.)*2.-1.,a=6.283*u+t*(2.4+v);
   float start=smoothstep(.04+w*.48,.4+w*.48,t);
   float release=smoothstep(2.64+.33*v,3.51,t);
   float fly=smoothstep(.74+w*.64,1.65+w*.31,t);
   float pop=smoothstep(2.05+.58*u,2.84+.46*u,t);
   vec3 vortex=origin+vec3(cos(a)*(1.+w),.22+3.4*v+.28*sin(a),sin(a)*(1.+w));
   float reveal=smoothstep(.57,1.32,t);
   float nearSide=smoothstep(-.6,.15,dot(vortex-origin,vec3(sin(yaw),0.,cos(yaw))));
   start*=mix(1.-nearSide*.96,1.,reveal);
   vec3 p=vortex;
   float roll=a,tilt=a*1.36,size=.13+.15*w;
   if(i<384.){
    float lock=smoothstep(.06+u*.56,.48+u*.66,t)*(1.-release);
    float span=.14+u*2.22,beat=sin(t*5.-u*2.);
    vec3 wing=vec3(s*span*(.66+.34*start),1.02+1.5*smoothstep(.34,1.27,t)*(1.-smoothstep(2.78,3.55,t))
      +u*(1.25+.2*beat)-v*(.4+1.05*sin(u*2.9)), -.22-.3*v+span*.18*beat);
    wing.z-=.29;wing.xz=spin(-yaw)*wing.xz;
    p=mix(vortex,origin+wing,lock);
    roll=mix(a,s*(.42+u*.72),lock);tilt=mix(tilt,.18*beat,lock);
    size=mix(size,.32+.13*w,lock);
    start=mix(start,smoothstep(.0,.35,t),lock);
   }else{
    start*=smoothstep(.48+w*.58,.98+w*.58,t);
    float h=sin(1.57*v);
    vec3 bank=vec3(sea.x+(u-.5)*sea.z,.05+h*h*(s>0.? .48:1.85)*(.75+.32*sin(8.*u+t*4.)+.34*w),
      sea.y+s*(.4*sea.w-.62*v+.31*sin(9.*u+t*4.)+.46*w));
    bool wrap=mod(i,4.)<1.;
    if(wrap)bank=dest+vec3(.74*cos(a),.1+1.96*v,.74*sin(a));
    p=mix(vortex,bank,fly);
    p.y+=sin(fly*3.14159)*(.45+w);
    p+=vec3(cos(a)*pop,4.*pop*(1.-pop)*w,sin(a)*pop)*1.9;
    roll=mix(a,.51*sin(a),fly*(1.-pop));
    tilt=mix(tilt,wrap?.15:1.57*(1.-h),fly*(1.-pop));
    size*=1.-smoothstep(.45,1.,pop);
   }
   vec3 q=position*vec3(.61,1.,1.);
   q.z=.12*abs(position.x)+.13*position.y*position.y*sin(a*2.);
   q.yz=spin(tilt)*q.yz;q.xy=spin(roll)*q.xy;
   if(i<384.)q.xz=spin(-yaw)*q.xz;
   page=uv;seal=i>=384.&&w>.68?smoothstep(1.35+v*.35,1.95+v*.2,t):0.;
   heat=seal*smoothstep(1.88+u*.58,2.05+u*.58,t);
   light=.78+.16*sin(a)+.06*w;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p+q*size*start*(1.-release),1.);
  }`,
  fragmentShader:`
   varying vec2 page;
   varying float seal,light,heat;
   void main(){
    vec2 d=abs(page-.5);
    vec3 paper=mix(vec3(.76,.82,.92),vec3(1.,.99,.94),step(.5,page.x));
    float border=step(.37,max(d.x,d.y))*step(max(d.x,d.y),.43);
    float ring=1.-smoothstep(.02,.045,abs(length(d*vec2(.61,1.))-.14));
    float ink=max(ring,max(step(d.x,.036)*step(d.y,.31),step(d.x,.17)*step(.58,sin(page.y*49.))*step(d.y,.28)));
    paper=mix(paper,vec3(.64,.055,.025),seal*border);
    paper=mix(paper,vec3(.075,.03,.02),seal*ink);
    gl_FragColor=vec4(paper*light+heat*vec3(.82,.16,.01),1.);
   }`});
 const pages=new T.InstancedMesh(geo,mat,count);pages.frustumCulled=false;root.add(pages);
 return {update(t,g){pages.position.y=g;uniforms.time.value=t*.001;uniforms.yaw.value=slot.actor?.rotation.y||0},
  dispose(){pages.dispose?.();mat.dispose();geo.dispose()}};
}
function create(scene,slot,target,technique){
 if(!target||!slot?.home)return {update:()=>false,dispose(){if(slot)slot.onImpact=null;},inspect:()=>({id:'konan',technique,disposed:true,victims:0})};
 const root=new T.Group();root.name='konan-'+['spear','cocoon','ocean'][technique];scene.add(root);
 const geometries=new Set(),materials=new Set(),textures=new Set();
 const geo=g=>(geometries.add(g),g),material=p=>{const m=new T.MeshBasicMaterial(p);materials.add(m);return m;};
 const paper=material({color:0xf5f2e9,side:T.DoubleSide}),grey=material({color:0x9aa6b4,side:T.DoubleSide}),foldMat=material({vertexColors:true,side:T.DoubleSide});
 function mesh(g,m,parent=root){const o=new T.Mesh(g,m);parent.add(o);return o;}
 const group=()=>{const g=new T.Group();root.add(g);return g;};
 const shardGeo=geo(folded(.65,.17)),wings=group(),wingParts=[];
 if(technique!==2)for(let s=-1;s<=1;s+=2)for(let i=0;i<5;i++){const m=mesh(shardGeo,foldMat,wings);m.position.set(-.12,1.15+i*.12,s*(.28+i*.16));m.rotation.y=s*(.5+i*.07);m.scale.set(1.7,1.15,1);wingParts.push(m);}
 const victims=(technique===2?(slot.targets||[target]):[target]).filter(Boolean);
 let disposed=false,hit=false,elapsedMs=0;
 let flight,cloud;
 let animate=()=>{};
 if(technique===0){
  const spear=group(),weapon=mesh(geo(folded(2.15,.22)),foldMat,spear);weapon.name='solid-folded-spear';
  const shaft=mesh(geo(new T.CylinderGeometry(.045,.075,1.3,4)),grey,spear);shaft.rotation.z=Math.PI/2;shaft.position.x=-.65;
  const sheets=Array.from({length:8},()=>mesh(shardGeo,foldMat));
  const pieces=Array.from({length:7},()=>mesh(shardGeo,foldMat));
  const ringMat=material({color:0xffdba1,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false});
  const ring=mesh(geo(new T.RingGeometry(.65,.79,32)),ringMat);
  animate=(ms,g)=>{
   const from=slot.home.clone().setY(g+1.15),to=target.home.clone().setY(g+1.05),dir=to.clone().sub(from).normalize();from.addScaledVector(dir,.65);
   const travel=Math.pow(ease(ms,850,1250),2),build=ease(ms,350,850);
   spear.visible=ms<1250;spear.position.copy(from).lerp(to,travel);spear.quaternion.setFromUnitVectors(V(1,0,0),dir);spear.rotateX(ms*.023);spear.scale.set(build,build,build);
   sheets.forEach((m,i)=>{const p=ease(ms,40+i*22,570+i*30);m.visible=ms<850;m.position.copy(slot.home).add(V(-.12,g+1.2+i*.06,(i%2?1:-1)*(.45+i*.09))).lerp(from,p);m.scale.setScalar((1-p)*1.5);m.rotation.set(p*2,i,p*4);});
   const age=Math.max(0,(ms-1250)/500);pieces.forEach((m,i)=>{m.visible=ms>=1250;m.position.copy(to).add(V((i%3-1)*age*.8,Math.sin(i*2)*age*.65-age*age*.4,Math.cos(i*2)*age*.8));m.scale.setScalar((1-age)*1.1);m.rotation.set(i+age*5,age*4,i);});
   ring.position.copy(to);ring.scale.setScalar(1+age*2);ringMat.opacity=ms>=1250?(1-ease(ms,1250,1490))*.8:0;
  };
 }
 if(technique===1){
  const cage=group(),bands=[];
  // One folded paper batch crosses the arena, winds around the seams
  // and separates into falling leaves when the binding releases.
  const page=geo(new T.PlaneBufferGeometry(.36,.24,2,1)),pos=page.attributes.position;
  pos.setZ(1,.055);pos.setZ(4,.055);
  const leaves=new T.InstancedMesh(page,material({side:T.DoubleSide}),96),tmp=new T.Object3D();
  leaves.frustumCulled=false;root.add(leaves);geometries.add(leaves);
  const lamp=new T.PointLight(0xb1bcff,0,3.2);root.add(lamp);
  for(let i=0;i<96;i++)leaves.setColorAt(i,new T.Color(i%7===0?0x444467:i%3?0xffffff:0xbacdec));
  // Ten precomputed curved ribbons tile a closed, faceted egg. Draw ranges
  // grow from the floor; no per-frame vertex uploads or cloth simulation.
  for(let i=0;i<10;i++){
   const positions=[],indices=[],steps=28;
   for(let j=0;j<=steps;j++){
    const t=j/steps,phi=t*Math.PI,r=Math.sin(phi)*.76;
    for(const edge of [-.53,.53]){const a=(i+edge)*Math.PI*2/10+Math.sin(phi)*.28;positions.push(Math.cos(a)*r,1.25-Math.cos(phi)*1.25,Math.sin(a)*r);}
    if(j<steps){const k=j*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
   }
   const g=geo(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();
   const m=mesh(g,i%3===0?grey:paper,cage);bands.push(m);
  }
  const circle=mesh(geo(new T.CircleGeometry(.96,48)),paper);circle.rotation.x=-Math.PI/2;
  const creaseGeo=geo(new T.TorusGeometry(.7,.014,3,40)),creases=[];
  for(let i=0;i<5;i++){const m=mesh(creaseGeo,grey,cage);m.rotation.x=Math.PI/2;m.position.y=.45+i*.38;m.scale.setScalar(Math.sin((.45+i*.38)/2.5*Math.PI));creases.push(m);}
  animate=(ms,g)=>{
   cage.position.copy(target.home).setY(g+.025);circle.position.copy(target.home).setY(g+.018);
   const grow=ease(ms,0,400),shrink=1-.25*ease(ms,1050,1250),tear=ease(ms,1450,1900);
   const lock=ease(ms,930,1200),release=ease(ms,1270,1880);
   lamp.position.copy(cage.position);lamp.position.y+=1.6;
   lamp.intensity=lock*2.3*(1-ease(ms,1200,1490));
   cage.rotation.y=1.32*grow+lock*.87-.91*tear;
   for(let i=0;i<96;i++){
    const side=i%2?1:-1,delay=i%12*24,u=ease(ms,75+delay,670+delay);
    const a=i*2.4+side*(ms*.006+u*3),fan=Math.sin(u*Math.PI);
    const r=.88+.29*(1-lock)+release*(.6+i%9*.18);
    tmp.position.copy(slot.home).lerp(target.home,u);
    tmp.position.x+=Math.cos(a)*r*u;
    tmp.position.z+=side*(.62+fan)*(1-u)+Math.sin(a)*r*u;
    tmp.position.y=g+(1-u)*(1.16+i%7*.14)+fan*(.7+i%5*.25)+u*(.19+i%11*.17)*(1-release)+Math.sin(release*Math.PI)*1.4+.07;
    tmp.rotation.set(fan*i+.34*side+release*5,Math.PI/2-a,side*(fan+tear*3.7));
    tmp.scale.setScalar(ease(ms,delay,delay+190)*(1-ease(ms,1620,1890))*(1-.48*lock+.58*release));
    tmp.updateMatrix();leaves.setMatrixAt(i,tmp.matrix);
   }
   leaves.instanceMatrix.needsUpdate=true;
   circle.scale.setScalar(ease(ms,340,700)*(1-tear));cage.scale.set(shrink,shrink,shrink);
   bands.forEach((m,i)=>{const rise=ease(ms,400+i*12,960+i*10);m.geometry.setDrawRange(0,Math.floor(rise*28)*6);const a=i*Math.PI*2/10;
    m.position.set(Math.cos(a)*tear*1.1,tear*.15,Math.sin(a)*tear*1.1);m.rotation.set(tear*Math.cos(a),0,tear*Math.sin(a));m.scale.setScalar(1-tear);
    if(ms>=1050&&ms<1450)m.position.x+=Math.sin(ms*.09+i)*.018*(1-tear);
   });
   creases.forEach(m=>{m.visible=ms>=1050&&ms<1450;});
  };
 }
 if(technique===2){
  const xs=victims.map(v=>v.home.x),zs=victims.map(v=>v.home.z);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
  const width=Math.max(3.4,Math.max(...xs)-Math.min(...xs)+2.3),depth=Math.max(3.2,Math.max(...zs)-Math.min(...zs)+1.8);
  wings.visible=false;
  const ocean=group(),fires=[];
  ocean.position.set(cx,0,cz);
  flight=paperFlight(root,slot,victims,cx,cz,width,depth);
  cloud=window.ArenaCuts?.cloud(root,{x:cx,z:cz,width,depth},true);
  const abyss=mesh(geo(new T.PlaneGeometry(width,depth)),material({color:0x191723,transparent:true,opacity:.41,depthWrite:false}),ocean);
  abyss.rotation.x=-Math.PI/2;abyss.position.y=.016;
  let last=-1;
  const fireGeo=geo(new T.IcosahedronGeometry(1,1)),glowGeo=geo(new T.PlaneBufferGeometry(4.6,4.6));
  for(let i=0;i<9;i++){
   const mat=material({color:0xff691b,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
   const glowMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{power:{value:0}},
    vertexShader:`varying vec2 p;
      void main(){p=uv*2.-1.;vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
      eye.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*eye;}`,
    fragmentShader:`varying vec2 p;uniform float power;
      void main(){float d=length(p);gl_FragColor=vec4(1.,.38,.065,power*pow(max(0.,1.-d),2.));}`});
   materials.add(glowMaterial);
   const m=mesh(fireGeo,mat,ocean),core=mesh(fireGeo,material({color:0xffd17a,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}),m);core.scale.setScalar(.57);
   const glow=mesh(glowGeo,glowMaterial,m);
   glow.renderOrder=5;
   fires.push({m,mat,core,glow});
  }
  const waveMat=material({color:0xffb23f,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
  const wave=mesh(geo(new T.RingGeometry(.8,1,48)),waveMat,ocean);wave.rotation.x=-Math.PI/2;wave.position.y=.12;
  animate=(ms,g)=>{
   flight.update(window.ArenaCuts?.slow(ms,2630)??ms,g);cloud?.update(ms,g);
   ocean.position.y=g;
   abyss.scale.y=.74*ease(ms,1180,1920)*(1-ease(ms,2630,3250));
   if(last<240&&ms>=240)window.ArenaCuts?.cue(580,7100,.09,.78);
   for(const beat of [2050,2180,2310,2630])if(last<beat&&ms>=beat)
    window.ArenaCuts?.cue(beat===2630?3400:1400,75,beat===2630?.45:.19,beat===2630?.78:.26);
   last=ms;
   fires.forEach(({m,mat,core,glow},i)=>{const launch=i<6?2050+i*65:2630+(i-6)*30,age=(ms-launch)/(i<6?330:480),on=age>=0&&age<1;
    m.visible=on;if(!on)return;const blast=Math.sin(age*Math.PI),big=i>=6;m.position.set(((i%3)-1)*width*.27,.8+(i%2)*.45,((i%2)-.5)*depth*.3);m.scale.setScalar(blast*(big?1.7:.65));m.rotation.set(age*2,i,age);glow.material.uniforms.power.value=1.6*(1-age);mat.opacity=blast*.85;core.material.opacity=blast*.9;
   });
   const age=(ms-2630)/600;wave.visible=age>=0&&age<1;wave.scale.setScalar(1+Math.max(0,age)*3.3);waveMat.opacity=age>=0?(1-age)*.75:0;
  };
 }
 function motion(victim,t,out){
  out.set(0,0,0);
  if(technique!==2)return;
  if(victim===slot)out.y=1.5*ease(t,340,1270)*(1-ease(t,2780,3550));
  else if(victims.includes(victim)){
   const bounce=ease(t,2630,2770)*(1-ease(t,2770,3200));
   out.subVectors(victim.home,slot.home).normalize().multiplyScalar(.45*bounce);
   out.y=.58*bounce;
  }
 }
 function dispose(){if(disposed)return;disposed=true;slot.onImpact=null;scene.remove(root);flight?.dispose();cloud?.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;
  if(!victims.length){dispose();return false;}
  if(ms>=impactTimes[technique]&&!hit){hit=true;const apply=slot.onImpact;slot.onImpact=null;apply?.();victims.forEach(v=>{v.hitAt=(slot.effectAt||0)+impactTimes[technique];v.hitFrom=slot.home.clone();});}
  if(ms>=durations[technique]){dispose();return false;}
  const spread=ease(ms,0,400)*(1-ease(ms,durations[technique]-350,durations[technique]));
  wings.position.copy(slot.home).setY(ground);wings.scale.set(1,1+spread*.2,spread*(technique===2?1.7:1));wings.rotation.y=(target.home.x>slot.home.x?1:-1)*Math.PI/2;
  animate(ms,ground);return true;
 }
 return {motion,update,dispose,inspect:()=>({id:'konan',technique,kind:['paper-spear','paper-trap','paper-ocean'][technique],ultimate:technique===2?'paper-ocean':undefined,victims:victims.length,elapsedMs,hit,disposed,objects:root.children.length})};
}
window.KonanCombat={durations,impactTimes,pose,create};
})();

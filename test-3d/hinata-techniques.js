/* Hinata visual choreography. Hit resolution, actions and statuses stay in battleAction. */
(function(root){
'use strict';
const duration=1400,comboTimes=Object.freeze([450,578,684,770,839,892,932]);
const clamp=(x)=>Math.min(1,Math.max(0,x));
const ease=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const env=(x,a,b,c,d)=>ease(x,a,b)*(1-ease(x,c,d));
const pulse=(ms,at,lead=60,end=130)=>env(ms,at-lead,at,at+16,at+end);
function beat(ms,side){
 let w=0;for(let i=side;i<comboTimes.length;i+=2)w=Math.max(w,pulse(ms,comboTimes[i],i<3?88:43,i<3?80:38));return w;
}
function create(T,scene,slot,target,k){
 const group=new T.Group(),owned=new Set(),axis=new T.Vector3(0,0,1),
   dir=new T.Vector3(),cross=new T.Vector3(),tilt=new T.Vector3(),aim=new T.Vector3(),
   left=new T.Vector3(),right=new T.Vector3(),point=new T.Vector3();
 const hands=['LeftHand','RightHand'].map(n=>slot.fighter.getObjectByName(n));
 group.name=['hinata-gentle-palm','hinata-64-palms','hinata-guard-weave'][k];scene.add(group);
 function mat(c,add=false){
  const m=new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,
   side:T.DoubleSide,blending:add?T.AdditiveBlending:T.NormalBlending});
  m.color.convertSRGBToLinear();owned.add(m);return m;
 }
 function mesh(g,m){const o=new T.Mesh(g,m);owned.add(g);o.frustumCulled=false;group.add(o);return o;}
 const diamond=new T.OctahedronGeometry(1);
 const ring=(c,w=.035)=>mesh(new T.TorusGeometry(1,w,5,40),mat(c,true));
 const sparks=(n,c)=>Array.from({length:n},(_,i)=>mesh(diamond,mat(c[i%c.length],true)));
 function show(o,alpha){o.visible=alpha>.008;if(o.visible)o.material.opacity=alpha;}
 function take(y){
  dir.subVectors(target.home,slot.home).setY(0);
  if(dir.lengthSq()<1e-5)dir.set(slot.side==='allyTeam'?1:-1,0,0);else dir.normalize();
  cross.set(-dir.z,0,dir.x);
  slot.actor.updateMatrixWorld(true);
  [left,right].forEach((out,i)=>{
   if(hands[i])hands[i].getWorldPosition(out);
   else out.copy(slot.actor.position).addScaledVector(dir,.39).addScaledVector(cross,i?.31:-.31).setY(y+1.19);
  });
  tilt.copy(dir).multiplyScalar(.54).addScaledVector(axis,.80).normalize();
  aim.copy(target.home).addScaledVector(dir,-.15).setY(y+1.08);aim.z+=.17;
 }
 function strip(c){
  const geo=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(114),3),idx=[];
  for(let i=0;i<36;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2);
  geo.setIndex(idx);geo.setAttribute('position',positions);
  const o=mesh(geo,mat(c,true));
  return function(alpha,width,sample){
   show(o,alpha);if(!o.visible)return;
   for(let i=0;i<=18;i++){
    const t=i/18,w=width*Math.sin(Math.PI*t);sample(t,point);
    positions.setXYZ(i*2,point.x+.28*w,point.y+w,point.z-.50*w);
    positions.setXYZ(i*2+1,point.x-.28*w,point.y-w,point.z+.50*w);
   }
   positions.needsUpdate=true;
  };
 }
 function single(){
  const gleam=mesh(diamond,mat(0xa0fff9,true)),lash=strip(0x9ff6fc);
  const chips=sparks(12,[0xa5fbff,0x4eeaff,0xf7ffff]);
  const burst=strip(0xc7ffff);
  return (ms,y)=>{
   take(y);
   const wind=env(ms,110,315,720,843),contact=env(ms,733,760,795,988),out=ease(ms,760,1000);
   gleam.position.copy(right);gleam.scale.set(.10,.09,.14);gleam.rotation.y=ms*.007;
   show(gleam,.84*wind);
   lash(env(ms,492,661,760,884),.062,(t,p)=>{
    p.copy(right).addScaledVector(dir,-t*.49);p.y-=.18*t;
   });
   burst(contact,.077,(t,p)=>{
    p.copy(aim).addScaledVector(dir,(t-.1)*(.34+.92*out));
    p.y+=.085*Math.sin(t*7);
   });
   chips.forEach((o,i)=>{
    const a=i*2.399,r=.075+out*(.29+i%4*.087);
    o.position.copy(aim).addScaledVector(dir,.04+out*(.54+i%3*.15))
      .addScaledVector(cross,r*Math.cos(a));o.position.y+=r*Math.sin(a);
    o.scale.set(.039,.12,.032);o.rotation.set(a,out*8,a);
    show(o,contact*(1-out));
   });
  };
 }
 function combo(){
  const lines=comboTimes.map((_,i)=>strip(i%2?0x81e6ff:0x72a9ff));
  const shocks=comboTimes.map((_,i)=>ring(i===comboTimes.length-1?0xffdf94:0xb4d5ff,.066));
  const floor=[ring(0x4084cb,.019),ring(0x99d5ff,.022)];
  // Eight trigrams, read from bottom to top, alternate solid and broken strokes.
  const bars=[],box=new T.BoxGeometry(1,1,1),stroke=new T.Object3D();
  const seal=new T.InstancedMesh(box,mat(0x60ccff,true),36);
  group.add(seal);owned.add(box);owned.add(seal);seal.frustumCulled=false;
  for(const [index,code] of [7,3,5,1,0,4,2,6].entries()){
   for(let row=0;row<3;row++){
    for(const split of code&(1<<row)?[0]:[-1,1]){
     bars.push({index,row,split});
    }
   }
  }
  return (ms,y)=>{
   take(y);
   const boundary=env(ms,66,310,925,1190);
   floor.forEach((o,j)=>{
    o.position.copy(aim).addScaledVector(dir,-.90).setY(y+.033+j*.007);
    o.rotation.x=-Math.PI/2;o.scale.setScalar((j?.90:1.78)*(.46+.54*ease(ms,72,310)));
    show(o,boundary*(j?.12:.22));
   });
   show(seal,boundary*.74);
   bars.forEach(({index,row,split},n)=>{
    const o=stroke;
    const a=index*Math.PI/4,r=1.22+row*.14;
    const dx=r*Math.cos(a)-split*.16*Math.sin(a),dz=r*Math.sin(a)+split*.16*Math.cos(a);
    o.position.copy(floor[0].position);o.position.x+=dx;o.position.z+=dz;
    o.rotation.y=-a;o.scale.set(.075,.026,split?.23:.55);
    o.scale.multiplyScalar(ease(ms,65+index*22,165+index*22));
    o.updateMatrix();seal.setMatrixAt(n,o.matrix);
   });
   seal.instanceMatrix.needsUpdate=true;
   const growth=ms<450?ease(ms,255,452):1;
   for(let j=0;j<comboTimes.length;j++){
    const hit=comboTimes[j],last=j===comboTimes.length-1;
    const span=last?255:Math.min(92,comboTimes[j+1]-hit);
    const w=pulse(ms,hit,32,span),tail=clamp((ms-hit)/span),sign=j%2?1:-1;
    const hand=sign>0?right:left;
    shocks[j].position.copy(aim).addScaledVector(cross,.09*sign).addScaledVector(dir,tail*(last?.92:.13));
    shocks[j].position.y+=last?.17:-sign*.16;
    shocks[j].quaternion.setFromUnitVectors(axis,tilt);
    shocks[j].scale.setScalar(last?.37+.65*tail:.085+.15*tail);
    show(shocks[j],w);
    lines[j](w,last?.14:.064,(t,p)=>{
     p.copy(hand).addScaledVector(dir,-.39*(1-t)).lerp(shocks[j].position,t*growth);
     p.y+=sign*.21*Math.sin(t*Math.PI)*(1-tail);
    });
   }
  };
 }
 function guard(){
  const streams=[strip(0x7adfff),strip(0xceadff)];
  const pins=sparks(12,[0xbcb9ff,0x8cdfff,0xa5c9ff]),rails=Array.from({length:6},(_,i)=>strip(i%2?0xc5baff:0x8bdfff));
  const edge=ring(0xbbc6ff,.024),twin=ring(0x91edff,.021);
  const domeMat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
   uniforms:{opacity:{value:0},clock:{value:0}},
   vertexShader:'varying vec2 mapUV;varying vec3 normalV,look;void main(){mapUV=uv;vec4 v=modelViewMatrix*vec4(position,1.);normalV=normalize(normalMatrix*normal);look=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',
   fragmentShader:`varying vec2 mapUV;varying vec3 normalV,look;uniform float opacity,clock;void main(){
    float f=pow(1.-abs(dot(normalize(normalV),normalize(look))),2.5);
    float grid=max(pow(abs(sin(mapUV.x*75.4+clock+mapUV.y*15.)),16.),pow(abs(sin(mapUV.y*38.-clock*.55)),20.));
    vec3 c=mix(vec3(.15,.35,.7),vec3(.59,.65,1.),f*.75+grid*.25);
    gl_FragColor=vec4(c,opacity*(.044+f*.35+grid*.07));
    #include <encodings_fragment>
   }`});
  owned.add(domeMat);
  const dome=mesh(new T.SphereGeometry(1,40,20,0,2*Math.PI,0,Math.PI/2),domeMat);
  return (ms,y)=>{
   take(y);const formed=ease(ms,280,790),gone=ease(ms,1040,1370);
   const w=env(ms,210,768,1060,1370),r=.30+1.02*formed+.18*gone;
   const center=dome.position.copy(target.home).setY(y+.045);
   dome.scale.set(r,r*1.55,r);dome.visible=w>.01;domeMat.uniforms.opacity.value=w;domeMat.uniforms.clock.value=ms*.004;
   [edge,twin].forEach((o,i)=>{
    o.position.copy(center).setY(y+.049+i*.13);o.rotation.x=-Math.PI/2;o.scale.setScalar(r*(1+i*.075));
    show(o,w*(i?.22:.55));
   });
   streams.forEach((line,j)=>{
    const hand=j?right:left,side=j?1:-1;
    line(env(ms,75,265,628,923),.055,(t,p)=>{
     const u=t*ease(ms,89,448);
     p.copy(hand).lerp(center,u);
     p.y+=.64*Math.sin(Math.PI*u)+.17*u;
     p.addScaledVector(cross,side*r*u);
    });
   });
   rails.forEach((line,j)=>{
    const sweep=env(ms,329+j*34,643+j*29,1010,1374);
    line(sweep*.58,.047,(t,p)=>{
     const u=t*ease(ms,330+j*32,735+j*29);
     const angle=(j%2?1:-1)*(Math.PI/2+u*2.65+j*.56+ms*.0015);
     const height=Math.sin(u*Math.PI*.5),rr=r*Math.cos(u*Math.PI*.5);
     p.copy(center).addScaledVector(dir,rr*Math.cos(angle)).addScaledVector(cross,rr*Math.sin(angle));
     p.y+=r*1.55*height;
    });
   });
   pins.forEach((o,j)=>{
    const a=j*Math.PI/6+ms*.0034;
    o.position.copy(center).addScaledVector(dir,r*Math.cos(a)).addScaledVector(cross,r*Math.sin(a));
    o.position.y+=.10+.06*Math.sin(j+ms*.008);o.rotation.y=-a;
    o.scale.set(.043,.057,.11);show(o,w*.77);
   });
  };
 }
 const draw=[single,combo,guard][k]();
 let ms=-1,disposed=false;
 return {inspect:()=>({kind:group.name,elapsedMs:ms,technique:k,disposed,objects:group.children.length}),
  update(t,y){if(disposed)return false;if(t>=duration){this.dispose();return false;}ms=t;draw(t,y);return true;},
  dispose(){if(disposed)return;disposed=true;scene.remove(group);for(const a of owned)a.dispose();owned.clear();}
 };
}
root.HinataTechniques=Object.freeze({create,beat,comboTimes,duration});
const previous=root.createArenaTechniqueFX;
if(previous)root.createArenaTechniqueFX=function(T,scene,slot,target,k,...args){
 return slot.id==='hinata'&&k>=0&&k<=2?create(T,scene,slot,target,k):previous(T,scene,slot,target,k,...args);
};
})(typeof window==='undefined'?globalThis:window);

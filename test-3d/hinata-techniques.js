/* Hinata visual choreography. Hit resolution, actions and statuses stay in battleAction. */
(function(root){
'use strict';
const duration=1400,comboTimes=Object.freeze([450,578,691,794,932]);
const clamp=(x)=>Math.min(1,Math.max(0,x));
const ease=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const env=(x,a,b,c,d)=>ease(x,a,b)*(1-ease(x,c,d));
const pulse=(ms,at,lead=60,end=130)=>env(ms,at-lead,at,at+16,at+end);
function beat(ms,side){
 let w=0;for(let i=side;i<comboTimes.length;i+=2)w=Math.max(w,pulse(ms,comboTimes[i],89,87));return w;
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
  aim.copy(target.home).addScaledVector(dir,-.15).setY(y+.97);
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
  const gleam=mesh(diamond,mat(0xa0fff9,true)),lash=strip(0x9ff6fc),rim=ring(0x53e5ff,.069),echo=ring(0xc3ffff,.041);
  const arc=strip(0xc7ffff);
  const chips=sparks(12,[0xa5fbff,0x4eeaff,0xf7ffff]);
  return (ms,y)=>{
   take(y);
   const wind=env(ms,90,270,455,664),contact=env(ms,515,645,765,1080),out=ease(ms,593,1065);
   gleam.position.copy(right);gleam.scale.set(.125,.092,.15);gleam.rotation.y=ms*.007;
   show(gleam,.82*wind);
   lash(env(ms,395,580,663,901),.105,(t,p)=>{
    p.copy(right).lerp(aim,t*ease(ms,460,679));p.y+=.38*Math.sin(t*Math.PI)*(1-ease(ms,590,760));
   });
   arc(env(ms,527,620,789,1011),.128,(t,p)=>{
    const angle=-2.1+t*4.2,r=.24+.74*out;
    p.copy(aim).addScaledVector(dir,.32+.28*out+r*.38*Math.cos(angle));
    p.y+=r*.72*Math.sin(angle);p.z+=r*.43*Math.cos(angle);
   });
   [rim,echo].forEach((o,i)=>{
    o.position.copy(aim).addScaledVector(dir,.16*i+.64*out);
    o.quaternion.setFromUnitVectors(axis,tilt);
    o.scale.setScalar(.24+out*(.87-i*.29));show(o,contact*(i?.53:.93));
   });
   chips.forEach((o,i)=>{
    const a=i*2.399,r=.046+out*(.61+i%4*.095);
    o.position.copy(aim).addScaledVector(dir,.14+out*(.55+i%3*.19))
      .addScaledVector(cross,r*Math.cos(a));o.position.y+=r*.72*Math.sin(a);
    o.scale.set(.028,.048,.032);o.rotation.set(a,out*8,ms*.014);
    show(o,contact*(1-out)*.96);
   });
  };
 }
 function combo(){
  const lines=comboTimes.map((_,i)=>strip(i%2?0x81e6ff:0x72a9ff));
  const shocks=comboTimes.map((_,i)=>ring(i===4?0xffe6a1:0xb4d5ff,i===4?.038:.025));
  const floor=[ring(0x4084cb,.019),ring(0x99d5ff,.022)];
  const dashes=sparks(16,[0x6bb5fd,0xa3e0ff,0x5b86f4]);
  return (ms,y)=>{
   take(y);
   const boundary=env(ms,66,310,925,1310),q=ease(ms,190,870);
   floor.forEach((o,j)=>{
    o.position.copy(aim).addScaledVector(dir,-.90).setY(y+.033+j*.007);
    o.rotation.x=-Math.PI/2;o.scale.setScalar((j?1.46:1.83)*(.46+.54*ease(ms,72,310)));
    show(o,boundary*(j?.24:.37));
   });
   dashes.forEach((o,j)=>{
    const a=j*Math.PI/8+q*.55,r=1.80;o.position.copy(floor[0].position).addScaledVector(dir,r*Math.cos(a)).addScaledVector(cross,r*Math.sin(a));
    o.rotation.y=-a;o.scale.set(.103,.018,.033);show(o,boundary*(.32+.21*(j%2)));
   });
   const growth=ms<450?ease(ms,255,452):1;
   for(let j=0;j<comboTimes.length;j++){
    const hit=comboTimes[j],w=pulse(ms,hit,92,178),tail=clamp((ms-hit)/178),sign=j%2?1:-1;
    const hand=sign>0?right:left;
    shocks[j].position.copy(aim).addScaledVector(cross,.19*sign).addScaledVector(dir,tail*.16);
    shocks[j].position.y+=j===4?.14:.09*Math.sin(j);
    shocks[j].quaternion.setFromUnitVectors(axis,tilt);
    shocks[j].scale.setScalar((j===4?.42:.26)+tail*(j===4?.76:.49));
    show(shocks[j],w);
    lines[j](w,.114,(t,p)=>{
     p.copy(hand).lerp(shocks[j].position,t*growth).addScaledVector(cross,sign*.24*Math.sin(t*Math.PI)*(1-tail));
     p.y+=.23*Math.sin(t*Math.PI)*(1-tail);
    });
   }
  };
 }
 function guard(){
  const pins=sparks(12,[0xbcb9ff,0x8cdfff,0xa5c9ff]),rails=Array.from({length:8},(_,i)=>strip(i%2?0xc5baff:0x8bdfff));
  const edge=ring(0xbbc6ff,.024),twin=ring(0x91edff,.021);
  const domeMat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
   uniforms:{opacity:{value:0},clock:{value:0}},
   vertexShader:'varying vec2 mapUV;varying vec3 normalV,look;void main(){mapUV=uv;vec4 v=modelViewMatrix*vec4(position,1.);normalV=normalize(normalMatrix*normal);look=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',
   fragmentShader:`varying vec2 mapUV;varying vec3 normalV,look;uniform float opacity,clock;void main(){
    float f=pow(1.-abs(dot(normalize(normalV),normalize(look))),2.5);
    float grid=max(pow(abs(sin(mapUV.x*75.4+clock+mapUV.y*15.)),16.),pow(abs(sin(mapUV.y*38.-clock*.55)),20.));
    vec3 c=mix(vec3(.15,.35,.7),vec3(.59,.65,1.),f*.75+grid*.25);
    gl_FragColor=vec4(c,opacity*(.044+f*.35+grid*.19));
    #include <encodings_fragment>
   }`});
  owned.add(domeMat);
  const dome=mesh(new T.SphereGeometry(1,40,20,0,2*Math.PI,0,Math.PI/2),domeMat);
  return (ms,y)=>{
   take(y);const formed=ease(ms,268,603),gone=ease(ms,1040,1370);
   const w=env(ms,175,603,1060,1370),r=.30+1.33*formed+.18*gone;
   const center=dome.position.copy(target.home).setY(y+.045);
   dome.scale.set(r,r*1.29,r);dome.visible=w>.01;domeMat.uniforms.opacity.value=w;domeMat.uniforms.clock.value=ms*.004;
   [edge,twin].forEach((o,i)=>{
    o.position.copy(center).setY(y+.049+i*.13);o.rotation.x=-Math.PI/2;o.scale.setScalar(r*(1+i*.075));
    show(o,w*(i?.45:.82));
   });
   rails.forEach((line,j)=>{
    const sweep=env(ms,142+j*23,470+j*12,1010,1374),hand=j%2?right:left;
    line(sweep*.77,.075,(t,p)=>{
     const angle=t*3.7+j*Math.PI*.25+(ms*.0065)*(j%2?1:-1);
     const height=Math.sin(t*Math.PI)*(.70+.18*Math.sin(j)),rr=r*Math.sqrt(1-height*height);
     p.copy(center).addScaledVector(dir,rr*Math.cos(angle)).addScaledVector(cross,rr*Math.sin(angle));
     p.y+=r*1.30*height;p.lerp(hand,1-formed);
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

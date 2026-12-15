/* Shared geometry and timing for the two arena dragons. World units, battle milliseconds. */
(function(T){
'use strict';
const V=(...args)=>new T.Vector3(...args), E=T.MathUtils.smoothstep;
const {sin,cos,PI}=Math, tau=2*PI;
let audio;
function unlock(){
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC)return;
 try{audio ||= new AC();audio.resume().catch(()=>{});}catch{}
}
window.addEventListener?.('pointerdown',unlock,{once:true});
window.addEventListener?.('keydown',unlock,{once:true});
function sound(thunder,impact){
 if(audio?.state!=='running')return;
 const t=audio.currentTime,len=(impact?1.05:.56)/(window.BattleTempo?.speed||1);
 const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate),data=buf.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=buf;filter.type='lowpass';
 filter.frequency.setValueAtTime(impact?5200:110,t);
 filter.frequency.exponentialRampToValueAtTime(thunder?155:1250,t+len*(impact?.19:.88));
 gain.gain.setValueAtTime(.001,t);
 gain.gain.linearRampToValueAtTime(impact?.32:.09,t+len*(impact?.012:.65));
 gain.gain.exponentialRampToValueAtTime(.001,t+len);
 src.connect(filter).connect(gain).connect(audio.destination);src.start(t);
 if(thunder&&impact){
  const bass=audio.createOscillator();bass.frequency.setValueAtTime(103,t);
  bass.frequency.exponentialRampToValueAtTime(31,t+len);bass.connect(gain);bass.start(t);bass.stop(t+len);
 }
}

// One dynamic triangle buffer for the many narrow streams, whiskers and forked arcs.
function strands(parent){
 const geo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(48000),3);
 const rgb=new T.BufferAttribute(new Float32Array(48000),3);
 geo.setAttribute('position',xyz);geo.setAttribute('color',rgb);
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false}));
 mesh.renderOrder=5;mesh.frustumCulled=false;parent.add(mesh);
 let n=0;
 const side=V(),view=V(0,.62,1),color=new T.Color();
 function vertex(v,w){
  xyz.setXYZ(n,v.x+w*side.x,v.y+w*side.y,v.z+w*side.z);
  rgb.setXYZ(n++,color.r,color.g,color.b);
 }
 return {
  stroke(a,b,w,end,c){
   side.subVectors(b,a).cross(view).normalize();color.setHex(c);
   vertex(a,-w);vertex(a,w);vertex(b,end);vertex(b,end);vertex(b,-end);vertex(a,-w);
  },
  flush(alpha){
   geo.setDrawRange(0,n);mesh.visible=n>0;mesh.material.opacity=alpha;
   xyz.needsUpdate=rgb.needsUpdate=true;n=0;
  }
 };
}

function sculpt(root,storm){
 const head=new T.Group(),jaw=new T.Group();root.add(head);head.add(jaw);
 head.name=storm?'kirin-crown':'suiryudan-head';jaw.name='mandible';jaw.position.set(0,-.115,.035);
 const mat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,side:T.DoubleSide});
 // Bake rigid parts by material, leaving the jaw independently articulated.
 function batch(group){
  const buckets=new Map();
  for(const o of [...group.children]){
   if(!o.isMesh)continue;
   o.updateMatrix();
   const g=o.geometry,attr=g.attributes.position,verts=buckets.get(o.material)||[],v=V();
   for(let i=0;i<g.index.count;i++){
    v.fromBufferAttribute(attr,g.index.getX(i)).applyMatrix4(o.matrix);
    verts.push(v.x,v.y,v.z);
   }
   buckets.set(o.material,verts);group.remove(o);
   if(g!==ball&&g!==cone)g.dispose();
  }
  for(const [material,verts] of buckets){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   // A two-tone facet ramp keeps the brow and muzzle distinct at phone scale.
   if(material===blue||material===light){
    g.computeVertexNormals();
    const normals=g.attributes.normal,colors=new Float32Array(verts.length);
    for(let i=0;i<normals.count;i++){
     const value=.61+.39*Math.abs(normals.getY(i));
     colors.set([value,value,value],i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));material.vertexColors=true;
   }
   group.add(new T.Mesh(g,material));
  }
 }
 const blue=mat(storm?0x2360df:0x067da9,.95),light=mat(storm?0x83dcff:0x43deed,.93);
 const ink=mat(storm?0x081446:0x032940),white=mat(0xf3ffff),eye=mat(storm?0xffe040:0xff3216);
 // Each ring describes z, centre height, half width and half height.
 function loft(parent,m,rings){
  const v=[],idx=[];
  rings.forEach(([z,y,w,h],i)=>{
   for(let j=0;j<10;j++){
    const a=tau*j/10,k=i*10+j,l=i*10+(j+1)%10;
    v.push(w*cos(a),y+h*sin(a),z);
    if(i)idx.push(k-10,l-10,k,l-10,l,k);
   }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);
  const o=new T.Mesh(g,m);parent.add(o);
 }
 loft(head,blue,[[-.66,0,0,0],[-.32,.04,.44,.43],[.06,.09,.48,.41],[.39,.105,.34,.23],[.77,.115,.26,.15],[.9,.15,.02,.02]]);
 loft(head,light,[[.16,.23,.01,.01],[.37,.21,.27,.15],[.68,.18,.25,.11],[.84,.21,.29,.17],[.95,.16,0,0]]);
 loft(jaw,light,[[-.23,0,0,0],[0,0,.34,.18],[.42,-.035,.27,.115],[.78,.015,.21,.09],[.86,.07,0,0]]);
 loft(jaw,ink,[[0,.08,0,0],[.14,.1,.29,.065],[.7,.077,.21,.04],[.81,.1,0,0]]);
 const ball=new T.SphereBufferGeometry(1,10,7),cone=new T.CylinderBufferGeometry(.001,1,1,6);
 function part(parent,g,m,pos,size){
  const o=new T.Mesh(g,m);o.position.copy(pos);o.scale.set(...size);parent.add(o);return o;
 }
 function spike(parent,m,a,b,r){
  const o=part(parent,cone,m,a.clone().lerp(b,.5),[r,a.distanceTo(b),r]);
  o.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());return o;
 }
 part(head,ball,ink,V(0,-.035,.47),[.292,.097,.431]);
 for(const s of [-1,1]){
  const P=(x,y,z)=>V(x*s,y,z);
  for(const [m,x,y,z,w,h,d] of [[ink,.39,.194,.25,.098,.136,.247],[eye,.434,.193,.28,.073,.082,.174],[white,.49,.2,.29,.032,.052,.061],[ink,.223,.28,.846,.046,.046,.071]]){
   const o=part(head,ball,m,P(x,y,z),[w,h,d]);o.rotation.x=.39;o.rotation.y=-s*.33;
  }
  spike(head,white,P(.36,.274,.405),P(.71,.63,-.45),.099);
  spike(head,light,P(.33,.32,.12),P(.46,storm?1.12:.72,-.78),.15);
  if(storm){
   spike(head,white,P(.39,.68,-.29),P(.97,1.18,-.7),.083);
   spike(head,white,P(.35,.4,.09),P(.39,1.31,-.87),.084);
  }
  for(let i=0;i<6;i++){
   const y=.34-i*.14;
   spike(head,i%2?light:blue,P(.32,y,.04),P(.66+.14*sin(i),y*1.91,-.77-.26*cos(i)),.16);
  }
  for(let j=0;j<5;j++){
   const z=.27+j*.123,x=.28-.014*j;
   spike(head,white,P(x,-.026,z),P(x,-(j===4?.35:.18),z-.046),j===4?.073:.046);
   spike(jaw,white,P(x,.045,z),P(x,.21,z+.018),.043);
  }
 }
 if(storm)spike(head,white,V(0,.34,.32),V(0,1.06,.14),.105);
 batch(head);batch(jaw);ball.dispose();cone.dispose();
 return {head,jaw};
}

function weather(root){
 const uniforms={time:{value:0},power:{value:0},flash:{value:0}};
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`
   varying vec2 v;
   uniform float time,power,flash;
   float hash(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
   }
   void main(){
    vec2 p=v*vec2(6.,13.)+vec2(time*.51,0.);
    float n=.54*noise(p)+.28*noise(p*2.3-time*.31)+.18*noise(p*5.3);
    float cloud=smoothstep(.55,.77,v.y+n*.28);
    float pulse=pow(max(0.,sin(time*13.+n*4.)),10.);
    vec3 c=vec3(.015,.028,.092)+cloud*(n*n+pulse*.4)*vec3(.31,.51,.85);
    gl_FragColor=vec4(mix(c,vec3(.84,.95,1.),flash),max(power*(.28+.71*cloud),flash));
   }`
 }));
 sky.frustumCulled=false;sky.renderOrder=-50;root.add(sky);
 return (ms,age)=>{uniforms.time.value=ms*.001;uniforms.power.value=E(ms,0,940)*(1-E(age,100,870));
  uniforms.flash.value=age<0?0:.94*(1-E(age,0,170));};
}

function cast(scene,slot,target,storm,duration,impact){
 const root=new T.Group();scene.add(root);root.name=storm?'sasuke-kirin':'kakashi-water-dragon';
 const victims=storm?(slot.targets||[target]).filter(Boolean):[target];
 const origin=slot.home.clone(),end=target.home.clone(),dir=slot.side==='allyTeam'?1:-1;
 const {head,jaw}=sculpt(root,storm),lines=strands(root),sky=storm&&weather(root);
 const light=new T.PointLight(0x7bdcff,0,6);root.add(light);
 const count=40,sides=12,path=Array.from({length:count+1},()=>V());
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((count+1)*sides*3),3);
 const uv=[],idx=[];
 for(let i=0;i<=count;i++)for(let j=0;j<sides;j++){
  const k=i*sides+j,h=i*sides+(j+1)%sides;
  uv.push(i/count,j/sides);
  if(i)idx.push(k-sides,h-sides,k,k,h-sides,h);
 }
 geo.setIndex(idx);geo.setAttribute('position',pos);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const flow=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  uniforms:{time:{value:0},alpha:{value:0},storm:{value:Number(storm)}},
  vertexShader:`varying vec2 v;varying vec3 N;
   void main(){v=uv;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;varying vec3 N;uniform float time,alpha,storm;
   void main(){
    float a=v.y*6.283,b=v.x*17.+time*6.;
    float wave=sin(a*5.+b+1.8*sin(b+a*2.))+sin(a*3.-b*1.7);
    float rim=pow(1.-abs(normalize(N).z),2.);
    float crest=smoothstep(1.26,1.74,wave);
    vec3 base=mix(vec3(.015,.42,.59),vec3(.08,.21,.87),storm);
    vec3 c=base+vec3(.03,.24,.26)*(.5+.25*wave)+vec3(.68,.93,1.)*(rim+crest);
    gl_FragColor=vec4(c,alpha*(.73+rim*.26-storm*.48));
   }`
 });
 const body=new T.Mesh(geo,flow);body.frustumCulled=false;root.add(body);
 const dots=new T.InstancedMesh(new T.IcosahedronBufferGeometry(1,0),new T.MeshBasicMaterial({transparent:true,depthWrite:false}),128);
 dots.frustumCulled=false;dots.renderOrder=6;root.add(dots);
 for(let i=0;i<128;i++)dots.setColorAt(i,new T.Color(storm?(i%3?0x313048:0xfff6c4):(i%3?0xecffff:0x4ccfff)));
 const tmp=new T.Object3D(),a=V(),b=V(),tangent=V(),side=V(),up=V(),vertical=V(0,1,0);
 const bolt=(p,q,w)=>{
  lines.stroke(p,q,w,w*.94,0x367cff);
  lines.stroke(p,q,w*.48,w*.49,0xedffff);
 };
 let hit=false,disposed=false,elapsedMs=0,launched=false;
 function update(ms,ground){
  if(disposed)return false;
  elapsedMs=ms;
  const age=ms-impact,u=ms/impact,time=ms*.001,burst=E(age,0,540),fade=1-E(age,230,duration-impact);
  if(!launched&&u>(storm?.69:.49)&&age<0){launched=true;sound(storm,false);}
  if(age>=0&&!hit){
   hit=true;
   for(const v of victims){v.hitAt=slot.effectAt+impact;v.hitFrom=origin.clone();}
   const apply=slot.onImpact;slot.onImpact=null;apply?.();
   if(age<350)sound(storm,true);
  }
  if(ms>=duration){dispose();return false;}
  if(sky)sky(ms,age);
  const rise=storm?E(u,.25,.52):E(u,.12,.49),dive=E(u,storm?.78:.54,1);
  const size=(storm?2.31:1.35)*rise*(1-E(age,0,123));
  // The head leads the spline. The tail stays anchored in the pool or cloud
  // until the impact pulls the remaining length into the expanding front.
  for(let i=0;i<=count;i++){
   const t=i/count,v=path[i],bend=sin(t*PI),lag=storm?E(u-t*.21,.78,1):E(u,.54,1)*Math.pow(1-t,1.28);
   if(storm){
    v.set(end.x*(.12+.88*lag)-dir*1.19*lag-dir*(.85+3.6*t+1.48*sin(t*7))* (1-lag),
     ground+1+1.38*lag+(1-lag)*((ground<-2?5.22:3.94)+3*t+.54*sin(8*t-time*2)*bend),
     (end.z-1.02)*lag+(1-lag)*(.65+1.5*sin(t*9-time*2)*bend));
   }else{
    const lift=E(u-t*.17,.1,.46),wave=sin(t*7-time*2.7);
    v.copy(origin).lerp(end,lag);
    v.x+=dir*((1.26-1.8*t-(1.19-.89*dive)*sin(t*tau))*lift*(1-lag)-1.04*lag);
    v.y=ground+.13+1.46*lag+(1-lag)*lift*((ground<-2?5.15:4.05)*(1-t)+.78*bend*wave);
    v.z+=lift*(1-lag)*(.74+.68*sin(t*7+time*3)*bend)-.22*lag;
   }
   v.lerp(a.copy(end).setY(ground+.38),E(age,0,140+t*180));
  }
  head.visible=size>.02;head.position.copy(path[0]);head.scale.setScalar(size);
  // Pitch independently of lane depth so the face stays legible in side view.
  head.rotation.set(storm?.14+.49*dive:-.36+.79*dive,dir*(storm?.88:1.34),.1*sin(time*6),'YXZ');
  jaw.rotation.x=.09-(storm?0:.62*E(u,.92,1))+(storm?.79:.65)*E(u,.36,.82)+.063*sin(ms*.014);
  head.updateMatrixWorld(true);
  const opacity=rise*(1-E(age,0,290));
  body.visible=opacity>.01;flow.uniforms.alpha.value=opacity;flow.uniforms.time.value=time;
  if(body.visible){
   for(let i=0;i<=count;i++){
    const t=i/count,v=path[i],radius=(storm?1.04:.448)*opacity*(1-.94*t)*(.97+.1*sin(t*24+time*7));
    tangent.subVectors(path[Math.max(0,i-1)],path[Math.min(count,i+1)]).normalize();
    side.crossVectors(tangent,vertical).normalize();up.crossVectors(side,tangent);
    for(let j=0;j<sides;j++){
     const theta=tau*j/sides,r=radius*(1+.1*sin(i*.71+j*2+time*9));
     a.copy(v).addScaledVector(side,r*cos(theta)).addScaledVector(up,r*sin(theta));
     pos.setXYZ(i*sides+j,a.x,a.y,a.z);
    }
   }
   pos.needsUpdate=true;geo.computeVertexNormals();
   for(let j=0;j<(storm?12:5);j++){
    for(let i=0;i<=count;i++){
     const t=i/count,theta=tau*j/(storm?12:5)+t*6+time*3+(storm?.28*sin(i*73+j+Math.floor(time*21)):0);
     const r=opacity*(1-t)*(storm?1.14+.37*sin(i*72+j*11+Math.floor(time*22)):.49+.055*cos(i+time*8));
     b.copy(path[i]);b.y+=r*cos(theta);b.z+=r*sin(theta);b.x+=r*.52*sin(theta+t*8);
     if(i){
      if(storm)bolt(a,b,.045*(1-t)+.009);
      else lines.stroke(a,b,.028*(1-t),.022*(1-t),j%2?0xeaffff:0x63f6ff);
     }
     a.copy(b);
    }
   }
  }
  if(head.visible)for(const s of [-1,1]){
   for(let j=0;j<(storm?8:2);j++){
    for(let i=0;i<=12;i++){
     const t=i/12,crackle=sin(i*68+j*17+Math.floor(time*19));
     if(storm)b.set(s*(.28+t*(.52+.51*sin(j*4))+.09*crackle),.29-j*.074+t*(1.12-j*.27)+.115*crackle,.14-1.87*t);
     else b.set(s*(.22+.56*sin(t*3)+.24*t),.15+.34*sin(t*6+time*4+j*PI)*t-j*.14,.79+.39*sin(t*tau)-1.8*t);
     b.applyMatrix4(head.matrixWorld);
     if(i){
      if(storm)bolt(a,b,.106*(1-t)+.024);
      else lines.stroke(a,b,.036*(1-t)+.01,.034*(1-t)+.005,0xeaffff);
     }
     a.copy(b);
    }
   }
  }
  if(storm&&age<0){
   for(let j=0;j<5;j++)for(let i=0;i<=14;i++){
    const k=Math.floor(ms/105)+j*8;
    b.set((i/14-.5)*12,ground+(ground<-2?7.85:5.5)+j*.42+.34*sin(i*35+k*11)+.39*cos(i*.62+k),-1+j*.39);
    if(i&&sin(k*19)>.22)bolt(a,b,E(ms,150,790)*.038);
    a.copy(b);
   }
  }
  // Twin intake streams rise from the pool into the neck, then
  // peel away as sheets of water over the impact point.
  if(!storm){
   const fill=E(u,.04,.36)*(1-E(u,.53,.89)),wash=E(age,0,125)*(1-E(age,200,720));
   for(let j=0;j<6;j++)for(let i=0;i<=26;i++){
    const t=i/26,h=j*tau/6+t*4-time*5,r=(1.38-t)*fill;
    if(age<0){
     b.copy(origin).setY(ground+.06).lerp(path[10],t*t);
     b.x+=r*cos(h);b.z+=r*sin(h);b.y+=fill*sin(t*PI)*.68;
    }else{
     const d=(.16+burst*2.35)*t,theta=j*tau/6+.22*t;
     b.set(end.x+d*cos(theta),ground+.08+wash*(1-t)*(1.54+3.7*t),end.z+d*sin(theta));
    }
    const w=(age<0?fill*.077:wash*.19)*sin(t*PI);
    if(i&&w>0){lines.stroke(a,b,w,w*.96,0x167fc9);lines.stroke(a,b,w*.29,w*.19,0xceffff);}
    a.copy(b);
   }
  }
  if(!storm||age>=0){
   const center=age<0?origin:end;
   const radius=age<0?E(u,0,.24)*(1-E(u,.59,.96)): .18+burst*(storm?3.49:2.64);
   for(let j=0;j<4;j++)for(let i=0;i<=56;i++){
    const f=i/56,angle=tau*f+time*4+j*1.57,r=radius*(.63+j*.15+.07*sin(angle*7+time*7));
    const crest=age<0?.62*f*f:storm?.07:(.68+.35*sin(angle*6+time*5)+.22*cos(angle*11))*(1-burst)*j*.72;
    if(!storm&&age>=0&&j>0){
     a.set(center.x+r*cos(angle),ground+.07,center.z+r*sin(angle));
     b.set(center.x+r*1.46*cos(angle),ground+.07+crest,center.z+r*1.46*sin(angle));
     lines.stroke(a,b,.16,.068,j===3?0x19bce2:0x3288cf);
     lines.stroke(b,a,.06,.002,0xcdffff);
    }
    b.set(center.x+r*cos(angle),ground+.07+crest,center.z+r*sin(angle));
    if(i&&(storm||age<0||!j))lines.stroke(a,b,.016+radius*.021,.016+radius*.021,j%2?0xffffff:0x4edfff);
    a.copy(b);
   }
  }
  if(storm&&age>=0){
   for(let j=0;j<14+victims.length;j++){
    const v=victims[j],theta=j*2.4;
    for(let i=0;i<=14;i++){
     const t=i/14,r=t*(2+burst*2),jitter=.21*sin(45*i+12*j+Math.floor(time*24))*sin(PI*t);
     if(v)b.copy(end).lerp(v.home,t).setY(ground+.17+t);
     else b.set(end.x+r*cos(theta),ground+.16,end.z+r*sin(theta));
     b.x+=jitter;b.y+=jitter;b.z-=jitter;
     if(i)bolt(a,b,(v?.071:.046)*fade);
     a.copy(b);
    }
   }
  }
  lines.flush(fade);
  dots.visible=age>=0||(!storm&&u>.06);
  if(dots.visible){
   dots.material.opacity=fade;
   for(let i=0;i<128;i++){
    const f=age<0?(time*1.7+i*.618)%1:Math.min(1,age/(490+i%11*44));
    const angle=2.4*i+time*(age<0?5:.3),r=age<0?(1-f)*1.5:f*(1.4+i%13*.23);
    tmp.position.copy(age<0?origin:end);
    tmp.position.x+=r*cos(angle);tmp.position.z+=r*sin(angle);
    tmp.position.y=ground+.09+(age<0?f*rise*1.32:4*f*(1-f)*(.54+i%17*.155));
    const w=(.024+.013*(i%5))*(age<0?.64:1-f*f);
    tmp.scale.set(w,w*(storm?1.15:2.6),w);tmp.rotation.set(angle,0,angle*.73);tmp.updateMatrix();dots.setMatrixAt(i,tmp.matrix);
   }
   dots.instanceMatrix.needsUpdate=true;
  }
  light.position.copy(path[0]);light.intensity=age<0?rise*(storm?2+sin(ms*.052):.74):(storm?9:3)*(1-E(age,0,400));
  return true;
 }
 function dispose(){
  if(disposed)return;
  disposed=true;slot.onImpact=null;scene.remove(root);
  const resources=new Set();
  root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);if(o.isInstancedMesh)o.dispose?.();});
  resources.forEach(r=>r.dispose());
 }
 return {update,dispose,inspect:()=>({id:slot.id,technique:storm?2:1,kind:storm?'kirin':'water-dragon',
  ultimate:storm?'lightning-dragon':null,bodyRings:count,victims:victims.length,elapsedMs,hit,disposed,
  phase:hit?'Impact':launched?'Attack':'Prepare'})};
}
window.DragonEffects={cast};
})(window.THREE);

/* Madara's skinned combat choreography. All timing uses the shared battle clock. */
(function(){
'use strict';
const T=window.THREE,E=T.MathUtils.smoothstep,L=T.MathUtils.lerp;
// The first two Madara skills retain their original timings. The GLB ultimate has a longer aftershock.
const durations=[3600,3400,5000],impactTimes=[2700,2312,3318];
const comboTimes=[1008,1332,1692,2700];
function pose(fighter){
 const bones=[];fighter.traverse(b=>{if(b.isBone)bones.push({b,rest:b.rotation.clone()});});
 let phase='idle';
 function update(p,technique,time){
  const active=p>=0,combo=active&&technique===0;
  const pulse=(a,b,c)=>active?E(p,a,b)*(1-E(p,b,c)):0;
  const running=combo?(pulse(.02,.12,.23)+pulse(.50,.58,.67)+pulse(.81,.9,1)):0;
  const punch1=combo?pulse(.22,.28,.34):0,punch2=combo?pulse(.31,.37,.43):0;
  const kick=combo?pulse(.40,.47,.55):0,fan=combo?pulse(.64,.75,.84):0;
  const gait=Math.sin(p*108)*running;
  const seal=active&&technique>0?(technique===1?E(p,.015,.17)*(1-E(p,.53,.73)):pulse(.02,.16,.38)):0;
  phase=!active?'idle':p<.22?'run':p<.43?'punch':p<.55?'kick':p<.67?'switch-target':p<.82?'gunbai':'return';
  for(const {b,rest} of bones){
   b.rotation.copy(rest);const s=b.name.startsWith('Right')?-1:1;
   if(b.name==='Spine'){b.rotation.x=.13*running+.08*Math.sin(time*.002);b.rotation.y=.5*(punch1-punch2)+.75*kick-.65*fan;}
   if(b.name==='Head'){b.rotation.y=-.18*(punch1-punch2);b.rotation.x=.08*running;}
   if(/Arm$/.test(b.name)&&!/Fore/.test(b.name)){
    b.rotation.z=s*(.13+.30*running);b.rotation.x=-.20+s*.65*gait-1.1*seal;b.rotation.z-=s*.45*seal;
    b.rotation.x-=1.15*(s<0?punch1:punch2);b.rotation.y+=s*.55*(s<0?punch1:punch2);
    b.rotation.x-=1.5*fan;b.rotation.z-=s*.6*fan;b.rotation.y+=.8*fan;
   }
   if(/ForeArm/.test(b.name)){b.rotation.x=-.35-.6*running+.32*(s<0?punch1:punch2)-.45*fan-1.0*seal;}
   if(/UpLeg/.test(b.name)){b.rotation.x=s*.60*gait-(s<0?1.2*kick:0);b.rotation.z+=s*.04;}
   if(/^(Right|Left)Leg$/.test(b.name))b.rotation.x=.18+.60*Math.max(0,-s*gait)-(s<0?.15*kick:0);
   if(active&&technique===1){
    const brace=E(p,.04,.29)*(1-E(p,.75,.96)),cut=pulse(.44,.67,.89);
    if(b.name==='Spine'){b.rotation.y+=.51*brace-.94*cut;b.rotation.x+=.28*cut;}
    if(b.name==='Head')b.rotation.y+=.32*cut-.21*brace;
    if(/UpLeg/.test(b.name)){b.rotation.z+=s*.17*brace;b.rotation.x+=s*.24*cut;}
    if(/^(Right|Left)Leg$/.test(b.name))b.rotation.x+=.24*cut;
   }
   if(active&&technique===2){
    const brace=E(p,.01,.12)*(1-E(p,.74,.97)),command=pulse(.55,.652,.84);
    if(b.name==='Spine'){b.rotation.y+=.32*brace-.67*command;b.rotation.x+=.18*command-.09*brace;}
    if(b.name==='Head'){b.rotation.x-=.19*brace-.32*command;b.rotation.y-=.22*brace;}
    if(/^(Right|Left)Arm$/.test(b.name)){
     b.rotation.x-=.66*brace+(s<0?.81*command:0);b.rotation.y+=s*.47*brace;
    }
    if(/ForeArm/.test(b.name))b.rotation.x-=.75*brace-.92*command;
    if(/UpLeg/.test(b.name))b.rotation.z+=s*.13*brace;
   }
   if(/Foot/.test(b.name))b.rotation.x=-.12*Math.max(0,s*gait);
  }
 }
 return {update,dispose(){bones.forEach(({b,rest})=>b.rotation.copy(rest));},inspect:()=>({id:'madara',rigged:bones.length===15,bones:bones.length,phase,joints:bones.map(x=>x.b.name)})};
}
function create(scene,slot,target,technique){
 if(technique===1)return meteor(scene,slot,target);
 if(technique!==0)return null;
 const root=new T.Group();root.name='madara-war-dance';scene.add(root);
 const resources=new Set(),dir=slot.side==='allyTeam'?1:-1;
 const victims=(slot.targets||[target]).filter(Boolean),second=victims.find(v=>v!==target)||target;
 const material=(color,opacity=1)=>{const m=new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1});resources.add(m);return m;};
 const mesh=(g,m,parent=root)=>{resources.add(g);const o=new T.Mesh(g,m);parent.add(o);return o;};
 const ivory=material(0xd9c8a8),edge=material(0x47242d),red=material(0x963f45),blue=material(0x8ddfff,.65);
 const fan=new T.Group();root.add(fan);fan.name='gunbai';
 const shape=new T.Shape();shape.moveTo(0,-.14);shape.bezierCurveTo(-.38,-.12,-.43,.28,-.18,.42);shape.bezierCurveTo(-.36,.68,-.22,.93,0,.96);shape.bezierCurveTo(.22,.93,.36,.68,.18,.42);shape.bezierCurveTo(.43,.28,.38,-.12,0,-.14);
 const board=mesh(new T.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSize:.015,bevelThickness:.01,bevelSegments:1,steps:1,curveSegments:10}),ivory,fan);
 const handle=mesh(new T.CylinderGeometry(.025,.025,.52,8),edge,fan);handle.position.y=-.36;
 for(const s of [-1,1])for(let i=0;i<3;i++){const dot=mesh(new T.SphereGeometry(.04,8,6),red,fan);dot.position.set(s*.11,.18+i*.22,.06);dot.scale.z=.25;}
 const wave=mesh(new T.TorusGeometry(.45,.025,6,40),blue);wave.rotation.x=-Math.PI/2;
 // Uchiha Gaeshi: show the incoming chakra caught by the fan and released
 // as the existing counter-wave. This visual does not create a new hit or status.
 const incoming=mesh(new T.SphereGeometry(.21,12,8),material(0xffd399,.83));
 const swallowed=mesh(new T.RingGeometry(.09,.122,24),material(0xe2f9ff,.76));
 const reflector=new T.Vector3(),approaching=new T.Vector3();
 incoming.visible=swallowed.visible=false;
 const sparks=Array.from({length:12},()=>mesh(new T.SphereGeometry(.025,6,4),ivory));
 const hits=comboTimes,done=new Set();let disposed=false,elapsedMs=0;
 const approach=v=>v.home.clone().add(new T.Vector3(-dir*.70,0,0));
 const a=approach(target),b=new T.Vector3(0,slot.home.y,0);
 const vortex=new T.Group();root.add(vortex);vortex.name='gunbai-volumetric-tornado';
 const wind=material(0xb8edff,.32),windCore=material(0xefffff,.6),debrisMat=material(0x766959);
 const ribbons=[];
 for(let j=0;j<9;j++){
  const points=[];for(let k=0;k<=64;k++){const t=k/64,y=t*2.8,r=.24+1.05*t,a=t*Math.PI*5+j*2.399;points.push(new T.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));}
  const o=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),64,j%3===0?.034:.018,4,false),j%3===0?windCore:wind,vortex);ribbons.push(o);
 }
 const debris=Array.from({length:24},(_,i)=>mesh(new T.TetrahedronGeometry(.025+(i%4)*.012),debrisMat,vortex));
 const center=victims.reduce((v,t)=>v.add(t.home),new T.Vector3()).multiplyScalar(1/victims.length);
 const spread=Math.max(1.3,...victims.map(v=>Math.abs(v.home.z-center.z)+.6));
 function update(ms,ground){
  if(disposed)return false;elapsedMs=ms;const p=ms/durations[0];
  for(let i=0;i<hits.length;i++)if(ms>=hits[i]&&!done.has(i)){
   done.add(i);const hitTargets=i===3?victims:[target];for(const v of hitTargets){v.hitAt=slot.effectAt+hits[i];v.hitFrom=slot.actor.position.clone();}
   slot.onImpact?.(i);if(i===3)slot.onImpact=null;
  }
  if(p>=1){dispose();return false;}
  const position=slot.home.clone().lerp(a,E(p,.03,.21));
  position.lerp(b,E(p,.53,.65));position.lerp(slot.home,E(p,.83,1));
  slot.actor.position.x=position.x;slot.actor.position.z=position.z;
  const face=v=>Math.atan2(v.home.x-position.x,v.home.z-position.z);
  const turn=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
  const facing=turn(face(target),face(second),E(p,.48,.61));
  slot.actor.rotation.y=turn(dir*Math.PI/2,facing,E(p,0,.1)*(1-E(p,.83,1)))+Math.PI*2*E(p,.4,.55);
  slot.actor.updateMatrixWorld(true);const hand=slot.actor.getObjectByName('RightHand');
  fan.visible=p>.59&&p<.85;
  if(hand){hand.getWorldPosition(fan.position);hand.getWorldQuaternion(fan.quaternion);fan.rotateX(-.5);}
  reflector.set(position.x+dir*.36,ground+1.3,position.z);
  if(hand)reflector.copy(fan.position).add(new T.Vector3(dir*.10,.32,0));
  approaching.copy(second.home).setY(ground+1.20);
  incoming.visible=p>.595&&p<.702;
  if(incoming.visible){
   incoming.position.copy(approaching).lerp(reflector,E(p,.595,.692));
   incoming.scale.setScalar(.5+E(p,.605,.648)*.66-E(p,.684,.706)*.70);
  }
  swallowed.visible=p>.678&&p<.748;
  if(swallowed.visible){
   swallowed.position.copy(reflector);swallowed.rotation.y=dir*Math.PI/2;
   swallowed.scale.setScalar(.45+2.2*E(p,.678,.744));
   swallowed.material.opacity=.76*(1-E(p,.7,.748));
  }
  const travel=E(p,.705,.75),dissolve=1-E(p,.79,.91);vortex.visible=p>.68&&p<.92;vortex.position.copy(b).lerp(center,travel).setY(ground);vortex.scale.set(.7+travel*.7,.9,spread/1.1);vortex.rotation.y=ms*.009;
  wind.opacity=.32*dissolve;windCore.opacity=.6*dissolve;
  ribbons.forEach((o,i)=>{o.rotation.y=-ms*.002*(1+i%3);o.scale.y=1+.06*Math.sin(ms*.006+i);});
  debris.forEach((o,i)=>{const t=((ms*.0007+i/24)%1),a=i*2.399+ms*.008,r=.24+t; o.position.set(Math.cos(a)*r,t*2.8,Math.sin(a)*r);o.rotation.set(ms*.004+i,ms*.003,0);});
  const age=(ms-hits[3])/600;wave.visible=age>=0&&age<1;wave.position.copy(center).setY(ground+.15);wave.scale.setScalar(.3+Math.max(0,age)*4);blue.opacity=.65*(1-Math.max(0,age));
  const last=hits.filter(t=>ms>=t).at(-1),sparkAge=last===undefined?-1:(ms-last)/240;
  sparks.forEach((o,i)=>{o.visible=sparkAge>=0&&sparkAge<1;const v=last===2700?second:target;o.position.copy(v.home);o.position.y=ground+1+Math.sin(i*2.4)*sparkAge*.5;o.position.x+=Math.cos(i*2.4)*sparkAge*.5;o.position.z+=Math.sin(i*3.1)*sparkAge*.4;});
  return true;
 }
 function dispose(){if(disposed)return;disposed=true;slot.onImpact=null;slot.actor.position.x=slot.home.x;slot.actor.position.z=slot.home.z;slot.actor.rotation.y=dir*Math.PI/2;scene.remove(root);resources.forEach(r=>r.dispose());}
 return {update,dispose,inspect:()=>({id:'madara',technique,kind:'war-dance',elapsedMs,disposed,hits:done.size,victims:victims.length})};
}
function meteor(scene,slot,target){
 const root=new T.Group(),cage=new T.Group(),rock=new T.Group(),V=T.Vector3,shot=new T.PerspectiveCamera();
 const victims=slot.targets||[target],center=new V(),dir=slot.side==='allyTeam'?1:-1;
 victims.forEach(v=>center.add(v.home));center.divideScalar(victims.length||1);
 scene.add(root);root.add(cage,rock);
 const mat=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
 function add(parent,geo,m){const o=new T.Mesh(geo,m);parent.add(o);return o}
 const tube=(points,r)=>new T.TubeGeometry(new T.CatmullRomCurve3(points),24,r,7);
 const ribs=[];
 for(let i=0;i<6;i++){
  const y=.53+i*.36,r=1.04+.28*Math.sin(i*.64);
  const path=[...Array(17)].map((_,j)=>{
   const a=(j-8)*.35;
   return new V(-dir*r*Math.cos(a),y+.26*Math.cos(a)-.13*Math.sin(a)**2,r*.85*Math.sin(a));
  });
  const shell=add(cage,tube(path,.143),mat(0x176bff)),core=add(cage,tube(path,.077),mat(0x73eaff));
  shell.material.blending=T.AdditiveBlending;
  ribs.push({shell,core});
 }
 const sky=add(root,new T.SphereGeometry(55,16,10),mat(0x08051f));sky.material.side=T.BackSide;sky.renderOrder=-50;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
 const ctx=canvas.getContext('2d'),grad=ctx.createRadialGradient(48,48,0,48,48,48);
 grad.addColorStop(0,'#fff');grad.addColorStop(.52,'#ffffff99');grad.addColorStop(1,'#ffffff00');
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96);
 const haze=new T.CanvasTexture(canvas);
 const shadow=add(root,new T.PlaneGeometry(10,10),mat(0x100923));shadow.material.map=haze;shadow.rotation.x=-Math.PI/2;
 const geo=new T.IcosahedronBufferGeometry(1,10),pos=geo.attributes.position,v=new V();
 for(let i=0;i<pos.count;i++){
  v.fromBufferAttribute(pos,i);
  v.multiplyScalar(1+.067*Math.sin(v.x*12+v.z*8)*Math.cos(v.y*14)+.029*Math.sin(v.z*44+v.y*32));
  pos.setXYZ(i,v.x,v.y,v.z);
 }
 geo.computeVertexNormals();geo.computeBoundingBox();geo.translate(0,-geo.boundingBox.min.y-1,0);
 const stone=add(rock,geo,new T.ShaderMaterial({
  vertexShader:`varying vec3 p,n;void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 p,n;
  float hash(vec3 x){return fract(sin(dot(x,vec3(34.2,56.7,17.9)))*4375.3);}
  void main(){
   vec3 q=p*3.2+.11*sin(p.yzx*19.)+.045*sin(p.zxy*47.);
   vec3 a=floor(q),b=fract(q);float d=9.,e=9.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
    vec3 h=vec3(float(i),float(j),float(k));vec3 s=h+.2+.6*vec3(hash(a+h),hash(a+h+3.),hash(a+h-6.))-b;
    float t=dot(s,s);e=min(e,max(t,d));d=min(d,t);
   }
   float light=.42+.39*dot(normalize(n),vec3(.45,.71,.53))+.19*hash(floor(p*123.));
   vec3 basalt=mix(vec3(.18,.12,.15),vec3(.68,.49,.38),light);
   float lava=exp(-29.*(e-d))*(.68-.46*p.y)+pow(1.-abs(normalize(n).z),3.)+.72*smoothstep(.42,1.,-p.y);
   gl_FragColor=vec4(basalt+vec3(1.5,.39,.04)*lava,1.);}`
 }));
 const fire=add(rock,new T.SphereGeometry(1.09,24,18),mat(0xff5716,.34));fire.material.side=T.BackSide;fire.material.blending=T.AdditiveBlending;
 const dust=Array.from({length:23},(_,i)=>{
  const o=new T.Sprite(new T.SpriteMaterial({map:haze,color:i<10?0xff7329:0xc99776,depthWrite:false}));root.add(o);return o;
 });
 const debris=new T.InstancedMesh(new T.DodecahedronBufferGeometry(1),new T.MeshStandardMaterial({color:0x644439}),44);
 debris.frustumCulled=false;root.add(debris);
 const dummy=new T.Object3D(),lines=[];
 for(let i=0;i<14;i++)for(let j=0;j<7;j++){
  const a=i*2.4+j%2*.11,r=.23+j*.43;
  lines.push(Math.cos(a)*r,0,Math.sin(a)*r,Math.cos(i*2.4+(j+1)%2*.11)*(r+.43),0,Math.sin(i*2.4+(j+1)%2*.11)*(r+.43));
 }
 const fissures=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(lines,3)),new T.LineBasicMaterial({color:0x371915,transparent:true}));root.add(fissures);
 const wave=add(root,new T.RingGeometry(.91,1,64),mat(0xffdb96));wave.rotation.x=-Math.PI/2;
 const sparks=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(96*3),3)),new T.PointsMaterial({color:0x94ecff,size:.065,transparent:true,depthWrite:false}));
 sparks.frustumCulled=false;cage.add(sparks);
 let hit=false,disposed=false,m=0;
 function update(ms,y){
  m=ms;const age=ms-impactTimes[1],fall=Math.min(1,Math.max(0,(ms-940)/1372))**2,f=E(ms,2820,3390),u=Math.max(0,age/1088);
  center.y=y;root.position.copy(center);cage.position.copy(slot.home).sub(center);cage.position.y=0;
  if(age>=0&&!hit){hit=true;const cb=slot.onImpact;slot.onImpact=null;cb?.()}
  if(ms>=durations[1]){dispose();return false}
  ribs.forEach(({core,shell},i)=>{
   const k=E(ms,60+i*90,460+i*90)*(1-f);
   shell.scale.setScalar(.84+.16*k+.028*Math.sin(i+ms*.007));core.scale.copy(shell.scale);
   core.material.opacity=.78*k;shell.material.opacity=k*(.32+.1*Math.sin(i+ms*.012));
  });
  for(let i=0;i<96;i++){
   const a=i*2.4+ms*.002,r=1.16+.24*Math.sin(i)+f*.8;
   sparks.geometry.attributes.position.setXYZ(i,r*Math.cos(a),(i*.73+ms*.002)%3.1,r*Math.sin(a));
  }
  sparks.geometry.attributes.position.needsUpdate=true;sparks.material.opacity=E(ms,30,520)*(1-f);
  sky.material.opacity=.79*E(ms,180,1370)*(1-E(ms,2320,3340));
  shadow.position.y=.02;shadow.scale.setScalar(.18+.82*fall);shadow.material.opacity=.96*E(ms,820,1750)*(1-E(age,0,520));
  rock.visible=ms>740&&age<250;rock.rotation.y=ms*.0016;
  rock.scale.setScalar(2.23*(1-E(age,0,250)));rock.position.set(dir*2*(1-fall),2.23+10*(1-fall)-u*10,0);
  dust.forEach((o,i)=>{
   const a=i*2.4,t=i<10?(ms*.0016+i*.37)%1:u,r=i<10?1.78+t*.6:4*Math.sqrt(u);
   o.position.set(r*Math.cos(a),i<10?rock.position.y-1+t*5:.24+u*(1.4+i%3),r*Math.sin(a));
   if(i<10)o.position.x+=rock.position.x;
   o.scale.setScalar(i<10?2.7:1.5+4*u);
   o.material.opacity=i<10?.86*(1-t)*E(ms,740,1280)*(1-E(age,0,240)):E(age,0,110)*(1-u);
  });
  debris.visible=wave.visible=fissures.visible=hit;
  if(hit){
   wave.position.y=.08;wave.scale.setScalar(.6+8*Math.sqrt(u));wave.material.opacity=1-E(age,0,690);
   fissures.position.y=.04;fissures.scale.setScalar(E(age,-20,180));fissures.material.opacity=1-f;
   for(let i=0;i<44;i++){
    const a=i*2.4,r=.33+u*(3+i%5);
    dummy.position.set(r*Math.cos(a),Math.max(0,u*(8+i%9)-17*u*u),r*Math.sin(a));
    dummy.rotation.set(a,u*13,a+u*8);dummy.scale.setScalar((.05+.033*(i%6))*(1-f));dummy.updateMatrix();debris.setMatrixAt(i,dummy.matrix);
   }
   debris.instanceMatrix.needsUpdate=true;
  }
  return true;
 }
 const aim=new V(),eye=new V(),baseAim=new V(0,.85,0);
 function camera(base){
  const blend=E(m,0,440)*(1-E(m,2670,3390)),rise=E(m,520,1490),drop=E(m,1510,2350),shake=E(m,2300,2320)*(1-E(m,2320,2630));
  aim.copy(slot.home).lerp(center,rise);aim.y=center.y+1.34+10.6*rise-10*drop+.13*shake*Math.sin(m*.11);
  const d=Math.max(4+4*rise,(4+3*rise+3*drop)/base.aspect)/(.573);
  eye.set(dir*.42*(1-rise),.13-.54*rise+.79*drop,1).normalize().multiplyScalar(d).add(aim);
  shot.copy(base,false);shot.position.lerp(eye,blend);shot.lookAt(aim.lerp(baseAim,1-blend));return shot;
 }
 function dispose(){
  if(disposed)return;disposed=true;slot.onImpact=null;scene.remove(root);
  root.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose?.()});haze.dispose();
 }
 return {update,camera,dispose,inspect:()=>({kind:'tengai-shinsei',elapsedMs:m,hit,victims:victims.length})};
}
window.MadaraCombat={durations,impactTimes,comboTimes,pose,create};
})();

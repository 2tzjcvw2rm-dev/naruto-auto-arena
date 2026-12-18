/* Tendo. All phases use elapsed battle milliseconds, including victim motion. */
(function () {
'use strict';
const durations = [2000, 2200, 4800], impactTimes = [1160, 1040, 3780];
function ease(t, a, b) {
  const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return u*u*(3-2*u);
}
function hold(t,a,b,c,d) { return ease(t,a,b)*(1-ease(t,c,d)); }

// Aim each joint from its authored rest orientation in fighter space.
function pose(fighter) {
  const T = THREE, joints = {};
  for (const name of ['Spine','Head','RightArm','RightForeArm','LeftArm','LeftForeArm']) {
    const bone = fighter.getObjectByName(name);
    if (bone?.isBone) joints[name] = {bone, rest:bone.quaternion.clone()};
  }
  // The supplied rig stops at the spine. Bend the lower leg mesh in bind space.
  let legs;fighter.traverse(o=>{if(o.isMesh&&o.name.includes('0204'))legs=o;});
  const stride={value:0},original=legs?.material;
  if(original){
    legs.material=original.clone();
    legs.material.onBeforeCompile=shader=>{
      shader.uniforms.stride=stride;
      shader.vertexShader='uniform float stride;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\n float foot=1.-smoothstep(.0,.81,position.y); transformed.z+=stride*foot*sign(position.x)*.18; transformed.y+=stride*foot*.08;');
    };
  }
  const dir = new T.Vector3(), axis = new T.Vector3(), parentQ = new T.Quaternion();
  const worldQ = new T.Quaternion(), delta = new T.Quaternion();
  function aim(name, x,y,z, weight) {
    const joint = joints[name];
    if (!joint || !weight) return;
    const {bone,rest} = joint;
    fighter.getWorldQuaternion(worldQ);
    bone.parent.getWorldQuaternion(parentQ);
    dir.set(x,y,z).normalize().applyQuaternion(worldQ).applyQuaternion(parentQ.invert());
    axis.set(0,1,0).applyQuaternion(rest);
    delta.setFromUnitVectors(axis,dir).multiply(rest);
    bone.quaternion.slerp(delta,weight);
  }
  function update(p,k) {
    for (const {bone,rest} of Object.values(joints)) bone.quaternion.copy(rest);
    stride.value=k===1?.78*hold(p,.02,.24,.62,.95):k===2?hold(p,0,.26,.78,1):0;
    if (p<0) return;
    const t=p*durations[k];
    const cast=k===0?hold(t,70,350,1290,1890):k===1?hold(t,0,840,1250,2110):hold(t,0,680,3810,4680);
    const thrust=k===0?hold(t,960,1160,1240,1510):0;
    const release=k===2?ease(t,790,1360):0;
    if(k===2&&joints.Spine)joints.Spine.bone.rotateY(.18*hold(t,0,620,830,1380)-.14*hold(t,3490,3780,3900,4660));
    if(joints.Spine) joints.Spine.bone.rotateX(-.12*cast+.29*thrust);
    if(joints.Head) joints.Head.bone.rotateX((k===1?.22:.08)*cast-.28*release*cast);
    if(k===1){
      const draw=hold(t,0,430,700,910),open=hold(t,690,940,1400,2050);
      joints.Spine?.bone.rotateX(.64*draw-.24*open+.14*hold(t,1230,1490,1540,1970));
      joints.Head?.bone.rotateX(.13*draw-.29*open);
      for(const sign of [-1,1]){
        const side=sign<0?'Right':'Left',w=Math.max(draw,open,cast);
        aim(side+'Arm',sign*(.21+.69*open),-.73+1.34*open,.8-.65*open,w);
        aim(side+'ForeArm',sign*(-.86+1.72*open),.86-.28*open,.6-.43*open,w);
      }
      return;
    }
    if(k===0) {
      // Reach palm first, draw the elbow sharply back, then drive the receiver.
      const hook=hold(t,510,860,940,1130);
      joints.Spine?.bone.rotateY(.46*cast-.96*hook);
      joints.Spine?.bone.rotateX(.32*cast-.54*hook);
      aim('RightArm',-.15,-.1-.57*hook,1-1.85*hook,cast);
      aim('RightForeArm',.09,.12+.74*hook,1-.41*hook,cast);
      aim('LeftArm',.32,-.54,-.75+1.61*hook,cast);
      aim('LeftForeArm',-.5,.45,.66,cast);
    } else for(const [side,sign] of [['Right',-1],['Left',1]]) {
      aim(side+'Arm',sign*.45,-.58+1.35*release,.66,cast);
      aim(side+'ForeArm',-sign*.90,.60+release,.55,cast);
    }
  }
  return {update,dispose(){update(-1,0);if(original){legs.material.dispose();legs.material=original}},inspect:()=>({rigged:!!joints.RightArm,joints:Object.keys(joints)})};
}
function create(scene,slot,target,k) {
  const T=THREE, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const root=new T.Group(); root.name=['bansho-tenin','shinra-tensei','chibaku-tensei'][k]; scene.add(root);
  const victims=k===0?[target]:slot.targets;
  const source=slot.home, center=v();
  for(const victim of victims) center.add(victim.home);
  center.divideScalar(victims.length||1);
  const toward=target.home.clone().sub(source).normalize();
  const contact=source.clone().addScaledVector(toward,1.25);
  const reach=Math.max(1,...victims.map(u=>u.home.distanceTo(source)));
  const temp=v(), hand=v(), left=v(), up=v(0,1,0), dummy=new T.Object3D();
  const rightBone=slot.fighter?.getObjectByName('RightHand'), leftBone=slot.fighter?.getObjectByName('LeftHand');
  const owned=new Set();
  function mesh(geo,mat,parent=root) {
    owned.add(geo);owned.add(mat);
    const obj=new T.Mesh(geo,mat);parent.add(obj);return obj;
  }
  const solid=color=>new T.MeshStandardMaterial({color,roughness:.72,flatShading:true});
  const tint=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
  function pressure(count) {
    const group=new T.Group();root.add(group);
    const skin=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{alpha:{value:1}},
      vertexShader:'varying float rim; varying float lat; void main(){vec4 eye=modelViewMatrix*vec4(position,1.); rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(-eye.xyz)));lat=position.y; gl_Position=projectionMatrix*eye;}',
      fragmentShader:'varying float rim;varying float lat;uniform float alpha;void main(){float band=pow(.5+.5*cos(22.*lat),6.);gl_FragColor=vec4(.73,.82,1.,alpha*(.03+.75*pow(rim,2.4)+.06*band));}'});
    mesh(new T.SphereBufferGeometry(1,32,20),skin,group);
    const line=tint(0xd1dcff,.5),torus=new T.TorusBufferGeometry(1,.008,5,64);
    for(let i=0;i<count;i++){const ring=mesh(torus,line,group);ring.rotation.set(.5+i*.83,i*.64,.28*i);}
    return (position,radius,opacity)=>{
      group.visible=opacity>.002;group.position.copy(position);group.scale.setScalar(Math.max(.001,radius));
      skin.uniforms.alpha.value=opacity;line.opacity=.58*opacity;
    };
  }
  const field=k===2?pressure(2):null;
  // A funnel ending at the actual palm versus a low expanding annular front.
  const ribs=Array.from({length:k===0?8:0},(_,i)=>{
    const m=tint(i%2?0xeafaff:0x514089,.92);
    return mesh(new T.CylinderBufferGeometry(.009,.048,1,5),m);
  });
  const fronts=Array.from({length:k===2?0:3},(_,i)=>{
    const m=tint(i===1?0x8063cb:0xd6f8ff,.9);
    return mesh(new T.TorusBufferGeometry(1,k===0?.051:.023,6,64),m);
  });
  const end=v(),delta=v(),lateral=v().crossVectors(toward,up);
  function funnel(t,ground){
    const grip=hold(t,100,420,820,1060);
    const radius=.86-.59*ease(t,520,948);
    ribs.forEach((o,i)=>{
      const a=i*Math.PI/4+t*.002;
      end.copy(target.home).setY(ground+.91+Math.sin(a)*radius)
        .addScaledVector(lateral,Math.cos(a)*radius);
      end.lerp(hand,.87*ease(t,530,1000));
      delta.subVectors(hand,end);
      o.position.copy(end).lerp(hand,.5);
      o.scale.set(grip,delta.length(),grip);
      o.quaternion.setFromUnitVectors(up,delta.normalize());
      o.material.opacity=grip*(i%2?.85:.64);
    });
    fronts.forEach((o,i)=>{
      const u=ease(t,170+i*121,730+i*121);
      o.position.copy(target.home).setY(ground+.91).lerp(hand,u);
      o.quaternion.setFromUnitVectors(v(0,0,1),toward);
      o.scale.setScalar(.9-.78*u);
      o.material.opacity=.98*Math.sin(Math.PI*u);
    });
  }
  let rubble,shadows,glow,rod,dust,core,rocks,burst,cloud,cracks;
  const shards=[];
  if(k===0) rod=mesh(new T.CylinderBufferGeometry(.013,.032,.84,8),solid(0x161321));
  if(k===1) {
    dust=mesh(new T.RingBufferGeometry(.94,1,80),tint(0xe0cdb6,.3));
    dust.rotation.x=-Math.PI/2;
    const batch=(geometry,material)=>{
      const obj=new T.InstancedMesh(geometry,material,72);
      owned.add(geometry);owned.add(material);owned.add(obj);
      obj.frustumCulled=false;root.add(obj);return obj;
    };
    rubble=batch(new T.DodecahedronGeometry(1,0),solid(0x856b51));
    shadows=batch(new T.CircleGeometry(1,6),tint(0x302139,.36));
    glow=new T.PointLight(0xd0c5ff,0,4);root.add(glow);
  }
  if(k===2) {
    cloud=window.ArenaCuts?.cloud(root,center,false);
    core=mesh(new T.IcosahedronBufferGeometry(1,2),new T.MeshBasicMaterial({color:0x07050a}));
    const geometry=new T.DodecahedronBufferGeometry(1,0),material=solid(0xffffff);
    const count=window.innerWidth<700?144:240;
    owned.add(geometry);owned.add(material);
    rocks=new T.InstancedMesh(geometry,material,count);rocks.frustumCulled=false;root.add(rocks);
    const lines=[];
    for(let i=0;i<count;i++){
      const a=i*2.399963,y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y);
      const layer=i%4===0?.83:1.42,delay=(i%17)*58+(layer>1?340:0);
      shards.push({a,end:v(r*Math.cos(a),y,r*Math.sin(a)),span:1.1+(i%13)*.23,
        size:(.235+(i%5)*.064)*(count===144?1.17:1),layer,delay});
      rocks.setColorAt(i,new T.Color([0x423329,0x82634d,0x282127,0x514134,0x968672][i%5]));
      if(i<18)for(let j=0;j<7;j++){
        const point=k=>[Math.cos(a+.065*Math.sin(k*5+i))*k*.52,0,Math.sin(a+.065*Math.sin(k*5+i))*k*.52];
        lines.push(...point(j),...point(j+1));
      }
    }
    const geo=new T.BufferGeometry(),ink=new T.LineBasicMaterial({color:0x35271e,transparent:true});
    geo.setAttribute('position',new T.Float32BufferAttribute(lines,3));owned.add(geo);owned.add(ink);
    cracks=new T.LineSegments(geo,ink);root.add(cracks);
    burst=pressure(3);
  }
  // Fragments of the pressure front run in opposite directions for pull and push.
  const streaks=Array.from({length:k===2?0:14},(_,i)=>
    mesh(new T.OctahedronBufferGeometry(1),tint(i%2?0xa8c6ff:0xf5fcff,.8)));
  const ray=v(),origin=v();
  function wind(t,ground){
    streaks.forEach((o,i)=>{
      const a=i*2.4,delay=i%5*(k===0?52:24);
      const u=k===0?ease(t-delay,270,880):ease(t-delay,824,1130);
      const strength=Math.sin(Math.PI*u);
      o.visible=strength>.01;if(!o.visible)return;
      if(k===0){
        origin.copy(target.home);origin.x+=.83*Math.cos(a);origin.z+=.88*Math.sin(a);
        origin.y=ground+.22+(i%6)*.26;
        ray.subVectors(hand,origin);
      }else{
        origin.copy(source).setY(ground+.21+.19*(i%4));
        ray.set(Math.cos(a)*reach,.33*Math.sin(2*a),Math.sin(a)*reach);
      }
      o.position.copy(origin).addScaledVector(ray,u);
      o.quaternion.setFromUnitVectors(up,ray.normalize());
      o.scale.set(.034*strength,(.46+.16*(i%3))*strength,.034*strength);
      o.material.opacity=.87*strength;
    });
  }
  let hit=false,disposed=false,elapsedMs=0;
  function motion(victim,t,out) {
    out.set(0,0,0);
    if(victim===slot && k===2)out.y=.52*hold(t,0,820,4000,4730);
    if(t>=durations[k]||!victims.includes(victim))return;
    if(k===0){
      const pull=hold(t,515,875,1220,1800);
      out.subVectors(contact,victim.home).multiplyScalar(pull);
      out.addScaledVector(toward,-.35*hold(t,660,875,915,1170));
      out.y+=.5*hold(t,530,810,870,1100)+.27*hold(t,1160,1280,1410,1690);
    }else if(k===1){
      out.subVectors(victim.home,source).normalize().multiplyScalar((victim.home.distanceTo(source)>5?1.24:2.05)*hold(t,1040,1280,1420,2100));
      const delay=victims.indexOf(victim)*22;
      out.y=(.71+.055*victims.indexOf(victim))*hold(t,1040,1230+delay,1300+delay,1610+delay)
        +.08*hold(t,1610+delay,1660+delay,1680+delay,1790+delay);
    }else{
      const i=victims.indexOf(victim),lift=ease(t,1490+i*105,3610+i*38);
      const fall=Math.min(1,Math.max(0,(t-3780)/810)),pull=lift*(1-ease(t,3780,4590));
      out.subVectors(center,victim.home).multiplyScalar(.79*pull);
      const a=i*2.4+lift*1.2;
      out.x+=Math.cos(a)*1.14*pull;out.z+=(1.21+Math.sin(a)*.53)*pull;
      out.y=lift*(2.19+.28*Math.sin(a))*(1-fall*fall)+.37*Math.sin(fall*Math.PI);
    }
  }
  function update(t,ground){
    if(disposed)return false;
    if(k===2){
      if(elapsedMs<820&&t>=820)window.ArenaCuts?.cue(1800,90,.24,.63);
      if(elapsedMs<1510&&t>=1510)window.ArenaCuts?.cue(95,520,.4,.99);
      if(elapsedMs<3780&&t>=3780)window.ArenaCuts?.cue(2200,48,.62,.96);
    }
    elapsedMs=t;
    if(!hit&&t>=impactTimes[k]){hit=true;const impact=slot.onImpact;slot.onImpact=null;impact?.();}
    if(t>=durations[k]){dispose();return false;}
    hand.copy(source).addScaledVector(toward,.38);hand.y=ground+1.10;
    if(rightBone)rightBone.getWorldPosition(hand);
    if(k<2)wind(t,ground);
    if(k===0){
      const length=hold(t,720,940,1330,1510);
      rod.visible=length>.001;rod.scale.y=length;
      rod.quaternion.setFromUnitVectors(up,toward);
      rod.position.copy(hand).addScaledVector(toward,.42*length);
      funnel(t,ground);
    }else if(k===1){
      const expansion=ease(t,690,1040);
      temp.copy(source);temp.y=ground+.95;
      const radius=.57+Math.max(0,reach-.57)*expansion+2.65*ease(t,1040,1370);
      const compress=hold(t,80,680,810,940);
      fronts.forEach((o,i)=>{
        const r=Math.max(.04,radius*(1-i*.115));
        o.rotation.x=Math.PI/2;
        o.position.copy(source).setY(ground+.09+i*.23+compress*.15);
        o.scale.set(r,r,Math.min(3.8,r));
        o.material.opacity=(.96-i*.18)*hold(t,240+i*80,625,1130,1510);
      });
      glow.position.copy(temp);glow.intensity=.8*compress+3*hold(t,820,940,990,1180);
      // Lift fragments against gravity, throw them along the wave front,
      // and let each follow a separate ballistic arc and short bounce.
      for(let i=0;i<72;i++){
        const a=i*2.4+.32*compress,delay=i%8*16;
        const fly=ease(t,845+delay,1460+delay),bounce=ease(t,1460+delay,1710+delay);
        const d=.74+i%9*.19-compress*.38+(reach*(.29+.06*(i%13)))*(1-(1-fly)**2);
        const height=.05+compress*(.22+.08*(i%11))+(3+i%8*.73)*fly*(1-fly)+.69*bounce*(1-bounce);
        const size=(.039+i%6*.014)*hold(t,90+delay,470+delay,1520+delay,1960+delay);
        dummy.position.set(source.x+d*Math.cos(a),ground+height,source.z+d*Math.sin(a));
        dummy.scale.set(size*1.35,size,size*.77);dummy.rotation.set(a+fly*8,fly*9,a);
        dummy.updateMatrix();rubble.setMatrixAt(i,dummy.matrix);
        dummy.position.y=ground+.028;dummy.rotation.set(-Math.PI/2,0,a);
        dummy.scale.setScalar(1.45*size/(1+height*.39));dummy.updateMatrix();shadows.setMatrixAt(i,dummy.matrix);
      }
      rubble.instanceMatrix.needsUpdate=shadows.instanceMatrix.needsUpdate=true;
      dust.position.set(source.x,ground+.035,source.z);dust.scale.setScalar(radius);
      dust.material.opacity=.4*hold(t,850,995,1100,1640);
    }else{
      if(leftBone)hand.lerp(leftBone.getWorldPosition(left),.5);
      cloud?.update(t,ground);
      cracks.position.copy(center).setY(ground+.025);
      cracks.scale.setScalar(ease(t,1250,2130));cracks.material.opacity=.84*(1-ease(t,4120,4770));
      t=window.ArenaCuts?.slow(t,3780)??t;
      const fly=ease(t,820,1600),compress=ease(t,3470,3780),blast=ease(t,3780,4440);
      const impulse=1-Math.pow(1-Math.min(1,Math.max(0,(t-3780)/660)),2.8);
      temp.copy(center);temp.y=ground+4.65;
      core.position.copy(hand).lerp(temp,fly);core.visible=t<3780;
      core.scale.setScalar(.155*ease(t,140,620)+.64*ease(t,2060,3270)-.48*compress);
      field(core.position,.20+.20*fly,hold(t,140,480,2100,2660));
      rocks.visible=t>=1410&&t<4450;
      for(let i=0;rocks.visible&&i<shards.length;i++){
        const {a,end,span,size,layer,delay}=shards[i],rise=ease(t,1320+delay,2210+delay);
        const angle=a+rise*1.55, radius=span*(1-rise);
        dummy.position.copy(temp).addScaledVector(end,layer*(1-.32*compress)+impulse*span*1.22);
        dummy.position.x+=Math.cos(angle)*radius;dummy.position.z+=Math.sin(angle)*radius;
        dummy.position.y=ground+(dummy.position.y-ground)*rise-4.9*blast*blast;
        dummy.position.y=Math.max(ground+.05,dummy.position.y);
        dummy.rotation.set(a+2.9*rise+blast*2,a*2+rise,a*.5+rise);
        const scale=size*(.44+.56*rise)*ease(t,1250+delay,1470+delay)*(1-.25*compress)*(1-blast*blast);
        dummy.scale.set(scale*1.37,scale*(.48+.12*(i%5)),scale*.94);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
      }
      rocks.instanceMatrix.needsUpdate=true;
      burst(temp,.35+impulse*(reach*.52+2.2),t>=3780?1-blast:0);
    }
    return true;
  }
  function dispose(){if(disposed)return;disposed=true;scene.remove(root);cloud?.dispose();rocks?.dispose?.();for(const res of owned)res.dispose();slot.onImpact=null;}
  return {motion,update,dispose,inspect:()=>({id:'pain',kind:root.name,ultimate:k===2?root.name:undefined,technique:k,elapsedMs,hit,victims:victims.length})};
}
let fallback=null;
function cancelFallback(){fallback?.();fallback=null;}
function playFallback(unit,action,source,target,impact){
  cancelFallback();
  const ring=document.createElement('span');
  ring.style.cssText='position:absolute;left:50%;top:45%;width:32px;height:32px;margin:-16px;border:2px solid #ccd8ff;border-radius:50%;box-shadow:0 0 8px #aebaf2;pointer-events:none;z-index:4';
  (action===1?source:target).appendChild(ring);
  let elapsed=0,last=performance.now(),hit=false,frame;
  fallback=()=>{cancelAnimationFrame(frame);ring.remove();};
  function tick(now){
    if(!source.isConnected||unit.curHp<=0||unit.kamuiUntilRound){cancelFallback();return;}
    if(!paused&&!document.hidden&&!document.querySelector('#profileModal.open,#teamModal.open,#bagModal.open'))
      elapsed+=Math.min(100,now-last)*BattleTempo.speed;
    last=now;
    const progress=ease(elapsed,0,impactTimes[action]),after=ease(elapsed,impactTimes[action],durations[action]);
    ring.style.transform='scale('+(action===1?.2+4*progress:1.45-progress+after*3)+')';
    ring.style.opacity=String(1-after);
    if(!hit&&elapsed>=impactTimes[action]){hit=true;impact();}
    if(elapsed>=durations[action])cancelFallback();else frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
window.PainCombat={durations,impactTimes,create,pose,playFallback,cancelFallback,get busy(){return !!fallback;}};
})();

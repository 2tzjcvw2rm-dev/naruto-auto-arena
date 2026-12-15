/* Skeletal Susanoo: world-space geometry, bounded lifetime, no model mutation. */
function createItachiSusanoo(THREE,scene,slot,target){
  const victims=slot.targets||[target];
  const root=new THREE.Group();root.name='itachi-red-susanoo';scene.add(root);
  const resources=new Set(),materials=[];
  const material=(color,opacity)=>{const m=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending});m.userData.alpha=opacity;materials.push(m);resources.add(m);return m};
  const bone=material(0xc82418,.72),core=material(0xff9749,.8),veil=material(0xb91c22,.09),red=material(0xff285f,.7);
  bone.blending=THREE.NormalBlending;veil.blending=THREE.NormalBlending;
  const parts=[];
  const mesh=(geo,mat,parent=root)=>{resources.add(geo);const m=new THREE.Mesh(geo,mat);parent.add(m);return m};
  const tube=(points,radius,mat,parent=root)=>mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),20,radius,6,false),mat,parent);
  const reveal=(object,start)=>{parts.push({object,start});return object};
  // Front is local +Z, matching each actor's yaw. Open ribs keep Itachi visible.
  const spine=reveal(new THREE.Group(),.12);root.add(spine);
  tube([[0,.42,-.36],[0,1.3,-.56],[0,2.35,-.53],[0,3.45,-.33]],.062,bone,spine);
  const jointGeo=new THREE.IcosahedronGeometry(.13,1);resources.add(jointGeo);
  for(let i=0;i<10;i++){const v=mesh(jointGeo,bone,spine);v.position.set(0,.64+i*.28,-.51);v.scale.set(1.35,.65,1)}
  for(let i=0;i<6;i++){
    const pair=reveal(new THREE.Group(),.16+i*.035);root.add(pair);
    const y=1.02+i*.31,w=.62+Math.sin(i/5*Math.PI)*.26;
    for(const sign of [-1,1]){
      const path=[[0,y+.1,-.5],[sign*w*.8,y+.18,-.35],[sign*w,y,.18],[sign*w*.76,y-.16,.58],[sign*.17,y-.19,.69]];
      tube(path,.065,bone,pair);tube(path,.024,core,pair);
    }
  }
  reveal(tube([[0,1.86,.67],[0,2.4,.62],[0,2.78,.35]],.042,core),.32);
  const shoulders=reveal(new THREE.Group(),.34);root.add(shoulders);
  for(const sign of [-1,1]){
    tube([[0,2.95,-.4],[sign*.55,3.03,-.3],[sign*1.02,2.85,0]],.11,bone,shoulders);
    const cap=mesh(new THREE.IcosahedronGeometry(.29,1),bone,shoulders);cap.position.set(sign*1.03,2.86,0);
  }
  // Articulated humerus / forearm / five knuckles; one side punches, the other guards.
  const cylinder=new THREE.CylinderGeometry(1,1,1,7);resources.add(cylinder);
  function limb(a,b,r,parent){const m=mesh(cylinder,bone,parent);setLimb(m,a,b,r);return m}
  const up=new THREE.Vector3(0,1,0);
  function setLimb(m,a,b,r){m.position.copy(a).add(b).multiplyScalar(.5);const d=b.clone().sub(a);m.scale.set(r,d.length(),r);m.quaternion.setFromUnitVectors(up,d.normalize())}
  const arms=[];
  for(const sign of [-1,1]){
    const group=reveal(new THREE.Group(),.39);root.add(group);
    const shoulder=new THREE.Vector3(sign*1.03,2.85,0),elbow=new THREE.Vector3(sign*1.3,2.13,.12),hand=new THREE.Vector3(sign*.95,1.83,.66);
    const upper=limb(shoulder,elbow,.12,group),fore=limb(elbow,hand,.15,group);
    const fist=mesh(new THREE.IcosahedronGeometry(.25,1),core,group);fist.scale.set(1,1.1,1.35);
    for(let k=0;k<4;k++){const knuckle=mesh(jointGeo,bone,fist);knuckle.scale.set(.6,1,1.2);knuckle.position.set((k-1.5)*.12,.03,.2)}
    arms.push({sign,shoulder,elbow,hand,upper,fore,fist,group});
  }
  // Open rib cage, with a horned skull above it; no enclosing ball.
  const skull=reveal(new THREE.Group(),.37);root.add(skull);
  const cranium=mesh(new THREE.IcosahedronGeometry(.39,1),bone,skull);cranium.position.set(0,3.39,-.22);cranium.scale.set(.85,1.1,.85);
  tube([[-.24,3.27,.03],[0,3.12,.17],[.24,3.27,.03]],.07,core,skull);
  for(const sign of [-1,1]){
    tube([[sign*.25,3.58,-.18],[sign*.34,3.83,-.2],[sign*.27,3.97,-.15]],.055,bone,skull);
    const eye=mesh(new THREE.SphereGeometry(.05,6,4),red,skull);eye.position.set(sign*.13,3.4,.10);eye.scale.set(1.4,.45,.6);
  }
  const auraMat=material(0xb91a22,.10);auraMat.blending=THREE.NormalBlending;
  const aura=mesh(new THREE.SphereGeometry(1,12,8),auraMat);aura.position.y=.86;aura.scale.set(.34,.83,.28);
  // Eyes sit in front of the source head, inside the aura, not on a screen overlay.
  const eyes=new THREE.Group();root.add(eyes);
  for(const x of [-.065,.065]){const e=mesh(new THREE.SphereGeometry(1,12,8),red,eyes);e.position.set(x*.51,0,0);e.scale.setScalar(.014)}
  const count=72,positions=new Float32Array(count*3),particleGeo=new THREE.BufferGeometry();particleGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));resources.add(particleGeo);
  const particleMat=new THREE.PointsMaterial({color:0xff4829,size:.055,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending});resources.add(particleMat);
  const particles=new THREE.Points(particleGeo,particleMat);root.add(particles);
  const boltGeo=new THREE.BufferGeometry(),boltPositions=new Float32Array(8*3*2);boltGeo.setAttribute('position',new THREE.BufferAttribute(boltPositions,3));resources.add(boltGeo);
  const boltMat=new THREE.LineBasicMaterial({color:0xff5a38,transparent:true,opacity:.65,depthWrite:false});resources.add(boltMat);root.add(new THREE.LineSegments(boltGeo,boltMat));
  const wave=new THREE.Group();scene.add(wave);
  const ring=mesh(new THREE.TorusGeometry(1,.025,6,64),material(0xff8531,.83),wave);ring.rotation.x=-Math.PI/2;
  const burst=mesh(new THREE.SphereGeometry(1,12,8),veil,wave);burst.scale.set(1,.45,1);
  const dark=material(0x08050c,.98);dark.blending=THREE.NormalBlending;
  const edge=material(0x951d52,.7);edge.blending=THREE.NormalBlending;
  // Faceted lamellar plates, each bent along its central ridge.
  const lacquer=material(0xc92b12,.91),shade=material(0x560e17,.92),gold=material(0xff9c31,.81);
  for(const mat of [lacquer,shade,gold]){mat.blending=THREE.NormalBlending;mat.side=THREE.DoubleSide}
  function plate(parent,points,mat,ridge=.09){
    const geo=new THREE.BufferGeometry(),c=new THREE.Vector3(),data=[];
    for(const xyz of points)c.add(new THREE.Vector3(...xyz));
    c.divideScalar(points.length);c.z+=ridge;
    points.forEach((pt,i)=>data.push(...pt,...points[(i+1)%points.length],c.x,c.y,c.z));
    geo.setAttribute('position',new THREE.Float32BufferAttribute(data,3));
    return mesh(geo,mat,parent);
  }
  const helmet=new THREE.Group();skull.add(helmet);helmet.position.set(0,3.41,-.19);
  const guards=[];
  for(const s of [-1,1]){
    const mask=(pts,mat)=>plate(helmet,pts.map(([x,y,z])=>[x*s,y,z]),mat);
    mask([[0,-.34,.53],[.32,-.19,.31],[.46,.25,.19],[0,.29,.45]],shade);
    mask([[0,.02,.56],[.42,.18,.35],[.59,.52,-.12],[.19,.4,.22],[0,.65,.22]],lacquer);
    mask([[0,.04,.59],[.28,.19,.46],[.53,.32,.23],[.33,.12,.43]],gold);
    mask([[.05,-.035,.6],[.32,.078,.46],[.21,-.029,.55]],core);
    mask([[.035,-.36,.56],[.33,-.23,.4],[.43,.07,.32],[.12,-.12,.57]],lacquer);
    mask([[0,.23,.59],[.12,.49,.42],[0,.85,.29]],gold);
    for(let j=0;j<3;j++){
      const y=.22-j*.18;
      mask([[.32,y,.33],[.43,y+.16,-.39],[.64,y-.26,-.5],[.42,y-.21,.29]],j===1?shade:lacquer);
    }
    const guard=new THREE.Group();shoulders.add(guard);guards.push(guard);guard.position.set(s*1.04,2.89,0);
    for(let j=0;j<4;j++){
      const y=.26-j*.16,x=.27+j*.062;
      plate(guard,[[-s*.32,y,.23],[s*x,y+.13,.18],[s*(x+.14),y-.13,.35],[-s*.23,y-.22,.34]],j%2?lacquer:shade);
      plate(guard,[[-s*.23,y-.22,.35],[s*(x+.14),y-.13,.36],[s*x,y-.18,.38]],gold);
    }
    for(let j=0;j<3;j++){
      const y=2.93-j*.21;
      plate(shoulders,[[0,y-.16,.72],[s*.89,y,.38],[s*.8,y-.23,.54],[0,y-.39,.76]],j===1?shade:lacquer);
    }
  }
  const light=new THREE.PointLight(0xff590f,0,5);light.position.set(0,2,1);root.add(light);
  const shot=new THREE.PerspectiveCamera(),focus=new THREE.Vector3(),view=new THREE.Vector3(),center=new THREE.Vector3();
  const pupil=material(0x26000a,1);pupil.blending=THREE.NormalBlending;
  for(const eye of eyes.children){
    eye.renderOrder=9;eye.material.depthTest=false;pupil.depthTest=false;
    const iris=mesh(new THREE.CircleGeometry(1,24),pupil,eye);iris.renderOrder=10;iris.position.z=1;iris.scale.setScalar(.31);
    for(let i=0;i<3;i++){
      const a=i*2.094;
      const blade=mesh(new THREE.CircleGeometry(1,12),pupil,eye);
      blade.renderOrder=10;blade.position.set(.48*Math.cos(a),.48*Math.sin(a),1);blade.scale.set(.49,.16,1);blade.rotation.z=a+.65;
    }
  }
  // Two instanced draws for all fire on both the front and back rows.
  const flameGeo=new THREE.ConeBufferGeometry(1,2,7,5);
  const attr=flameGeo.attributes.position;
  for(let j=0;j<attr.count;j++){
    const h=attr.getY(j);attr.setX(j,attr.getX(j)+.39*Math.sin(h*4.4)+h*.34);
  }
  const flames=[edge,dark].map(mat=>{
    const batch=new THREE.InstancedMesh(flameGeo,mat,18*victims.length);
    scene.add(batch);batch.frustumCulled=false;return batch;
  });
  resources.add(flameGeo);
  const tongue=new THREE.Object3D(),origin=new THREE.Vector3();
  let disposed=false,phase='charge',elapsedMs=0;
  const smooth=(x,a,b)=>THREE.MathUtils.smoothstep(x,a,b),aim=new THREE.Vector3(),end=new THREE.Vector3(),elbow=new THREE.Vector3();
  return {
    update(ms,ground){
      if(disposed)return false;
      elapsedMs=ms;const p=ms<=1817?ms/2300:.79+.21*(ms-1817)/1983;if(p>=1){this.dispose();return false}
      phase=p<.16?'charge':p<.48?'forming':p<.62?'windup':p<.76?'strike':'dissolve';
      root.position.set(slot.actor.position.x,ground,slot.actor.position.z);root.quaternion.copy(slot.actor.quaternion);root.updateMatrixWorld(true);
      const head=slot.fighter?.getObjectByName('Head');
      if(head){head.getWorldPosition(eyes.position);root.worldToLocal(eyes.position);eyes.position.y+=.071;eyes.position.z+=.109;}
      const fade=smooth(p,0,.12)*(1-smooth(p,.85,1)),pulse=1+.035*Math.sin(ms*.016);
      for(const m of materials)m.opacity=m.userData.alpha*fade*(m===bone?pulse:1);
      eyes.scale.setScalar(1-smooth(ms,550,830));
      for(const item of parts){const amount=smooth(p,item.start,item.start+.12);item.object.visible=amount>0;item.object.scale.setScalar(Math.max(.001,amount))}
      aura.scale.set(.34*pulse,.83,.28*pulse);red.opacity*=1-smooth(p,.45,.7)*.65;
      const wind=smooth(p,.46,.59)*(1-smooth(p,.62,.7)),strike=smooth(p,.60,.73)*(1-smooth(p,.78,.96));
      aim.set(target?target.actor.position.x:slot.actor.position.x+2,ground+1.05,target?target.actor.position.z:slot.actor.position.z);root.worldToLocal(aim);
      // Bound the arm's reach; the pressure wave covers long-range targets.
      const reach=aim.clone().sub(arms[1].shoulder);if(reach.length()>2.6)aim.copy(arms[1].shoulder).add(reach.setLength(2.6));
      for(const a of arms){
        end.copy(a.hand);elbow.copy(a.elbow);
        if(a.sign===1){end.z-=wind*.9;end.y+=wind*.65;end.lerp(aim,strike);elbow.lerp(a.shoulder.clone().lerp(end,.53).add(new THREE.Vector3(.32,.12,0)),strike);}
        else {end.y+=smooth(p,.38,.52)*.55;end.z+=.2;}
        setLimb(a.upper,a.shoulder,elbow,.12);setLimb(a.fore,elbow,end,.15);a.fist.position.copy(end);a.fist.rotation.x=-wind*.7+strike*1.3;
      }
      for(let i=0;i<count;i++){const t=i*2.39996+ms*.0022,r=.55+(i%7)/12;positions[i*3]=Math.cos(t)*r;positions[i*3+1]=((i/count*3.5+ms*.0012)%3.5);positions[i*3+2]=Math.sin(t)*r*.8}
      particleGeo.attributes.position.needsUpdate=true;particleMat.opacity=fade*.75;
      for(let i=0;i<16;i++){const t=i*.9+Math.floor(ms/90)*.8;boltPositions[i*3]=Math.cos(t)*(.8+(i%2)*.16);boltPositions[i*3+1]=.7+(i/16)*2.3;boltPositions[i*3+2]=Math.sin(t)*.65}
      boltGeo.attributes.position.needsUpdate=true;boltMat.opacity=fade*(.3+.25*Math.sin(ms*.09));
      const travel=smooth(ms,1400,1817),flare=smooth(ms,1817,2420),dim=1-smooth(ms,2690,3560);
      const heat=smooth(ms,1370,1640)*dim;
      origin.copy(arms[1].fist.position);root.localToWorld(origin);
      center.set(0,0,0);
      victims.forEach(({actor},n)=>{
        center.add(actor.position);
        end.copy(actor.position).setY(ground+.18);
        elbow.copy(origin).lerp(end,travel);elbow.y+=Math.sin(Math.PI*travel)*.65;
        for(let j=0;j<18;j++){
          const a=j*2.4+ms*.003,r=(.17+(j%5)*.114)*(.08+.92*travel);
          const h=heat*(.18+.055*(j%6))*(.16+travel*.93+.83*Math.sin(Math.PI*flare))*(1+.2*Math.sin(ms*.016+j));
          tongue.position.copy(elbow);tongue.position.x+=r*Math.cos(a);tongue.position.z+=r*Math.sin(a);
          tongue.position.y+=h*.69; tongue.rotation.set(.22*Math.sin(a),a,.27*Math.cos(a));
          tongue.scale.set(.128*heat*(.24+.76*travel),h,.12*heat*(.24+.76*travel));
          for(let i=1;i>=0;i--){
            if(!i)tongue.scale.multiplyScalar(1.12);
            tongue.updateMatrix();flames[i].setMatrixAt(n*18+j,tongue.matrix);
          }
        }
      });
      for(const batch of flames)batch.instanceMatrix.needsUpdate=true;
      center.divideScalar(victims.length||1);center.y=ground+.08;
      wave.position.copy(center);wave.scale.setScalar(.01+flare*3.6);wave.visible=flare>0;
      ring.scale.setScalar(1);wave.scale.y*=dim;
      ring.material.opacity=.82*Math.sin(Math.PI*flare);
      light.intensity=fade*(1.2+wind*1.8+strike*2);
      helmet.rotation.x=-wind*.18+strike*.17;helmet.rotation.y=.17*wind-.22*strike;
      guards[0].rotation.z=.21*wind;guards[1].rotation.z=.43*wind-.34*strike;
      return true;
    },
    camera(base){
      const t=elapsedMs,e=(a,b)=>smooth(t,a,b),side=slot.side==='allyTeam'?1:-1;
      const reveal=e(460,1120),pan=e(1380,2110),w=e(0,255)*(1-e(2780,3800));
      focus.set(root.position.x,root.position.y+1.37+.98*reveal,root.position.z).lerp(center,pan);focus.y+=pan*1.14;
      const d=(1.95+7.83*reveal+2.7*pan)*Math.max(1,1/base.aspect);
      const a=side*(1.45-.27*reveal-1.1*pan);
      view.set(Math.sin(a),.06-.11*reveal+.39*pan,Math.cos(a)).multiplyScalar(d).add(focus);
      shot.copy(base,false);shot.position.lerp(view,w);shot.lookAt(focus);shot.quaternion.slerp(base.quaternion,1-w);
      shot.position.y+=.094*Math.sin(t*.072)*e(1817,1860)*(1-e(1860,2190));return shot;
    },
    inspect(){return {kind:"itachi-susanoo-amaterasu",ultimate:"itachi",technique:2,phase,elapsedMs,disposed,objects:root.children.length,height:4.26}},
    dispose(){if(disposed)return;disposed=true;scene.remove(root,wave);for(const batch of flames){scene.remove(batch);batch.dispose?.()}for(const r of resources)r.dispose();resources.clear()}
  };
}


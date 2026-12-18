/* Madara uses the shared articulated chakra warrior. */
function createMadaraSusanoo(THREE,scene,slot,target){return MadaraSusanoo.cast(scene,slot,target);}

function initArena3d(){
  if(arena3d)return;
  if(!window.THREE){arenaUnavailable=true;bindBattleImages();return}
  const host=el('battle3d');
  let renderer;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}
  catch(error){arenaUnavailable=true;bindBattleImages();return}
  let detail=2;
  function configure(level){
    detail=level;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,[.75,1,1.5,2][level]));
    lightScene();
  }
  // The approved waterfall GIF is the battle backdrop; keep WebGL translucent.
  if(renderer.setClearColor)renderer.setClearColor(0x000000,0);
  renderer.outputEncoding=THREE.sRGBEncoding;
  host.appendChild(renderer.domElement);host.parentElement.classList.add('three-active','side-battle');
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(32,1,.1,100);
  // Environmental decoration is deliberately independent of camera/formation logic.
  const environment=createKonohaOverlook(scene);
  // Reuse the existing two lights. No shadow-map pass or extra lights on mobile.
  const sun=scene.children.find(o=>o.isDirectionalLight);
  const sky=scene.children.find(o=>o.isHemisphereLight);
  let konohaLook=false,court=false;
  // Only the arena copies receive stepped directional light. Keep all texture,
  // morph and skinning code supplied by each character material.
  function shadeFighter(meshes){
    const copies=new Map(),bindings=[];
    function shade(src){
      if(!src||!src.isMeshStandardMaterial||src.transparent&&src.opacity<.9)return src;
      if(copies.has(src))return copies.get(src);
      const m=src.clone(),compile=src.onBeforeCompile;
      m.customProgramCacheKey=()=>src.customProgramCacheKey()+'-daylight-1';
      m.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        const marker='#include <output_fragment>';
        const band=`
          float keyLight=dot(normal,normalize(mat3(viewMatrix)*vec3(-.57,.84,.42)));
          float value=.79+.16*smoothstep(-.13,-.045,keyLight)+.14*smoothstep(.42,.50,keyLight);
          outgoingLight*=value;
        `;
        if(shader.fragmentShader.includes(marker))shader.fragmentShader=shader.fragmentShader.replace(marker,band+marker);
        else shader.fragmentShader=shader.fragmentShader.replace('gl_FragColor = vec4( outgoingLight',band+'gl_FragColor = vec4( outgoingLight');
      };
      copies.set(src,m);return m;
    }
    for(const mesh of meshes){
      const original=mesh.material,lit=Array.isArray(original)?original.map(shade):shade(original);
      if(lit!==original)bindings.push({mesh,original,lit});
    }
    let enabled=false;
    return {set(active){
      if(active===enabled)return;
      enabled=active;for(const b of bindings)b.mesh.material=active?b.lit:b.original;
    },dispose(){this.set(false);for(const m of copies.values())m.dispose()}};
  }
  function lightScene(){
    if(sun){
      sun.color.setHex(court?0xfff2d9:konohaLook?0xffefd8:0xffe1ab);
      sun.position.set(...(court?[-7,10,5]:konohaLook?[-7,12,4]:[-8,14,8]));
      sun.intensity=court?.96:konohaLook?(detail===0?.66:.88):(detail===0?.52:.76);
    }
    if(sky){
      sky.color.setHex(konohaLook?0xe2f1ff:0xfff0d7);
      sky.groundColor.setHex(konohaLook?0x727f64:0x657e7b);
      sky.intensity=court?.76:konohaLook?.86:1.01;
    }
  }
  configure(window.arenaQuality?.()??2);
  // Retain lighting and diagnostics, but hide the old 3D landscape geometry.
  // This must happen before fighters, shadows and jutsu effects are mounted.
  scene.children.forEach(node=>{if(!node.isLight)node.visible=false});
  scene.background=null;scene.fog=null;
  let mapEnvironment=null;
  try{mapEnvironment=window.ArenaMapsV41?.create(THREE,scene)||null}catch(error){console.warn('Hybrid arena fallback',error)}
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;
  const ctx=shadowCanvas.getContext('2d');
  function paintContactShadow(konoha){
    const gradient=ctx.createRadialGradient(32,32,2,32,32,32);
    gradient.addColorStop(0,konoha?'rgba(17,22,17,.84)':'rgba(22,30,27,.48)');
    if(konoha){gradient.addColorStop(.27,'rgba(17,22,17,.56)');gradient.addColorStop(.61,'rgba(28,32,25,.22)');}
    gradient.addColorStop(1,'rgba(22,30,27,0)');
    ctx.clearRect(0,0,64,64);ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    if(court){
      // The key is above camera left. Lay the long penumbra behind the heels.
      ctx.save();ctx.translate(39,25);ctx.rotate(-.53);ctx.scale(1,.46);
      const pen=ctx.createRadialGradient(0,0,0,0,0,24);
      pen.addColorStop(0,'rgba(26,30,36,.55)');pen.addColorStop(1,'rgba(26,30,36,0)');
      ctx.fillStyle=pen;ctx.fillRect(-24,-24,48,48);ctx.restore();
      const core=ctx.createRadialGradient(32,32,1,32,32,13);
      core.addColorStop(0,'rgba(25,20,14,.87)');core.addColorStop(1,'rgba(25,20,14,0)');
      ctx.fillStyle=core;ctx.fillRect(18,18,28,28);
    }
  }
  paintContactShadow(false);
  const shadowMap=new THREE.CanvasTexture(shadowCanvas),shadowGeometry=new THREE.PlaneGeometry(1.5,1.1);
  const shadowMaterial=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false});
  let slots=[],width=0,height=0,last=0,clock=0,bindSerial=0,effectClock=0;
  // Waterfall GIF is a 2D backdrop. Its turf begins below the original
  // 3D ground plane: shift VISUAL grounding only (no formation/camera change).
  // Portrait needs more downward adjustment; landscape has less vertical space.
  let visualGroundY=0,wideBattle=false,lastCameraMode=false,activeRenderCamera=null;
  const bounds=new THREE.Box3(),projected=new THREE.Vector3();
  function formationPosition(side,units,index){
    const rowFor=(u,i)=>side==='allyTeam'?(s.formation[u.id]||'front'):(u.row||(i<2?'front':i<4?'middle':'back'));
    const row=rowFor(units[index],index),members=units.map((u,i)=>rowFor(u,i)===row?i:-1).filter(i=>i>=0);
    const lane=members.indexOf(index),z=members.length===1?0:(lane/(members.length-1)-.5)*3.2;
    const direction=side==='allyTeam'?1:-1;
    return new THREE.Vector3(-direction*({front:1.35,middle:2.9,back:4.45}[row]+(z>0?.24:0)),0,z);
  }
  // Derive display coordinates from the original lanes without writing to team state.
  function stageSlot(slot){
    slot.home.copy(slot.lane);
    if(court){
      const side=Math.sign(slot.home.x),row=Math.abs(slot.home.x);
      slot.home.x=side*((row<2?2.07:row<4?3.42:4.80)+(slot.home.z>0?.14:0));
      slot.home.z*=1.06;
    }
    slot.shading.set(court);
  }
  function setCourt(enable){
    court=enable;
    for(const slot of slots)stageSlot(slot);
    lightScene();paintContactShadow(konohaLook);shadowMap.needsUpdate=true;
    host.parentElement.classList.toggle('court-day',court);
    if(width&&height)fit();
  }
  function fit(){
    camera.aspect=width/height;
    // Match the reference court: back row recedes, front row sits lower in frame.
    // Keep the same formation and the full fit volume for large models and HP bars.
    camera.fov=konohaLook?34:32;
    const center=new THREE.Vector3(0,court?.28:konohaLook?.37:wideBattle?.05:.85,0);
    const view=new THREE.Vector3(0,court?.63:konohaLook?.59:wideBattle?.50:.62,1).normalize();
    camera.position.copy(center).addScaledVector(view,25);camera.lookAt(center);camera.updateMatrixWorld(true);
    const inverse=camera.quaternion.clone().invert(),tan=Math.tan(camera.fov*Math.PI/360);
    let distance=1;
    // Include body width, overhead HP, rear/front lanes and effect clearance.
    for(const x of [-5.5,5.5])for(const y of (wideBattle?[-1.1,1.55]:[0,2.65]))for(const z of [-2.35,2.35]){
      const p=new THREE.Vector3(x,y,z).sub(center).applyQuaternion(inverse);
      distance=Math.max(distance,p.z+Math.abs(p.x)/(tan*camera.aspect)*(court?1.08:konohaLook?1.04:wideBattle?1.05:1.06),p.z+Math.abs(p.y)/tan*(court?1.12:konohaLook?1.15:wideBattle?1.19:1.12));
    }
    camera.position.copy(center).addScaledVector(view,distance);camera.lookAt(center);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  }
  function screenPoint(position,viewCamera=camera){projected.copy(position).project(viewCamera);return {x:(projected.x+1)*width/2,y:(1-projected.y)*height/2}}
  const painOffset=new THREE.Vector3(),meshBounds=new THREE.Box3(),recoil=new THREE.Vector3();
  function bodyBounds(slot){
    slot.actor.updateMatrixWorld(true);bounds.makeEmpty();
    for(const mesh of slot.bodyMeshes){if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();bounds.union(meshBounds.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld));}
    return bounds;
  }
  function slotPoint(slot,y){return screenPoint(new THREE.Vector3(slot.actor.position.x,y+visualGroundY,slot.actor.position.z))}
  arena3d={
    configure,
    trigger(side,index,technique,targetSide,targetIndex,onImpact){
      const active=slots.find(x=>x.side===side&&x.index===index);
      if(!active)return false;
      const target=slots.find(x=>x.side===targetSide&&x.index===targetIndex);
      if(!target)return false; // Keep original 2D fallback during GLB loading.
      if((active.id==='pain'||active.id==='konan'||active.id==='itachi'||active.id==='naruto'||active.id==='sasuke'||active.id==='kakashi'||active.id==='madara')&&active.effect)return true;
      // Paper Ocean computes its camera and sea bounds at creation, before the next draw.
      if(court&&active.id==='konan'&&technique===2)setCourt(false);
      active.effect?.dispose();active.effect=null;
      active.attackAt=effectClock;active.effectAt=effectClock;
      active.technique=technique;active.target=target;active.onImpact=onImpact;active.impactMs=technique===2?1817:868;
      if(active.id==='sakura'&&technique===1)
        active.recipients=slots.filter(x=>x.side===side&&!x.unit.classList.contains('down')&&!x.combatant?.kamuiUntilRound);
      active.targets=(active.id==='pain'&&technique>0||active.id==='konan'&&technique===2||active.id==='madara'||active.id==='kakashi'&&technique===0||active.id==='itachi'&&technique===2||active.id==='sasuke'&&technique!==1)?slots.filter(x=>x.side===targetSide&&!x.unit.classList.contains('down')&&!x.combatant?.kamuiUntilRound):[target];
      if(active.id==='madara'&&technique===0)active.targets=slots.filter(x=>x.side===targetSide&&!x.unit.classList.contains('down')&&!x.combatant?.kamuiUntilRound);
      const susanoo=active.id==='madara'&&technique===2;
      const duration=active.id==='pain'?PainCombat.durations[technique]:active.id==='konan'?KonanCombat.durations[technique]:active.id==='madara'?MadaraCombat.durations[technique]:active.id==='kakashi'?KakashiCombat.durations[technique]:active.id==='naruto'?NarutoCombat.durations[technique]:active.id==='sasuke'?SasukeCombat.durations[technique]:active.id==='itachi'&&technique===2?3800:susanoo?2300:1400;
      if(technique===2&&active.id!=='sasuke'&&active.id!=='pain'&&active.id!=='konan'&&active.id!=='hinata')window.BattleCinematics?.start({
        id:active.id,side,label:globalThis.ArenaTechniques?.get(active.id,2)?.label||(skills[active.id]||[])[2],now:effectClock,duration
      });
      const visual=(jutsuVisuals[active.id]||jutsuVisuals.naruto)[technique];
      active.effect=(active.id==='pain'?PainCombat.create(scene,active,target,technique):active.id==='konan'?KonanCombat.create(scene,active,target,technique):active.id==='madara'&&technique<2?MadaraCombat.create(scene,active,target,technique):active.id==='kakashi'?KakashiCombat.create(scene,active,target,technique):active.id==='naruto'?NarutoCombat.create(scene,active,target,technique):active.id==='sasuke'?SasukeCombat.create(scene,active,target,technique):null)|| (susanoo?createMadaraSusanoo(THREE,scene,active,target):
        (window.createArenaTechniqueFX?.(THREE,scene,active,target,technique,visual[0],visual[1])||null));
      if(target.side!==side){
        // Schedule the visual response before the slot loop so both teams
        // recoil on the same frame, independent of asynchronous GLB load order.
        const combatModule={naruto:NarutoCombat,pain: PainCombat,konan: KonanCombat,madara: MadaraCombat,
          sasuke: SasukeCombat,kakashi: KakashiCombat}[active.id];
        const hit=combatModule?.impactTimes?.[technique]??(active.id==='naruto'?
          [1680,1426,2664][technique]:active.id==='itachi'?active.impactMs:760);
        if(active.layers&&active.id!=='hinata'&&active.id!=='obito'&&active.effect&&!(technique===2&&['pain','konan','kakashi','itachi','naruto'].includes(active.id))){
          const effect=active.effect,flow=ArenaMotion.flow(scene,active,duration,hit,combatModule?.comboTimes);
          const update=effect.update.bind(effect),dispose=effect.dispose.bind(effect);
          let cleaned=false;
          const release=()=>{if(!cleaned){cleaned=true;flow.dispose()}};
          effect.update=(ms,y)=>{const alive=update(ms,y);if(alive)flow.update(ms,y);else release();return alive};
          effect.dispose=()=>{release();dispose()};
        }
        for(const victim of active.targets){
          victim.hitAt=active.id==='kakashi'&&technique===2?Infinity:effectClock+hit;
          victim.combo=active.id==='hinata'&&technique===1?
            {start:effectClock,times:window.HinataTechniques?.comboTimes||[450,578,691,794,932]}:null;
          if(victim===target&&technique===0&&combatModule?.comboTimes){
            victim.combo={start:effectClock,times:combatModule.comboTimes};
          }
          victim.hitFrom=active.home.clone();
          victim.downGraceUntil=Math.max(victim.downGraceUntil||0,effectClock+hit+300);
        }
      }
      return true;
    },
    isItachiBusy(){return slots.some(a=>(a.id==='pain'||a.id==='konan'||a.id==='itachi'||a.id==='naruto'||a.id==='sasuke'||a.id==='kakashi'||a.id==='madara')&&a.effect)},
    returnKamui(side,index){const slot=slots.find(x=>x.side===side&&x.index===index);if(!slot)return;slot.kamuiWarp=1;slot.returnAt=effectClock;slot.returnEffect?.dispose();slot.returnEffect=KakashiCombat.portal(scene,slot,true);},
    effects(){return slots.filter(a=>a.effect).map(a=>a.effect.inspect())},
    point(side,index){const slot=slots.find(x=>x.side===side&&x.index===index);return slot?slotPoint(slot,1):null},
    contactPoint(side,index){const slot=slots.find(x=>x.side===side&&x.index===index);return slot?screenPoint(new THREE.Vector3(slot.actor.position.x,slot.actor.position.y+.65,slot.actor.position.z),activeRenderCamera||camera):null},
    bind(){
      const currentBind=++bindSerial;
      for(const slot of slots){slot.shading.dispose();slot.seal?.dispose();slot.returnEffect?.dispose();slot.effect?.dispose();slot.motion?.dispose?.();slot.pose?.dispose?.();scene.remove(slot.actor,slot.shadow)}
      window.BattleCinematics?.clear();
      slots=[];
      for(const [side,units] of [['allyTeam',allies],['foeTeam',foes]])units.forEach((u,i)=>{
        const unit=el(side+i);if(!unit||!upgradedFighters.has(u.id))return;
        const home=formationPosition(side,units,i),combat=CombatProfile.has(u.id);
        fetchHeroModel(combat?CombatProfile.modelKey(u.id,remoteHeroModels):u.id,model=>{
          if(currentBind!==bindSerial||!unit.isConnected)return;
          if(!model){showBattleImage(unit,u.id,side);return}
          const fighter=normalizedFighter(model);if(!fighter){showBattleImage(unit,u.id,side);return}
          const bodyMeshes=[];model.traverse(o=>{if(o.isMesh)bodyMeshes.push(o)});
          const actor=new THREE.Group();actor.add(fighter);actor.scale.setScalar(1.65);actor.position.copy(home);actor.rotation.y=side==='allyTeam'?Math.PI/2:-Math.PI/2;scene.add(actor);
          const shadow=new THREE.Mesh(shadowGeometry,shadowMaterial);shadow.rotation.x=-Math.PI/2;shadow.position.copy(home);shadow.position.y=.012;scene.add(shadow);
          const motion=u.id==='pain'||u.id==='konan'?null:combat?CombatProfile.mount(u.id,fighter,{renderer,scene,camera,battle:true}):(u.id==='naruto'?NarutoCombat.mount(fighter):u.id==='sasuke'?makeSasukeProfileMotion(fighter,true):makeHeroMotion(u.id,fighter));
          const pose=u.id==='pain'?PainCombat.pose(fighter):window.BattlePose?.mount(fighter,u.id)||null;
          const posedMeshes=bodyMeshes.map(mesh=>mesh.parent?mesh:model.getObjectByName(mesh.name)).filter(Boolean);
          slots.push({lane:home.clone(),shading:shadeFighter(posedMeshes),layers:window.ArenaMotion?.mount(fighter,u.id,i),id:u.id,combatant:u,unit,model,bodyMeshes:posedMeshes,actor,fighter,shadow,home,side,index:i,motion,pose,attackAt:null,technique:0,target:null,phase:'idle',downGraceUntil:0});unit.classList.add('has-model');
          stageSlot(slots[slots.length-1]);
        });
      });
    },
    // Read-only diagnostics for responsive framing and animation verification.
    inspect(){return {size:[width,height],effects:slots.filter(a=>a.effect).map(a=>a.effect.inspect()),memory:{...renderer.info?.memory},look:konohaLook?'konoha-day':'legacy',visualGroundY,mapEnvironment:mapEnvironment?.inspect()||null,environment:environment.inspect(),slots:slots.map(a=>({id:(a.side==='allyTeam'?allies:foes)[a.index].id,side:a.side,position:a.actor.position.toArray(),home:a.home.toArray(),yaw:a.actor.rotation.y,visible:a.actor.visible,phase:a.phase,rig:a.pose?.inspect?.()||null,box:(()=>{bodyBounds(a);const corners=[];for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])corners.push(screenPoint(new THREE.Vector3(x,y,z)));return {min:bounds.min.toArray(),max:bounds.max.toArray(),corners}})(),foot:screenPoint(new THREE.Vector3(a.actor.position.x,visualGroundY,a.actor.position.z))}))}}
  };
  function draw(time){
    requestAnimationFrame(draw);
    if(document.hidden||time-last<[45,33,24,16][detail])return;
    if(document.body?.classList?.contains('village-home')||document.querySelector?.('#campaignScreen.open,#collectionScreen.open,#summonScreen.open')){last=time;return}
    const wallDt=last?Math.min(1,(time-last)/1000):.04;
    const dt=Math.min(.08,wallDt);last=time;
    const suspended=paused||!!document.querySelector('#profileModal.open,#teamModal.open,#bagModal.open');
    const tempo=window.BattleTempo?.speed||1;
    if(!suspended){clock+=wallDt*tempo*1000;effectClock+=wallDt*tempo*1000;}
    environment.update(suspended?0:dt*tempo,clock/1000);
    window.BattleCinematics?.update(effectClock);
    const rect=host.getBoundingClientRect();if(!rect.width||!rect.height)return;
    wideBattle=!!document.body?.classList?.contains('battle-v4')&&rect.width>rect.height;
    const map=Number(host.dataset?.arenaMap||0);
    const nextLook=wideBattle&&map===0;
    const lookChanged=nextLook!==konohaLook;
    const nextCourt=nextLook&&!slots.some(a=>a.id==='konan'&&a.technique===2&&a.effect);
    if(lookChanged||nextCourt!==court){konohaLook=nextLook;setCourt(nextCourt)}
    const resized=width!==rect.width||height!==rect.height;
    if(resized||lastCameraMode!==wideBattle||lookChanged){
      width=rect.width;height=rect.height;lastCameraMode=wideBattle;
      if(resized)renderer.setSize(width,height);
      fit();
    }
    // Camera changes do not affect world grounding, lanes, collision, or timing.
    visualGroundY=height>=width?-2.65:-1.1;
    if(mapEnvironment){try{mapEnvironment.update(map,detail,visualGroundY,wideBattle,court)}catch(error){mapEnvironment.dispose();mapEnvironment=null;console.warn('Hybrid arena fallback',error)}}
    const warp=slots.find(x=>x.effect?.pull);
    warp?.effect.restore();
    const palmsInPlay=slots.filter(a=>a.id==='hinata'&&a.effect&&effectClock-a.effectAt<1400);
    const obitoMoves=slots.filter(a=>a.id==='obito'&&a.effect?.motion&&a.combatant.curHp>0&&!a.combatant.kamuiUntilRound);
    const fields=slots.filter(a=>(a.id==='pain'||a.id==='konan'&&a.technique===2)&&a.effect&&a.combatant.curHp>0&&!a.combatant.kamuiUntilRound);
    for(const slot of slots){
      const {unit,actor,shadow,side,home,motion}=slot;
      if(slot.returnEffect&&!slot.returnEffect.update(effectClock-slot.returnAt,visualGroundY))slot.returnEffect=null;
      actor.scale.setScalar(1.65*(slot.kamuiWarp===undefined?1:slot.kamuiWarp));
      actor.visible=!slot.combatant?.kamuiUntilRound&&(!unit.classList.contains('down')||effectClock<(slot.downGraceUntil||0));
      shadow.visible=(court||detail>0)&&actor.visible;
      shadow.scale.set(court?1.18:konohaLook?1.12:1,court?1.05:konohaLook?.90:1,1);
      shadow.rotation.z=konohaLook?-.20:0;shadow.renderOrder=konohaLook?1:0;
      const locked=slot.combatant?.sealTurns>0&&slot.combatant.curHp>0;
      if(locked&&!slot.seal)slot.seal=createTotsukaSeal(THREE,scene);
      if(slot.seal&&!slot.seal.update(actor,visualGroundY,effectClock,locked))slot.seal=null;
      if((slot.id==='pain'||slot.id==='konan'||slot.id==='itachi'||slot.id==='naruto'||slot.id==='sasuke'||slot.id==='kakashi'||slot.id==='madara')&&unit.classList.contains('down')){slot.effect?.dispose();slot.effect=null;slot.onImpact=null;slot.attackAt=null;}
      if(!actor.visible){const label=screenPoint(new THREE.Vector3(home.x,visualGroundY+1.98,home.z));unit.style.setProperty('left',label.x+'px','important');unit.style.setProperty('top',label.y+'px','important');slot.effect?.dispose();slot.effect=null;slot.onImpact=null;continue}
      const susanoo=slot.id==='madara'&&slot.technique===2;
      const duration=slot.id==='pain'?PainCombat.durations[slot.technique]:slot.id==='konan'?KonanCombat.durations[slot.technique]:slot.id==='madara'?MadaraCombat.durations[slot.technique]:slot.id==='kakashi'?KakashiCombat.durations[slot.technique]:slot.id==='naruto'?NarutoCombat.durations[slot.technique]:slot.id==='sasuke'?SasukeCombat.durations[slot.technique]:slot.id==='itachi'&&slot.technique===2?3800:susanoo?2300:1400;
      const elapsed=slot.attackAt===null?-1:effectClock-slot.effectAt;
      const p=elapsed>=0&&elapsed<duration?elapsed/duration:-1;
      const direction=side==='allyTeam'?1:-1,target=slot.target;
      const enemyTarget=target&&target.side!==side;
      const kind=(jutsuVisuals[slot.id]||jutsuVisuals.naruto)[slot.technique][0];
      const palms=slot.id==='hinata'&&slot.technique===1;
      const melee=palms||enemyTarget&&slot.id!=='konan'&&slot.id!=='itachi'&&(slot.id==='sasuke'?slot.technique===1:slot.technique===0||kind==='melee'||slot.id==='naruto'&&slot.technique===1);
      // Distinct readable phases: anticipate, approach, plant, strike, retreat.
      const ease=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b);
      const advance=p<0?0:slot.id==='hinata'&&slot.technique===0?
        ease(p,.23,.49)*(1-ease(p,.67,.94)):palms?ease(p,.19,.31)*(1-ease(p,.72,.98)):slot.id==='sasuke'&&slot.technique===1?ease(p,.24,.51)*(1-ease(p,.73,.98)):slot.id==='naruto'&&slot.technique<2?ease(p,slot.technique===1?.28:.22,slot.technique===1?.55:.43)*(1-ease(p,.77,.98)):ease(p,.10,.31)*(1-ease(p,.60,.93));
      const impact=p<0?0:ease(p,.42,.52)*(1-ease(p,.59,.73));
      slot.phase=p<0?'idle':p<.10?'anticipate':p<.31?'approach':p<.43?'windup':p<.62?'strike':p<.93?'retreat':'recover';
      actor.position.copy(home);
      let yaw=direction*Math.PI/2;
      if(slot.id==='hinata'&&p>=0&&slot.technique===2&&target&&target!==slot)
        yaw=Math.atan2(target.home.x-home.x,target.home.z-home.z);
      if(enemyTarget&&p>=0){
        const dx=target.home.x-home.x,dz=target.home.z-home.z,distance=Math.max(.01,Math.hypot(dx,dz));
        yaw=Math.atan2(dx,dz);
        const travel=slot.id==='obito'?(slot.technique===0?.31:.16):slot.id==='pain'||slot.id==='konan'||slot.id==='madara'||slot.id==='kakashi'||susanoo||slot.id==='naruto'&&slot.technique===2||slot.id==='sasuke'&&slot.technique!==1?0:melee?Math.max(0,distance-(slot.id==='hinata'?(palms?.65:.66):(slot.id==='naruto'||slot.id==='sasuke'||slot.id==='kakashi')?0.70:1.2)):.16;
        actor.position.x+=dx/distance*travel*advance;
        actor.position.z+=dz/distance*travel*advance;
      }
      // Sample the last contact even when a frame skipped multiple combo hits.
      const contact=slot.combo;
      if(contact){
        const elapsed=effectClock-contact.start;
        for(const ms of contact.times)if(elapsed>=ms)slot.hitAt=contact.start+ms;
        if(elapsed>=contact.times[contact.times.length-1])slot.combo=null;
      }
      const sourcePalm=palmsInPlay.find(a=>a.target===slot&&a.technique!==2);
      const flurry=sourcePalm?.technique===1;
      const lastPalm=flurry&&effectClock-sourcePalm.effectAt>=window.HinataTechniques.comboTimes[window.HinataTechniques.comboTimes.length-1];
      const hitAge=slot.hitAt===undefined?-1:effectClock-slot.hitAt;
      if(hitAge>=0&&hitAge<420&&slot.hitFrom){
        recoil.subVectors(home,slot.hitFrom);recoil.y=0;
        if(recoil.lengthSq()>.0001){
          const reach=flurry?(lastPalm?.48:.115):sourcePalm?.39:.26;
          const span=flurry&&!lastPalm?74:420;
          recoil.normalize();actor.position.addScaledVector(recoil,reach*Math.sin(Math.PI*Math.min(1,hitAge/span)));
        }
      }
      const delta=Math.atan2(Math.sin(yaw-actor.rotation.y),Math.cos(yaw-actor.rotation.y));
      if(!suspended)actor.rotation.y+=delta*(1-Math.exp(-dt*tempo*13));
      // Slight full-body response also works for the unrigged user GLBs.
      actor.rotation.z=(p>=0?-.045*direction*impact:0)
        +(hitAge>=0&&hitAge<420?-.035*direction*Math.sin(Math.PI*hitAge/420):0);
      if(sourcePalm&&hitAge>=0){
        const duration=flurry&&!lastPalm?76:348;
        actor.rotation.z+=direction*(flurry&&!lastPalm?.12:.29)*Math.sin(Math.PI*Math.min(1,hitAge/duration));
      }
      if(slot.id==='hinata'&&p>=0){
        const left=window.HinataTechniques?.beat(elapsed,0)??0,right=window.HinataTechniques?.beat(elapsed,1)??0;
        const planted=ease(p,.10,.33)*(1-ease(p,.74,.96));
        actor.rotation.z+=direction*(slot.technique===1?.055*(left-right):slot.technique===2?.055*planted:-.06*impact);
      }
      slot.layers?.reset();
      if(locked)slot.lockClock??=clock;else slot.lockClock=null;
      if(motion)motion(suspended||locked?0:dt*tempo,slot.lockClock??clock,p>=0,p,slot.technique);
      slot.pose?.update(p,slot.technique,slot.lockClock??clock);
      if(susanoo&&p>=0){
        slot.fighter.rotation.z=0;
        slot.fighter.rotation.x=-.07*Math.sin(Math.PI*p)+.08*ease(p,.60,.72)*(1-ease(p,.76,1));
      }else if(slot.id==='madara')slot.fighter.rotation.x=0;
      slot.layers?.pose(p,slot.technique,slot.lockClock??effectClock,hitAge);
      if(slot.id==='obito')window.ObitoCombat?.posture(actor,p,slot.technique,direction);
      // Recompute footing after all rotations; shadows remain on the GIF grass.
      actor.position.y=0;bodyBounds(slot);actor.position.y=visualGroundY-bounds.min.y;
      if(slot.id==='hinata'&&p>=0){
        // Plant the open palm at the near side of the chest, including diagonal lanes.
        if(slot.technique===0&&enemyTarget){
          const palm=slot.fighter.getObjectByName('RightHandMiddle1');
          const press=ease(elapsed,590,760)*(1-ease(elapsed,790,975));
          if(palm&&press){
            recoil.subVectors(target.home,home).setY(0).normalize();
            const contact=palm.matrixWorld.elements;
            const gap=(target.home.x-contact[12])*recoil.x+(target.home.z-contact[14])*recoil.z;
            actor.position.addScaledVector(recoil,press*THREE.MathUtils.clamp(gap-.13,-.07,.19));
          }
        }
        // Static mesh bounds do not follow the ankle bones when the torso leans.
        const l=slot.fighter.getObjectByName('LeftFoot'),r=slot.fighter.getObjectByName('RightFoot');
        if(l&&r){
          const ankle=Math.min(l.matrixWorld.elements[13],r.matrixWorld.elements[13]);
          actor.position.y+=THREE.MathUtils.clamp(bounds.min.y+.105-ankle,-.22,.10)*ease(p,0,.14)*(1-ease(p,.76,1));
        }
      }
      for(const caster of fields){
        if(!caster.effect)continue;
        caster.effect.motion(slot,effectClock-caster.effectAt,painOffset);
        actor.position.add(painOffset);
        if(caster!==slot&&caster.technique===2)actor.rotation.z+=direction*painOffset.y*.21;
      }
      for(const caster of obitoMoves){
        caster.effect?.motion(slot,effectClock-caster.effectAt,painOffset);
        if(caster.effect?.motion)actor.position.add(painOffset);
      }
      if(locked){actor.position.x=home.x;actor.position.z=home.z}
      shadow.position.set(actor.position.x,visualGroundY+.012,actor.position.z);
      warp?.effect?.pull(slot,effectClock-warp.effectAt,bounds,visualGroundY);
      if(slot.effect&&!slot.effect.update(elapsed,visualGroundY))slot.effect=null;
      shadow.position.set(actor.position.x,visualGroundY+.012,actor.position.z);
      if(slot.onImpact&&slot.id!=='pain'&&!(slot.id==='konan')&&slot.id!=='naruto'&&slot.id!=='sasuke'&&!(slot.id==='kakashi'||slot.id==='madara')&&elapsed>=slot.impactMs){const impact=slot.onImpact;slot.onImpact=null;impact();}
      const label=slotPoint(slot,court?1.89:1.98);
      // Separate the two HUD stacks only during Hinata's choreography.
      const pair=palmsInPlay.find(a=>a===slot||a.target===slot);
      if(pair){
        const age=effectClock-pair.effectAt,weight=ease(age,0,145)*(1-ease(age,1120,1395));
        const sign=pair.target.home.x>=pair.home.x?1:-1;
        const shift=pair===pair.target?0:(pair===slot?-sign:sign)*25;
        label.x=Math.max(38,Math.min(width-38,label.x+shift*weight));
        label.y-=32*weight;
      }
      unit.style.setProperty('left',label.x+'px','important');unit.style.setProperty('top',label.y+'px','important');
    }
    const titan=slots.find(x=>['madara','itachi','naruto'].includes(x.id)&&(x.technique===2||x.id==='madara'&&x.technique===1)&&x.effect?.camera);
    const focus=!titan&&slots.find(x=>x.id==='kakashi'&&x.technique===2&&x.effect);
    const focusAge=focus?(effectClock-focus.effectAt)/KakashiCombat.durations[2]:-1;
    camera.zoom=focusAge>=0?1+.10*THREE.MathUtils.smoothstep(focusAge,.04,.16)*(1-THREE.MathUtils.smoothstep(focusAge,.26,.40)):1;
    if(wideBattle&&!titan&&!focus){
      const rewind=obitoMoves.find(x=>x.technique===2&&x.effect);
      if(rewind){
        const p=(effectClock-rewind.effectAt)/window.ObitoCombat.duration;
        camera.zoom*=1+.13*THREE.MathUtils.smoothstep(p,.06,.28)*(1-THREE.MathUtils.smoothstep(p,.57,.94));
      }
    }
    const cut=fields.find(x=>x.effect&&x.technique===2);
    const storm=!titan&&!focus&&slots.find(x=>x.id==='sasuke'&&x.technique===2&&x.effect);
    const dragon=storm||(!titan&&!focus)&&slots.find(x=>x.id==='kakashi'&&x.technique===1&&x.effect);
    const dragonAge=dragon?effectClock-dragon.effectAt:0;
    host.parentElement.classList.toggle('dragon-flight',!!dragon&&dragonAge>680&&dragonAge<(storm?2990:2490));
    if(storm){
      if(width>height)camera.zoom*=1-.24*THREE.MathUtils.smoothstep(dragonAge,150,890)*(1-THREE.MathUtils.smoothstep(dragonAge,2120,2790));
      const age=effectClock-storm.effectAt-SasukeCombat.impactTimes[2];
      if(age>=0&&age<285)camera.zoom+=.026*Math.sin(age*.096)*(1-age/285);
    }
    camera.updateProjectionMatrix();
    renderer.setRenderTarget(null);renderer.setViewport(0,0,width,height);

    const age=titan?effectClock-titan.effectAt:0;
    const direct=cut&&!titan&&!storm&&!focus&&fields.length===1&&window.ArenaCuts;
    host.parentElement.classList.toggle('titan-shot',age>70&&age<4940||!!direct||!!focus);
    activeRenderCamera=titan?titan.effect.camera(camera):focus?.effect.camera?focus.effect.camera(camera):direct?ArenaCuts.camera(camera,cut,effectClock-cut.effectAt,visualGroundY):camera;
    renderer.render(scene,activeRenderCamera);
  }
  arena3d.bind();requestAnimationFrame(draw);
}

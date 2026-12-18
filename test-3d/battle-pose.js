/* Bone-aware combat poses. No modification of GLB geometry or textures.
   Rigged fighters move limbs; unrigged GLBs keep their original sculpt.
   The existing mesh/morph animation still runs first, then these additive poses. */
(function(){
'use strict';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const ease=(p,a,b)=>{const t=clamp((p-a)/(b-a),0,1);return t*t*(3-2*t)};
function group(name){
  const raw=String(name).toLowerCase().replace(/([a-z])([0-9])/g,'$1$2');
  const n=raw.replace(/[^a-z0-9]/g,'');
  let side= /right/.test(n)?'right':/left/.test(n)?'left':null;
  if(!side){
    const tokens=raw.split(/[^a-z0-9]+/g);
    if(tokens.includes('r')||/^r(arm|forearm|hand|leg|foot|thigh|calf)/.test(n))side='right';
    if(tokens.includes('l')||/^l(arm|forearm|hand|leg|foot|thigh|calf)/.test(n))side='left';
  }
  if(/head/.test(n))return 'head';
  if(!side)return null;
  let limb=null;
  if(/forearm|lowerarm|elbow/.test(n))limb='forearm';
  else if(/upperarm|uparm|shoulder|arm/.test(n)&&!/finger|twist|end/.test(n))limb='arm';
  else if(/upperleg|upleg|thigh/.test(n))limb='thigh';
  else if(/lowerleg|calf|shin|leg/.test(n)&&!/finger|twist|foot|toe|end/.test(n))limb='calf';
  else if(/foot|ankle/.test(n)&&!/toe/.test(n))limb='foot';
  else if(/hand|wrist/.test(n)&&!/finger|thumb/.test(n))limb='hand';
  return limb?side+'-'+limb:null;
}
const specs={
  naruto:{strike:.62,cast:.70,ultimate:.82},sasuke:{strike:.78,cast:.45,ultimate:1},
  sakura:{strike:1,cast:.65,ultimate:.55},kakashi:{strike:.85,cast:.8,ultimate:1},
  hinata:{strike:.8,cast:1,ultimate:.85},itachi:{strike:.72,cast:.92,ultimate:1},
  pain:{strike:.68,cast:.98,ultimate:1},konan:{strike:.72,cast:.9,ultimate:.95},
  madara:{strike:1,cast:.95,ultimate:1},obito:{strike:.82,cast:.85,ultimate:.88}
};
// Author pose offsets only on the arena copy. The original Team 7 mesh
// has joined hands, no bones and a 2.2-unit standing height.
function sealPose(fighter,id){
 const parts=[];
 fighter.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isSkinnedMesh||Array.isArray(mesh.material))return;
  const source=mesh.geometry,mat=mesh.material,g=source.clone(),pos=g.attributes.position;
  if(!pos)return;
  const draw=pos.clone(),send=pos.clone(),sign=pos.clone(),eye=pos.clone();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
   if(id==='obito'){
    // The OBJ conversion is Z-up. Apply the exact same neck transform
    // to the detached eye meshes so the gaze follows the head.
    const side=Math.sign(x),head=ease(z,3.52,3.97),step=1-ease(z,.12,1.76);
    const arm=ease(Math.abs(x),.61,1.07)*ease(z,1.21,2.08)*(1-ease(z,3.38,3.87));
    const torso=ease(z,1.69,2.98)*(1-head);
    const a=.31*torso+.13*head,c=Math.cos(a),s=Math.sin(a);
    draw.setXYZ(i,x*c-y*s-.28*arm*side,y*c+x*s-.17*head-.45*arm+.24*side*step,
     z+.42*arm-.19*ease(z,.12,1.6));
    const reach=side<0?1:.28;
    send.setXYZ(i,x*c+y*s-.57*arm*side*reach,y*c-x*s-1.13*arm*reach-.27*head+.28*side*step,
     z+.66*arm*reach-.09*ease(z,.12,1.6));
    sign.setXYZ(i,x*(1-.39*arm),y-.44*arm-.14*head,z+.39*arm-.09*torso);
    eye.setXYZ(i,x*(1-.31*arm),y-.43*arm-.27*head,z+.57*arm+.12*head);
    continue;
   }
   const foot=1-ease(y,.12,.86),bend=ease(y,.06,.69),head=ease(y,1.73,1.93);
   const arm=ease(y,.99,1.33)*(1-ease(y,1.66,1.86))*Math.max(ease(z,.07,.21),ease(Math.abs(x),.22,.36));
   draw.setXYZ(i,x*.98,y-.12*bend+.085*arm,z+.09*head-.064*arm+.1*foot*Math.sign(x));
   send.setXYZ(i,x*(1+.25*arm),y-.23*arm-.048*bend,z+.18*arm+.052*bend+.15*foot*Math.sign(x));
  }
  g.morphAttributes.position=id==='obito'?[draw,send,sign,eye]:[draw,send];mesh.geometry=g;
  mesh.material=mat.clone();mesh.material.morphTargets=true;mesh.updateMorphTargets();
  parts.push({mesh,source,mat});
 });
 return {update(p,k){
  const w=(k===1||k===2||id==='obito'&&k===0)?ease(p,0,.21)*(1-ease(p,.64,.98)):0,send=ease(p,.22,.44);
  for(const {mesh} of parts){
   if(id==='obito'){
    const k1=k===1?w:0,k2=k===2?w:0;
    const cast=ease(p,.16,.34)*(1-ease(p,.47,.63));
    const point=ease(p,.17,.40)*(1-ease(p,.62,.84));
    mesh.morphTargetInfluences[0]=k===0?w*(1-cast):0;
    mesh.morphTargetInfluences[1]=k===0?w*cast:k1*point*.87;
    mesh.morphTargetInfluences[2]=k1*(1-point)*.74+k2*(1-send)*.76;
    mesh.morphTargetInfluences[3]=k1*(.26-.13*point)+k2*send*.97;
   }else{
    mesh.morphTargetInfluences[0]=w*(1-send);mesh.morphTargetInfluences[1]=w*send;
   }
  }
 },dispose(){
  for(const {mesh,mat,source} of parts){
   mesh.material.dispose();mesh.geometry.dispose();mesh.material=mat;mesh.geometry=source;
  }
 },inspect:()=>({rigged:false,mode:'seal-release'})};
}
window.BattlePose={
  mount(fighter,id){
    if(id==='sakura'||id==='obito')return sealPose(fighter,id);
    if(id==='konan'&&window.KonanCombat)return KonanCombat.pose(fighter);
    if(id==='madara'&&window.MadaraCombat)return MadaraCombat.pose(fighter);
    const joints=new Map(),all=[];
    fighter.traverse(node=>{
      if(!node.isBone)return;
      const key=id==='kakashi'&&/^spine1$/i.test(node.name)?'spine':group(node.name);
      if(key&&!joints.has(key))joints.set(key,node);
    });
    for(const [name,bone] of joints)all.push({name,bone,rest:bone.rotation.clone()});
    const preset=specs[id]||{strike:.75,cast:.7,ultimate:.8};
    const rigged=all.some(a=>a.name.endsWith('arm'))&&all.some(a=>a.name.endsWith('thigh')||a.name.endsWith('calf'));
    let phase='idle';
    function frame(progress,technique,now){
      const p=progress<0?-1:clamp(progress,0,1),idle=p<0;
      const step=p<0?0:ease(p,.09,.16)*(1-ease(p,.24,.43));
      const punch=p<0?0:ease(p,.32,.47)*(1-ease(p,.55,.75));
      const brace=p<0?0:ease(p,.13,.29)*(1-ease(p,.70,.97));
      const wave=p<0?0:ease(p,.11,.23)*(1-ease(p,.73,.94));
      const breathe=Math.sin(now*.0018)*.012;
      const power=(technique===0?preset.strike:technique===1?preset.cast:preset.ultimate);
      phase=idle?'idle':p<.15?'anticipate':p<.42?'windup':p<.74?'strike':'recover';
      // Body remains planted on the same ground, and movement comes from
      // animated arm and leg bones where present in the supplied GLB.
      for(const joint of all){
        const {name,bone,rest}=joint;
        bone.rotation.copy(rest);
        const right=name.startsWith('right'),arm=name.endsWith('-arm'),
          fore=name.endsWith('-forearm'),thigh=name.endsWith('-thigh'),
          calf=name.endsWith('-calf'),foot=name.endsWith('-foot');
        const sign=right?1:-1;
        if(id==='hinata'&&!idle){
          const stance=ease(p,.015,.18)*(1-ease(p,.72,.98));
          const strike=ease(p,.35,.46)*(1-ease(p,.53,.69));
          const rolling=(window.HinataTechniques?.beat(p*1400,right?1:0)??0);
          const spread=ease(p,.20,.43)*(1-ease(p,.77,.95));
          const wind=Math.sin(p*22+sign*.7)*spread;
          if(technique===0){
            if(arm){bone.rotation.x-=.45*stance+(right?1.03*strike:.18*strike);bone.rotation.z+=sign*(.23*stance+.18*strike);}
            if(fore)bone.rotation.x-=sign*(.80*stance-(right?.72:.15)*strike);
            if(name.endsWith('-hand'))bone.rotation.z+=sign*.44*strike;
            if(name==='head')bone.rotation.y+=.14*stance-.28*strike;
            if(thigh)bone.rotation.x+=sign*(.31*stance+.16*strike);
            if(calf)bone.rotation.x-=.20*stance;
          }else if(technique===1){
            if(arm){bone.rotation.x-=.38*stance+1.04*rolling;bone.rotation.z+=sign*(.27*stance+.22*rolling);}
            if(fore)bone.rotation.x-=sign*(.80*stance-.72*rolling);
            if(name.endsWith('-hand'))bone.rotation.z+=sign*.41*rolling;
            if(name==='head')bone.rotation.y-=sign*.15*rolling;
            if(thigh)bone.rotation.x+=sign*(.24*stance+.15*rolling);
            if(calf)bone.rotation.x-=.21*stance;
          }else{
            if(arm){bone.rotation.x-=.72*stance+.27*wind;bone.rotation.z+=sign*(.12*stance+.83*spread);}
            if(fore)bone.rotation.x-=sign*(.88*stance-.53*spread+.12*wind);
            if(name.endsWith('-hand'))bone.rotation.z+=sign*(.24*stance+.31*spread);
            if(name==='head')bone.rotation.x=-.11*stance+rest.x+.07*spread;
            if(thigh)bone.rotation.x+=sign*.23*stance;
            if(calf)bone.rotation.x-=.24*stance;
          }
          if(foot)bone.rotation.x+=.10*stance;
          continue;
        }
        if(id==='kakashi'){
          if(!idle&&technique===2){
            const step=ease(p,0,.18)*(1-ease(p,.65,.96)),lock=ease(p,.16,.29)*(1-ease(p,.61,.85));
            if(thigh)bone.rotation.x+=sign*.34*step;
            if(calf)bone.rotation.x-=.28*step;
            if(foot)bone.rotation.x+=.16*step;
            if(name==='spine'){bone.rotation.y+=.28*step-.39*lock;bone.rotation.x+=.19*lock; }
          }
          const seal=idle?0:ease(p,.02,.15)*(1-ease(p,technique===1?.34:.22,technique===1?.44:.32));
          const seals=technique===1&&!idle?Math.sin(p*68)*seal:0;
          const run=idle||technique!==0?0:ease(p,.27,.36)*(1-ease(p,.77,.96));
          const charge=idle?0:ease(p,.19,.30)*(1-ease(p,.78,.98));
          // The dash solves feet from distance once both paths are known.
          const cycle=technique===1?.27*brace-.46*punch:0;
          if(name==='spine'){bone.rotation.x+=breathe+.12*seal+.10*run;continue;}
          if(name==='head'){bone.rotation.x+=.10*seal+.16*run-(technique===2&&!idle?.22*charge:0);continue;}
          if(arm){bone.rotation.x-=.38+.50*seal+(right?.55:.15)*charge;
            bone.rotation.z+=sign*(.16+.48*seal+.12*seals);continue;}
          if(fore){bone.rotation.x-=sign*(.45+.65*seal+.25*charge);continue;}
          if(name.endsWith('-hand')){bone.rotation.z+=sign*(.20*seal+.26*seals);continue;}
          if(thigh){bone.rotation.x+=sign*(.08+.65*cycle);continue;}
          if(calf){bone.rotation.x-=.12+.48*Math.max(0,sign*cycle);continue;}
          if(foot){bone.rotation.x+=sign*.17*cycle;continue;}
        }
        if(id==='sasuke'&&!idle){
          const seal=technique===0?ease(p,.07,.25)*(1-ease(p,.38,.58)):0;
          const breatheFire=technique===0?ease(p,.35,.47)*(1-ease(p,.65,.85)):0;
          const gather=technique===1?ease(p,.07,.26)*(1-ease(p,.48,.66)):0;
          const thrust=technique===1?ease(p,.42,.60)*(1-ease(p,.70,.91)):0;
          const summon=technique===2?ease(p,.08,.31)*(1-ease(p,.74,.98)):0;
          const release=technique===2?ease(p,.48,.62)*(1-ease(p,.73,.91)):0;
          if(name==='head'){
            bone.rotation.x+=.16*breatheFire-.18*summon+.10*release;continue;
          }
          if(arm){
            const rightAmount=right?1:.64;
            bone.rotation.x-=rightAmount*(.64*seal+.17*breatheFire+.30*gather+.93*thrust+.78*summon);
            bone.rotation.z+=sign*(.43*seal+.15*breatheFire+.23*gather+.14*thrust+.32*summon);
            continue;
          }
          if(fore){
            bone.rotation.x-=sign*(.65*seal+.27*gather+.21*thrust+.38*summon);
            bone.rotation.z+=sign*(.20*seal+.17*release);continue;
          }
          if(name.endsWith('-hand')){
            bone.rotation.z-=sign*(.25*seal+.12*thrust+.18*release);continue;
          }
          if(thigh||calf||foot){
            const running=technique===1?Math.sin(p*72)*(ease(p,.24,.29)*(1-ease(p,.46,.51))+
              ease(p,.73,.78)*(1-ease(p,.93,.98))):0;
            const plant=technique===1?ease(p,.44,.55)*(1-ease(p,.7,.81)):0;
            if(thigh)bone.rotation.x+=sign*(.46*running-.35*plant);
            if(calf)bone.rotation.x+=(right?.48:.09)*plant;
            if(calf)bone.rotation.x+=.52*Math.max(0,sign*running);
            continue;
          }
        }
        if(id==='itachi'&&!idle&&(technique===0||technique===1||technique===2)){
          const seal=technique===0?ease(p,.06,.22)*(1-ease(p,.39,.58)):0;
          const sweep=technique===1?ease(p,.09,.25)*(1-ease(p,.65,.94)):0;
          const summon=technique===2?ease(p,.06,.27)*(1-ease(p,.83,1)):0;
          if(technique===1){
            if(thigh)bone.rotation.x+=sign*.24*sweep;
            if(calf)bone.rotation.x-=.19*sweep;
            if(name==='spine')bone.rotation.y+=.41*sweep-.56*punch;
            if(name==='head')bone.rotation.y-=.26*sweep;
          }
          if(name==='head'){bone.rotation.x+=.21*seal-.045*sweep-.07*summon;continue;}
          if(arm){bone.rotation.x-=.70*seal+(right?.91:.23)*sweep+.16*summon;
            bone.rotation.z+=sign*(.43*seal+.18*sweep+.12*summon);continue;}
          if(fore){bone.rotation.x-=sign*.72*seal+(right?.40:.08)*sweep+sign*.18*summon;
            bone.rotation.z+=sign*.33*seal;continue;}
          if(name.endsWith('-hand')){bone.rotation.z-=sign*.21*seal;continue;}
        }
        if(arm){
          const thrust=technique===0?punch*.75:technique===1?brace*.36:wave*.88;
          // Lightning users thrust right; Hinata and Pain use both hands.
          const dual=id==='hinata'||id==='pain'||id==='sakura'||id==='konan';
          const weight=right||dual?1:.38;
          bone.rotation.x-=power*weight*thrust;
          bone.rotation.z+=sign*(technique===1?brace*.36:wave*.20)*power;
          bone.rotation.z+=sign*breathe;
        }
        if(fore){
          const curl=technique===0?.32*punch:technique===1?.78*brace:.38*wave;
          bone.rotation.x-=sign*power*curl;
          bone.rotation.z+=sign*.12*brace;
        }
        if((id==='itachi'||id==='sasuke')&&(thigh||calf||foot))continue;
        if(thigh){
          bone.rotation.x+=(right?1:-1)*(.32*step+.08*Math.sin(now*.0015))*power;
          if(technique===2)bone.rotation.x+=.06*wave;
        }
        if(calf){
          bone.rotation.x-=(right?-.26:.26)*step*power;
          if(technique===2)bone.rotation.x-=.13*brace;
        }
        if(foot)bone.rotation.x-=(right?1:-1)*.09*step*power;
      }
    }
    function dispose(){
      for(const {bone,rest} of all)bone.rotation.copy(rest);
    }
    return {update:frame,dispose,inspect:()=>({id,rigged,bones:all.length,phase,
      joints:all.map(a=>a.name)})};
  }
};
})();

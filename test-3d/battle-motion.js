// Local-space secondary motion. Each row uses normalized preparation, release,
// follow-through strength and chakra tint. HP always belongs to battleAction.
(function(){
'use strict';
const T=window.THREE;if(!T)return;
const E=T.MathUtils.smoothstep;
const cues={
 naruto:[[.15,.70,.26,0xffbf62],[.23,.62,.32,0x46cfff],[.54,.65,.29,0x84eaff]],
 sasuke:[[.21,.31,.19,0xff7628],[.31,.65,.30,0x63cfff],[.37,.67,.23,0xb4deff]],
 itachi:[[.22,.33,.14,0xff5629],[.13,.36,.21,0xc53058],[.31,.74,.16,0xe34332]],
 kakashi:[[.22,.60,.2,0x50cdff],[.31,.48,.24,0x44b6ff],[.23,.42,.12,0xcd4a82]],
 pain:[[.41,.58,.24,0xc6a1ff],[.36,.48,.22,0xafa4ff],[.16,.28,.21,0xf89857]],
 konan:[[.34,.49,.23,0xffe6b9],[.19,.38,.19,0xa9ceff],[.32,.73,.26,0xe2bdff]],
 madara:[[.61,.75,.29,0x67dfff],[.27,.63,.21,0x4daaff],[.39,.65,.28,0x697cff]]
};
const v=new T.Vector3(),axis=new T.Vector3(),q=new T.Quaternion(),turn=new T.Quaternion();
// Orient a segment towards a direction in character space, regardless of
// how the artist aligned that bone's local axes.
function aim(base,bone,end,x,y,z,w){
 if(!bone||!end||!w)return;
 base.getWorldQuaternion(q);
 v.set(x,y,z).normalize().applyQuaternion(q);
 bone.parent.getWorldQuaternion(q);
 v.applyQuaternion(q.invert());
 axis.copy(end.position).normalize().applyQuaternion(bone.quaternion);
 turn.setFromUnitVectors(axis,v).multiply(bone.quaternion);
 bone.quaternion.slerp(turn,w);
}
function mount(f,id,index){
 if(id==='hinata'){
  const rest=f.quaternion.clone();
  const arms=['Left','Right'].map(side=>['Arm','ForeArm','Hand'].map(part=>f.getObjectByName(side+part)));
  const legs=['Left','Right'].map(side=>['UpLeg','Leg','Foot'].map(part=>f.getObjectByName(side+part)));
  // Aim relative to the actor, so counter-rotation of the torso never steers the palm off target.
  return {reset(){f.quaternion.copy(rest)},pose(p,k){
   rest.copy(f.quaternion);if(p<0)return;
   const ms=p*1400,w=E(ms,0,175)*(1-E(ms,1070,1380));
   const push=E(ms,520,760)*(1-E(ms,823,1110));
   const beat=side=>window.HinataTechniques?.beat(ms,side)||0;
   const turn=k===0?.55-.94*push:k===1?.65*(beat(0)-beat(1))+.58*(1-E(ms,260,440)):.47*Math.sin(p*10);
   f.rotateY(turn*w);f.rotateX(w*(k===0?.27*push:k===1?.15:.04));
   legs.forEach(([thigh,calf,foot],i)=>{
    const side=i?-1:1,stance=k===2?.17:.36;
    aim(f.parent||f,thigh,calf,side*.16,-1,side*stance+.20,w);
    aim(f.parent||f,calf,foot,side*.1,-1,side*stance-.20,w);
   });
   arms.forEach(([upper,lower,hand],i)=>{
    const side=i?-1:1,hit=k===1?beat(i):i?push:0;
    const open=1-hit,base=f.parent||f;
    if(k===2){
     const angle=ms*.0077+i*Math.PI;
     aim(base,upper,lower,side*.77,-.23+.93*Math.sin(angle),.32+.55*Math.cos(angle),w);
     aim(base,lower,hand,side*.58*Math.cos(angle),.34+.88*Math.sin(angle+.68),.78,w);
    }else{
     const lead=k===0?!i:i,high=k===0?-.19:i?-.28:.015;
     const retract=k===0?push:beat(1-i);
     aim(base,upper,lower,side*(.52*open+.12),-.62*open+high*hit,
       (lead?.72:-.73)*open+hit-1.1*retract,w);
     aim(base,lower,hand,-side*(.36*open+.1),.66*open+high*hit-.62*retract,1,w);
    }
   });
  }};
 }
 if(!cues[id])return null;
 const base=f.quaternion.clone(),head=f.getObjectByName('Head');
 const arms=['Right','Left'].map((name,i)=>({
  s:i?1:-1,arm:f.getObjectByName(name+'Arm')||f.getObjectByName(name+'Shoulder'),
  fore:f.getObjectByName(name+'ForeArm')||f.getObjectByName(name+'Elbow'),
  hand:f.getObjectByName(name+'Hand')||f.getObjectByName(name+'Wrist')
 }));
 return {
  reset(){f.quaternion.copy(base)},
  pose(p,k,time,age){
   base.copy(f.quaternion);
   const [load,release,strength]=cues[id][k];
   const cycle=time*.0021+index*1.73+id.length;
   const breath=Math.sin(cycle),flinch=E(age,0,62)*(1-E(age,70,375));
   const brace=E(p,0,load)*(1-E(p,load,release));
   const push=E(p,load,release)*(1-E(p,release,Math.min(.97,release+.23)));
   const sweep=E(p,0,.14)*(1-E(p,.77,1));
   const retreat=E(p,.76,.83)*(1-E(p,.86,.99));
   const rush=(id==='naruto'&&k<2||id==='sasuke'&&k===1)?
      E(p,.23,.30)*(1-E(p,k===0?.38:.46,k===0?.44:.53)):0;
   f.rotateX(.016*breath+strength*(.6*push-.36*brace)+.16*rush-.21*flinch-.06*retreat);
   f.rotateY(.024*Math.cos(cycle*.67)+strength*(brace-.74*push)+.08*flinch);
   f.rotateZ(.012*breath+.045*flinch+.045*sweep*Math.sin(p*7));
   if(head){head.rotateX(.11*flinch+.06*brace-.05*push);head.rotateY(.03*Math.sin(cycle*.5)-.11*brace)}
   if(id==='pain'||id==='naruto'||id==='konan')return;
   const sealEnd=id==='sasuke'&&k===1?.14:id==='sasuke'&&k===0?.29:id==='itachi'&&k===0?.32:id==='itachi'&&k===1?.17:
     id==='kakashi'?(k===1?.34:k===0?.18:0):id==='madara'&&k>0?.22:0;
   const seal=sealEnd?E(p,0,.09)*(1-E(p,sealEnd,sealEnd+.09)):0;
   for(const {s,arm,fore,hand} of arms){
    if(!arm||!fore||!hand)continue;
    const sign=Math.sin(p*58)*seal;
    if(seal){
     aim(f,arm,fore,s*.14,-.72,.65,seal);
     aim(f,fore,hand,-s*.77,.61+s*.16*sign,.48,seal);
     hand.rotateZ(s*(.29*seal+.24*sign));
    }
    if(id==='itachi'&&k===2){
     const call=E(p,0,.105)*(1-E(p,.57,.87)),thrust=E(p,.32,.44)*(1-E(p,.5,.78));
     aim(f,arm,fore,s*.23,-.84+.86*thrust,.44+.54*thrust,call);
     aim(f,fore,hand,-s*.69*(1-thrust),.59-.63*thrust,.32+.68*thrust,call);
    }
    if(id==='kakashi'&&k===2){
     const lift=E(p,0,.14)*(1-E(p,.56,.88)),open=E(p,.17,.32),brace=E(p,.48,.61);
     aim(f,arm,fore,s*(.16+.52*open),-.64+.27*brace,.58,lift);
     aim(f,fore,hand,-s*(.65-.38*open),.68-(s<0?1.15:.48)*open,.39+.53*open,lift);
    }
    if(id==='sasuke'&&k===1){
     const cock=E(p,.12,.24)*(1-E(p,.71,.94)),pierce=E(p,.44,.635);
     const guard=E(p,.21,.4);
     if(s<0){
      aim(f,arm,fore,-.24,-.89+.95*pierce,-.38+1.38*pierce,cock);
      aim(f,fore,hand,.05,-.64+.74*pierce,.69+.31*pierce,cock);
     }else{
      aim(f,arm,fore,.32,-.74+.43*guard,.63-1.58*guard,cock);
      aim(f,fore,hand,-.88+.94*guard,-.34,.43-1.36*guard,cock);
     }
    }
    if(id==='kakashi'&&k===0&&s<0){
     const reach=E(p,.41,.59)*(1-E(p,.69,.79));
     aim(f,arm,fore,-.13,-.78+.86*reach,.26+.74*reach,.94*reach);
     aim(f,fore,hand,.09,.1,1,reach);
    }
    if(id==='sasuke'&&k===2&&s<0){
     const lift=E(p,.09,.33)*(1-E(p,.77,.94)),cut=E(p,.54,.65);
     aim(f,arm,fore,-.19,1-1.54*cut,.19+.65*cut,lift);
     aim(f,fore,hand,.12,1-1.36*cut,.08+.92*cut,lift);
     hand.rotateX(-.43*lift*cut);
    }
    if(id==='madara'&&k>0){
     const lift=E(p,.27,.44)*(1-E(p,.75,.95));
     aim(f,arm,fore,s*.4,.82-1.13*push,.55,lift);
     aim(f,fore,hand,-s*.17,.94-.81*push,.36+.6*push,lift);
    }
    if(id==='itachi'&&k===1){
     const open=E(p,.13,.34)*(1-E(p,.64,.96)),turn=E(p,.2,.48);
     aim(f,arm,fore,s*(.27+.61*turn),s<0?.09:-.66,.73,open);
     aim(f,fore,hand,s*(turn-.52),s<0?.58-.79*turn:.37,.84,open);
     hand.rotateZ(s*.68*open);
    }
     if(id==='kakashi'&&k===1){
      // Break the seal, draw water up with one palm, drive it down with the other.
      const lift=E(p,.29,.42),cut=E(p,.43,.62),w=E(p,.28,.4)*(1-E(p,.70,.97));
      aim(f,arm,fore,s*(.56-.39*cut),-.48+(s<0?1.32:.64)*lift-1.02*cut,.46+.48*cut,w);
      aim(f,fore,hand,-s*.23,.76-.96*cut,.55+.45*cut,w);
      hand.rotateX(-.55*cut*w);continue;
     }
    arm.rotateZ(s*(.019*breath+.14*flinch));
    fore.rotateX(.022*Math.cos(cycle)+.18*flinch);
   }
  }
 };
}
// One dynamic triangle batch per cast. No per-frame geometry, texture,
// light or timer allocation. All trails are sampled in battle time.
function flow(scene,slot,duration,hit,comboTimes){
 const k=slot.technique,id=slot.id,[load,release,,color]=cues[id][k];
 const geometry=new T.BufferGeometry(),data=new T.BufferAttribute(new Float32Array(3*3*480),3);
 geometry.setAttribute('position',data);
 const material=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,
   depthWrite:false,blending:T.AdditiveBlending});
 const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);
 const center=new T.Vector3(),hand=slot.fighter.getObjectByName('RightHand');
 const vortex=id==='kakashi'&&k===2,fire=k===0&&(id==='itachi'||id==='sasuke');
 const electric=id==='sasuke'&&k>0||id==='kakashi'&&k===0;
 const paper=id==='konan',wind=id==='naruto'&&k>0;
 const victims=slot.targets;
 let count;
 function shard(x,y,z,dx,dy,dz,width){
  data.setXYZ(count++,x-width,y,z+width*.6);
  data.setXYZ(count++,x+width,y+width*.7,z-width*.6);
  data.setXYZ(count++,x+dx,y+dy,z+dz);
 }
 function update(ms,ground){
  count=0;
  const p=ms/duration,charge=E(p,0,Math.min(.17,load))*(1-E(p,release,Math.min(.96,release+.15)));
  const dir=slot.side==='allyTeam'?1:-1;
  if(charge>0){
   center.copy(slot.actor.position);center.y=ground+(fire?1.4:1.06);center.x+=dir*.26;
   if(id==='naruto'&&k===1)slot.motion.hand(center);
   else if(id==='sasuke'&&k===1)slot.motion.palm(center);
   else if(hand&&k===0&&!fire)hand.getWorldPosition(center);
   const radius=(k===2?.87:.54)*charge;
   for(let i=0;i<36;i++){
    const t=(ms*.0018+i/36)%1,a=i*2.4+ms*(wind?.019:.006),r=radius*(1-t);
    const x=Math.cos(a)*r,y=Math.sin(a)*r,z=Math.sin(i*3.7+a)*r;
    const jitter=electric?.19*Math.sin(i*35+Math.floor(ms/47)):0;
    shard(center.x+x,center.y+y,center.z+z,-y*.55+jitter,fire?.24:x*.55-jitter,-z*.48,
      charge*(paper?.052:fire?.033:.019));
   }
  }
  let age=ms-hit;
  if(k===0&&comboTimes){
   for(const contact of comboTimes)if(ms>=contact)age=ms-contact;
  }
  const t=age/(k===2?510:305);
  if(t>=0&&t<1){
   const reach=(k===2?1.27:.84)*(1-(1-t)**3);
   for(const victim of victims){
    if(id==='madara'&&k===0&&ms<hit&&victim!==slot.target)continue;
    const r=vortex?1-reach*.76:reach;
    for(let i=0;i<32;i++){
     const a=i*2.4+(vortex?t*6:0),h=Math.sin(i*7.7),x=Math.cos(a),z=Math.sin(a);
     const length=(vortex?-.44:.43)*(1-t);
     const pulled=id==='pain'&&k===0;
     const where=pulled?victim.actor.position:victim.home;
     shard(where.x+x*r,ground+1+h*r*.78,where.z+z*r,x*length,
       h*length+(fire?.23:0),z*length,(paper?.072:.039)*(1-t));
    }
   }
  }
  mesh.visible=count>0;
  geometry.setDrawRange(0,count);data.needsUpdate=true;
  material.opacity=.76*(1-E(p,.89,1));
 }
 return {update,dispose(){scene.remove(mesh);geometry.dispose();material.dispose()}};
}
window.ArenaMotion={mount,flow};
})();

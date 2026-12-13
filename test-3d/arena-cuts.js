// Presentation only. Each cast samples the same battle clock as its damage callback.
window.ArenaCuts=(()=>{
 const T=THREE,E=T.MathUtils.smoothstep;
 let audio,noise;
 function unlock(){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;
  try{audio ||= new AC();audio.resume().catch(()=>{});}catch{}
 }
 for(const event of ['pointerdown','keydown'])window.addEventListener?.(event,unlock,{once:true});
 function cue(freq,tail,volume,length){
  if(audio?.state!=='running')return;
  if(!noise){
   noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
   const data=noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  const t=audio.currentTime,d=length/(window.BattleTempo?.speed||1);
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  src.buffer=noise;filter.type='lowpass';filter.Q.value=4;
  filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(tail,t+d);
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,t+d);
  src.connect(filter).connect(gain).connect(audio.destination);src.start(t);src.stop(t+d);
 }
 // Soft, overlapping billboards at different depths. A single draw for all plumes.
 function cloud(root,center,paper){
  const geo=new T.PlaneBufferGeometry(1,1),n=paper?72:100;
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:`varying vec2 p;varying float alpha;
    void main(){
     p=uv*2.-1.;alpha=instanceMatrix[2].z;
     vec4 eye=modelViewMatrix*instanceMatrix[3];
     eye.xy+=position.xy*instanceMatrix[0].x;
     gl_Position=projectionMatrix*eye;
    }`,
   fragmentShader:`varying vec2 p;varying float alpha;
    void main(){
     float r=dot(p,p)+.06*sin(p.x*13.)*cos(p.y*11.);
     gl_FragColor=vec4(mix(vec3(.24,.21,.22),vec3(.82,.74,.63),.52+.45*p.y),alpha*(1.-smoothstep(.08,1.,r)));
    }`});
  const fog=new T.InstancedMesh(geo,mat,n),m=new T.Matrix4();
  fog.frustumCulled=false;root.add(fog);
  function update(t,g){
   let count=0;
   for(let i=0;i<n;i++){
    const a=i*2.4,b=i%9,final=b>=6;
    const start=paper?(final?2630+(b-6)*30:2050+b*65):i<60?1430+i%13*85:3780;
    const u=(t-start)/(paper?840:990);
    if(u<0||u>=1)continue;
    const r=paper?.16+u*1.3:1.4+i%8*.25+u;
    const size=(.5+u*1.4)*(paper&&final?1.25:.8);
    m.makeScale(size,size,.45*Math.sin(Math.PI*u));
    m.setPosition(center.x+(paper?(b%3-1)*center.width*.27:0)+Math.cos(a)*r,
      g+(paper?.55+u*(1+i%4*.4):i<60?.15+u*.8:4.65-u*u*3),
      center.z+Math.sin(a)*r+(paper?(b%2-.5)*center.depth*.3:0));
    fog.setMatrixAt(count++,m);
   }
   fog.count=count;fog.visible=count>0;fog.instanceMatrix.needsUpdate=true;
  }
  return {update,dispose(){fog.dispose?.();geo.dispose();mat.dispose()}};
 }
 // Stretch the approach to impact locally, catching up exactly on the contact frame.
 function slow(t,hit){
  const u=E(t,hit-460,hit);
  return t+95*Math.sin(Math.PI*u);
 }
 const point=new T.Vector3(),shot=new T.PerspectiveCamera(),aim=new T.Vector3(),eye=new T.Vector3();
 function camera(base,slot,t,g){
  const paper=slot.id==='konan',hit=paper?2630:3780,end=paper?3550:4800;
  const wide=E(t,650,1540)*(1-E(t,hit+240,end));
  const shake=E(t,hit,hit+24)*(1-E(t,hit+24,hit+360));
  const side=slot.side==='allyTeam'?1:-1;
  aim.copy(slot.home);aim.y=g+1.1+(paper?1.5*E(t,340,1270):.52*E(t,0,820));
  eye.set(side*(3.4+t*.0006),.24,2.8).multiplyScalar(Math.max(1,.58/base.aspect)).add(aim);
  shot.copy(base,false);
  // Ease from the caster to the target formation, keeping the whole sphere in frame.
  const pan=E(t,920,paper?1950:2380)*(1-E(t,hit+150,end));
  const battlefield=slot.targets;
  let x=0,z=0;
  for(const target of battlefield){x+=target.home.x;z+=target.home.z}
  const count=battlefield.length||1;
  const distance=Math.max(paper?11:15.3,(paper?11:12)/base.aspect);
  aim.lerp(point.set(x/count,g+(paper?1.13:3.9),z/count),pan);
  const dolly=E(t,650,1630);
  eye.lerp(point.set(aim.x+side*distance*(.48-.26*pan),aim.y+distance*(paper?.41:.22),aim.z+distance*.91),dolly);
  const weight=E(t,0,370)*(1-E(t,hit+150,end));
  shot.position.lerp(eye,weight);
  shot.lookAt(aim);
  shot.quaternion.slerp(base.quaternion,1-weight);
  shot.position.x+=shake*.09*Math.sin(t*.091);
  shot.position.y+=shake*.068*Math.cos(t*.063);
  shot.zoom*=1-.06*wide;
  shot.updateProjectionMatrix();
  return shot;
 }
 return {cloud,cue,slow,camera};
})();

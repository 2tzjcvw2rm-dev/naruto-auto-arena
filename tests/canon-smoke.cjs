// Start a local HTTP server in the repository root. Pass its URL as argv[2].
// Step the real battle renderer at known game times, independent of GPU throughput.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 const errors=[];
 try{
  for(const team of [['sakura','hinata','obito','madara','pain'],['sasuke','itachi','naruto','kakashi','konan']]){
   const p=await browser.newPage({viewport:{width:680,height:315},isMobile:true,hasTouch:true,serviceWorkers:'block'});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   await p.addInitScript(()=>{
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=fn=>{
     if(fn.name!=='draw')return raf(fn);
     if(window.hold){window.tick=fn;return 0}
     return raf(t=>{window.lastFrame=t;fn(t)});
    };
    window.cues=[];
    addEventListener('arena:technique-cast',e=>cues.push(e.detail.move.id));
   });
   await p.goto(process.argv[2]||'http://127.0.0.1:8080/');
   await p.evaluate(team=>{
    if(team.some(id=>!roster.some(u=>u.id===id)))throw Error('inactive fighter');
    s.team=team;s.formationSlots=team.slice();s.detail=0;s.skipScenes=false;
    document.querySelector('#startButton').click();BattleTempo.cancel('round');
   },team);
   await p.waitForFunction(()=>arena3d?.inspect().slots.length===10,null,{timeout:120000});
   await p.evaluate(()=>window.hold=true);
   await p.waitForFunction(()=>!!window.tick);
   for(const id of team)for(const speed of [1,3])for(const k of [0,1,2]){
    // These three fighters resolve HP/status immediately in battleAction.
    const immediate=['sakura','hinata','obito'].includes(id);
    const tag=id+'/'+k+' x'+speed;
    const row=await p.evaluate(({id,k,speed,immediate})=>{
     const modules={naruto:NarutoCombat,sasuke:SasukeCombat,kakashi:KakashiCombat,madara:MadaraCombat,pain:PainCombat,konan:KonanCombat};
     const duration=modules[id]?.durations[k]??(id==='itachi'&&k===2?3800:1400);
     const support=(id==='sakura'&&k>0)||(id==='hinata'&&k===2);
     const index=allies.findIndex(o=>o.id===id);
     const target=support&&k===1?index:0;
     let hits=0;
     BattleTempo.setSpeed(speed);window.cues.length=0;
     playJutsu(allies[index],'allyTeam',index,support?'allyTeam':'foeTeam',target,k,null,immediate?undefined:()=>hits++);
     const initial=arena3d.effects().length;
     const frames=Math.ceil(duration/730);
     function step(dt){window.lastFrame+=dt/BattleTempo.speed;window.tick(window.lastFrame)}
     for(let i=0;i<frames;i++)step(duration/frames);
     step(180);
     return {speed:BattleTempo.speed,initial,hits,left:arena3d.effects().length,cues:window.cues.slice(),key:ArenaTechniques.get(id,k)?.id};
    },{id,k,speed,immediate});
    assert.equal(row.speed,speed,tag);assert.equal(row.initial,1,tag);assert.equal(row.left,0,tag);
    assert.deepEqual(row.cues,id==='konan'&&k===2?[]:[row.key],tag);
    assert.equal(row.hits,immediate?0:k===0&&id==='naruto'?3:k===0&&id==='madara'?4:1,tag);
    console.log('PASS',tag);
   }
   await p.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS 60 casts, cue dispatch, impact callbacks and disposal');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

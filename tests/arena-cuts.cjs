/* Mobile WebKit smoke test for the real HTML, models and live WebGL scene. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const server=http.createServer((req,res)=>{
  let url;try{url=new URL(req.url,'http://localhost')}catch{return res.writeHead(400).end()}
  const p=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!p.startsWith(root+path.sep))return res.writeHead(403).end();
  const file=fs.existsSync(p)&&fs.statSync(p).isDirectory()?path.join(p,'index.html'):p;
  fs.readFile(file,(err,data)=>{
    if(err)return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
 const mobile=process.argv.includes('--mobile');
 const browser=mobile||!process.env.CHROMIUM?await webkit.launch():await require('playwright').chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--no-sandbox']});
 try{
  const page=await browser.newPage(mobile?{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  page.on('console',m=>{if(m.type()==='error'&&/THREE|shader/i.test(m.text())){errors.push(m.text());console.error(m.text())}});
  // Step the renderer independently of software WebGL speed.
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window);
    window.requestAnimationFrame=f=>f.name==='draw'&&String(f).includes('effectClock')?(window.renderStep=f,0):raf(f);
  });
  await page.goto('http://127.0.0.1:'+port+(mobile?'/test-3d/':'/'));
  await page.evaluate(()=>{s.team=['naruto','sasuke','sakura','kakashi','hinata'];s.formationSlots=[...s.team];ensureFormation();
   // Wave 1 no longer contains the three enemy casters needed by the camera checks.
   if(typeof waveParty==='function'){
    const wave=Array.from({length:100},(_,i)=>i+1).find(w=>{
     const ids=waveParty(w).map(u=>u.id);
     return ['pain','konan','itachi'].every(id=>ids.includes(id));
    });
    if(!wave)throw Error('Missing camera test opponents');
    s.wave=wave;s.detail=0;
   }});
  await page.locator('#startButton').click();
  await page.evaluate(()=>{BattleTempo.cancel('round');BattleTempo.cancel('action');roundInProgress=false});
  await page.waitForFunction(()=>window.renderStep&&arena3d?.inspect().slots.length===10,null,{timeout:120000});
  for(const ids of [['konan'],['pain'],['konan','pain','kakashi']]){
   await page.evaluate(ids=>{
    paused=false;BattleTempo.setSpeed(1);
    [...allies,...foes].forEach(u=>{u.curHp=u.maxHp=10000;u.kamuiUntilRound=0;u.rage=0;u.reserve=false;u.cooldown=0;u.sealTurns=0;u.stun=0;u.shield=0;u.dodge=0});
    renderTeams();window.tick=window.tick||100;renderStep(tick+=100);
    for(const id of ids){const team=id==='kakashi'?allies:foes;const u=team.find(a=>a.id===id);u.rage=id==='kakashi'?50:100;battleAction(u,team,team===allies?foes:allies)}
   },ids);
   const snaps=[520,980,1490,2130,2600,2630,2680,3450,3750,3780,3900,4900];
   let last=0,before;
   for(const t of snaps){
    const state=await page.evaluate(delta=>{renderStep(tick+=delta);return arena3d.inspect()},t-last);
    last=t;
    assert(state.slots.every(a=>a.position.every(Number.isFinite)));
    if(t===520)assert(ids.every(id=>state.effects.some(f=>f.id===id)),JSON.stringify(state.effects));
    if(t===4900){assert.equal(state.effects.length,0);assert.equal(await page.locator('.arena.titan-shot').count(),0);}
    if(t===1490&&ids.includes('konan'))assert(state.slots.find(a=>a.id==='konan').position[1]>state.visualGroundY+1.4);
    if(t===3450&&ids.includes('pain'))assert(state.slots.filter(a=>a.side==='allyTeam').every(a=>a.position[1]>state.visualGroundY+1.5));
    if([2600,2630,3750,3780].includes(t)){
     const hurt=await page.evaluate(()=>allies.map(a=>10000-a.curHp));
     const expected=Number(ids.includes('konan')&&t>=2630)+Number(ids.includes('pain')&&t>=3780);
     if(!expected)assert(hurt.every(n=>n===0));
     else assert(hurt.every(n=>n>0));
     if(t===2600||t===3750)before=hurt;
     else assert(hurt.every((n,i)=>ids.includes(t===2630?'konan':'pain')?n>before[i]:n===before[i]));
    }
    if(process.env.SNAPS&&ids.length===1&&t<4900)await page.screenshot({path:'/tmp/'+(mobile?'m':'d')+ids[0]+t+'.jpg'});
   }
   console.log('PASS',ids);
  }
  // Check every new camera in a mounted 5v5 scene, including the exact hit boundary.
  for(const [id,hit,duration,count] of [['naruto',2664,3600,1],['itachi',1817,3800,5],['kakashi',2300,3650,1]]){
   await page.evaluate(id=>{
    const team=id==='itachi'?foes:allies;
    [...allies,...foes].forEach(u=>{u.curHp=u.maxHp=10000;u.kamuiUntilRound=0;u.rage=0;u.reserve=false;u.cooldown=0;u.sealTurns=0;u.stun=0;u.shield=0;u.dodge=0});
    renderTeams();renderStep(tick+=100);
    const unit=team.find(u=>u.id===id);unit.rage=100;
    battleAction(unit,team,team===allies?foes:allies);
   },id);
   let last=0;
   for(const t of [400,950,1500,hit-40,hit,hit+320,duration-200,duration+20]){
    const result=await page.evaluate(({id,dt})=>{
     while(dt>0){const step=Math.min(500,dt);renderStep(tick+=step);dt-=step}
     const team=id==='itachi'?allies:foes;
     return {affected:team.filter(u=>u.curHp<10000||u.kamuiUntilRound).length,
       active:!!document.querySelector('.arena.titan-shot'),state:arena3d.inspect()};
    },{id,dt:t-last});
    last=t;
    assert.equal(result.affected,t<hit?0:count,id+' impact at '+t);
    assert.equal(result.active,t<duration,id+' camera at '+t);
    assert.equal(result.state.effects.length,t<duration?1:0);
    assert(result.state.slots.every(a=>a.position.every(Number.isFinite)));
   }
   console.log('PASS',id,'ultimate camera and impact');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

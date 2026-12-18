/* Real landscape/portrait browser smoke checks for the 4.0 shell. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {webkit,chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.gif':'image/gif'};
const server=http.createServer((req,res)=>{
 try{const url=new URL(req.url,'http://localhost'),p=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!p.startsWith(root+path.sep))return res.writeHead(403).end();fs.readFile(p,(err,data)=>{if(err)return res.writeHead(404).end();res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)})}catch{return res.writeHead(400).end()}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const engine=process.env.BROWSER==='chromium'?chromium:webkit,browser=await engine.launch({headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:874,height:402},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  fs.mkdirSync('artifacts/v4',{recursive:true});
  async function shot(name){await page.screenshot({path:'artifacts/v4/'+name+'.png'});}
  async function visible(selector){await page.locator(selector).waitFor({state:'visible',timeout:10000});}
  async function fit(selector){await visible(selector);const r=await page.locator(selector).boundingBox(),v=page.viewportSize();assert(r&&r.x>=-2&&r.y>=-2&&r.x+r.width<=v.width+2&&r.y+r.height<=v.height+2,selector+' outside viewport '+JSON.stringify(r));}
  async function full(selector){await fit(selector);const r=await page.locator(selector).boundingBox(),v=page.viewportSize();assert(r.width>=v.width-2&&r.height>=v.height-2,selector+' does not fill viewport '+JSON.stringify(r));}
  async function act(code){await page.evaluate(code);await page.waitForTimeout(100);}
  await page.goto('http://127.0.0.1:'+server.address().port+'/',{waitUntil:'load',timeout:60000});
  await visible('#v4VillageScene svg');await full('.arena');await full('#startOverlay');assert.equal(await page.locator('#v4VillageScene [data-route]').count(),13);await shot('01-village');
  await page.locator('#v4VillageScene [data-route="academy"]').click();await fit('#collectionScreen');assert(await page.locator('#v4RosterGrid .v4-hero-card').count()>0);await shot('02-collection');
  await page.locator('#v4RosterGrid .v4-hero-card').first().click();await fit('#profileModal');await visible('#hero3d');await page.waitForFunction(()=>document.querySelector('#hero3d')?.dataset.modelSource==='local-glb',null,{timeout:30000});assert.equal(await page.locator('#hero3d').getAttribute('data-susanoo'),null,'Madara should show his character by default');await shot('03-profile');
  await page.locator('[data-v4-tab="gear"]').click();assert.equal(await page.locator('.v4-gear-node').count(),6);await shot('04-equipment');
  await act(()=>closeProfile());await act(()=>closeCollection());await act(()=>openTeam());await fit('#teamModal');assert.equal(await page.locator('.v4-slot-target').count(),5);await page.waitForTimeout(1500);await shot('05-formation');await act(()=>closeTeam());
  await act(()=>{openSummonV4()});await fit('#summonScreen');assert.equal(await page.locator('.v4-summon-tabs button').count(),3);await shot('06-recruit');await act(()=>closeSummonV4());
  await act(()=>openCampaignV4());await fit('#campaignScreen');assert.equal(await page.locator('.v4-stage-node').count(),10);await shot('07-campaign');await act(()=>openCampaignBookV4());await fit('#v4CampBook');await shot('08-book');await act(()=>returnCampaignVillageV4());
  await act(()=>{s.coins=500;openBag();bagBuy('weapon')});await fit('#bagModal');assert(await page.locator('.v4-item-card').count()>0);await shot('09-inventory');await act(()=>chooseBagTabV4('shop'));assert.equal(await page.locator('.v4-item-card').count(),6);await shot('10-shop');await act(()=>closeBag());
  await act(()=>{s.crystals=1000;openSummonV4();chooseSummonBannerV4('elite');startSummonV4(10);finishSummonAnimationV4()});await visible('#v4SummonReveal');assert.equal(await page.locator('.v4-result-card').count(),10);assert.equal(await page.evaluate(()=>s.crystals),0);await shot('13-recruit-result');await act(()=>closeSummonV4());
  await act(()=>modePage('install'));await visible('#modes');assert.match(await page.locator('#modeBody').innerText(),/На экран Домой/);await act(()=>el('modes').close());
  await page.setViewportSize({width:402,height:874});await visible('#startOverlay .v4-rotate');await shot('11-portrait');
  await page.setViewportSize({width:874,height:402});await page.locator('#startButton').click();await visible('#v4BattleHud');await full('.arena');await full('#v4BattleHud');await page.waitForFunction(()=>arena3d?.inspect()?.mapEnvironment?.props>0,null,{timeout:30000});const map=await page.evaluate(()=>arena3d.inspect());assert.equal(map.mapEnvironment.groundY,map.visualGroundY);assert.equal(map.look,'konoha-day');assert.equal(map.mapEnvironment.courtyard,true);await shot('12-battle');await act(()=>{s.locationId=1;setLandscape(s.wave)});await page.waitForFunction(()=>arena3d.inspect().mapEnvironment?.map===1&&arena3d.inspect().mapEnvironment?.props>0,null,{timeout:30000});assert.equal(await page.evaluate(()=>arena3d.inspect().look),'legacy');assert.equal(await page.evaluate(()=>arena3d.inspect().mapEnvironment.courtyard),false);await shot('14-forest-arena');await act(()=>{s.locationId=5;setLandscape(s.wave)});await page.waitForFunction(()=>arena3d.inspect().mapEnvironment?.map===5&&arena3d.inspect().mapEnvironment?.props>0,null,{timeout:30000});await shot('15-desert-arena');
  const old=await page.evaluate(()=>BattleTempo.speed);await page.locator('#v4Speed').click();assert.notEqual(await page.evaluate(()=>BattleTempo.speed),old);await page.locator('#v4Pause').click();assert.equal(await page.evaluate(()=>paused),true);await page.locator('#v4BattleHud button').first().click();await visible('#startOverlay');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'horizontal page overflow');
  assert.deepEqual(errors,[],'browser runtime errors');
  console.log('PASS 4.0 landscape shell / portrait / navigation / battle controls');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});

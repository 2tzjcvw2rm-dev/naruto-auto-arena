const fs=require('fs'),vm=require('vm')
const html=fs.readFileSync('index.html','utf8')
const stub=new Proxy(function(){return stub},{get(t,k){if(k==='querySelectorAll')return ()=>[];if(k===Symbol.iterator)return [][Symbol.iterator].bind([]);return stub}})
const ctx={console,performance,URLSearchParams,document:stub,location:{search:'',pathname:'/'},localStorage:{getItem(){},setItem(){}},setTimeout,clearTimeout,requestAnimationFrame(){},addEventListener(){},ok:require('assert').ok}
ctx.window=ctx
// Isolate technique impact tests from random crits, passive streaks and cooldowns.
// The full AI cycle runs below and in ultimate-cycle.cjs.
exports.installRules=(run,source)=>{
 if(!source.includes("const duets="))return;
 run(source.slice(source.indexOf('const cycle='),source.indexOf('let audioCtx'))+source.slice(source.indexOf('function indirect('),source.indexOf('function promote('))+
 source.slice(source.indexOf('const duets='),source.indexOf('function battleAction('))+
 `let battleRoundNumber=1;const formationRows=['front','middle','back'],match={key:'wave',damage:0};
 function impactMark(){};Math.random=()=>.91;
 function fixtureAction(unit,own,enemy){
  for(const v of enemy)v.exposed=0;unit.cooldown=0;unit.reserve=false;unit.chain=0;unit.lastTarget=null;
  return battleAction(unit,own,enemy)
 }`);
};
if(require.main===module)vm.runInNewContext(fs.readFileSync('test-3d/battle-speed.js','utf8')+';\n'+html.split('<script>')[1].split('</script>')[0]+'\n;renderTeams=render=log=showDamage=syncKamuiUI=()=>{};const originalCast=playJutsu;playJutsu=(...args)=>args[7]?.();initTeams();\n'+"let seed=162026\nfunction impactMark(){};Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)\nlet wins=0,draws=0,rounds=0\nplayJutsu=(unit,side,i,ts,j,act,el,cb)=>{\n if(!cb)return\n if(unit.id==='madara'&&!act){for(let k=0;k<4;k++)cb(k)}\n else if(unit.id==='naruto'&&!act){for(let k=0;k<3;k++)cb(1/3)}\n else cb()\n}\nlet next,done\nBattleTempo.after=(name,ms,fn)=>{if(name==='action'||name==='round')next=fn}\nfinishBattle=won=>{wins+=Number(won);draws+=Number(!won&&allies.some(u=>u.curHp>0));rounds+=battleRoundNumber;done=true;roundInProgress=false}\nstarted=true\nfor(let i=0;i<300;i++){\n s.wave=[1,5,10][Math.floor(i/100)]\n let ids=roster.map(u=>u.id)\n s.team=Array.from({length:5},()=>ids.splice(Math.floor(Math.random()*ids.length),1)[0])\n s.formationSlots=s.team.slice();ensureFormation();initTeams()\n battleRoundNumber=0;done=false;next=battleRound\n let loops=0\n while(!done){\n  ok(++loops<200&&next,'stall')\n  let f=next;next=null;f()\n  for(const u of [...allies,...foes])ok(u.curHp>=0&&u.curHp<=u.maxHp&&u.rage>=0&&u.rage<=100,u.id)\n }\n if(i%100===99){console.log({wave:s.wave,wins,draws,rounds});wins=draws=rounds=0}\n}\n",ctx)
if(require.main===module){
 const ui={...ctx};ui.window=ui;
 vm.runInNewContext(fs.readFileSync('test-3d/battle-speed.js','utf8')+';\n'+html.split('<script>')[1].split('</script>')[0]+`
 renderTeams=log=renderTeamCards=showDamage=syncKamuiUI=()=>{};
 ok(allies.length===5,'complete starting team');
 for(const mode of Object.values(modes))ok(typeof mode.menu()==='string');
 for(const key of ['wave','campaign','tower','dungeon','arena','world']){
   match={key,n:key==='world'?10:1,damage:0};initTeams();
   ok(foes.length===(key==='world'?1:5),key);
   for(const u of [...allies,...foes])ok(u.curHp>0&&Number.isFinite(u.atk));
 }
 for(const id of ['naruto','sakura','kakashi','hinata','madara','itachi'])toggleMember(id);
 ok(modes.clan.allowed(1),'Uchiha roster');
 toggleMember('sasuke');toggleMember('pain');ok(modes.clan.allowed(2),'Akatsuki roster');
 match={key:'campaign',n:1,damage:0};initTeams();
 const gems=s.crystals;finishBattle(true);finishBattle(true);
 ok(s.crystals===gems+10&&s.missions[1]&&modes.campaign.allowed(2));
 ok(takeGoal(1)&&!takeGoal(1),'one claim');
 ok(visit()&&!visit());s.visitDay-=3;ok(visit()&&calendarDay()===3);
 s.coins=999;const price=offers()[0].cost;
 for(let i=0;i<3;i++)ok(exchange(0,dayNumber()));
 ok(!exchange(0,dayNumber())&&s.coins===999-price*3);
 const copy=readProgress(JSON.stringify(s));ok(copy.team.join()===s.team.join()&&copy.market.counts[0]===3);
 for(let i=0;i<4;i++){chooseQuality(i);ok(arenaQuality()===i)}
 for(let i=0;i<6;i++)ok(setLandscape(i+1)===i);
 ok(BattleTempo.setSpeed(5)===5);started=true;roundInProgress=true;
 BattleTempo.after('action',1000,()=>{});suspendArena();ok(paused);returnArena();
 ok(!paused&&BattleTempo.pending().includes('action'));BattleTempo.cancel('action');
 togglePause();suspendArena();returnArena();ok(paused,'manual pause preserved');
 const j=journal(dayNumber()+7);ok(!j.daily.wins&&!j.weekly.wins&&j.life.wins===2);
 console.log('PASS: teams, modes, campaign, rewards, market, reload, quality, terrain, background and pause')
 `,ui)
}

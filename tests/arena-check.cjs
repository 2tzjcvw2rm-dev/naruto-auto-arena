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

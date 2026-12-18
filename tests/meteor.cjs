const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');
const T=require('../test-3d/vendor/three.min.js');
const noop=()=>{},ctx={createRadialGradient:()=>({addColorStop:noop}),fillRect:noop};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,.6,.1,100);
const html=fs.readFileSync('index.html','utf8');
const env={THREE:T,document:{createElement:()=>({getContext:()=>ctx}),querySelectorAll:()=>[]},el:noop,log:noop,renderTeams:noop,showDamage:noop,s:{formation:{},damage:0,critChance:0,critDamage:150},skills:{naruto:[]}};
env.window=env;env.contactPopV4=noop;vm.createContext(env);
require('./arena-check.cjs').installRules(code=>vm.runInContext(code,env),html);
vm.runInContext(fs.readFileSync('test-3d/madara-combat.js','utf8'),env);
vm.runInContext(html.slice(html.indexOf('function battleAction('),html.indexOf('// A cast in round')),env);
const team=()=>Array.from({length:5},(_,i)=>({id:'u'+i,curHp:1000,atk:20}));
for(const speed of [1,2,3]){
 const own=env.foes=team(),enemy=env.allies=team();
 const caster=Object.assign(own[1],{id:'madara',rage:50});
 let fx;
 env.playJutsu=(u,side,i,t,j,k,support,onImpact)=>{
  const slot={side,home:new T.Vector3(2,0,0),targets:enemy.map((_,i)=>({home:new T.Vector3(-i,0,0)})),onImpact};
  fx=env.MadaraCombat.create(scene,slot,slot.targets[j],k);
 };
 env.battleAction(caster,own,enemy);
 let count=0,elapsed=0;
 for(let ms=0;ms<3500;ms+=25*speed){
  const t=performance.now();
  if(!fx.update(ms,-2.65))break;
  scene.updateMatrixWorld();const shot=fx.camera(camera);shot.updateMatrixWorld();
  assert(shot.matrixWorld.elements.every(Number.isFinite));
  elapsed+=performance.now()-t;count++;
  assert(enemy.every(v=>ms<2312?v.curHp===1000:v.curHp<1000));
  assert(own.every(v=>v.curHp===1000));
 }
 assert.equal(scene.children.length,0);
 console.log('meteor',speed,count,elapsed/count,'ms per CPU update');
}

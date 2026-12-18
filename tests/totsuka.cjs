const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');
const T=require('../test-3d/vendor/three.min.js');
const noop=()=>{},ctx={createRadialGradient:()=>({addColorStop:noop}),fillRect:noop};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,.6,.1,100);
const html=fs.readFileSync('index.html','utf8');
const env={THREE:T,document:{createElement:()=>({getContext:()=>ctx}),querySelectorAll:()=>[]},el:noop,log:noop,renderTeams:noop,showDamage:noop,s:{formation:{},damage:0,critChance:0,critDamage:150},skills:{naruto:[]}};
env.window=env;env.contactPopV4=noop;vm.createContext(env);
require('./arena-check.cjs').installRules(code=>vm.runInContext(code,env),html);
vm.runInContext(fs.readFileSync('test-3d/itachi-susanoo.js','utf8'),env);
vm.runInContext(html.slice(html.indexOf('function battleAction('),html.indexOf('// A cast in round')),env);
const team=()=>Array.from({length:5},(_,i)=>({id:'u'+i,curHp:1000,atk:20}));
vm.runInContext(html.slice(html.indexOf('function finishSealRound'),html.indexOf('function finishBattle(')),env);
Object.assign(ctx,{translate:noop,rotate:noop,beginPath:noop,arc:noop,fill:noop,stroke:noop,fillText:noop});
const own=env.foes=team(),enemy=env.allies=team();
const caster=Object.assign(own[0],{id:'itachi',rage:100});
const targets=enemy.map((u,i)=>{const actor=new T.Group();actor.position.set(-1-i*.8,0,i%2?1:-1);return {actor,home:actor.position.clone()}});
const slot={actor:new T.Group(),side:'foeTeam',targets};slot.actor.position.x=2;
let impact;
env.playJutsu=(u,side,i,t,j,k,support,onImpact)=>impact=onImpact;
vm.runInContext('battleRoundNumber=3',env);
env.battleAction(caster,own,enemy);
const fx=env.createItachiSusanoo(T,scene,slot,targets[0]);
const rolls=[0,.3,.29999,.75,.99];env.Math=Object.create(Math);env.Math.random=()=>rolls.shift();
for(const ms of [0,300,580,950,1250,1450,1670,1816,1817,1970,2350,2600,3450,3799]){
 assert(fx.update(ms,-2.65));
 scene.updateMatrixWorld();scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
 assert(fx.camera(camera).position.toArray().every(Number.isFinite));
 if(ms===1817)impact();
 assert(enemy.every(u=>ms<1817?u.curHp===1000:u.curHp===938));
 assert(own.every(u=>u.curHp===1000));
}
assert(!fx.update(3800,-2.65));assert.equal(scene.children.length,0);
assert.deepEqual(enemy.map(u=>u.sealTurns||0),[2,0,2,0,0]);
assert.equal(rolls.length,0);
const seal=env.createTotsukaSeal(T,scene);
let badge;
const n={querySelector:q=>q==='.seal-status'?badge:{before:b=>badge=b}};
env.document.createElement=()=>({remove(){badge=null}});
const u=enemy[0];u.rage=50;
env.finishSealRound();assert.equal(u.sealTurns,2);
for(let i=2;i>0;i--){
 vm.runInContext('battleRoundNumber++',env);
 env.syncSeal(n,u);assert.equal(badge.textContent,'Запечатан · '+i);
 assert(seal.update(targets[0].actor,-2.65,6000-i*1000,true));
 env.battleAction(u,enemy,own);assert.equal(u.rage,50);
 env.finishSealRound();assert.equal(u.sealTurns,i-1);
}
env.syncSeal(n,u);assert(!badge);
assert(seal.update(targets[0].actor,-2.65,6100,false));
assert(!seal.update(targets[0].actor,-2.65,6500,false));assert.equal(scene.children.length,0);
// A basic attack after release earns 25 chakra in the current rules.
u.rage=75;env.Math.random=Math.random;env.battleAction(u,enemy,own);assert.equal(u.rage,100);
let seed=8,hits=0;
env.Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
for(let i=0;i<10000;i++){
 caster.rage=100;
 enemy.forEach(u=>{u.curHp=1000;u.sealTurns=0});
 env.battleAction(caster,own,enemy);impact();
 hits+=enemy.filter(u=>u.sealTurns).length;
}
assert(Math.abs(hits/50000-.30)<.01);
console.log('Totsuka',hits,'/ 50000, two skipped turns, badge and release OK');

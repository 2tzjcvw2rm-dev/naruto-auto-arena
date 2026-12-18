const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const src=path.resolve(__dirname,'../test-3d/canon-techniques.js'),seen=[];
const c=vm.createContext({CustomEvent:class{constructor(type,{detail}){Object.assign(this,{type,detail});}},dispatchEvent:e=>seen.push(e)});
vm.runInContext(fs.readFileSync(src,'utf8'),c);
const {get,cast}=c.ArenaTechniques;
const keys=new Set(),files=new Set();
for(const hero of ['naruto','sasuke','kakashi','itachi','pain','madara','konan','sakura','hinata','obito']){
 for(const slot of [0,1,2]){
  if(hero==='konan'&&slot===2)continue;
  const move=get(hero,slot);assert(move?.label&&move?.romaji&&move?.ja,hero+'/'+slot);
  assert(!keys.has(move.id));keys.add(move.id);
  assert(!files.has(move.recordingFile));files.add(move.recordingFile);
  assert(Object.isFrozen(move));
 }
}
assert.equal(keys.size,29);
assert.equal(get('sasuke',0).label,'Катон: Большой огненный шар');
assert.equal(get('konan',2),null);
assert.equal(cast('konan',2,'allyTeam'),null);
assert.equal(cast('sasuke',0,'other'),null);
assert.equal(cast('__proto__',0,'allyTeam'),null);
assert.equal(seen.length,0);
assert.equal(cast('sasuke',0,'allyTeam').move.id,'sasuke/gokakyu');
assert.equal(seen.length,1);
assert.equal(seen[0].type,'arena:technique-cast');
assert.equal(seen[0].detail.side,'allyTeam');
console.log('PASS 29 stable technique cues; untouched Konan ultimate; no audio output');

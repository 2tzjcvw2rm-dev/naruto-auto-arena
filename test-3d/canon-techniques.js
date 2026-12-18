/* Presentation and future recording cues; no audio loading or battle rules. */
(function(root){
'use strict';
const entries={
"sakura": [["okasho", "Удар цветущей сакуры", "Ōkashō", "桜花衝", "named"],
  ["byakugo", "Печать сотни сил", "Byakugō no In", "百豪の印", "adaptation"],
  ["shosen", "Мистическая ладонь", "Shōsen Jutsu", "掌仙術", "named"]],
 "obito": [["kusari", "Захват цепью", "Kusari", "鎖", "adaptation"],
  ["kamui", "Камуи", "Kamui", "神威", "named"],
  ["izanagi", "Идзанаги", "Izanagi", "伊邪那岐", "adaptation"]],
 "hinata": [["juken", "Мягкий кулак", "Jūken", "柔拳", "named"],
  ["hakke-64", "Восемь триграмм · 64 ладони", "Hakke Rokujūyon Shō", "八卦六十四掌", "named"],
  ["shugo-hakke-64", "Защита восьми триграмм · 64 ладони", "Shugo Hakke Rokujūyon Shō", "守護八卦六十四掌", "adaptation"]],
 naruto:[
  ['kage-bunshin','Теневые клоны','Kage Bunshin no Jutsu','影分身の術'],
  ['rasengan','Расенган','Rasengan','螺旋丸'],
  ['rasenshuriken','Футон: Расенсюрикен','Fūton: Rasenshuriken','風遁・螺旋手裏剣']
 ],
 sasuke:[
  ['gokakyu','Катон: Большой огненный шар','Katon: Gōkakyū no Jutsu','火遁・豪火球の術'],
  ['chidori','Чидори','Chidori','千鳥'],
  ['kirin','Кирин','Kirin','麒麟']
 ],
 kakashi:[
  ['double-lightning-blade','Райкири: двойной удар','Raikiri','雷切','adaptation'],
  ['suiryudan','Суйтон: Водяной дракон','Suiton: Suiryūdan no Jutsu','水遁・水龍弾の術'],
  ['kamui','Камуи','Kamui','神威']
 ],
 itachi:[
  ['gokakyu','Катон: Большой огненный шар','Katon: Gōkakyū no Jutsu','火遁・豪火球の術'],
  ['karasu-bunshin','Воронье клонирование','Karasu Bunshin no Jutsu','烏分身の術'],
  ['susanoo-totsuka','Сусаноо: Меч Тоцука','Susanoo: Totsuka no Tsurugi','須佐能乎・十拳剣']
 ],
 pain:[
  ['bansho-tenin','Баншо Тенин','Banshō Ten’in','万象天引'],
  ['shinra-tensei','Шинра Тенсей','Shinra Tensei','神羅天征'],
  ['chibaku-tensei','Чибаку Тенсей','Chibaku Tensei','地爆天星']
 ],
 madara:[
  ['uchiha-gaeshi','Гунбай: Утиха гаэси','Uchiha Gaeshi','うちは返し','adaptation'],
  ['tengai-shinsei','Тэнгай Синсэй','Tengai Shinsei','天碍震星'],
  ['perfect-susanoo','Совершенный Сусаноо','Kanseitai Susanoo','完全体・須佐能乎']
 ],
 konan:[
  ['shikigami-spear','Танец Сикигами: бумажное копьё','Shikigami no Mai','式紙の舞','adaptation'],
  ['shikigami-bind','Танец Сикигами: бумажная ловушка','Shikigami no Mai','式紙の舞','adaptation'],
  null // Protected: no label override, cue, animation, timing or sound change.
 ]
};
const catalogue=Object.freeze(Object.fromEntries(Object.entries(entries).map(([fighter,moves])=>[
 fighter,Object.freeze(moves.map((move,slot)=>move&&Object.freeze({
  id:fighter+'/'+move[0],fighter,slot,label:move[1],romaji:move[2],ja:move[3],
  status:move[4]||'named',recordingFile:fighter+'-'+slot+'.mp3'
 })))
])));
function get(fighter,slot){
 return Object.hasOwn(catalogue,fighter)&&Number.isInteger(slot)&&slot>=0&&slot<=2?catalogue[fighter][slot]||null:null;
}
function cast(fighter,slot,side){
 const move=get(fighter,slot);
 if(!move||!['allyTeam','foeTeam'].includes(side))return null;
 const detail=Object.freeze({move,side});
 if(typeof root.CustomEvent==='function'&&typeof root.dispatchEvent==='function')
  root.dispatchEvent(new root.CustomEvent('arena:technique-cast',{detail}));
 return detail;
}
root.ArenaTechniques=Object.freeze({get,cast});
})(globalThis);

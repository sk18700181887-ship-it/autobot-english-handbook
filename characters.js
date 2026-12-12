import {moviePortraits} from './movie-portraits.generated.js';
import {movieCharacterById} from './movie-characters.js';

// New movie partners become selectable only after reviewed images are imported.
// The old SVG illustrations remain available for the explicitly cartoon 3D toys.
const originalCharacters = [
  {id:'bumblebee',name:'大黄蜂',en:'Bumblebee',role:'活力小队员',note:'一起勇敢说出第一句',color:'#ffc83d',secondary:'#343f57',portrait:'#fff0b6',pitch:1.12,type:'scout',family:'adventure',symbol:'ϟ'},
  {id:'optimus',name:'擎天柱',en:'Optimus Prime',role:'勇敢队长',note:'一步一步，我陪你完成',color:'#f16e63',secondary:'#417ee0',portrait:'#ffe3db',pitch:.83,type:'leader',family:'adventure',symbol:'★'},
  {id:'jazz',name:'爵士',en:'Jazz',role:'音乐好朋友',note:'跟着节奏，轻松开口',color:'#d5e8f0',secondary:'#467bcb',portrait:'#e3f2fd',pitch:1.02,type:'music',family:'creative',symbol:'♫'},
  {id:'ironhide',name:'铁皮',en:'Ironhide',role:'可靠守护者',note:'你试试看，我就在这里',color:'#e36e54',secondary:'#4e5d70',portrait:'#ffdfd1',pitch:.88,type:'guardian',family:'rescue',symbol:'◆'},
  {id:'ratchet',name:'救护车',en:'Ratchet',role:'温柔小医生',note:'说说今天的心情吧',color:'#9bcd72',secondary:'#f6f3d9',portrait:'#ebf5d5',pitch:1,type:'medic',family:'rescue',symbol:'✚'},
  {id:'arcee',name:'阿尔茜',en:'Arcee',role:'敏捷探险家',note:'新的冒险，我们一起去',color:'#ef89b6',secondary:'#7773c9',portrait:'#ffe4f2',pitch:1.15,type:'racer',family:'adventure',symbol:'♥'},
  {id:'wheeljack',name:'千斤顶',en:'Wheeljack',role:'奇思妙想家',note:'你的好点子，快告诉我',color:'#eceddf',secondary:'#51b3a2',portrait:'#e5f4e8',pitch:1.04,type:'inventor',family:'creative',symbol:'✦'},
  {id:'hotrod',name:'热破',en:'Hot Rod',role:'阳光冲锋手',note:'慢慢练，也能很厉害',color:'#f78943',secondary:'#d95d67',portrait:'#ffead0',pitch:1.08,type:'speed',family:'adventure',symbol:'☀'},
  {id:'hound',name:'探长',en:'Hound',role:'森林向导',note:'发现一个新词，就告诉我',color:'#89aa72',secondary:'#b9cb8a',portrait:'#e6eed9',pitch:.9,type:'ranger',family:'rescue',symbol:'♣'},
  {id:'mirage',name:'幻影',en:'Mirage',role:'好奇旅行家',note:'把你看见的世界说给我听',color:'#6db9e9',secondary:'#ecebe5',portrait:'#def2ff',pitch:1,type:'racer',family:'creative',symbol:'◇'},
];
const newMoviePartners=[
  {id:'sideswipe',name:'横炮',en:'Sideswipe',role:'敏捷滑行手',note:'和我一起找找方向',color:'#b7cbd8',secondary:'#566f87',portrait:'#e8f1f7',pitch:1.05,type:'racer',family:'adventure',symbol:'↗'},
  {id:'drift',name:'漂移',en:'Drift',role:'专注练习家',note:'慢慢来，我们一起进步',color:'#3f74b8',secondary:'#283a58',portrait:'#e4ecfa',pitch:.95,type:'leader',family:'adventure',symbol:'✦'},
  {id:'crosshairs',name:'准星',en:'Crosshairs',role:'机灵观察员',note:'仔细看看，你发现了什么',color:'#72b758',secondary:'#374b42',portrait:'#e9f3dc',pitch:1,type:'ranger',family:'creative',symbol:'◎'},
  {id:'jetfire',name:'天火',en:'Jetfire',role:'博学老伙伴',note:'给我讲讲你的新发现',color:'#5c626c',secondary:'#abb6bb',portrait:'#edf0f3',pitch:.87,type:'ranger',family:'creative',symbol:'✧'},
  {id:'dino',name:'迪诺',en:'Dino',role:'红色探险家',note:'带上好奇心，出发吧',color:'#db5f57',secondary:'#353f51',portrait:'#ffe6df',pitch:1.05,type:'racer',family:'adventure',symbol:'◇'},
  {id:'wheelie',name:'转轮',en:'Wheelie',role:'机灵小伙伴',note:'小小一句话，也很棒',color:'#6f9dc5',secondary:'#5a6880',portrait:'#e4f1fa',pitch:1.15,type:'scout',family:'creative',symbol:'☺'},
  {id:'grimlock',name:'钢索',en:'Grimlock',role:'勇敢守护者',note:'大胆说，我来守护你',color:'#8d897a',secondary:'#5c6670',portrait:'#eeeadd',pitch:.85,type:'guardian',family:'rescue',symbol:'◆'},
  {id:'stratosphere',name:'同温层',en:'Stratosphere',role:'天空旅行家',note:'说说你想去的地方',color:'#94926d',secondary:'#e5e1cc',portrait:'#f0eedc',pitch:.9,type:'inventor',family:'rescue',symbol:'✈'},
];
export function moviePortrait(id){
  const asset=Object.hasOwn(moviePortraits,id)?moviePortraits[id]:null;
  return asset&&/^\.\/assets\/movie-portraits\/[a-z0-9-]+\.(png|jpg|webp)$/i.test(asset.path)?asset:null;
}
export const characters=[...originalCharacters,...newMoviePartners.filter(c=>moviePortrait(c.id))].map(c=>({...c,movie:movieCharacterById[c.id]}));
export function portraitPath(id,{cartoon=false}={}) { return !cartoon&&moviePortrait(id)?moviePortrait(id).path:`./assets/cartoon/${id}.svg`; }

// Actual local 3D assets. Portrait availability never decides model support.
export const filmRobots = {
  bumblebee:{model:'./assets/robots/bumblebee-tlk.glb',label:'TLK · 游戏电影造型',kind:'game-port'},
  optimus:{model:'./assets/robots/optimus.glb',label:'最后的骑士 · 电影造型',kind:'community-model'},
  jazz:{model:'./assets/robots/jazz-film.glb',label:'2007 · 电影造型',kind:'game-port'},
  ironhide:{model:'./assets/robots/ironhide-film.glb',label:'月黑之时 · 电影造型',kind:'game-port'},
  ratchet:{model:'./assets/robots/ratchet-film.glb',label:'月黑之时 · 电影造型',kind:'game-port'},
  arcee:{model:'./assets/robots/arcee-film.glb',label:'卷土重来 · 单轮造型',kind:'game-adaptation'},
  wheeljack:{model:'./assets/robots/wheeljack-film.glb',label:'超能勇士崛起 · 本地复刻',kind:'teaching-reconstruction'},
  hotrod:{model:'./assets/robots/hotrod-film.glb',label:'最后的骑士 · 电影造型',kind:'game-port'},
  hound:{model:'./assets/robots/hound-film.glb',label:'电影系列 · 游戏电影造型',kind:'game-port'},
  mirage:{model:'./assets/robots/mirage-film.glb',label:'月黑之时 · Dino 幻影',kind:'game-port'},
};
export const filmRobotPortrait = id => `./assets/robots/portraits/${id}.webp?v=20261130-film-2`;

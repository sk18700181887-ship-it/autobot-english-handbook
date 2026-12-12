// Robot Medal Vault, Captain Rank progression, and family reward coupons.
// Pure, deterministic, browser + Node testable (zero DOM dependency).
import { buildLearningReport } from './learning-report.js';

export const MEDALS_SEEN_KEY = 'autobot-medals-seen-v1';
export const REWARDS_CLAIMED_KEY = 'autobot-rewards-claimed-v1';

export const CAPTAIN_RANKS = [
  { level: 1, title: '见习小队员', minXp: 0, icon: '🌱', color: '#78b88a' },
  { level: 2, title: '星光探险手', minXp: 40, icon: '⭐', color: '#f0b942' },
  { level: 3, title: '机甲修理师', minXp: 100, icon: '⚙', color: '#5fa4e6' },
  { level: 4, title: '勇敢领航员', minXp: 180, icon: '🚀', color: '#ec8968' },
  { level: 5, title: '汽车人小队长', minXp: 280, icon: '🛡️', color: '#a87ce6' },
  { level: 6, title: '赛博坦大英雄', minXp: 420, icon: '👑', color: '#e69f28' },
];

export const ROBOT_MEDALS = [
  {
    id: 'bumblebee-hello',
    robot: 'bumblebee',
    name: '大黄蜂破冰章',
    tier: 'bronze',
    tierLabel: '青铜',
    cheer: 'Hi, partner! 勇敢迈出第一步啦！',
    desc: '完成任意 1 次学习互动或今日热身步',
    href: './robot-lab.html?character=bumblebee&style=cartoon#robot-zone',
    eval: r => ({ progress: Math.min(1, r.summary.totalStars + r.summary.todayStepsDone + r.summary.labCommands + r.summary.speakTotal), target: 1 }),
  },
  {
    id: 'ratchet-body',
    robot: 'ratchet',
    name: '救护车全身体检章',
    tier: 'silver',
    tierLabel: '白银',
    cheer: 'Head to feet! 6 个部位全都认识啦！',
    desc: '在维修站累计探索全部 6 个身体部位',
    href: './robot-lab.html?character=ratchet&style=cartoon#robot-zone',
    eval: r => ({ progress: r.summary.coveredParts, target: 6 }),
  },
  {
    id: 'wheeljack-fixer',
    robot: 'wheeljack',
    name: '千斤顶巧手维修章',
    tier: 'silver',
    tierLabel: '白银',
    cheer: 'You fixed it! 第一次三步维修大成功！',
    desc: '完成第 1 轮三步维修冒险',
    href: './robot-lab.html?character=wheeljack&style=cartoon&adventure=1#robot-zone',
    eval: r => ({ progress: r.summary.advTotal, target: 1 }),
  },
  {
    id: 'hotrod-drag',
    robot: 'hotrod',
    name: '热破神手装回章',
    tier: 'gold',
    tierLabel: '黄金',
    cheer: 'Click! 亲手拖回零件太精准了！',
    desc: '在维修冒险中亲手 3D 拖拽装回零件 1 次',
    href: './robot-lab.html?character=hotrod&style=cartoon&adventure=1#robot-zone',
    eval: r => ({ progress: r.summary.advDrag, target: 1 }),
  },
  {
    id: 'jazz-speaker',
    robot: 'jazz',
    name: '爵士节奏开口章',
    tier: 'silver',
    tierLabel: '白银',
    cheer: 'Cool rhythm! 开口互动越来越顺啦！',
    desc: '口语对话或维修指令累计完成 5 次',
    href: './?character=jazz',
    eval: r => ({ progress: r.summary.speakTotal + r.summary.labCommands, target: 5 }),
  },
  {
    id: 'optimus-voice',
    robot: 'optimus',
    name: '擎天柱勇敢发声章',
    tier: 'gold',
    tierLabel: '黄金',
    cheer: 'Autobots, roll out! 你的英语口令真响亮！',
    desc: '用英文语音或口令完成至少 1 次互动/装回',
    href: './robot-lab.html?character=optimus&style=cartoon#robot-zone',
    eval: (r, raw) => {
      const voiceTotal = (Number(raw.lab?.counts?.voice) || 0)
        + (Number(raw.speaking?.counts?.voice) || 0)
        + r.summary.advVoice;
      return { progress: voiceTotal, target: 1 };
    },
  },
  {
    id: 'arcee-crew',
    robot: 'arcee',
    name: '阿尔茜好友召集章',
    tier: 'silver',
    tierLabel: '白银',
    cheer: 'Team up! 交到好多汽车人好朋友啦！',
    desc: '在 3D 维修站认识 3 位不同汽车人伙伴',
    href: './robot-lab.html?character=arcee&style=cartoon#robot-zone',
    eval: r => ({ progress: r.summary.exploredFriends, target: 3 }),
  },
  {
    id: 'hound-handbook',
    robot: 'hound',
    name: '探长冒险手册章',
    tier: 'silver',
    tierLabel: '白银',
    cheer: 'Mission complete! 手册冒险成功打卡！',
    desc: '完成至少 1 周《12 周学习手册》任务',
    href: './handbook.html?week=1',
    eval: r => ({ progress: r.summary.handbookMissions, target: 1 }),
  },
  {
    id: 'mirage-cycle',
    robot: 'mirage',
    name: '幻影满分小太阳章',
    tier: 'gold',
    tierLabel: '黄金',
    cheer: 'Three steps done! 今日玩学大满贯！',
    desc: '单日完成今日 3 步玩学计划（热身+动手+开口）',
    href: './robot-lab.html?character=mirage&style=cartoon#robot-zone',
    eval: r => ({ progress: r.summary.todayStepsDone, target: 3 }),
  },
  {
    id: 'ironhide-streak',
    robot: 'ironhide',
    name: '铁皮坚持守护章',
    tier: 'gold',
    tierLabel: '黄金',
    cheer: 'Strong habit! 每天一点点最厉害！',
    desc: '连续学习打卡 3 天，或手册点亮 5 天脚印星',
    href: './handbook.html?week=2',
    eval: r => ({ progress: Math.max(r.summary.streak, Math.floor(r.summary.handbookDays * 3 / 5)), target: 3 }),
  },
  {
    id: 'grimlock-master',
    robot: 'grimlock',
    name: '钢索百战维修王',
    tier: 'rainbow',
    tierLabel: '彩虹',
    cheer: 'ROAR! 超级维修大师非你莫属！',
    desc: '累计完成 5 轮三步维修冒险',
    href: './robot-lab.html?character=grimlock&style=cartoon&adventure=1#robot-zone',
    eval: r => ({ progress: r.summary.advTotal, target: 5 }),
  },
  {
    id: 'stratosphere-legend',
    robot: 'stratosphere',
    name: '同温层星际全勤王',
    tier: 'rainbow',
    tierLabel: '彩虹',
    cheer: 'Fly high! 真正的英语小队长起飞啦！',
    desc: '累计获得 20 颗学习小星星',
    href: './handbook.html?week=1',
    eval: r => ({ progress: r.summary.totalStars, target: 20 }),
  },
];

export const FAMILY_COUPONS = [
  { id: 'story-night', stars: 3, icon: '📖', title: '睡前故事点播券', desc: '今晚由小队长指定一本绘本或故事！' },
  { id: 'sticker-pick', stars: 8, icon: '🌟', title: '超级贴纸奖章券', desc: '和爸爸妈妈击掌，挑选 1 张喜欢的贴纸！' },
  { id: 'park-play', stars: 15, icon: '🎢', title: '小小队长游乐券', desc: '周末优先决定 20 分钟亲子游戏或公园玩耍！' },
  { id: 'hero-cert', stars: 30, icon: '🏆', title: '家庭小队长荣誉奖状', desc: '大声表扬坚持学习，颁发家庭手绘小队长奖状！' },
];

export function evaluateRewards(stores = {}, now = new Date()) {
  const report = buildLearningReport(stores, now);
  const s = report.summary;

  const medals = ROBOT_MEDALS.map(def => {
    const rawEval = def.eval(report, stores);
    const target = Math.max(1, Number(rawEval.target) || 1);
    const progress = Math.max(0, Number(rawEval.progress) || 0);
    const unlocked = progress >= target;
    const percent = Math.min(100, Math.round((progress / target) * 100));
    return {
      id: def.id,
      robot: def.robot,
      name: def.name,
      tier: def.tier,
      tierLabel: def.tierLabel,
      cheer: def.cheer,
      desc: def.desc,
      href: def.href,
      progress: Math.min(progress, target),
      rawProgress: progress,
      target,
      percent,
      unlocked,
    };
  });

  const unlockedCount = medals.filter(m => m.unlocked).length;
  const xp = s.totalStars * 8
    + s.advTotal * 18
    + s.coveredParts * 6
    + s.exploredFriends * 5
    + s.handbookMissions * 20
    + s.speakingCompleted * 15
    + unlockedCount * 15;

  let rank = CAPTAIN_RANKS[0];
  let nextRank = CAPTAIN_RANKS[1] || null;
  for (let i = 0; i < CAPTAIN_RANKS.length; i++) {
    if (xp >= CAPTAIN_RANKS[i].minXp) {
      rank = CAPTAIN_RANKS[i];
      nextRank = CAPTAIN_RANKS[i + 1] || null;
    }
  }
  const rankPercent = nextRank
    ? Math.min(100, Math.round(((xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100))
    : 100;

  const coupons = FAMILY_COUPONS.map(c => ({
    ...c,
    available: s.totalStars >= c.stars,
    remainingStars: Math.max(0, c.stars - s.totalStars),
  }));

  // Closest locked medal to encourage next action
  const nextGoalMedal = medals
    .filter(m => !m.unlocked)
    .sort((a, b) => b.percent - a.percent)[0] || null;

  return {
    report,
    xp,
    rank,
    nextRank,
    rankPercent,
    medals,
    unlockedCount,
    totalMedals: medals.length,
    nextGoalMedal,
    coupons,
  };
}

export function detectNewlyUnlocked(seenIds = [], evaluated) {
  const seen = new Set(Array.isArray(seenIds) ? seenIds : []);
  return (evaluated?.medals || []).filter(m => m.unlocked && !seen.has(m.id));
}

export function readSeenMedals() {
  try {
    const raw = JSON.parse(localStorage.getItem(MEDALS_SEEN_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveSeenMedals(ids) {
  try {
    localStorage.setItem(MEDALS_SEEN_KEY, JSON.stringify([...new Set(ids)]));
  } catch {}
}

export function readClaimedCoupons() {
  try {
    const raw = JSON.parse(localStorage.getItem(REWARDS_CLAIMED_KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch {
    return {};
  }
}

export function saveClaimedCoupons(map) {
  try {
    localStorage.setItem(REWARDS_CLAIMED_KEY, JSON.stringify(map || {}));
  } catch {}
}

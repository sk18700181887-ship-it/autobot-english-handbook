// Unified privacy-safe local learning record aggregator & tailored coaching recommendations.
// Browser + Node testable (zero DOM dependency).
import { todayKey, stageForWeek, calculateStreak, sanitizeCycle } from './learning-cycle.js';

const ALL_PARTS = [
  { id: 'head', en: 'Head', zh: '头部' },
  { id: 'chest', en: 'Chest', zh: '胸甲' },
  { id: 'arms', en: 'Arms', zh: '手臂' },
  { id: 'hands', en: 'Hands', zh: '双手' },
  { id: 'legs', en: 'Legs', zh: '双腿' },
  { id: 'feet', en: 'Feet', zh: '双脚' },
];

const SCENE_LABELS = {
  base: '童趣工坊',
  city: '城市巡逻',
  garage: '维修车间',
  forest: '森林营地',
  space: '星空任务',
  celebration: '庆典派对',
  rescue: '勇敢救援',
};

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

export function buildLearningReport(stores = {}, now = new Date()) {
  const cycle = sanitizeCycle(stores.cycle || {});
  const handbook = stores.handbook && typeof stores.handbook === 'object' ? stores.handbook : {};
  const lab = stores.lab && typeof stores.lab === 'object' ? stores.lab : {};
  const adventures = Array.isArray(stores.adventures) ? stores.adventures.filter(Boolean) : [];
  const speaking = stores.speaking && typeof stores.speaking === 'object' ? stores.speaking : {};
  const totalCharacters = Number(stores.totalCharacters) || 18;

  // 1. Handbook summary
  const lastWeek = Math.max(1, Math.min(12, Number(handbook.lastWeek) || 1));
  const stage = stageForWeek(lastWeek);
  const handbookMissions = Array.isArray(handbook.missions) ? [...new Set(handbook.missions)] : [];
  let handbookDays = 0;
  let handbookActiveWeeks = 0;
  if (handbook.days && typeof handbook.days === 'object') {
    for (const arr of Object.values(handbook.days)) {
      if (!Array.isArray(arr)) continue;
      const count = arr.filter(Boolean).length;
      handbookDays += count;
      if (count > 0) handbookActiveWeeks++;
    }
  }
  const weeksTouched = Math.max(handbookActiveWeeks, handbookMissions.length);

  // 2. Robot lab summary
  const exploredMap = lab.explored && typeof lab.explored === 'object' ? lab.explored : {};
  const exploredFriends = Object.values(exploredMap).filter(a => Array.isArray(a) && a.length > 0).length;
  const partCounts = Object.fromEntries(ALL_PARTS.map(p => [p.id, 0]));
  for (const list of Object.values(exploredMap)) {
    if (!Array.isArray(list)) continue;
    for (const part of list) if (Object.hasOwn(partCounts, part)) partCounts[part]++;
  }
  const coveredParts = ALL_PARTS.filter(p => partCounts[p.id] > 0);
  const missingParts = ALL_PARTS.filter(p => partCounts[p.id] === 0);
  const labBadges = Array.isArray(lab.badges) ? lab.badges.length : 0;
  const labVoice = Number(lab.counts?.voice) || 0;
  const labTyped = Number(lab.counts?.typed) || 0;
  const labChoice = Number(lab.counts?.choice) || 0;
  const labCommands = labVoice + labTyped + labChoice;

  // 3. Adventures summary
  const advTotal = adventures.length;
  const advDrag = adventures.filter(a => a.method === 'drag').length;
  const advVoice = adventures.filter(a => a.method === 'voice' || a.method === 'command').length;
  const advButton = adventures.filter(a => a.method === 'button').length;
  const advHints = adventures.reduce((sum, a) => sum + (Number(a.hints) || 0), 0);
  const advAvgHints = advTotal ? +(advHints / advTotal).toFixed(2) : 0;

  // 4. Speaking club summary
  const speakingCompleted = Array.isArray(speaking.completed) ? speaking.completed.length : 0;
  const speakVoice = Number(speaking.counts?.voice) || 0;
  const speakTyped = Number(speaking.counts?.typed) || 0;
  const speakChoice = Number(speaking.counts?.choice) || 0;
  const speakTotal = Number(speaking.counts?.total) || (speakVoice + speakTyped + speakChoice);

  // 5. Recent 7-day calendar & streak
  const last7Days = [];
  const weekdayNames = ['日', '一', '二', '三', '四', '五', '六'];
  let activeDays7 = 0;
  let totalStars = 0;
  for (const entry of Object.values(cycle.days)) totalStars += Number(entry.stars) || 0;
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const key = todayKey(d);
    const cycleDay = cycle.days[key];
    const speakTurns = Number(speaking.days?.[key]) || 0;
    const advDayCount = adventures.filter(a => a.date === key).length;
    const active = Boolean((cycleDay && (cycleDay.done.length > 0 || cycleDay.stars > 0)) || speakTurns > 0 || advDayCount > 0);
    if (active) activeDays7++;
    last7Days.push({
      date: key,
      label: offset === 0 ? '今天' : `周${weekdayNames[d.getDay()]}`,
      stars: (cycleDay?.stars || 0) + advDayCount + (speakTurns > 0 ? 1 : 0),
      stepsDone: cycleDay?.done?.length || 0,
      active,
    });
  }
  const streak = calculateStreak(cycle, now);
  const todayEntry = cycle.days[todayKey(now)] || { done: [], stars: 0 };

  // 6. Four-dimension participation bars (clearly framed as participation, NOT exam score)
  const listeningScore = clamp(
    (coveredParts.length / 6) * 55 +
    Math.min(advTotal, 6) * 6 +
    (advTotal > 0 && advAvgHints <= 1 ? 9 : 0)
  );
  const handsOnScore = clamp(
    Math.min(exploredFriends, 6) * 7 +
    Math.min(advTotal, 5) * 8 +
    (advDrag > 0 ? 18 : 0)
  );
  const speakingScore = clamp(
    Math.min(speakingCompleted, 6) * 8 +
    Math.min(speakTotal + labCommands, 12) * 3 +
    (speakVoice + labVoice + advVoice > 0 ? 16 : 0)
  );
  const habitScore = clamp(
    activeDays7 * 11 +
    Math.min(streak, 5) * 4 +
    Math.min(weeksTouched, 4) * 3
  );

  const dimensions = [
    { id: 'listening', name: '听音与部位认知', score: listeningScore, color: '#59b583', detail: `已覆盖 ${coveredParts.length}/6 个身体部位 · 完成 ${advTotal} 轮听音冒险` },
    { id: 'handson', name: '动手探索与专注', score: handsOnScore, color: '#f2b844', detail: `已认识 ${exploredFriends}/${totalCharacters} 位伙伴 · 拖拽装回 ${advDrag} 次` },
    { id: 'speaking', name: '勇敢开口与表达', score: speakingScore, color: '#5fa4e6', detail: `口语任务 ${speakingCompleted}/12 主题 · 指令/对话 ${speakTotal + labCommands} 次` },
    { id: 'habit', name: '学习周期与习惯', score: habitScore, color: '#eb886b', detail: `近 7 天活跃 ${activeDays7} 天 · 连续打卡 ${streak} 天 · 12 周足迹 ${weeksTouched} 周` },
  ];

  // 7. Personalized, grounded improvement recommendations
  const recommendations = [];

  if (missingParts.length > 0) {
    const names = missingParts.slice(0, 3).map(p => `${p.en}(${p.zh})`).join('、');
    recommendations.push({
      tag: '部位查漏补缺',
      priority: 'high',
      title: `还有 ${missingParts.length} 个身体部位没点亮：${names}`,
      body: `建议在维修站开启“儿童专注模式”，用卡通 3D 伙伴边点边跟读 ${missingParts[0].en}，再试着把对应部位拆开装回一次。`,
      actionLabel: '去维修站认识新部位 →',
      href: `./robot-lab.html?character=bumblebee&style=cartoon&scene=base#robot-zone`,
    });
  }

  if (advTotal === 0) {
    recommendations.push({
      tag: '开启互动游戏',
      priority: 'high',
      title: '还没体验过“三步维修冒险”小游戏',
      body: '6 岁孩子通过“听音找部位 → 动手拖回零件 → 找颜色电池”的游戏闭环，比单纯点读注意力更集中。',
      actionLabel: '玩第一轮三步冒险 ϟ',
      href: `./robot-lab.html?character=bumblebee&style=cartoon&scene=forest&adventure=1#robot-zone`,
    });
  } else if (advDrag === 0 && advButton > 0) {
    recommendations.push({
      tag: '手眼协调升级',
      priority: 'medium',
      title: '试着亲手把 3D 零件拖回金色圆环',
      body: `目前已用按钮完成 ${advButton} 次装回。下次可以引导孩子按住零件慢慢拖到圆环变金色再松手，边拖边说出英文部位词，记忆更深刻。`,
      actionLabel: '挑战亲手拖拽装回 →',
      href: `./robot-lab.html?character=hotrod&style=cartoon&scene=garage&adventure=1#robot-zone`,
    });
  } else if (advAvgHints >= 1.5) {
    recommendations.push({
      tag: '听力慢节奏巩固',
      priority: 'medium',
      title: '听音任务提示用得稍多，建议“先慢听两遍再动手”',
      body: `近期冒险平均每轮使用提示 ${advAvgHints} 次。可以鼓励孩子先点“再听一次”复述关键词（如 head / green），再看画面找答案。`,
      actionLabel: '去手册玩闪电听词 →',
      href: `./handbook.html?week=${lastWeek}`,
    });
  }

  const totalVoiceCount = speakVoice + labVoice + advVoice;
  const totalInteractCount = speakTotal + labCommands;
  if (totalInteractCount >= 3 && totalVoiceCount === 0) {
    recommendations.push({
      tag: '从点选迈向开口',
      priority: 'medium',
      title: '点选很熟练啦，可以鼓励孩子“先说一个词再点”',
      body: '孩子目前主要通过点选和按钮互动。家长可以先示范说半句（例如 “This is his…”），让孩子接出最后一个词，降低害羞感。',
      actionLabel: '去口语基地聊两句 →',
      href: `./?character=bumblebee`,
    });
  }

  if (activeDays7 < 3) {
    recommendations.push({
      tag: `${stage.range} · ${stage.title}`,
      priority: 'medium',
      title: '建立“每天 5–15 分钟固定小节奏”更容易坚持',
      body: `近 7 天活跃 ${activeDays7} 天。当前处于【${stage.title}】（重点：${stage.focus}），建议晚饭后或睡前开启“5 分钟小太阳”，哪怕只听 3 个词也点亮一颗脚印星！`,
      actionLabel: `继续第 ${lastWeek} 周学习 →`,
      href: `./handbook.html?week=${lastWeek}`,
    });
  }

  if (recommendations.length < 3) {
    const nextWeek = Math.min(12, lastWeek + (handbookMissions.includes(lastWeek) ? 1 : 0));
    recommendations.push({
      tag: `${stage.range} · 周期进阶`,
      priority: 'low',
      title: `保持很棒的势头！下一步推进第 ${nextWeek} 周并搭配间隔复习`,
      body: '每周开始前先点 3 张间隔复习词卡温故知新，再在“闪电听词寻宝”连对 3 题，最后带喜欢的伙伴去 3D 维修站冒险收尾。',
      actionLabel: `翻开第 ${nextWeek} 周手册 →`,
      href: `./handbook.html?week=${nextWeek}`,
    });
  }

  // 8. Recent timeline entries (most recent 6)
  const timeline = [];
  for (const adv of [...adventures].slice(-6).reverse()) {
    const methodZh = { drag: '拖拽装回', voice: '语音口令', command: '文字口令', button: '按钮装回' }[adv.method] || '协作完成';
    timeline.push({
      date: adv.date || todayKey(now),
      icon: '⚙',
      title: `维修冒险 · ${SCENE_LABELS[adv.scene] || adv.scene}`,
      detail: `伙伴 ${adv.character} · ${methodZh} · 尝试 ${adv.attempts} 次 / 提示 ${adv.hints} 次`,
    });
  }
  if (handbookMissions.length) {
    const latestWeek = Math.max(...handbookMissions);
    timeline.push({
      date: todayKey(now),
      icon: '📖',
      title: `学习手册 · 已完成 ${handbookMissions.length} 周任务`,
      detail: `最近完成第 ${latestWeek} 周 · 累计点亮 ${handbookDays} 天脚印星`,
    });
  }
  if (speakingCompleted > 0) {
    timeline.push({
      date: todayKey(now),
      icon: '🎤',
      title: `口语基地 · 完成 ${speakingCompleted} / 12 个主题`,
      detail: `累计对话互动 ${speakTotal} 次（语音 ${speakVoice} · 点选 ${speakChoice} · 打字 ${speakTyped}）`,
    });
  }

  return {
    generatedDate: todayKey(now),
    stage,
    lastWeek,
    summary: {
      totalStars: totalStars + handbookDays + advTotal,
      streak,
      activeDays7,
      todayStepsDone: todayEntry.done.length,
      weeksTouched,
      handbookMissions: handbookMissions.length,
      handbookDays,
      exploredFriends,
      totalCharacters,
      coveredParts: coveredParts.length,
      labBadges,
      labCommands,
      advTotal,
      advDrag,
      advVoice,
      advButton,
      advHints,
      speakingCompleted,
      speakTotal,
    },
    last7Days,
    dimensions,
    recommendations: recommendations.slice(0, 4),
    timeline: timeline.slice(0, 6),
  };
}

export function formatReportText(report) {
  const s = report.summary;
  const lines = [
    '==============================',
    '小小汽车人 · 孩子学习记录与提高建议',
    '==============================',
    `导出日期：${report.generatedDate}`,
    `当前学习周期：第 ${report.lastWeek} 周（${report.stage.range} · ${report.stage.title}）`,
    `阶段重点：${report.stage.focus}`,
    '',
    '【一、学习总览】',
    `- 累计小星星：${s.totalStars} 颗（近 7 天活跃 ${s.activeDays7} 天，连续打卡 ${s.streak} 天）`,
    `- 12 周学习手册：已有足迹 ${s.weeksTouched}/12 周，完成任务 ${s.handbookMissions} 周，脚印星 ${s.handbookDays} 颗`,
    `- 3D 伙伴维修站：认识 ${s.exploredFriends}/${s.totalCharacters} 位伙伴，覆盖 ${s.coveredParts}/6 个身体部位，探索徽章 ${s.labBadges} 枚`,
    `- 三步维修冒险：完成 ${s.advTotal} 轮（拖拽 ${s.advDrag} · 口令 ${s.advVoice} · 按钮 ${s.advButton} · 提示 ${s.advHints} 次）`,
    `- 口语对话基地：完成 ${s.speakingCompleted}/12 主题，对话互动 ${s.speakTotal} 次`,
    '',
    '【二、四维参与度观察（非发音评分）】',
    ...report.dimensions.map(d => `- ${d.name}：${d.score}%（${d.detail}）`),
    '',
    '【三、个性化提高建议】',
    ...report.recommendations.map((r, i) => `${i + 1}. [${r.tag}] ${r.title}\n   ${r.body}`),
    '',
    '说明：本报告仅汇总当前浏览器内的本地互动记录，不上传任何隐私数据，也不代表标准化英语或发音考试成绩。',
  ];
  return lines.join('\n') + '\n';
}

export function readAllLocalStores() {
  const parse = (k, fallback) => {
    try {
      const v = JSON.parse(localStorage.getItem(k));
      return v ?? fallback;
    } catch {
      return fallback;
    }
  };
  return {
    cycle: parse('autobot-learning-cycle-v1', {}),
    handbook: parse('autobot-junior-handbook-v1', {}),
    lab: parse('autobot-robot-lab-v1', {}),
    adventures: parse('autobot-repair-adventures-v1', []),
    speaking: parse('autobot-speaking-club-v1', {}),
    totalCharacters: 18,
  };
}

// Pure learning-cycle state & spaced-review helper (browser + Node testable).
export const CYCLE_STORAGE_KEY = 'autobot-learning-cycle-v1';

export const DAILY_STEPS = [
  { id: 'warmup', label: '热身听词', minutes: 3, icon: '👂', tip: '先听 3 个英语词，或打个招呼热身' },
  { id: 'play', label: '动手玩学', minutes: 7, icon: '⚙', tip: '摸一摸 3D 部位，或玩一轮维修冒险' },
  { id: 'speak', label: '勇敢开口', minutes: 5, icon: '✦', tip: '说一句短口令、拍手唱或完成对话' },
];

export function stageForWeek(weekId) {
  const n = Math.max(1, Math.min(12, Number(weekId) || 1));
  if (n <= 4) return { stage: 1, title: '萌芽破冰期', range: '第 1–4 周', focus: '听清声音 + 勇敢蹦出 1 个词', color: '#e6a83a' };
  if (n <= 8) return { stage: 2, title: '日常表达期', range: '第 5–8 周', focus: '短句接话 + 动作互动', color: '#5f9a74' };
  return { stage: 3, title: '小小任务期', range: '第 9–12 周', focus: '情境问答 + 自主完成小任务', color: '#4d7fb2' };
}

export function todayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeCycle(raw) {
  const out = { days: {}, focusMode: false };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (typeof raw.focusMode === 'boolean') out.focusMode = raw.focusMode;
  if (raw.days && typeof raw.days === 'object') {
    const validStepIds = new Set(DAILY_STEPS.map(s => s.id));
    const entries = Object.entries(raw.days)
      .filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && v && typeof v === 'object')
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30);
    for (const [day, val] of entries) {
      const done = Array.isArray(val.done) ? [...new Set(val.done.filter(s => validStepIds.has(s)))] : [];
      const stars = Number.isInteger(val.stars) && val.stars >= 0 ? Math.min(99, val.stars) : done.length;
      out.days[day] = { done, stars };
    }
  }
  return out;
}

export function markCycleStep(data, stepId, date = new Date()) {
  const state = sanitizeCycle(data);
  if (!DAILY_STEPS.some(s => s.id === stepId)) return { state, added: false };
  const key = todayKey(date);
  const entry = state.days[key] ? { done: [...state.days[key].done], stars: state.days[key].stars } : { done: [], stars: 0 };
  const added = !entry.done.includes(stepId);
  if (added) {
    entry.done.push(stepId);
    entry.stars = Math.min(99, entry.stars + 1);
  }
  state.days[key] = entry;
  return { state, added };
}

export function addCycleStar(data, count = 1, date = new Date()) {
  const state = sanitizeCycle(data);
  const key = todayKey(date);
  const entry = state.days[key] ? { done: [...state.days[key].done], stars: state.days[key].stars } : { done: [], stars: 0 };
  entry.stars = Math.min(99, entry.stars + Math.max(1, Number(count) || 1));
  state.days[key] = entry;
  return state;
}

export function calculateStreak(data, date = new Date()) {
  const state = sanitizeCycle(data);
  let streak = 0;
  const cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  for (let i = 0; i < 30; i++) {
    const key = todayKey(cursor);
    const entry = state.days[key];
    if (entry && (entry.done.length > 0 || entry.stars > 0)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      // Allow checking streak up to yesterday if today hasn't started yet
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function pickSpacedReviewWords(weeks, currentWeekId, limit = 3) {
  if (!Array.isArray(weeks) || !weeks.length) return [];
  const current = Number(currentWeekId) || 1;
  // Spaced intervals: 1 week ago, 3 weeks ago, 7 weeks ago
  const candidateIds = [current - 1, current - 3, current - 7].filter(id => id >= 1);
  const seen = new Set();
  const picked = [];
  for (const id of candidateIds) {
    const week = weeks.find(w => Number(w.id) === id);
    if (!week?.words?.length) continue;
    for (const w of week.words) {
      const key = String(w.en || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      picked.push({ en: w.en, zh: w.zh, fromWeek: week.id });
      if (picked.length >= limit) return picked;
      break; // take 1 representative word per interval week first
    }
  }
  // Fill remaining slots from previous week if needed
  const prev = weeks.find(w => Number(w.id) === current - 1);
  if (prev?.words?.length) {
    for (const w of prev.words) {
      const key = String(w.en || '').toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      picked.push({ en: w.en, zh: w.zh, fromWeek: prev.id });
      if (picked.length >= limit) break;
    }
  }
  return picked;
}

export function readCycleStorage() {
  try {
    return sanitizeCycle(JSON.parse(localStorage.getItem(CYCLE_STORAGE_KEY) || '{}'));
  } catch {
    return sanitizeCycle({});
  }
}

export function saveCycleStorage(state) {
  try {
    localStorage.setItem(CYCLE_STORAGE_KEY, JSON.stringify(sanitizeCycle(state)));
  } catch { /* ignore storage quota errors */ }
}

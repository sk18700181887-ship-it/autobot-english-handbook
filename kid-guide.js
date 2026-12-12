import {
  DAILY_STEPS,
  todayKey,
  readCycleStorage,
  saveCycleStorage,
  markCycleStep,
  addCycleStar,
  calculateStreak,
} from './learning-cycle.js';
import { createKidSfx } from './kid-sfx.js';
import { characters } from './characters.js';

// Progressive enhancement for Robot Lab: daily 15-min cycle bar, 5-min focus timer,
// child focus mode toggle, gentle spotlight guidance, and cartoon buddy coach.
if (new URLSearchParams(location.search).get('embed') !== 'handbook') {
  const sfx = createKidSfx();
  const byId = Object.fromEntries(characters.map(c => [c.id, c]));
  let cycle = readCycleStorage();
  let timerId = null;
  let remainingSec = 300;
  let idleTimer = null;
  let coachCollapsed = false;

  const main = document.querySelector('main.lab-layout');
  if (main) {
    // 1. Insert Daily Learning Cycle & Focus Mode bar
    const bar = document.createElement('section');
    bar.id = 'kid-cycle-bar';
    bar.className = 'kid-cycle-bar';
    bar.setAttribute('aria-label', '今日儿童专注学习周期');
    bar.innerHTML = `
      <div class="kid-cycle-head">
        <span class="kid-cycle-sun" aria-hidden="true">☀</span>
        <div>
          <b id="kid-cycle-title">今日 15 分钟玩学计划</b>
          <small id="kid-cycle-meta">按小节奏慢慢来，每步点亮一颗星</small>
        </div>
      </div>
      <div class="kid-cycle-steps" id="kid-cycle-steps" role="list"></div>
      <div class="kid-cycle-controls">
        <button id="kid-focus-toggle" class="kid-pill-btn" type="button" aria-pressed="false">◎ 儿童专注模式</button>
        <button id="kid-cartoon-quick" class="kid-pill-btn is-cartoon-cta" type="button">★ 儿童卡通模式</button>
        <button id="kid-timer-btn" class="kid-pill-btn" type="button" aria-pressed="false">◷ 5分钟小太阳</button>
        <button id="kid-medals-btn" class="medal-nav-btn" type="button" data-open-medal-vault>🏅 勋章墙 <span class="medal-nav-count" data-medal-badge-count>0/12</span></button>
        <button id="kid-report-btn" class="kid-pill-btn" type="button" data-open-learning-report>📊 学习记录与建议</button>
        <button id="kid-sfx-btn" class="kid-pill-btn" type="button" aria-pressed="false">🔔 音效开</button>
      </div>
    `;
    main.parentNode.insertBefore(bar, main);

    // 2. Insert Floating Cartoon Buddy Coach
    const coach = document.createElement('aside');
    coach.id = 'kid-coach';
    coach.className = 'kid-coach';
    coach.setAttribute('aria-label', '卡通伙伴学习向导');
    coach.innerHTML = `
      <div class="kid-coach-bubble" role="status" aria-live="polite">
        <b id="kid-coach-name">大黄蜂小向导 · 卡通引导</b>
        <p id="kid-coach-text">点一下「接受任务，出发！」或「和伙伴打招呼」，我们开始今天的 3 步小冒险吧！</p>
        <div class="kid-coach-actions">
          <button id="kid-coach-next-tip" type="button">带我玩下一步 →</button>
          <button id="kid-coach-hide" type="button">先收起</button>
        </div>
      </div>
      <button id="kid-coach-avatar" class="kid-coach-avatar" type="button" aria-label="展开或收起卡通伙伴引导">
        <img id="kid-coach-img" src="./assets/cartoon/bumblebee.svg" alt="卡通向导头像">
      </button>
    `;
    document.body.append(coach);

    const $ = id => document.getElementById(id);

    function currentCharacter() {
      const id = window.robotLab?.character || new URLSearchParams(location.search).get('character') || 'bumblebee';
      return byId[id] || byId.bumblebee;
    }

    function clearSpotlight() {
      for (const el of document.querySelectorAll('.kid-spotlight')) el.classList.remove('kid-spotlight');
    }

    function spotlight(selector) {
      clearSpotlight();
      const target = document.querySelector(selector);
      if (target && !target.hidden) target.classList.add('kid-spotlight');
    }

    function renderCycle() {
      const key = todayKey();
      const entry = cycle.days[key] || { done: [], stars: 0 };
      const streak = calculateStreak(cycle);
      $('kid-cycle-steps').innerHTML = DAILY_STEPS.map(step => {
        const done = entry.done.includes(step.id);
        return `<span class="kid-cycle-step ${done ? 'is-done' : ''}" role="listitem" title="${step.tip}"><i>${done ? '✓' : step.icon}</i>${step.label}<small>${step.minutes}分</small></span>`;
      }).join('');
      const completedCount = entry.done.length;
      $('kid-cycle-title').textContent = completedCount === 3
        ? '★ 今日 3 步玩学周期已完成！'
        : `今日 15 分钟玩学计划 · ${completedCount} / 3 步`;
      $('kid-cycle-meta').textContent = `今日小星星 ${entry.stars} 颗${streak > 0 ? ` · 连续打卡 ${streak} 天` : ''} · 不急不躁，开心开口`;
      document.documentElement.classList.toggle('kid-focus-mode', Boolean(cycle.focusMode));
      $('kid-focus-toggle').setAttribute('aria-pressed', String(Boolean(cycle.focusMode)));
      $('kid-focus-toggle').textContent = cycle.focusMode ? '◎ 退出专注模式' : '◎ 儿童专注模式';
      $('kid-sfx-btn').setAttribute('aria-pressed', String(sfx.muted));
      $('kid-sfx-btn').textContent = sfx.muted ? '🔇 音效关' : '🔔 音效开';
      const isCartoon = document.documentElement.dataset.modelStyle === 'cartoon';
      $('kid-cartoon-quick').textContent = isCartoon ? '★ 正在卡通模式' : '★ 切儿童卡通版';
    }

    function updateCoach(customText = null, highlightSelector = null) {
      const c = currentCharacter();
      $('kid-coach-name').textContent = `${c.name}小向导 · 一步一步玩`;
      const imgPath = `./assets/cartoon/${c.id}.svg`;
      if ($('kid-coach-img').getAttribute('src') !== imgPath) $('kid-coach-img').setAttribute('src', imgPath);
      if (customText) {
        $('kid-coach-text').textContent = customText;
      } else {
        const phase = window.robotLab?.adventure?.phase || 'idle';
        if (phase === 'listen') {
          $('kid-coach-text').textContent = '第 1 步：竖起小耳朵听英语，点一下伙伴对应的身体部位！';
          highlightSelector = '.part-grid';
        } else if (phase === 'repair') {
          $('kid-coach-text').textContent = '第 2 步：把拆开的零件拖到金色圆环松手，或点「帮我装回零件」哦！';
          highlightSelector = '#adventure-repair';
        } else if (phase === 'energy') {
          $('kid-coach-text').textContent = '第 3 步：转一转 3D 场景找指定颜色电池，或点下方颜色按钮！';
          highlightSelector = '#adventure-colors';
        } else if (phase === 'complete') {
          $('kid-coach-text').textContent = `太棒啦！和${c.name}击个掌，再来一轮或去口语冒险吧！`;
          highlightSelector = '#adventure-start';
        } else {
          const entry = cycle.days[todayKey()] || { done: [] };
          if (!entry.done.includes('warmup')) {
            $('kid-coach-text').textContent = `先点「和伙伴打招呼」听${c.name}问好，开启今日第 1 步热身吧！`;
            highlightSelector = '#wave-hello';
          } else if (!entry.done.includes('play')) {
            $('kid-coach-text').textContent = '热身完成啦！现在点「接受任务，出发！」开启三步维修冒险！';
            highlightSelector = '#adventure-start';
          } else if (!entry.done.includes('speak')) {
            $('kid-coach-text').textContent = '动手超厉害！最后在右侧选一句英语口令跟读，点亮今日全部星星！';
            highlightSelector = '.command-options';
          } else {
            $('kid-coach-text').textContent = '今日 3 步计划全部完成啦！可以自由探索 18 位伙伴或休息眼睛哦。';
            highlightSelector = null;
          }
        }
      }
      if (highlightSelector && cycle.focusMode) spotlight(highlightSelector);
      else clearSpotlight();
    }

    function completeStep(stepId, anchor) {
      const { state, added } = markCycleStep(cycle, stepId);
      cycle = state;
      saveCycleStorage(cycle);
      renderCycle();
      if (added) {
        sfx.celebrate();
        sfx.confetti(anchor || $('kid-cycle-bar'));
        updateCoach();
      }
    }

    function resetIdleNudge() {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        const phase = window.robotLab?.adventure?.phase;
        if (phase && !['idle', 'complete'].includes(phase)) {
          coachCollapsed = false;
          coach.classList.remove('is-collapsed');
          updateCoach('不着急慢慢来～ 点「再听一次」或「给我一点提示」，我陪你一起找！', '#adventure-hint');
          sfx.pop();
        }
      }, 9000);
    }

    function updateTimerButton() {
      const btn = $('kid-timer-btn');
      if (!timerId) {
        btn.setAttribute('aria-pressed', 'false');
        btn.classList.remove('is-timer-running');
        btn.textContent = '◷ 5分钟小太阳';
        return;
      }
      const m = String(Math.floor(remainingSec / 60)).padStart(2, '0');
      const s = String(remainingSec % 60).padStart(2, '0');
      btn.setAttribute('aria-pressed', 'true');
      btn.classList.add('is-timer-running');
      btn.textContent = `☀ 专注 ${m}:${s}`;
    }

    $('kid-timer-btn').addEventListener('click', () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        remainingSec = 300;
        updateTimerButton();
        sfx.pop();
        return;
      }
      remainingSec = 300;
      sfx.chime();
      timerId = setInterval(() => {
        remainingSec--;
        updateTimerButton();
        if (remainingSec <= 0) {
          clearInterval(timerId);
          timerId = null;
          remainingSec = 300;
          updateTimerButton();
          cycle = addCycleStar(cycle, 1);
          saveCycleStorage(cycle);
          renderCycle();
          sfx.celebrate();
          sfx.confetti($('kid-cycle-bar'));
          coachCollapsed = false;
          coach.classList.remove('is-collapsed');
          updateCoach('★ 专注 5 分钟达成！奖励 1 颗小星星，抬头看看远处休息 20 秒吧！');
        }
      }, 1000);
      updateTimerButton();
      updateCoach('5 分钟专注小太阳启动啦！这段时间专心和伙伴玩 1 个小任务吧。');
    });

    $('kid-focus-toggle').addEventListener('click', () => {
      cycle.focusMode = !cycle.focusMode;
      saveCycleStorage(cycle);
      sfx.pop();
      renderCycle();
      updateCoach();
      if (cycle.focusMode) {
        document.getElementById('adventure-card')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    });

    $('kid-cartoon-quick').addEventListener('click', () => {
      sfx.pop();
      const targetStyle = document.documentElement.dataset.modelStyle === 'cartoon' ? 'film' : 'cartoon';
      const btn = document.querySelector(`button[data-portrait-style="${targetStyle}"]`) || document.querySelector(`button[data-style="${targetStyle}"]`);
      if (btn && !btn.disabled) btn.click();
      setTimeout(() => { renderCycle(); updateCoach(); }, 120);
    });

    $('kid-sfx-btn').addEventListener('click', () => {
      sfx.toggleMute();
      renderCycle();
    });

    $('kid-coach-avatar').addEventListener('click', () => {
      coachCollapsed = !coachCollapsed;
      coach.classList.toggle('is-collapsed', coachCollapsed);
      sfx.pop();
    });

    $('kid-coach-hide').addEventListener('click', () => {
      coachCollapsed = true;
      coach.classList.add('is-collapsed');
      clearSpotlight();
    });

    $('kid-coach-next-tip').addEventListener('click', () => {
      sfx.pop();
      const phase = window.robotLab?.adventure?.phase || 'idle';
      if (phase === 'idle' || phase === 'complete') {
        const entry = cycle.days[todayKey()] || { done: [] };
        const el = !entry.done.includes('warmup')
          ? document.getElementById('wave-hello')
          : !entry.done.includes('play')
            ? document.getElementById('adventure-start')
            : document.querySelector('.command-options button');
        el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        if (el) { clearSpotlight(); el.classList.add('kid-spotlight'); }
      } else {
        document.getElementById('adventure-livebar')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
        updateCoach();
      }
    });

    // Observe real learning interactions to award cycle steps automatically
    document.getElementById('wave-hello')?.addEventListener('click', () => {
      completeStep('warmup', document.getElementById('wave-hello'));
      resetIdleNudge();
    });
    document.getElementById('say-word')?.addEventListener('click', () => {
      completeStep('warmup', document.getElementById('say-word'));
    });
    document.querySelector('.part-grid')?.addEventListener('click', e => {
      if (e.target.closest('[data-part]')) {
        completeStep('play', e.target.closest('[data-part]'));
        resetIdleNudge();
      }
    });
    document.querySelector('.command-options')?.addEventListener('click', e => {
      if (e.target.closest('[data-command]')) {
        completeStep('speak', e.target.closest('[data-command]'));
        resetIdleNudge();
      }
    });
    document.getElementById('command-form')?.addEventListener('submit', () => {
      completeStep('speak', document.getElementById('command-form'));
      resetIdleNudge();
    });
    document.getElementById('adventure-card')?.addEventListener('click', () => {
      resetIdleNudge();
      setTimeout(() => {
        const phase = window.robotLab?.adventure?.phase;
        if (phase === 'complete') {
          completeStep('play', document.getElementById('adventure-card'));
          cycle = addCycleStar(cycle, 1);
          saveCycleStorage(cycle);
          renderCycle();
        }
        updateCoach();
      }, 60);
    });
    window.addEventListener('robot-lab:style', () => { renderCycle(); updateCoach(); });
    document.getElementById('crew-list')?.addEventListener('click', () => setTimeout(() => { renderCycle(); updateCoach(); }, 80));

    window.kidGuide = {
      get focusMode() { return Boolean(cycle.focusMode); },
      get muted() { return sfx.muted; },
      get cycle() { return structuredClone(cycle); },
      setFocusMode(on) { cycle.focusMode = Boolean(on); saveCycleStorage(cycle); renderCycle(); updateCoach(); },
    };

    renderCycle();
    updateCoach();
  }
}

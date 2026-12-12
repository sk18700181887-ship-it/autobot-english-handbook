import { createKidSfx } from './kid-sfx.js';
import { readCycleStorage, saveCycleStorage, markCycleStep, addCycleStar } from './learning-cycle.js';

// Cross-site living dynamic stage & micro-interaction engine.
// Automatically detects Speaking Club, Robot Lab, or 12-Week Handbook (skips embed iframe).
if (typeof window !== 'undefined' && new URLSearchParams(location.search).get('embed') !== 'handbook') {
  const sfx = createKidSfx();
  const reduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  function burstSparks(x, y, glyphs = ['★', '✦', '♪', '⚡'], count = 6) {
    if (reduced()) return;
    const colors = ['#ffbe3b', '#5ac78b', '#58b8f0', '#ff866e', '#c98ef2'];
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'living-spark';
      span.textContent = glyphs[i % glyphs.length];
      span.style.left = `${x}px`;
      span.style.top = `${y}px`;
      span.style.color = colors[i % colors.length];
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const dist = 28 + Math.random() * 44;
      span.style.setProperty('--sx', `${Math.round(Math.cos(angle) * dist)}px`);
      span.style.setProperty('--sy', `${Math.round(Math.sin(angle) * dist - 22)}px`);
      document.body.append(span);
      setTimeout(() => span.remove(), 780);
    }
  }

  function burstAtElement(el, glyphs, count = 6) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    burstSparks(r.left + r.width / 2, r.top + r.height / 2, glyphs, count);
  }

  // =========================================================================
  // A. SPEAKING CLUB (index.html / speaking.html)
  // =========================================================================
  const stage = document.getElementById('character-stage');
  if (stage) {
    const moodCycle = ['auto', 'sunny', 'city', 'garage', 'forest', 'space', 'party', 'rescue'];
    const moodLabels = { auto: '跟随任务', sunny: '秘密机库 / 阳光', city: '都市黄昏大道', garage: '重型机甲车间', forest: '红杉森林营地', space: '近地轨道空间站', party: '海湾日落庆典', rescue: '峡谷救援停机坪' };
    const filmSceneMap = { sunny: 'base', city: 'city', garage: 'garage', forest: 'forest', space: 'space', party: 'celebration', rescue: 'rescue' };
    const weekMoods = ['sunny', 'garage', 'city', 'garage', 'sunny', 'garage', 'forest', 'forest', 'space', 'city', 'rescue', 'party'];
    let manualMood = 'auto';
    let reactionIndex = 0;
    const cheers = ['🙌 High five!', '⚡ Energy up!', '★ You rock!', '💖 Nice job!', '🚀 Roll out!'];

    // 1. Insert animated multi-layer scenic backdrop (includes photorealistic movie set layer for film mode)
    const backdrop = document.createElement('div');
    backdrop.className = 'living-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.innerHTML = `
      <span class="living-film-bg" id="living-film-bg"></span>
      <span class="living-sunbeam"></span>
      <span class="living-cloud c1"></span>
      <span class="living-cloud c2"></span>
      <span class="living-ring"></span>
      <span class="living-orb o1"></span>
      <span class="living-orb o2"></span>
      <span class="living-orb o3"></span>
      <span class="living-orb o4"></span>
      <span class="living-orb o5"></span>
    `;
    stage.prepend(backdrop);

    // 2. Add animated equalizer bars next to partner state
    const voiceLight = document.getElementById('voice-light');
    if (voiceLight && !voiceLight.querySelector('.living-eq')) {
      const eq = document.createElement('span');
      eq.className = 'living-eq';
      eq.setAttribute('aria-hidden', 'true');
      eq.innerHTML = '<i></i><i></i><i></i><i></i>';
      voiceLight.append(eq);
    }

    // 3. Insert interactive Stage Toy Bar inside #character-stage
    const toys = document.createElement('div');
    toys.id = 'stage-toys';
    toys.className = 'stage-toys';
    toys.setAttribute('role', 'group');
    toys.setAttribute('aria-label', '舞台互动玩具');
    toys.innerHTML = `
      <button type="button" class="stage-toy-btn" data-stage-toy="highfive">🙌 击掌</button>
      <button type="button" class="stage-toy-btn" data-stage-toy="energy">⚡ 充能</button>
      <button type="button" class="stage-toy-btn" data-stage-toy="party">🎉 撒花</button>
      <button type="button" class="stage-toy-btn" data-stage-toy="mood">✨ 换场景</button>
    `;
    stage.append(toys);

    function syncMissionMood() {
      let mood = manualMood;
      if (mood === 'auto') {
        const pill = document.getElementById('mission-pill')?.textContent || '';
        const num = parseInt(pill, 10);
        mood = num >= 1 && num <= 12 ? weekMoods[num - 1] : 'sunny';
      }
      stage.dataset.livingMood = mood;
      const filmBg = document.getElementById('living-film-bg');
      if (filmBg) {
        const fileId = filmSceneMap[mood] || 'base';
        filmBg.style.backgroundImage = `url('./assets/scenes/film/film-${fileId}.webp')`;
      }
    }

    function showReaction(text) {
      const badge = document.createElement('span');
      badge.className = 'living-reaction';
      badge.textContent = text;
      stage.append(badge);
      setTimeout(() => badge.remove(), 1260);
    }

    function spawnShockwave() {
      if (reduced()) return;
      const wave = document.createElement('span');
      wave.className = 'living-shockwave';
      stage.append(wave);
      setTimeout(() => wave.remove(), 780);
    }

    function bounceHero() {
      const hero = document.getElementById('hero-image');
      if (!hero) return;
      hero.classList.remove('is-bouncing', 'is-entering');
      void hero.offsetWidth;
      hero.classList.add('is-bouncing');
      setTimeout(() => hero.classList.remove('is-bouncing'), 650);
    }

    function triggerHighFive() {
      bounceHero();
      sfx.snap();
      const text = cheers[reactionIndex++ % cheers.length];
      showReaction(text);
      burstAtElement(document.getElementById('hero-image'), ['★', '🙌', '⚡', '✦'], 8);
      let data = readCycleStorage();
      data = markCycleStep(data, 'warmup').state;
      saveCycleStorage(data);
    }

    document.getElementById('hero-image')?.addEventListener('click', triggerHighFive);
    toys.addEventListener('click', event => {
      const btn = event.target.closest('[data-stage-toy]');
      if (!btn) return;
      const action = btn.dataset.stageToy;
      if (action === 'highfive') {
        triggerHighFive();
      } else if (action === 'energy') {
        bounceHero();
        spawnShockwave();
        sfx.chime();
        showReaction('⚡ ENERGY FULL!');
        burstAtElement(btn, ['⚡', '✦', '★'], 8);
      } else if (action === 'party') {
        bounceHero();
        sfx.celebrate();
        sfx.confetti(stage);
        showReaction('🎉 PARTY TIME!');
      } else if (action === 'mood') {
        const idx = (moodCycle.indexOf(manualMood) + 1) % moodCycle.length;
        manualMood = moodCycle[idx];
        syncMissionMood();
        sfx.pop();
        showReaction(`✨ ${moodLabels[manualMood]}`);
      }
    });

    // Bounce hero smoothly on partner switch & mission change
    document.getElementById('partners')?.addEventListener('click', e => {
      if (!e.target.closest('[data-character]')) return;
      sfx.pop();
      setTimeout(() => {
        const hero = document.getElementById('hero-image');
        if (hero) {
          hero.classList.remove('is-entering');
          void hero.offsetWidth;
          hero.classList.add('is-entering');
          setTimeout(() => hero.classList.remove('is-entering'), 500);
        }
      }, 30);
    });
    document.getElementById('mission-nav')?.addEventListener('click', () => setTimeout(() => { sfx.pop(); syncMissionMood(); }, 40));
    document.getElementById('mobile-mission-nav')?.addEventListener('click', () => setTimeout(() => { sfx.pop(); syncMissionMood(); }, 40));
    document.getElementById('power-words')?.addEventListener('click', e => {
      const w = e.target.closest('.word-button');
      if (w) { sfx.pop(); burstAtElement(w, ['♪', '★', '✦'], 5); }
    });
    document.getElementById('answer-choices')?.addEventListener('click', e => {
      const c = e.target.closest('.answer-choice');
      if (c) {
        sfx.chime();
        bounceHero();
        burstAtElement(c, ['★', '✦', '⚡'], 7);
        let data = readCycleStorage();
        data = markCycleStep(data, 'speak').state;
        saveCycleStorage(data);
      }
    });
    // Celebrate when completion panel becomes visible
    const completion = document.getElementById('completion');
    if (completion) {
      new MutationObserver(() => {
        if (!completion.hidden) {
          bounceHero();
          spawnShockwave();
          sfx.celebrate();
          sfx.confetti(stage);
          showReaction('★ MISSION COMPLETE!');
          let data = addCycleStar(markCycleStep(readCycleStorage(), 'speak').state, 1);
          saveCycleStorage(data);
        }
      }).observe(completion, { attributes: true, attributeFilter: ['hidden'] });
    }

    syncMissionMood();
    window.livingStage = { get mood() { return stage.dataset.livingMood; }, highFive: triggerHighFive };
  }

  // =========================================================================
  // B. ROBOT LAB 3D INTERACTIVE TOY BAR (robot-lab.html)
  // =========================================================================
  const viewport = document.querySelector('.viewport-shell');
  if (viewport && document.getElementById('scene')) {
    const fxBar = document.createElement('div');
    fxBar.id = 'lab-fx-bar';
    fxBar.className = 'lab-fx-bar';
    fxBar.setAttribute('role', 'group');
    fxBar.setAttribute('aria-label', '三维舞台互动特效');
    fxBar.innerHTML = `
      <button type="button" class="lab-fx-btn" data-lab-fx="energy">⚡ 能量波</button>
      <button type="button" class="lab-fx-btn" data-lab-fx="party">🎉 3D撒花</button>
      <button type="button" class="lab-fx-btn" data-lab-fx="mood">🌈 换天色</button>
    `;
    viewport.append(fxBar);

    fxBar.addEventListener('click', event => {
      const btn = event.target.closest('[data-lab-fx]');
      if (!btn) return;
      const kind = btn.dataset.labFx;
      if (kind === 'energy') {
        window.robotLab?.triggerFx?.('energy');
        sfx.snap();
        burstAtElement(btn, ['⚡', '✦', '★'], 7);
      } else if (kind === 'party') {
        window.robotLab?.triggerFx?.('party');
        sfx.celebrate();
        sfx.confetti(viewport);
      } else if (kind === 'mood') {
        const label = window.robotLab?.cycleMood?.();
        sfx.pop();
        burstAtElement(btn, ['☀', '✦', '🌙'], 5);
        if (label) btn.textContent = `🌈 ${label}`;
      }
    });
  }

  // =========================================================================
  // C. 12-WEEK HANDBOOK LIVELY MICRO-INTERACTIONS (handbook.html)
  // =========================================================================
  if (document.getElementById('book-main')) {
    document.addEventListener('click', event => {
      const card = event.target.closest('.word-card');
      if (card) {
        card.classList.remove('is-popping');
        void card.offsetWidth;
        card.classList.add('is-popping');
        sfx.pop();
        burstAtElement(card, ['♪', '★', '✦'], 6);
        return;
      }
      const star = event.target.closest('.day-star');
      if (star) {
        sfx.chime();
        burstAtElement(star, ['★', '✦'], 6);
        return;
      }
      const chip = event.target.closest('.scene-play-chip');
      if (chip) {
        sfx.pop();
        burstAtElement(chip, ['✦', '★'], 4);
      }
    });
  }
}

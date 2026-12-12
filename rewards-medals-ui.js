import { readAllLocalStores } from './learning-report.js';
import {
  evaluateRewards,
  detectNewlyUnlocked,
  readSeenMedals,
  saveSeenMedals,
  readClaimedCoupons,
  saveClaimedCoupons,
} from './rewards-medals.js';
import { createKidSfx } from './kid-sfx.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function resolveHref(href) {
  const isOnlineSpeaking = location.pathname.endsWith('/speaking.html') || Boolean(document.querySelector('a[href="./speaking.html"]'));
  if (isOnlineSpeaking && href.startsWith('./?')) return href.replace('./?', './speaking.html?');
  return href;
}

if (typeof window !== 'undefined' && new URLSearchParams(location.search).get('embed') !== 'handbook') {
  const sfx = createKidSfx();
  let dialogEl = null;
  let bannerEl = null;
  let bannerTimer = null;

  function ensureDialog() {
    if (dialogEl) return dialogEl;
    dialogEl = document.createElement('dialog');
    dialogEl.id = 'medal-vault-dialog';
    dialogEl.className = 'medal-vault-dialog';
    dialogEl.setAttribute('aria-label', '汽车人荣誉勋章墙');
    dialogEl.addEventListener('click', event => {
      if (event.target === dialogEl) {
        const r = dialogEl.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialogEl.close();
      }
    });
    document.body.append(dialogEl);
    return dialogEl;
  }

  function refreshBadges(evaluated) {
    for (const el of document.querySelectorAll('[data-medal-badge-count]')) {
      el.textContent = `${evaluated.unlockedCount}/${evaluated.totalMedals}`;
    }
    for (const el of document.querySelectorAll('[data-rank-pill]')) {
      el.textContent = `${evaluated.rank.icon} Lv.${evaluated.rank.level} ${evaluated.rank.title}`;
    }
  }

  function showUnlockBanner(medal) {
    if (!medal) return;
    if (bannerEl) bannerEl.remove();
    clearTimeout(bannerTimer);
    bannerEl = document.createElement('div');
    bannerEl.id = 'medal-unlock-banner';
    bannerEl.className = 'medal-unlock-banner';
    bannerEl.setAttribute('role', 'status');
    bannerEl.setAttribute('aria-live', 'polite');
    bannerEl.innerHTML = `
      <img src="./assets/cartoon/${esc(medal.robot)}.svg" alt="${esc(medal.name)}">
      <div class="medal-unlock-copy">
        <span>🏅 新机器人勋章解锁啦！（${esc(medal.tierLabel)}）</span>
        <b>${esc(medal.name)}</b>
        <small>${esc(medal.cheer)}</small>
      </div>
      <div class="medal-unlock-actions">
        <button type="button" data-open-vault>看勋章墙 →</button>
        <button type="button" class="mv-dismiss" data-dismiss-banner>太棒了</button>
      </div>
    `;
    bannerEl.querySelector('[data-open-vault]').addEventListener('click', () => {
      bannerEl.remove();
      openMedalVault();
    });
    bannerEl.querySelector('[data-dismiss-banner]').addEventListener('click', () => bannerEl.remove());
    document.body.append(bannerEl);
    sfx.celebrate();
    sfx.confetti(bannerEl);
    bannerTimer = setTimeout(() => bannerEl?.remove(), 7500);
  }

  function renderVaultContent() {
    const data = evaluateRewards(readAllLocalStores());
    const claimed = readClaimedCoupons();
    refreshBadges(data);
    const dialog = ensureDialog();

    const nextGoalHtml = data.nextGoalMedal
      ? `<div class="mv-next-goal"><span>⚡ 下一个最近目标：<b>${esc(data.nextGoalMedal.name)}</b>（${esc(data.nextGoalMedal.desc)} · 进度 ${data.nextGoalMedal.progress}/${data.nextGoalMedal.target}）</span><a href="${esc(resolveHref(data.nextGoalMedal.href))}">马上去点亮 →</a></div>`
      : `<div class="mv-next-goal"><span>👑 哇！全部 12 枚汽车人荣誉勋章已全部点亮，你是真正的赛博坦英语小队长！</span></div>`;

    const rankSub = data.nextRank
      ? `当前能量 ${data.xp} · 再积累 ${data.nextRank.minXp - data.xp} 点能量晋升「${data.nextRank.title}」`
      : `当前能量 ${data.xp} · 已达成最高荣耀军衔！`;

    dialog.innerHTML = `
      <div class="mv-head">
        <div>
          <h2>🏅 汽车人荣誉勋章墙</h2>
          <p>根据孩子真实听词、3D 维修、口语开口和坚持打卡自动点亮专属机器人勋章！</p>
        </div>
        <button type="button" class="mv-close" data-mv-close aria-label="关闭勋章墙">×</button>
      </div>
      <div class="mv-rank-card">
        <span class="mv-rank-emblem" style="background:${data.rank.color}" aria-hidden="true">${data.rank.icon}</span>
        <div class="mv-rank-info">
          <div class="mv-rank-top">
            <b>Lv.${data.rank.level} · ${esc(data.rank.title)}</b>
            <span>累计小星星 ★ ${data.report.summary.totalStars}</span>
          </div>
          <div class="mv-xp-bar"><span style="width:${data.rankPercent}%"></span></div>
          <small>${esc(rankSub)}</small>
        </div>
        <div class="mv-rank-tally">
          <b>${data.unlockedCount} / ${data.totalMedals}</b>
          <small>已获机器人勋章</small>
        </div>
      </div>
      ${nextGoalHtml}
      <h3 class="mv-section-title">🤖 12 枚专属机器人勋章 <small>点已解锁勋章可触发伙伴夸奖与撒花</small></h3>
      <div class="mv-medal-grid">
        ${data.medals.map(m => `
          <button type="button" class="mv-medal tier-${m.tier} ${m.unlocked ? 'is-unlocked' : ''}" data-medal-id="${esc(m.id)}">
            <span class="mv-tier-pill">${esc(m.tierLabel)}</span>
            <span class="mv-shield"><img src="./assets/cartoon/${esc(m.robot)}.svg" alt="${esc(m.name)}" loading="lazy"></span>
            <b>${esc(m.name)}</b>
            <small>${esc(m.desc)}</small>
            <span class="mv-mini-bar"><span style="width:${m.percent}%"></span></span>
            <span class="mv-medal-status">${m.unlocked ? '★ 已解锁' : `${m.progress} / ${m.target}`}</span>
          </button>
        `).join('')}
      </div>
      <p id="mv-cheer-toast" class="mv-cheer-toast" role="status" aria-live="polite" hidden></p>
      <h3 class="mv-section-title">🎁 亲子小奖励兑奖角 <small>攒够小星星即可点击盖章，由家长陪伴兑现</small></h3>
      <div class="mv-coupon-grid">
        ${data.coupons.map(c => {
          const count = Number(claimed[c.id]) || 0;
          const label = !c.available
            ? `还差 ${c.remainingStars} 颗星`
            : count > 0 ? `已兑奖 ${count} 次 ★` : '盖章领奖 ★';
          return `
            <div class="mv-coupon ${c.available ? 'is-ready' : ''}">
              <span class="mv-coupon-icon" aria-hidden="true">${c.icon}</span>
              <div class="mv-coupon-copy">
                <b>${esc(c.title)}（${c.stars} 颗星）</b>
                <small>${esc(c.desc)}</small>
              </div>
              <button type="button" class="mv-coupon-btn ${count > 0 ? 'is-claimed' : ''}" data-coupon-id="${esc(c.id)}" ${c.available ? '' : 'disabled'}>${esc(label)}</button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    dialog.querySelector('[data-mv-close]').addEventListener('click', () => dialog.close());
    const cheerBox = dialog.querySelector('#mv-cheer-toast');
    dialog.querySelector('.mv-medal-grid').addEventListener('click', event => {
      const btn = event.target.closest('[data-medal-id]');
      if (!btn) return;
      const medal = data.medals.find(m => m.id === btn.dataset.medalId);
      if (!medal) return;
      if (medal.unlocked) {
        btn.classList.remove('is-popping');
        void btn.offsetWidth;
        btn.classList.add('is-popping');
        sfx.celebrate();
        sfx.confetti(btn);
        cheerBox.hidden = false;
        cheerBox.textContent = `🏅 ${medal.name}：${medal.cheer}`;
      } else {
        sfx.pop();
        cheerBox.hidden = false;
        cheerBox.innerHTML = `🔒 ${esc(medal.name)} 还差一点点（${medal.progress}/${medal.target}）：${esc(medal.desc)} <a href="${esc(resolveHref(medal.href))}" style="margin-left:8px;color:#27634f;font-weight:800">现在去挑战 →</a>`;
      }
    });

    dialog.querySelector('.mv-coupon-grid').addEventListener('click', event => {
      const btn = event.target.closest('[data-coupon-id]');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.couponId;
      const nextClaimed = readClaimedCoupons();
      nextClaimed[id] = (Number(nextClaimed[id]) || 0) + 1;
      saveClaimedCoupons(nextClaimed);
      sfx.celebrate();
      sfx.confetti(btn);
      renderVaultContent();
      const refreshedCheer = dialog.querySelector('#mv-cheer-toast');
      if (refreshedCheer) {
        const coupon = data.coupons.find(c => c.id === id);
        refreshedCheer.hidden = false;
        refreshedCheer.textContent = `🎁 盖章成功！「${coupon?.title || '亲子小奖励'}」已记录，快找爸爸妈妈一起兑现吧！`;
      }
    });

    // Mark currently unlocked medals as seen once opened
    saveSeenMedals([...readSeenMedals(), ...data.medals.filter(m => m.unlocked).map(m => m.id)]);
    return data;
  }

  function openMedalVault() {
    const data = renderVaultContent();
    const dialog = ensureDialog();
    if (!dialog.open) dialog.showModal();
    sfx.pop();
    return data;
  }

  function checkAndCelebrate(silent = false) {
    const data = evaluateRewards(readAllLocalStores());
    refreshBadges(data);
    const seen = readSeenMedals();
    const newly = detectNewlyUnlocked(seen, data);
    if (newly.length > 0) {
      saveSeenMedals([...seen, ...newly.map(m => m.id)]);
      if (!silent) showUnlockBanner(newly[0]);
    }
    return data;
  }

  // Initial silent sync (populates badge counts without spamming banner on first load)
  const initialData = checkAndCelebrate(true);

  // Open vault on any [data-open-medal-vault] trigger
  document.addEventListener('click', event => {
    if (event.target.closest('[data-open-medal-vault]')) {
      openMedalVault();
      return;
    }
    // Re-evaluate after any real learning interaction to trigger instant medal celebration!
    if (event.target.closest('[data-part],[data-command],[data-day],[data-word],[data-review-word],[data-quiz-choice],[data-stage-toy],#wave-hello,#adventure-card,#adventure-live-next,#mission-done,#answer-choices')) {
      setTimeout(() => checkAndCelebrate(false), 260);
    }
  });
  document.getElementById('command-form')?.addEventListener('submit', () => setTimeout(() => checkAndCelebrate(false), 260));

  window.robotMedals = {
    open: openMedalVault,
    evaluate: () => evaluateRewards(readAllLocalStores()),
    check: () => checkAndCelebrate(false),
    initialCount: initialData.unlockedCount,
  };
}

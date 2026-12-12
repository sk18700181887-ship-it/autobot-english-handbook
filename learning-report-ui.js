import { buildLearningReport, formatReportText, readAllLocalStores } from './learning-report.js';
import { evaluateRewards } from './rewards-medals.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

function resolveHref(href) {
  // On the deployed online site, root index redirects to handbook; speaking page is speaking.html.
  const isOnlineSpeaking = location.pathname.endsWith('/speaking.html') || Boolean(document.querySelector('a[href="./speaking.html"]'));
  if (isOnlineSpeaking && href.startsWith('./?')) return href.replace('./?', './speaking.html?');
  return href;
}

let dialogEl = null;

function ensureDialog() {
  if (dialogEl) return dialogEl;
  dialogEl = document.createElement('dialog');
  dialogEl.id = 'learning-report-dialog';
  dialogEl.className = 'lr-dialog';
  dialogEl.setAttribute('aria-label', '孩子学习记录与提高建议');
  dialogEl.addEventListener('click', event => {
    if (event.target === dialogEl) {
      const r = dialogEl.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialogEl.close();
    }
  });
  document.body.append(dialogEl);
  return dialogEl;
}

export function openLearningReport() {
  const stores = readAllLocalStores();
  const report = buildLearningReport(stores);
  const rewards = evaluateRewards(stores);
  const dialog = ensureDialog();
  const s = report.summary;

  const timelineHtml = report.timeline.length
    ? `<ul class="lr-timeline">${report.timeline.map(item => `<li><span aria-hidden="true">${item.icon}</span><div><b>${esc(item.title)}</b><small>${esc(item.date)} · ${esc(item.detail)}</small></div></li>`).join('')}</ul>`
    : `<p style="font-size:12px;color:#7a8a78;margin:4px 0 0">还没有互动记录，带孩子听 3 个英语词或玩一轮维修冒险，成长轨迹就会亮起来！</p>`;

  dialog.innerHTML = `
    <div class="lr-head">
      <div>
        <span class="lr-head-badge" style="background:${report.stage.color}">${esc(report.stage.range)} · ${esc(report.stage.title)}</span>
        <h2>★ 孩子的学习记录与提高建议</h2>
        <p>当前周期重点：${esc(report.stage.focus)} · 更新于 ${esc(report.generatedDate)}</p>
      </div>
      <button type="button" class="lr-close" data-lr-close aria-label="关闭学习记录与建议">×</button>
    </div>
    <div class="lr-kpis">
      <div class="lr-kpi"><b>${s.totalStars}</b><span>累计小星星</span></div>
      <div class="lr-kpi"><b>${s.streak} 天</b><span>连续打卡</span></div>
      <div class="lr-kpi"><b>${s.weeksTouched} / 12</b><span>12 周足迹</span></div>
      <div class="lr-kpi"><b>${s.advTotal} 次</b><span>3D 维修冒险</span></div>
    </div>
    <section class="lr-section">
      <h3>☀ 近 7 天学习小太阳 <small>活跃 ${s.activeDays7} / 7 天 · 今日已完成 ${s.todayStepsDone} / 3 步</small></h3>
      <div class="lr-week-strip">
        ${report.last7Days.map(d => `<div class="lr-day ${d.active ? 'is-active' : ''}"><i aria-hidden="true">${d.active ? '☀' : '☁'}</i><b>${esc(d.label)}</b><small>${d.active ? `★ ${d.stars}` : '休息'}</small></div>`).join('')}
      </div>
    </section>
    <section class="lr-section">
      <h3>📊 四维互动成长观察 <small>基于真实操作参与度，不代表发音评分</small></h3>
      <div class="lr-dims">
        ${report.dimensions.map(dim => `
          <div class="lr-dim">
            <div class="lr-dim-top"><span>${esc(dim.name)}</span><span>${dim.score}%</span></div>
            <div class="lr-dim-bar"><span style="width:${dim.score}%;background:${dim.color}"></span></div>
            <small>${esc(dim.detail)}</small>
          </div>
        `).join('')}
      </div>
    </section>
    <section class="lr-section">
      <h3>💡 给家长的个性化提高建议 <small>根据近期记录自动生成</small></h3>
      <div class="lr-recs">
        ${report.recommendations.map(rec => `
          <article class="lr-rec">
            <span class="lr-rec-tag">${esc(rec.tag)}</span>
            <b>${esc(rec.title)}</b>
            <p>${esc(rec.body)}</p>
            <a href="${esc(resolveHref(rec.href))}">${esc(rec.actionLabel)}</a>
          </article>
        `).join('')}
      </div>
    </section>
    <section class="lr-section">
      <h3>🏅 机器人荣誉勋章进度 <small>当前军衔：${esc(rewards.rank.icon)} Lv.${rewards.rank.level} ${esc(rewards.rank.title)} · 已解锁 ${rewards.unlockedCount}/${rewards.totalMedals} 枚</small></h3>
      <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
        ${rewards.medals.filter(m => m.unlocked).map(m => `<span class="lr-rec-tag" style="background:#fff3c4;border-color:#e4b64c">🏅 ${esc(m.name)}</span>`).join('') || '<span style="font-size:11px;color:#7a8a78">点亮第 1 个小任务即可获得「大黄蜂破冰章」哦！</span>'}
        <button type="button" class="medal-nav-btn" data-lr-open-medals style="margin-left:auto">打开完整勋章墙 →</button>
      </div>
    </section>
    <section class="lr-section">
      <h3>🧭 近期学习轨迹</h3>
      ${timelineHtml}
    </section>
    <div class="lr-foot">
      <small>所有记录仅保存在当前浏览器本地，不收集姓名、不上传录音。每天 5–15 分钟轻松陪伴，比一次练很久更有效。</small>
      <button type="button" class="lr-download" id="lr-download-btn">↓ 导出学习记录与建议 (.txt)</button>
    </div>
  `;

  dialog.querySelector('[data-lr-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-lr-open-medals]')?.addEventListener('click', () => {
    dialog.close();
    window.robotMedals?.open?.();
  });
  dialog.querySelector('#lr-download-btn').addEventListener('click', () => {
    const text = formatReportText(report);
    const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `小小汽车人-学习记录与建议-${report.generatedDate}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  if (!dialog.open) dialog.showModal();
  return report;
}

// Auto-bind any [data-open-learning-report] buttons on the page (skip inside handbook iframe).
if (typeof window !== 'undefined' && new URLSearchParams(location.search).get('embed') !== 'handbook') {
  document.addEventListener('click', event => {
    if (event.target.closest('[data-open-learning-report]')) {
      openLearningReport();
    }
  });
  window.learningReport = { open: openLearningReport, build: () => buildLearningReport(readAllLocalStores()) };
}

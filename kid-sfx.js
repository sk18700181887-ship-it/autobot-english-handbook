// Gentle kid-friendly cartoon Web Audio chimes & lightweight star confetti.
const MUTE_KEY = 'autobot-kid-sfx-muted';

export function createKidSfx() {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch {}
  const reduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  function ensureContext() {
    if (muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, startOffset, duration, { type = 'sine', gain = 0.08, endFreq = null } = {}) {
    const audio = ensureContext();
    if (!audio) return;
    try {
      const now = audio.currentTime + startOffset;
      const osc = audio.createOscillator();
      const env = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gain, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(env);
      env.connect(audio.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch { /* ignore Web Audio restrictions */ }
  }

  function pop() {
    tone(420, 0, 0.09, { type: 'sine', gain: 0.06, endFreq: 660 });
  }

  function snap() {
    tone(520, 0, 0.06, { type: 'triangle', gain: 0.09, endFreq: 780 });
    tone(880, 0.05, 0.14, { type: 'sine', gain: 0.08 });
  }

  function chime() {
    tone(523.25, 0, 0.14, { type: 'sine', gain: 0.08 });
    tone(659.25, 0.1, 0.2, { type: 'sine', gain: 0.09 });
  }

  function encourage() {
    tone(370, 0, 0.12, { type: 'sine', gain: 0.055, endFreq: 330 });
  }

  function celebrate() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => tone(f, i * 0.09, 0.22, { type: 'triangle', gain: 0.085 }));
  }

  function confetti(anchor) {
    if (reduced()) return;
    const layer = document.createElement('div');
    layer.className = 'kid-confetti-layer';
    layer.setAttribute('aria-hidden', 'true');
    const rect = anchor?.getBoundingClientRect?.();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect ? Math.max(90, Math.min(window.innerHeight - 120, rect.top + rect.height / 2)) : window.innerHeight * 0.35;
    const colors = ['#ffc845', '#6ec493', '#ff8d7a', '#6eb8f2', '#c89ef5'];
    const glyphs = ['★', '✦', '●', 'ϟ'];
    for (let i = 0; i < 16; i++) {
      const piece = document.createElement('span');
      piece.className = 'kid-confetti-piece';
      piece.textContent = glyphs[i % glyphs.length];
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3;
      const dist = 55 + Math.random() * 85;
      piece.style.left = `${cx}px`;
      piece.style.top = `${cy}px`;
      piece.style.color = colors[i % colors.length];
      piece.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      piece.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 45)}px`);
      piece.style.setProperty('--rot', `${Math.round((Math.random() - 0.5) * 320)}deg`);
      layer.append(piece);
    }
    document.body.append(layer);
    window.setTimeout(() => layer.remove(), 1100);
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
    if (!muted) pop();
    return muted;
  }

  return {
    pop, snap, chime, encourage, celebrate, confetti, toggleMute,
    get muted() { return muted; },
  };
}

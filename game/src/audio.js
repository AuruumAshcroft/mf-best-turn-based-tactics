// Tiny synthesised WebAudio blips — no assets, no network. Guarded so headless
// screenshot runs and browsers without audio stay silent instead of throwing.
let ctx = null;
export function blip(freq = 660, dur = 0.08, type = 'sine', gain = 0.04) {
  try {
    if (typeof window === 'undefined' || !window.AudioContext) return;
    if (!ctx) ctx = new window.AudioContext();
    if (ctx.state === 'suspended') return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  } catch { /* silence is fine */ }
}
export const sfxSelect = () => blip(720, 0.06);
export const sfxMove = () => blip(440, 0.07, 'triangle');
export const sfxHit = () => blip(180, 0.14, 'sawtooth', 0.05);
export const sfxMiss = () => blip(980, 0.1, 'sine', 0.03);
export const sfxHeal = () => blip(880, 0.16, 'sine', 0.04);
export const sfxTurn = () => { blip(523, 0.1); setTimeout(() => blip(784, 0.12), 90); };

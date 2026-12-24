// Semua suara dan musik dibuat dari kode, tidak ada file audio.
import { Musik } from './musik.js';
let ctx, out, noise, lagu, gaya = null, vol = 1, musikNyala = true, diam;
export const sound = { muted: false };
export function unlock() {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume?.().catch?.(() => {}); diam?.play?.().catch?.(() => {}); return; }
  try {
    try { navigator.audioSession.type = 'playback'; } catch { /* hanya ada di iPhone baru */ }
    if (/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) { diam = new Audio(wavKosong()); diam.loop = true; diam.setAttribute('playsinline', ''); diam.play().catch(() => {}); }   // supaya tetap bunyi walau tombol senyap iPhone aktif
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = sound.muted ? 0 : 0.8; const k = ctx.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; out.connect(k).connect(ctx.destination); ctx.resume?.();
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    lagu = new Musik(ctx, out); lagu.nyala = musikNyala; lagu.volume = vol; lagu.mainkan(gaya);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { ctx.suspend(); diam?.pause(); } else { ctx.resume(); diam?.play().catch(() => {}); } });
  } catch { ctx = null; }
}
function wavKosong() { const n = 800, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer), t = (o, s) => [...s].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); t(0, 'RIFF'); d.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); t(36, 'data'); d.setUint32(40, n, true); return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }
export function musik(nama, v = 1) { gaya = nama; vol = v; if (lagu) { lagu.volume = v; lagu.mainkan(nama); lagu.atur(); } }
export function setMusik(n) { musikNyala = n; if (lagu) { lagu.nyala = n; lagu.atur(); } }
export const keadaan = () => ({ ctx: ctx?.state, gaya: lagu?.gaya, langkah: lagu?.langkah, bus: lagu?.bus.gain.value, out, c: ctx });
export function mute(m) { sound.muted = m; if (out) out.gain.value = m ? 0 : 0.8; }
function env(vol, dur, at, attack = 0.005) {
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur); g.connect(out); return g;
}
function tone(f0, f1, dur, vol, type = 'sine', delay = 0) {
  const at = ctx.currentTime + delay, o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur);
  o.connect(env(vol, dur, at)); o.start(at); o.stop(at + dur);
}
function hiss(freq, q, dur, vol, delay = 0, attack) {
  const at = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  s.connect(f).connect(env(vol, dur, at, attack)); s.start(at, Math.random()); s.stop(at + dur);
}
const set = {
  kick: (p = 0.5) => { tone(170 + p * 60, 55, 0.13, 0.5 + p * 0.5); hiss(1500, 1, 0.05, p * 0.5); },
  bounce: (p = 0.5) => tone(330, 150, 0.1, 0.35 * p, 'triangle'),
  post: () => { tone(620, 540, 0.3, 0.45, 'triangle'); tone(940, 880, 0.18, 0.25, 'square'); },
  slide: () => hiss(900, 0.7, 0.35, 0.45, 0, 0.05),
  tackle: () => { tone(130, 60, 0.12, 0.6); hiss(700, 1, 0.15, 0.4); },
  whistle: (n = 1) => { for (let i = 0; i < n; i++) { const d = i * 0.28, l = i === n - 1 ? 0.5 : 0.18; tone(2350, 2300, l, 0.14, 'square', d); tone(2420, 2380, l, 0.14, 'sine', d); } },
  cheer: (big = 1) => { hiss(900, 0.6, 1.9 * big, 0.65, 0, 0.12); hiss(1700, 1.2, 1.5 * big, 0.35, 0.05, 0.2); },
  aww: () => { hiss(500, 1.5, 0.9, 0.5, 0, 0.1); tone(330, 190, 0.8, 0.1, 'sawtooth'); },
  crash: () => { tone(110, 40, 0.3, 0.9); hiss(400, 0.6, 0.35, 0.8); tone(700, 1500, 0.35, 0.12, 'sine', 0.05); },
  bakso: () => { for (const d of [0, 0.22, 0.44, 0.95, 1.17, 1.39]) { tone(2100, 2060, 0.2, 0.2, 'triangle', d); tone(3350, 3300, 0.12, 0.09, 'sine', d); } },   // mangkok dipukul sendok
  es: () => { for (const d of [0, 0.32, 0.8, 1.12]) { tone(392, 380, 0.42, 0.3, 'triangle', d); tone(785, 770, 0.3, 0.12, 'sine', d); hiss(1200, 2, 0.05, 0.12, d); } },          // gong kecil
  cilok: () => { for (const [d, f] of [[0, 620], [0.18, 470], [0.5, 620], [0.68, 470]]) tone(f, f * 0.97, 0.15, 0.16, 'square', d); },                                  // terompet karet
  kerbau: () => { tone(150, 95, 1.1, 0.5, 'sawtooth'); tone(100, 80, 1, 0.4, 'triangle', 0.05); },
  pecah: () => { hiss(5200, 0.7, 0.5, 0.9); hiss(8200, 1, 0.9, 0.5, 0.05); for (let i = 0; i < 9; i++) { const f = 2200 + Math.random() * 3600; tone(f, f * 0.96, 0.16, 0.14, 'triangle', 0.04 + Math.random() * 0.6); } },
  cebur: () => { hiss(600, 0.6, 0.5, 0.8, 0, 0.02); tone(260, 90, 0.25, 0.4); },
  tepuk: (k = .5) => { hiss(1900, .9, .05, .35 + k * .5); tone(240 + k * 160, 110, .09, .3 + k * .4, 'triangle'); },
  lumpur: (k = .5) => { hiss(330, .8, .22, .3 + k * .5, 0, .01); tone(190, 70, .16, .15 + k * .3); },
  kecipak: (k = .5) => { hiss(900 + Math.random() * 500, .7, .2, .12 + k * .22, 0, .03); },
  bedug: () => { for (const d of [0, 0.75, 1.5, 1.95, 2.3, 2.55, 2.75, 2.92]) { tone(105, 52, 0.5, 0.95, 'sine', d); hiss(240, 0.8, 0.09, 0.4, d); } },
  tik: () => tone(900, 700, 0.06, 0.25, 'triangle'),
  ting: (v = 1) => { const k = Math.min(1, v / 3), f = 3100 + Math.random() * 900; tone(f, f * 0.98, 0.07 + k * 0.08, 0.1 + k * 0.4, 'sine'); tone(f * 1.72, f * 1.7, 0.05, 0.05 + k * 0.2, 'sine'); hiss(6000, 2, 0.02, k * 0.3); },
  cring: () => { [1318, 1568, 2093].forEach((f, i) => tone(f, f, 0.22, 0.16, 'triangle', i * 0.07)); },
  gesek: () => hiss(3800 + Math.random() * 1600, 5, 0.09, 0.3, 0, 0.02),
  angin: () => hiss(420, 0.5, 2.6, 0.5, 0, 0.9),
  putus: () => { tone(1500, 240, 0.22, 0.4, 'triangle'); hiss(2600, 1, 0.12, 0.5); },
  bedugsatu: () => { tone(110, 55, 0.4, 0.8); hiss(240, 0.8, 0.08, 0.3); },
  kentongan: () => { for (const d of [0, 0.18, 0.36, 0.7, 0.88, 1.06]) { tone(520, 470, 0.09, 0.4, 'triangle', d); tone(1040, 980, 0.05, 0.15, 'sine', d); } },
  burung: () => { const f = 2400 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(f, f * (1.12 + Math.random() * 0.2), 0.07, 0.035, 'sine', i * 0.13); },
  ayam: () => { for (const [d, f, l] of [[0, 620, 0.12], [0.16, 780, 0.12], [0.32, 900, 0.5]]) tone(f, f * 0.85, l, 0.05, 'sawtooth', d); },
  yel: () => { for (const d of [0, .34, .68, .85, 1.02, 1.36, 1.70, 1.87, 2.04]) for (let i = 0; i < 3; i++) hiss(1500 + Math.random() * 900, 1.1, .055, .13, d + Math.random() * .03); for (const [d, f] of [[0, 300], [.34, 340], [.68, 390], [1.36, 300], [1.70, 340], [2.04, 390]]) for (const k of [1, 1.26, .75]) tone(f * k, f * k * .94, .24, .028, 'sawtooth', d + Math.random() * .03); },
  wow: () => { for (const k of [1, 1.2, .8, 1.5]) tone(250 * k, 420 * k, .5, .035, 'sawtooth', Math.random() * .05); hiss(1100, .8, .6, .22, 0, .12); },
  bebek: () => { for (const d of [0, 0.2, 0.36, 0.6]) tone(480 + Math.random() * 90, 260, 0.13, 0.22, 'sawtooth', d); },
};
export const play = (name, arg) => { if (ctx && !sound.muted && !document.hidden) set[name]?.(arg); };
/** Riuh penonton yang nyambung terus; k 0 = mati. */
let riuh; export function ramai(k) { if (!ctx || (!riuh && !k)) return; if (!riuh) { const g = ctx.createGain(); g.gain.value = 0; for (const [f, q, v] of [[480, .9, .55], [1050, 1.4, .3], [2100, 2, .08]]) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), w = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = .7 + Math.random() * .4; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; w.gain.value = v; l.frequency.value = 2.1 + Math.random() * 3; lg.gain.value = v * .4; l.connect(lg).connect(w.gain); s.connect(b).connect(w).connect(g); s.start(0, Math.random()); l.start(); } g.connect(out); riuh = g; } riuh.gain.setTargetAtTime(k ? .025 + .17 * Math.min(1.2, k) ** 1.6 : 0, ctx.currentTime, .25); }
let jeda = 3; export function suasana(dt) { if ((jeda -= dt) < 0) { jeda = 2 + Math.random() * 6; play(Math.random() < 0.12 ? 'ayam' : 'burung'); } }

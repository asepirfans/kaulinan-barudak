// Musik latar bergaya degung, dimainkan langsung dari kode: kacapi, suling, bonang, kendang, dan goong.
const NADA = [0, 2, 3, 7, 8], hz = (d) => 220 * 2 ** ((NADA[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12);
// lagu: [nada, panjang dalam ketukan 1/16]; tiap baris dua bar
const LAGU = [
  [[7, 6], [8, 2], [9, 4], [8, 4], [7, 4], [5, 4], [4, 2], [5, 6]],
  [[5, 4], [7, 4], [8, 6], [7, 2], [5, 2], [4, 2], [3, 4], [2, 8]],
  [[2, 4], [3, 2], [4, 2], [5, 8], [7, 4], [8, 4], [7, 2], [5, 6]],
  [[9, 4], [10, 4], [9, 2], [8, 2], [7, 4], [5, 4], [4, 4], [5, 8]],
];
const DASAR = [0, 3, 2, 0, 0, 3, 1, 0], PETIK = [0, null, 5, 3, 7, null, 5, 3, 8, null, 5, 7, 5, null, 3, 4];
const GAYA = {
  menu: { bpm: 84, suling: 1, bonang: .5, kendang: 'x...o...x..oo...', keras: .9 },
  bola: { bpm: 118, suling: .55, bonang: .8, kendang: 'x..ox.o.x.xo.oto', keras: .75 },
  sumput: { bpm: 92, suling: 0, bonang: .9, kendang: 'x.....o...x...t.', keras: .75, jarang: true },
  kaleci: { bpm: 96, suling: .4, bonang: .7, kendang: 'x...t...x.o.t...', keras: .75 },
  layang: { bpm: 72, suling: 1, bonang: .2, kendang: '', keras: .9 },
  voli: { bpm: 122, suling: .6, bonang: .9, kendang: 'x.o.t.ox..o.xoto', keras: .75 },
  renang: { bpm: 126, suling: .3, bonang: 1, kendang: 'x.xoo.x.x.xoo.tt', keras: .75 },
  polisi: { bpm: 134, suling: .35, bonang: 1, kendang: 'x.oxt.o.x.oxtoto', keras: .75 },
};
export class Musik {
  constructor(ctx, keluar) {
    this.ctx = ctx; this.bus = ctx.createGain(); this.bus.gain.value = 0; this.bus.connect(keluar); this.nyala = true; this.gaya = null; this.volume = 1;
    const g = this.gema = ctx.createDelay(1); g.delayTime.value = .31; const fb = ctx.createGain(), lp = ctx.createBiquadFilter(); fb.gain.value = .32; lp.frequency.value = 2200; g.connect(lp).connect(fb).connect(g); lp.connect(this.bus);
    const n = ctx.sampleRate, L = Math.round(n / 220), b = this.senar = ctx.createBuffer(1, n * 1.8, n), d = b.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1; for (let i = 1; i < L; i++) d[i] = d[i] * .55 + d[i - 1] * .45; for (let i = L; i < d.length; i++) d[i] = .4975 * (d[i - L] + d[i - L + (i > L ? -1 : 0)]); let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= (1 - i / d.length) / m;
    const ds = this.desis = ctx.createBuffer(1, n * .3, n), e = ds.getChannelData(0); for (let i = 0; i < e.length; i++) e[i] = Math.random() * 2 - 1;
    this.jam = setInterval(() => this.antre(), 90);
  }
  mainkan(nama) { if (this.gaya === nama) return; this.gaya = nama; this.langkah = 0; this.berikut = this.ctx.currentTime + .15; this.atur(); }
  atur() { const g = this.gaya && this.nyala ? GAYA[this.gaya].keras * this.volume : 0; this.bus.gain.setTargetAtTime(g, this.ctx.currentTime, .25); }
  antre() { if (!this.gaya || !this.nyala || this.ctx.state !== 'running') return; const s = 60 / GAYA[this.gaya].bpm / 4, t = this.ctx.currentTime; if (this.berikut < t) this.berikut = t + .05; while (this.berikut < t + .35) { this.ketuk(this.langkah++, this.berikut, s); this.berikut += s; } }
  ketuk(n, t, s) {
    const G = GAYA[this.gaya], k = n % 16, bar = Math.floor(n / 16), putar = bar % 16, ds = DASAR[bar % 8], r = Math.random;
    if (!k && bar % 4 === 0) this.gong(t); if (k === 0 || k === 8) this.petik(ds - 5 + (k ? 3 : 0), t, .5);
    const p = PETIK[k]; if (p !== null && (!G.jarang || k % 4 === 0 || (k === 6 && bar % 2))) this.petik(p + (k % 4 ? 0 : ds % 5) - (G.jarang ? 5 : 0), t + r() * .008, k % 4 ? .2 : .3);
    if (r() < G.bonang && k % 4 === 2) this.lonceng([5, 7, 8, 7][k >> 2] + (bar % 2 ? ds : 0), t, .085);
    const c = G.kendang[k]; if (c && putar > 0) { if (c === 'x') this.kendang(150, 68, .22, .5, t); if (c === 'o') this.kendang(260, 150, .13, .28, t); if (c === 't') this.tepak(t); if (putar % 4 === 3 && k > 11) this.kendang(210 + k * 12, 130, .1, .3, t); }
    if (G.suling && putar >= 2 && putar < 14 && bar % 2 === 0 && !k && r() < G.suling + .15) { let a = 0; for (const [d, l] of LAGU[(bar >> 1) % 4]) { this.suling(d, t + a * s, l * s, .13 * Math.min(1, G.suling + .3)); a += l; } }
  }
  ke(g, kirim) { g.connect(this.bus); if (kirim) { const k = this.ctx.createGain(); k.gain.value = kirim; g.connect(k).connect(this.gema); } }
  sampul(v, t, a, l) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + l); return g; }
  petik(d, t, v) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.senar; s.playbackRate.value = hz(d) / 220; g.gain.value = v; s.connect(g); this.ke(g, .35); s.start(t); }
  lonceng(d, t, v) { for (const [m, a, l] of [[2, 1, 1.1], [5.42, .3, .35]]) { const o = this.ctx.createOscillator(), g = this.sampul(v * a, t, .004, l); o.frequency.value = hz(d) * m; o.connect(g); this.ke(g, .3); o.start(t); o.stop(t + l); } }
  gong(t) { for (const [f, a] of [[65, .5], [66.4, .35], [131, .12]]) { const o = this.ctx.createOscillator(), g = this.sampul(a, t, .03, 3.4); o.frequency.value = f; o.connect(g); this.ke(g); o.start(t); o.stop(t + 3.4); } }
  kendang(a, b, l, v, t) { const o = this.ctx.createOscillator(), g = this.sampul(v, t, .003, l); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + l * .7); o.connect(g); this.ke(g); o.start(t); o.stop(t + l); }
  tepak(t) { const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.sampul(.3, t, .002, .07); s.buffer = this.desis; f.type = 'bandpass'; f.frequency.value = 1900; s.connect(f).connect(g); this.ke(g, .1); s.start(t); s.stop(t + .1); }
  suling(d, t, l, v) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), h = c.createGain(), g = c.createGain(), vb = c.createOscillator(), vg = c.createGain(), f = hz(d) * 2; o.frequency.setValueAtTime(f * .95, t); o.frequency.setTargetAtTime(f, t, .035); o2.type = 'triangle'; o2.frequency.value = f; h.gain.value = .22; vb.frequency.value = 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * .012, t + Math.min(l, .5)); vb.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + l * .75); g.gain.linearRampToValueAtTime(.0001, t + l * .98); o.connect(g); o2.connect(h).connect(g); this.ke(g, .5); for (const x of [o, o2, vb]) { x.start(t); x.stop(t + l); }
  }
}

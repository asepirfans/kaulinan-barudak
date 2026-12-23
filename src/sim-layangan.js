// Ngadu langlayangan: posisi layangan di langit (samping, tinggi) dan panjang benang. Benang bersilang = saling gesek.
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
const LAWAN = [['ujang', .8, 70], ['dede', .95, 85], ['ucup', 1.1, 100]], K = { santai: .72, biasa: .88, jago: 1.02 };
/** Aturan adu benang. Tiap DETAK detik selama benang bersilang, dua-duanya saling gores. Yang narik lebih tajam, yang ngulur lebih awet, yang benangnya tegang lebih rapuh. */
export const DETAK = .32, AWAS = .66, BAHAYA = .82; const TAJAM = 4.6, NGULUR = .3, RAPUH = 1.8, AWET = .6;
class Layang { constructor(nama, x, warna) { Object.assign(this, { nama, x0: x, warna, az: x * .03, el: .62, L: 26, vaz: 0, vel: 0, vL: 0, benang: 100, penuh: 100, tarik: 0, putus: 0, gesek: 0, putar: 0, tegang: 0 }); } }
export class LayangSim {
  constructor({ tingkat = 'santai', rng = Math.random, manusia = true } = {}) { Object.assign(this, { rng, manusia, k: K[tingkat], t: 0, acara: [], selesai: null, menang: 0, angin: 1, embus: 0, jeda: 1.6 }); this.aku = new Layang('asep', 0, 0); this.aku.L = 20; this.aku.el = .35; this.aku.jago = { santai: 1.15, biasa: 1.2, jago: 1.24 }[tingkat]; this.lawan = null; }
  kabar(j, d = {}) { this.acara.push({ j, ...d }); }
  baru() { const [n, k, b] = LAWAN[this.menang], s = this.rng() < .5 ? -1 : 1, l = this.lawan = new Layang(n, s * 5.5, this.menang + 1); l.benang = l.penuh = b; l.jago = k * this.k; l.az = s * .42; l.L = 24; l.mode = 'hindar'; l.mikir = 2; this.kabar('lawan', { siapa: l }); }
  terbang(p, dt, samping, tarik) {
    p.tarik += ((tarik ? 1 : 0) - p.tarik) * Math.min(1, dt * 7); const w = this.angin; if (p.putus) { p.putus += dt; p.az += dt * .05 * w; p.L += dt * 5 * w; p.el = Math.max(-.02, p.el - dt * (.05 + p.putus * .02)); p.putar += dt * 3; return; }
    const elS = tarik ? 1.05 : .5 - (p.L - 20) * .004; p.vel += ((elS - p.el) * (tarik ? 1.5 : .8) - p.vel * 1.7) * dt; p.el += p.vel * dt; p.vaz += (samping * 1.15 * (.8 + w * .3) - p.vaz * 2.1 - p.az * .22) * dt; p.az = jepit(p.az + p.vaz * dt, -.85, .85); const vL = p.tarik > .5 ? -4.6 : 3.4 * w; p.vL += (vL - p.vL) * Math.min(1, dt * 5); p.L = jepit(p.L + p.vL * dt, 14, 36); if ((p.L <= 14 && p.vL < 0) || (p.L >= 36 && p.vL > 0)) p.vL = 0; { const mau = p.tarik * (.5 + (w - 1) * .45 + (this.sentuh ? .48 : 0)); p.tegang += (mau - p.tegang) * Math.min(1, dt * (mau > p.tegang ? .85 : 2.2)); } p.putar = -p.vaz * .9;
  }
  /** Titik layangan di bidang samping-tinggi, dilihat dari tepi sawah. */
  titik(p) { return [p.x0 + Math.sin(p.az) * Math.cos(p.el) * p.L, 1.1 + Math.sin(p.el) * p.L]; }
  silang(a, b) { const [x1, y1] = [a.x0, 1.1], [x2, y2] = this.titik(a), [x3, y3] = [b.x0, 1.1], [x4, y4] = this.titik(b), d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(d) < 1e-6) return null; const t = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, u = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d; return t > .08 && t < 1 && u > .08 && u < 1 ? { t, u, x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t } : null; }
  langkah(dt, i) {
    if (this.selesai) { this.terbang(this.aku, dt, 0, false); if (this.lawan) this.terbang(this.lawan, dt, 0, false); return; } this.t += dt; this.embus -= dt; if (this.embus < -5 - this.rng() * 4) { this.embus = 1.8 + this.rng() * 1.6; this.kabar('angin'); } this.angin += ((this.embus > 0 ? 1.75 : 1) - this.angin) * dt * 1.6; const a = this.aku; if (!this.lawan && (this.jeda -= dt) < 0) this.baru();
    this.terbang(a, dt, i.x, i.tarik); const l = this.lawan; if (l) { if (!l.putus) { const [x, t] = this.otak(l, a, dt); this.terbang(l, dt, x, t); } else this.terbang(l, dt, 0, false); }
    const kena = l && !l.putus && !a.putus ? this.silang(a, l) : null; if (kena && !this.sentuh) { this.detak = DETAK * .6; this.adu = { ke: 0, dari: 0, t: 0 }; this.kabar('silang', kena); } if (!kena && this.sentuh) this.kabar('lepas'); this.sentuh = kena;
    if (kena) { this.adu.t += dt; if ((this.detak -= dt) <= 0) { this.detak += DETAK; const ke = this.gores(a, l), dari = this.gores(l, a); l.benang -= ke; a.benang -= dari; this.adu.ke = ke; this.adu.dari = dari; this.kabar('gesek', { ke, dari, telak: l.tegang > AWAS && a.tarik > .5, luka: a.tegang > AWAS }); } }
    for (const p of [a, l]) if (p && !p.putus) { p.lebih = p.tegang > BAHAYA ? (p.lebih || 0) + dt : 0; if (p.lebih > .4) { p.lebih -= .4; const d = 2.2; p.benang -= d; if (p === a) this.kabar('kencang', { d }); } }
    if (l && !l.putus && l.benang <= 0) { l.putus = .01; l.benang = 0; this.menang++; this.kabar('putus', { siapa: l, menang: true }); this.jeda = 3.4; } if (!a.putus && a.benang <= 0) { a.putus = .01; a.benang = 0; this.kabar('putus', { siapa: a, menang: false }); this.jeda = 2.8; }
    if (a.putus && (this.jeda -= 0) && a.putus > 2.6) this.tamat(false); else if (l?.putus && l.putus > 3.2) { if (this.menang >= LAWAN.length) this.tamat(true); else { this.lawan = null; this.jeda = .6; a.benang = Math.min(100, a.benang + 45); } }
  }
  /** Seberapa dalam benang p menggores benang q dalam satu detak. */
  gores(p, q) { const laju = (p.tarik > .5 ? 1 : NGULUR) + Math.min(.35, Math.abs(p.vaz) * .9); return TAJAM * laju * (p.jago || 1) * (q.tegang > AWAS ? RAPUH : q.tarik < .5 ? AWET : 1); }
  tamat(m) { this.selesai = { menang: m, putus: this.menang }; this.kabar('usai'); }
  otak(l, a, dt) { if ((l.mikir -= dt) < 0) { l.mikir = .7 + this.rng() * 1.1; const r = this.rng(); l.mode = l.mode === 'hindar' ? (r < .35 + l.jago * .3 ? 'serang' : 'hindar') : r < .3 ? 'hindar' : 'serang'; l.t = this.rng() < .55; } const [ax] = this.titik(a), [lx] = this.titik(l), lewat = Math.sign(a.x0 - l.x0); if (this.sentuh) { const batas = l.jago > .92 ? .7 : l.jago > .7 ? .78 : .92; if (l.tegang > batas) l.tahan = false; else if (l.tegang < .32) l.tahan = true; return [Math.sin(this.t * 1.7) * .35, l.tahan !== false]; } if (l.mode === 'serang') { const t = ax + lewat * 3; return [jepit((t - lx) * .5, -1, 1), l.tegang < .6 && l.t]; } return [jepit((l.x0 * 1.6 - lx) * .3, -1, 1), l.el < .5]; }
}

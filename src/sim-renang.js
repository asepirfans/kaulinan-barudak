// Balap renang di balong: bolak-balik, kayuh kiri-kanan bergantian dengan irama, nyilem di bawah rintangan.
const jepit = (v, a, b) => Math.max(a, Math.min(b, v));
export const PJ = 7.3, BALIK = 4, IRAMA = .5, BAMBU = 2.3, BEBEK = -2.5, AWAL = -8.52, JALUR = [2.25, .75, -.75, -2.25];
const K = { santai: .84, biasa: .93, jago: .995 };
export class RenangSim {
  constructor({ tingkat = 'santai', rng = Math.random, manusia = true } = {}) {
    Object.assign(this, { rng, manusia, tingkat, k: K[tingkat], t: 0, hitung: 3.2, fase: 'siap', acara: [], selesai: null, urut: [], bebekZ: 0 });
    this.p = ['asep', 'dede', 'siti', 'ujang'].map((nama, n) => ({ nama, n, z: JALUR[n], s: 0, v: 0, x: AWAL, arah: 1, dalam: 0, nyilem: false, napas: 1, sisi: 0, kayuh: 9, mutu: 0, irama: 0, fase: 0, pusing: 0, balik: 9, kelar: 0, bak: [.99, 1.02, .97, 1.0][n] * (.98 + rng() * .04), ts: .3 + rng() * .3, luncur: 0, jago: rng() }));
    this.aku = this.p[0];
  }
  kabar(j, d = {}) { this.acara.push({ j, ...d }); }
  /** Jarak s dalam meter -> posisi x dan arah berenang. */
  tempat(p) { const L = PJ * 2, n = Math.min(BALIK - 1, Math.floor(p.s / L)), f = Math.min(p.s, L * BALIK) - n * L; p.putaran = n; p.arah = n % 2 ? -1 : 1; p.x = p.arah > 0 ? -PJ + f : PJ - f; }
  kayuhan(p, sisi) {
    if (p.pusing > 0 || p.kelar || p.luncur < 1) return; const j = p.kayuh; let q = Math.exp(-(((j - IRAMA) / .17) ** 2)); if (j > IRAMA) q = Math.max(q, .5); if (sisi === p.sisi) q = .12; else p.fase = Math.round(p.fase) + .001; p.sisi = sisi; q = Math.max(.12, q); p.kayuh = 0; p.mutu = q; p.irama = q > .7 ? Math.min(8, p.irama + 1) : q < .4 ? 0 : Math.max(0, p.irama - 1); p.v += .66 * q * (1 + p.irama * .022) * (p.dalam > .5 ? .55 : 1); p.napas -= q < .3 ? .035 : .008; this.kabar('kayuh', { siapa: p, mutu: q, orang: p === this.aku && this.manusia });
  }
  langkah(dt, i = {}) {
    this.t += dt; this.bebekZ = Math.sin(this.t * .42) * 2.4; if (this.fase === 'siap') { const a = Math.ceil(this.hitung); this.hitung -= dt; const b = Math.ceil(this.hitung); if (a !== b && b > 0 && b < 4) this.kabar('hitung', { n: b }); if (this.hitung <= 0) { this.fase = 'main'; this.t0 = this.t; this.kabar('mulai'); } return; }
    for (const p of this.p) this.renang(p, dt, i); const l = [...this.p].sort((a, b) => (a.kelar || 1e9) - (b.kelar || 1e9) || b.s - a.s); l.forEach((p, n) => { p.posisi = n + 1; }); this.urut = l;
    if (this.fase === 'main' && this.aku.kelar) { this.fase = 'usai'; this.tu = 0; } if (this.fase === 'main' && l[0].kelar && this.t - this.t0 - l[0].kelar > 22) { this.fase = 'usai'; this.tu = 0; } if (this.fase === 'usai' && !this.selesai) { this.selesai = { menang: this.aku.posisi === 1, posisi: this.aku.posisi, waktu: this.aku.kelar || 0, juara: l[0] }; this.kabar('usai'); }
  }
  renang(p, dt, i) {
    if (p.luncur < 1) { p.luncur = Math.min(1, p.luncur + dt / .8); p.x = AWAL + (1.7 - PJ - AWAL) * p.luncur; if (p.luncur >= 1) { p.s = 1.7; p.v = 2.1; p.kayuh = .3; this.kabar('cebur', { siapa: p }); } return; }
    if (p.kelar) { p.v *= 1 - Math.min(1, dt * 3); p.dalam += (0 - p.dalam) * Math.min(1, dt * 5); return; } p.kayuh += dt; p.balik += dt; p.fase += (Math.ceil(p.fase) - p.fase) * Math.min(1, dt * 7); const orang = this.manusia && p === this.aku;
    if (p.pusing > 0) { p.pusing -= dt; p.nyilem = false; } else if (orang) { if (i.kiri) this.kayuhan(p, -1); if (i.kanan) this.kayuhan(p, 1); p.nyilem = !!i.nyilem; } else this.otak(p, dt);
    p.dalam += ((p.nyilem ? 1 : 0) - p.dalam) * Math.min(1, dt * 6); if (p.dalam > .5) p.napas -= dt * .42; else p.napas = Math.min(1, p.napas + dt * .15); if (p.napas <= 0) { p.napas = .3; p.pusing = 1.1; p.irama = 0; p.v *= .5; this.kabar('ngap', { siapa: p, orang }); }
    p.v -= p.v * dt * (p.dalam > .5 ? .78 : .92); const x0 = p.x, n0 = p.putaran ?? 0; p.s += p.v * dt; this.tempat(p);
    if (p.putaran !== n0 && p.s < PJ * 2 * BALIK) { p.balik = 0; p.v = Math.max(p.v, 1.2) + .75; p.kayuh = .25; this.kabar('balik', { siapa: p, orang }); }
    for (const [n, x] of [['bambu', BAMBU], ['bebek', BEBEK]]) if ((x0 - x) * (p.x - x) <= 0 && p.putaran === n0 && p.dalam < .5 && p.mental !== n + n0 && (n === 'bambu' || Math.abs(this.bebekZ - p.z) < .85)) { p.mental = n + n0; p.v *= .22; p.pusing = .65; p.irama = 0; this.kabar('tabrak', { siapa: p, apa: n, orang }); }
    if (p.s >= PJ * 2 * BALIK && !p.kelar) { p.kelar = this.t - this.t0; p.s = PJ * 2 * BALIK; this.tempat(p); this.kabar('finis', { siapa: p, orang, n: this.p.filter((q) => q.kelar).length }); }
  }
  otak(p, dt) {
    const beda = this.aku.s - p.s, kr = this.manusia ? jepit(beda * .012, -.05, .06) : 0; p.ts -= dt; if (p.ts <= 0) { this.kayuhan(p, p.sisi === 1 ? -1 : 1); const g = .5 / (this.k * p.bak + kr); p.ts = g; p.v += (this.k * p.bak + kr - 1) * .5; }
    const dekat = [['bambu', BAMBU], ['bebek', BEBEK]].find(([n, x]) => { const d = (x - p.x) * p.arah; return d > -.25 && d < 1.25 && (n === 'bambu' || Math.abs(this.bebekZ - p.z) < 1.3); }); if (dekat) { const kunci = dekat[0] + p.putaran; if (p.kunci !== kunci) { p.kunci = kunci; p.sadar = this.rng() < { santai: .72, biasa: .86, jago: .96 }[this.tingkat]; } p.nyilem = p.sadar; } else p.nyilem = false;
  }
}

// Voli sawah: dua lawan dua di petak lumpur. x = panjang lapangan (tim 0 di kiri), z = lebar, y = tinggi dari lumpur.
const jepit = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
export const HX = 5, HZ = 2.7, NET = 1.72, RBV = .14, G = 8.2, TERIMA = .92, ATAS = 1.62, SMES = 2.12, SKOR = 7;
const K = { santai: { laju: .74, smes: .4, jago: .45, blok: .15, bantu: .9 }, biasa: { laju: .88, smes: .62, jago: .7, blok: .3, bantu: .6 }, jago: { laju: .97, smes: .74, jago: .8, blok: .4, bantu: .4 } };
const LARI = 3.9;
export class VoliSim {
  constructor({ tingkat = 'santai', rng = Math.random, manusia = true } = {}) {
    Object.assign(this, { rng, manusia, k: K[tingkat], t: 0, acara: [], selesai: null, skor: [0, 0], servis: 0, fase: 'servis', tf: 0, tenaga: 0, giliran: [0, 0], reli: 0 });
    this.p = [['asep', 0], ['eneng', 0], ['ujang', 1], ['siti', 1]].map(([nama, tim], n) => ({ nama, tim, n, x: 0, z: 0, vx: 0, vz: 0, y: 0, vy: 0, face: tim ? -Math.PI / 2 : Math.PI / 2, laju: 0, pukul: 9, jenis: '', jatuh: 0, minta: 0, ax: 0, az: 0 }));
    this.b = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, dipegang: null }; this.aku = this.p[0]; this.siap();
  }
  kabar(j, d = {}) { this.acara.push({ j, ...d }); }
  tim(t) { return this.p.filter((q) => q.tim === t); }
  /** Siapkan servis: yang giliran di belakang garis, temannya dekat net. */
  siap() {
    const t = this.servis; this.fase = 'servis'; this.tf = 0; this.sentuh = 0; this.akhir = null; this.sisi = t; this.reli = 0; this.serang = null; this.ngecas = false; this.tenaga = 0;
    for (const u of [0, 1]) { const l = this.tim(u), k = u ? 1 : -1, d = this.giliran[u] % 2, a = l[d], b = l[1 - d]; if (u === t) { this.pelempar = a; a.tx = k * (HX + .35); a.tz = .9 * k; b.tx = k * 1.7; b.tz = -.9 * k; } else { a.tx = k * 3.2; a.tz = 1.2; b.tx = k * 3.2; b.tz = -1.2; } }
    if (this.p[0].x === 0 && this.t === 0) for (const q of this.p) { q.x = q.tx; q.z = q.tz; } this.b.dipegang = this.pelempar; if (this.manusia) this.aku = t === 0 ? this.pelempar : this.tim(0)[0];
  }
  /** Luncurkan bola ke titik (x, z) di ketinggian yt lewat puncak ya. */
  lambung(x, z, ya, yt = RBV) { const b = this.b; ya = Math.max(ya, b.y + .12, yt + .1); b.vy = Math.sqrt(2 * G * (ya - b.y)); const T = (b.vy + Math.sqrt(2 * G * (ya - yt))) / G; b.vx = (x - b.x) / T; b.vz = (z - b.z) / T; this.ramal(); }
  /** Bola tajam: waktu terbang dipilih sependek mungkin yang masih lewat di atas net. */
  tajam(x, z, T, lewat = .1) { const b = this.b; for (let i = 0; i < 40; i++, T += .03) { b.vx = (x - b.x) / T; b.vz = (z - b.z) / T; b.vy = (RBV - b.y + G * T * T / 2) / T; const tn = -b.x / b.vx; if (tn <= 0 || b.y + b.vy * tn - G * tn * tn / 2 > NET + RBV + lewat) break; } this.ramal(); }
  /** Kapan dan di mana bola turun sampai ketinggian h. */
  turun(h) { const b = this.b, d = b.vy * b.vy + 2 * G * (b.y - h); if (d < 0) return null; const T = (b.vy + Math.sqrt(d)) / G; return T < 0 ? null : { T, x: b.x + b.vx * T, z: b.z + b.vz * T }; }
  ramal() { const l = this.turun(TERIMA) || this.turun(RBV), j = this.turun(RBV); this.jatuhDi = j; this.sisi = (j?.x ?? this.b.x) < 0 ? 0 : 1; this.tuju = l; this.pilihPenerima(); }
  masuk(p, r = 0) { return Math.abs(p.x) < HX + RBV + r && Math.abs(p.z) < HZ + RBV + r; }
  pilihPenerima() {
    const u = this.sisi, l = this.tim(u), J = this.tuju; if (!J) return; const boleh = l.filter((q) => q !== this.akhir); this.penerima = (boleh.length ? boleh : l).reduce((a, q) => hyp(q.x - J.x, q.z - J.z) + q.jatuh * 3 < hyp(a.x - J.x, a.z - J.z) + a.jatuh * 3 ? q : a);
    this.penerima.salah = (1 - (u ? this.k.jago : .8)) * (this.rng() - .5) * 1.5; if (this.manusia && u === 0) this.aku = this.penerima; else if (this.manusia && this.fase === 'main') this.aku = l === this.tim(0) ? this.aku : this.tim(0).reduce((a, q) => Math.abs(q.x) < Math.abs(a.x) ? q : a);
  }
  langkah(dt, i = {}) {
    this.t += dt; this.tf += dt; for (const q of this.p) { q.pukul += dt; q.jatuh = Math.max(0, q.jatuh - dt); q.minta = Math.max(0, q.minta - dt); }
    if (this.fase === 'servis') this.servisan(dt, i); else if (this.fase === 'main') this.main(dt, i); else if (this.fase === 'poin') { this.bola(dt); if (this.tf > 2.1) { if (this.skor.some((v) => v >= SKOR)) { this.fase = 'usai'; this.selesai = { menang: this.skor[0] > this.skor[1], skor: [...this.skor] }; this.kabar('usai'); } else this.siap(); } }
    this.gerak(dt, i);
  }
  servisan(dt, i) {
    const a = this.pelempar, b = this.b, k = a.tim ? 1 : -1; b.x = a.x - k * .28; b.z = a.z; b.y = .84; b.vx = b.vy = b.vz = 0; if (hyp(a.x - a.tx, a.z - a.tz) > .25 || this.tf < .5) return; let kuat = null;
    if (this.manusia && a.tim === 0) { if (i.a) { this.ngecas = true; this.tc = 0; } if (this.ngecas) { this.tc += dt; const f = (this.tc / .95) % 2; this.tenaga = f < 1 ? f : 2 - f; if (i.aLepas || !i.aTahan) { kuat = this.tenaga; this.ngecas = false; } } this.incar = { x: .2 + this.tenaga * 6.1, z: jepit((i.z || 0) * 2, -2, 2) }; }
    else if (this.tf > 1.5) { const j = a.tim ? this.k.jago : .8; kuat = .58 + (this.rng() - .5) * (.62 - j * .4); this.incar = { x: -k * (.2 + kuat * 6.1), z: (this.rng() - .5) * 3.8 }; }
    if (kuat === null) return; a.pukul = 0; a.jenis = 'servis'; b.dipegang = null; this.akhir = a; this.sentuh = 0; this.fase = 'main'; this.tf = 0; b.y = 1.1; if (kuat < .16) this.lambung(this.incar.x * .2, this.incar.z, 1.5); else this.lambung(this.incar.x, this.incar.z, 3.1); this.kabar('servis', { siapa: a, kuat });
  }
  main(dt, i) {
    const b = this.b, x0 = b.x; this.bola(dt);
    if (x0 * b.x < 0 || (x0 !== 0 && b.x === 0)) { this.lewat(x0); }
    if (this.fase !== 'main') return; const J = this.tuju, r = this.penerima; if (this.manusia) { if (i.a) this.aku.minta = .34; if (i.b) this.smes(this.aku, i); }
    // smes yang sudah dijadwalkan
    if (this.serang) { const s = this.serang; s.T -= dt; const q = s.p; q.x += (s.x - q.x) * Math.min(1, dt * 11); q.z += (s.z - q.z) * Math.min(1, dt * 11); if (s.T <= 0) { this.serang = null; this.hantam(q, s, i); } return; }
    if (!r || !J || !this.masukJangkau(r)) { this.otakSerang(r, dt); return; }
    this.oper(r, i);
  }
  masukJangkau(r) { const b = this.b; const k = r.tim ? 1 : -1, h = this.sentuh ? ATAS : TERIMA; return b.vy < 0 && b.y < h + .1 && b.y > .22 && hyp(b.x - r.x + k * .2, b.z - r.z) < .66 && !r.jatuh && (b.x < 0 ? 0 : 1) === r.tim; }
  /** Terima, umpan, atau kembalikan bola. */
  oper(q, i = {}) {
    const b = this.b, k = q.tim ? 1 : -1, orang = this.manusia && q === this.aku, pas = orang ? q.minta > 0 : this.rng() < (q.tim ? this.k.jago : .8), n = ++this.sentuh, tm = this.tim(q.tim).find((x) => x !== q), keras = Math.hypot(b.vx, b.vy, b.vz) > 7.2, letih = Math.min(1, this.reli / 26), acak = (pas ? .3 : .95) * (1 + letih), gagal = n < 3 && this.rng() < (keras ? (orang ? (pas ? .16 : .62) * (1.25 - this.k.bantu) : q.tim ? .74 - this.k.jago * .5 : .42) : orang && !pas ? .1 : 0) + letih * .22, R = () => (this.rng() - .5) * 2 * acak; this.akhir = q; q.pukul = 0; q.minta = 0; this.reli++; { const h = b.y > 1.15 ? .2 : .42, m = Math.min(1, .6); b.x += (q.x - k * h - b.x) * m; b.z += (q.z - b.z) * m; }
    if (gagal) { q.jenis = 'bawah'; const s = this.rng() < .5 ? -1 : 1; this.lambung(q.x + k * (.6 + this.rng() * 2.6), q.z + s * (1.9 + this.rng() * 1.9), 1.5 + this.rng() * .7); this.kabar('mental', { siapa: q, orang }); return; }
    if (n >= 3) { q.jenis = 'oper'; const z = orang ? jepit((i.z || 0) * 2.1, -2.2, 2.2) : (this.rng() - .5) * 4; this.lambung(-k * (2.9 + (orang ? -(i.x || 0) * k * 1.3 : 0)) + R(), z + R(), 3 + this.rng() * .4); this.sentuh = 0; }
    else if (n === 1) { q.jenis = 'bawah'; this.lambung(k * 1.7 + R(), jepit(tm.z * .6, -1.5, 1.5) + R(), 3.15); } else { q.jenis = 'atas'; this.lambung(k * (1.05 + .15 * acak) + R() * .45, jepit(tm.z * .75, -1.9, 1.9) + R() * .6, 3.35); }
    this.kabar(q.jenis, { siapa: q, pas, orang });
  }
  otakSerang(r, dt) {
    const b = this.b; if (!r) return;
    if (r.jatuh <= 0 && !(this.manusia && r === this.aku) && this.sentuh === 2) { const h = this.turun(SMES); if (h && h.T < .4 && Math.abs(h.x) < 2.6 && hyp(h.x - r.x, h.z - r.z) < 1.1 && r.mau !== this.reli) { r.mau = this.reli; if (this.rng() < (r.tim ? this.k.smes : .75)) this.smes(r, {}); } }
    // nyungsep: bola hampir jatuh dan masih agak jauh
    const d = hyp(b.x - r.x, b.z - r.z); if (b.vy < 0 && b.y < .55 && b.y > .16 && d > .6 && d < 1.45 && !r.jatuh && (b.x < 0 ? 0 : 1) === r.tim && this.sentuh < 3) { const orang = this.manusia && r === this.aku; if (orang ? r.minta > 0 : r.sel !== this.reli && this.rng() < (r.tim ? this.k.jago : .7) * .75) { r.jatuh = 1; r.jatuhX = b.x - r.x; r.jatuhZ = b.z - r.z; r.face = Math.atan2(b.x - r.x, b.z - r.z); this.oper(r); r.jenis = 'nyungsep'; this.kabar('nyungsep', { siapa: r, orang }); } r.sel = this.reli; }
  }
  /** Loncat buat nyemes (bola di sisi sendiri) atau ngeblok (bola di sisi lawan). */
  smes(q, i) {
    if (q.jatuh || q.y > 0 || this.serang) return; const b = this.b, k = q.tim ? 1 : -1;
    if (this.sisi === q.tim && q !== this.akhir) { const h = this.turun(SMES); if (!h || h.T > .75 || Math.abs(h.x) > HX || hyp(h.x - q.x, h.z - q.z) > 1.7) return; const mutu = 1 - Math.min(1, Math.abs(h.T - .34) / .36); this.serang = { p: q, T: h.T, x: h.x + k * .22, z: h.z, mutu: this.manusia && q === this.aku ? mutu : (q.tim ? this.k.jago : .75) * (.6 + this.rng() * .5) }; q.vy = Math.max(2.6, G * Math.max(.3, h.T) * .95); q.y = .01; q.jenis = 'smes'; q.pukul = -h.T; this.penerima = q; this.kabar('loncat', { siapa: q }); }
    else if (this.sisi !== q.tim && Math.abs(q.x) < 1.6) { q.vy = 3.1; q.y = .01; q.jenis = 'blok'; q.pukul = 0; q.blok = .75; this.kabar('loncat', { siapa: q }); }
  }
  hantam(q, s, i) {
    const k = q.tim ? 1 : -1, orang = this.manusia && q === this.aku, l = this.tim(1 - q.tim), m = s.mutu; let x, z; if (orang && hyp(i.x || 0, i.z || 0) > .25) { x = 3.1 - (i.x || 0) * k * 1.6; z = (i.z || 0) * 2.3; } else { const c = [[4.2, 1.9], [4.2, -1.9], [2.2, 2], [2.2, -2], [4.3, 0]].map(([u, v]) => [u, v, Math.min(...l.map((e) => hyp(e.x + k * u, e.z - v))) + this.rng() * 1.2]).sort((a, b) => b[2] - a[2])[0]; x = c[0]; z = c[1]; }
    const g = (1 - m) * 1.1; this.akhir = q; this.sentuh = 0; this.reli++; q.jenis = 'smes'; q.pukul = 0; const e = () => (this.rng() - .5) * 2 * g; this.tajam(-k * (x + e()), z + e() * .8, .82 - m * .34, m < .22 ? -.45 : .07); this.kabar('smes', { siapa: q, mutu: m, orang });
    if (this.rng() < this.k.blok * (q.tim ? 0 : 1)) { const d = l.reduce((a, e2) => Math.abs(e2.x) < Math.abs(a.x) ? e2 : a); if (Math.abs(d.x) < 1.7) { d.vy = 3; d.y = .01; d.jenis = 'blok'; d.pukul = 0; d.blok = .7; } }
  }
  lewat(x0) {
    const b = this.b, t = b.x < 0 ? 0 : 1; if (b.y < NET + RBV * .6 && Math.abs(b.z) < HZ + .35) { b.x = Math.sign(x0) * .1; b.vx *= -.14; b.vz *= .4; b.vy = Math.min(b.vy, .4); this.kabar('net'); this.serang = null; this.ramal(); return; }
    const d = this.tim(t).find((q) => q.blok > 0 && q.y > .16 && Math.abs(q.z - b.z) < .62 && Math.abs(q.x) < 1.7); if (d && b.y < 2.55) { d.blok = 0; b.x = Math.sign(b.x) * -.02; this.akhir = d; this.sentuh = 0; b.vx *= -.45; b.vy = this.rng() < .6 ? -.6 : 2.4; b.vz += (this.rng() - .5) * 1.6; this.kabar('blok', { siapa: d }); this.ramal(); return; }
    this.sentuh = 0; this.ramal();
  }
  bola(dt) {
    const b = this.b; b.vy -= G * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y > RBV) return; b.y = RBV; const v = -b.vy; b.vy = v > 1 ? v * .28 : 0; b.vx *= .45; b.vz *= .45;
    if (this.fase === 'main') { const dalam = this.masuk(b), s = b.x < 0 ? 0 : 1, dapat = dalam ? 1 - s : 1 - this.akhir.tim; this.serang = null; this.fase = 'poin'; this.tf = 0; this.skor[dapat]++; if (dapat !== this.servis) this.giliran[dapat]++; this.servis = dapat; this.dapat = dapat; this.kabar('poin', { tim: dapat, dalam, oleh: this.akhir, x: b.x, z: b.z }); } else if (v > 1) this.kabar('plok', { x: b.x, z: b.z });
  }
  gerak(dt, i) {
    for (const q of this.p) {
      const k = q.tim ? 1 : -1; if (q.y > 0) { q.vy -= G * dt; q.y = Math.max(0, q.y + q.vy * dt); if (!q.y) this.kabar('darat', { siapa: q }); } q.blok = Math.max(0, (q.blok || 0) - dt); if (this.serang?.p === q) { q.laju = 0; q.face = k > 0 ? -Math.PI / 2 : Math.PI / 2; continue; }
      const laju = LARI * (q.tim ? this.k.laju : 1); let gx = 0, gz = 0, tx = q.tx, tz = q.tz, cepat = laju, orang = this.manusia && q === this.aku && this.fase === 'main';
      if (this.fase === 'main') {
        if (this.sisi === q.tim) { const J = this.tuju; if (q === this.penerima && J) { const n = this.sentuh, at = (n === 2 ? this.turun(SMES) : n === 1 ? this.turun(ATAS) : null) || J; tx = at.x + k * (n === 2 ? .3 : n === 1 ? .2 : .42) + (q.salah || 0) * .5; tz = at.z + (q.salah || 0) * .5; if (!this.masuk(this.jatuhDi, .25) && this.sentuh === 0 && !orang) { tx = q.x; tz = q.z; } } else { tx = k * (this.sentuh === 1 && this.akhir === q ? 1.5 : 2.4); tz = jepit(-(this.tuju?.z ?? 0) * .7, -1.5, 1.5); } }
        else { const d = this.tim(q.tim)[0] === q; tx = k * (this.sentuh >= 2 && d ? 1.35 : 3.4); tz = this.sentuh >= 2 && d ? jepit(this.tuju?.z ?? 0, -2, 2) : d ? 1.2 : -1.2; }
      } else if (this.fase !== 'servis') { tx = q.x; tz = q.z; if (this.fase === 'poin' && q.tim === this.dapat && this.tf > .15 && this.tf < 1.5) { const m = this.tim(q.tim).find((o) => o !== q), D = hyp(m.x - q.x, m.z - q.z); if (D > .85) { tx = (q.x + m.x) / 2; tz = (q.z + m.z) / 2; } q.hadap = m; } else q.hadap = null; } else q.hadap = null;
      const px = orang ? i.x || 0 : 0, pz = orang ? i.z || 0 : 0; if (orang && hyp(px, pz) > .15) { const n = Math.max(1, hyp(px, pz)); gx = px / n * laju; gz = pz / n * laju; } else { const dx = tx - q.x, dz = tz - q.z, d = hyp(dx, dz); if (orang) cepat *= this.k.bantu; const v = Math.min(cepat, d * 7); if (d > .04) { gx = dx / d * v; gz = dz / d * v; } }
      if (q.jatuh > 0) { const w = q.jatuh > .72 ? 3.6 : 0; gx = (q.jatuhX || 0) * w; gz = (q.jatuhZ || 0) * w; } const a = Math.min(1, dt * (q.jatuh ? 20 : 11)); q.vx += (gx - q.vx) * a; q.vz += (gz - q.vz) * a; q.x += q.vx * dt; q.z += q.vz * dt; q.x = k * Math.max(.42, Math.min(HX + 1.1, q.x * k)); q.z = jepit(q.z, -HZ - .7, HZ + .7); q.laju = hyp(q.vx, q.vz);
      if (!q.jatuh) { const jauhT = hyp(tx - q.x, tz - q.z), tujuF = q.laju > 1.9 && (this.fase !== 'main' || jauhT > .9 || orang) ? Math.atan2(q.vx, q.vz) : q.hadap ? Math.atan2(q.hadap.x - q.x, q.hadap.z - q.z): Math.atan2(this.b.x - q.x + -k * .8, this.b.z - q.z), d = Math.atan2(Math.sin(tujuF - q.face), Math.cos(tujuF - q.face)); q.face += d * Math.min(1, dt * 9); }
    }
    const [a, b] = [this.tim(0), this.tim(1)]; for (const [u, v] of [a, b]) { const dx = v.x - u.x, dz = v.z - u.z, d = hyp(dx, dz) || .01; if (d < .62) { const g = (.62 - d) / 2 / d; u.x -= dx * g; u.z -= dz * g; v.x += dx * g; v.z += dz * g; } }
  }
}

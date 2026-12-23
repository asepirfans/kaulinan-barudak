// Aturan ucing sumput dan popolisian, tanpa gambar. Peta kampung dibaca dari daftar rintangan.
const hyp = Math.hypot, jepit = (v, a, b) => Math.max(a, Math.min(b, v));
export const BATAS = { x0: -28.5, x1: 30.5, z0: -38, z1: -7.6 }, HONG = { x: -3.4, z: -21.6 };
const S = .5; export const BADAN = .34;
export class Peta {
  constructor(r) {
    this.r = r; this.nx = Math.ceil((BATAS.x1 - BATAS.x0) / S); this.nz = Math.ceil((BATAS.z1 - BATAS.z0) / S); this.g = new Uint8Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) this.g[j * this.nx + i] = this.kena(BATAS.x0 + (i + .5) * S, BATAS.z0 + (j + .5) * S, .37) ? 1 : 0;
    const q = [this.sel(0, -20)], d = this.dekatHong = new Int32Array(this.g.length).fill(-1); d[q[0]] = 0; for (let k = 0; k < q.length; k++) for (const [n] of this.tetangga(q[k])) if (d[n] < 0) { d[n] = d[q[k]] + 1; q.push(n); } for (let k = 0; k < d.length; k++) if (d[k] < 0) this.g[k] = 1;   // kantong buntu dianggap tertutup
  }
  sel(x, z) { return jepit(Math.floor((z - BATAS.z0) / S), 0, this.nz - 1) * this.nx + jepit(Math.floor((x - BATAS.x0) / S), 0, this.nx - 1); }
  titik(k) { return [BATAS.x0 + (k % this.nx + .5) * S, BATAS.z0 + (Math.floor(k / this.nx) + .5) * S]; }
  jarak(o, x, z) { return o.r !== undefined ? hyp(x - o.x, z - o.z) - o.r : hyp(Math.max(0, Math.abs(x - o.x) - o.hw), Math.max(0, Math.abs(z - o.z) - o.hd)); }
  kena(x, z, r) { return this.r.some((o) => this.jarak(o, x, z) < r); }
  *tetangga(k) { const i = k % this.nx, j = (k / this.nx) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x >= this.nx || z >= this.nz) continue; const n = z * this.nx + x; if (this.g[n]) continue; if (a && b && (this.g[j * this.nx + x] || this.g[z * this.nx + i])) continue; yield [n, a && b ? 1.414 : 1]; } }
  bebas(x, z) { let k = this.sel(x, z); if (!this.g[k]) return k; let b = -1, bd = 1e9; const i0 = k % this.nx, j0 = (k / this.nx) | 0; for (let j = Math.max(0, j0 - 9); j < Math.min(this.nz, j0 + 10); j++) for (let i = Math.max(0, i0 - 9); i < Math.min(this.nx, i0 + 10); i++) { const n = j * this.nx + i, d = hyp(i - i0, j - j0); if (!this.g[n] && d < bd) { bd = d; b = n; } } return b < 0 ? this.sel(0, -20) : b; }
  cari(ax, az, bx, bz) {
    const a = this.bebas(ax, az), b = this.bebas(bx, bz), n = this.g.length, G = new Float32Array(n).fill(1e9), P = new Int32Array(n).fill(-1), tx = b % this.nx, tz = (b / this.nx) | 0, H = (k) => hyp(k % this.nx - tx, ((k / this.nx) | 0) - tz), heap = [[H(a), a]]; G[a] = 0;
    const naik = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, ambil = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    while (heap.length) { const [f, k] = ambil(); if (k === b) break; if (f > G[k] + H(k) + .001) continue; for (const [m, w] of this.tetangga(k)) if (G[k] + w < G[m]) { G[m] = G[k] + w; P[m] = k; naik([G[m] + H(m), m]); } }
    const jalur = []; for (let k = b; k >= 0; k = P[k]) jalur.push(this.titik(k)); jalur.reverse(); const out = []; let i = 0; while (i < jalur.length - 1) { let j = jalur.length - 1; while (j > i + 1 && !this.garis(...jalur[i], ...jalur[j])) j = Math.max(i + 1, j - Math.max(1, (j - i) >> 2)); out.push(jalur[j]); i = j; } return out.length ? out : [this.titik(b)];
  }
  garis(ax, az, bx, bz) { const n = Math.ceil(hyp(bx - ax, bz - az) / .2); for (let i = 0; i <= n; i++) if (this.g[this.sel(ax + (bx - ax) * i / n, az + (bz - az) * i / n)]) return false; return true; }
  /** Dorong badan keluar dari benda. Diulang sampai benar-benar bebas, termasuk di sudut sempit. */
  dorong(p, r = BADAN) {
    for (let n = 0; n < 4; n++) { let kena = false; for (const o of this.r) { const dx = p.x - o.x, dz = p.z - o.z; if (o.r !== undefined) { const d = hyp(dx, dz) || .001, m = o.r + r; if (d < m - 1e-4) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; kena = true; } } else { const cx = jepit(dx, -o.hw, o.hw), cz = jepit(dz, -o.hd, o.hd), ex = dx - cx, ez = dz - cz, d = hyp(ex, ez); if (d >= r - 1e-4) continue; kena = true; if (d > 1e-5) { p.x = o.x + cx + ex / d * r; p.z = o.z + cz + ez / d * r; } else if (o.hw - Math.abs(dx) < o.hd - Math.abs(dz)) p.x = o.x + Math.sign(dx || 1) * (o.hw + r); else p.z = o.z + Math.sign(dz || 1) * (o.hd + r); } } if (!kena) return; }
  }
  tabrak(p, r = BADAN) { this.dorong(p, r); p.x = jepit(p.x, BATAS.x0, BATAS.x1); p.z = jepit(p.z, BATAS.z0, BATAS.z1); }
  /** Kelihatan atau tidak: benda setinggi `h` ke atas menutup pandangan. */
  lihat(ax, az, bx, bz, h) {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-6; for (const o of this.r) { if (o.tipis || o.h < h) continue; if (o.r !== undefined) { const t = jepit(((o.x - ax) * dx + (o.z - az) * dz) / L, 0, 1); if (hyp(ax + dx * t - o.x, az + dz * t - o.z) < o.r) return false; } else { let t0 = 0, t1 = 1; for (const [a, d, c, w] of [[ax, dx, o.x, o.hw], [az, dz, o.z, o.hd]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(a - c) > w) t1 = -1; } else { let p = (c - w - a) / d, q = (c + w - a) / d; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); } } if (t0 <= t1) return false; } } return true;
  }
}
export class Anak {
  constructor(nama, x, z) { Object.assign(this, { nama, x, z, vx: 0, vz: 0, face: 0, napas: 1, jongkok: false, jalur: null, tx: 0, tz: 0, mikir: 0, macet: 0, tunggu: 0 }); }
  arah(peta, x, z) {                                    // vektor satuan menuju tujuan lewat jalur
    this.sejak = (this.sejak || 0) + 1; if (!this.jalur || (this.sejak > 18 && (hyp(x - this.tx, z - this.tz) > .9 || this.macet > .7))) { this.sejak = 0; this.jalur = peta.cari(this.x, this.z, x, z); this.tx = x; this.tz = z; this.macet = 0; }
    while (this.jalur.length && hyp(this.jalur[0][0] - this.x, this.jalur[0][1] - this.z) < .38) this.jalur.shift(); const [a, b] = this.jalur[0] || [x, z], d = hyp(a - this.x, b - this.z); return d < .12 ? [0, 0] : [(a - this.x) / d, (b - this.z) / d];
  }
  gerak(peta, dt, ux, uz, v) {
    const k = Math.min(1, dt * 9), x = this.x, z = this.z; this.vx += (ux * v - this.vx) * k; this.vz += (uz * v - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt; peta.tabrak(this); const s = hyp(this.x - x, this.z - z) / dt; this.laju = (this.laju || 0) + (s - (this.laju || 0)) * Math.min(1, dt * 10); this.macet = v > 0 && hyp(ux, uz) > .1 && s < v * .25 ? this.macet + dt : Math.max(0, this.macet - dt);
    if (hyp(this.vx, this.vz) > .25) { const a = Math.atan2(this.vx, this.vz) - this.face; this.face += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 11); }
  }
}
export const LAJU = { jalan: 1.7, lari: 3.6, jongkok: 1 };
const TINGKAT = { santai: .84, biasa: .95, jago: 1.05 };
const jr = (a, b) => hyp(a.x - b.x, a.z - b.z);
class Dasar {
  constructor(peta, { tingkat = 'santai', rng = Math.random, manusia = true } = {}) { Object.assign(this, { peta, rng, manusia, k: TINGKAT[tingkat], tingkat, acara: [], t: 0, selesai: null }); }
  kabar(j, d = {}) { this.acara.push({ j, ...d }); }
  kendali(p, dt, i) { const lari = i.lari && p.napas > .03 && !p.jongkok, l = Math.min(1, hyp(i.x, i.z)); if (i.b) p.jongkok = !p.jongkok; if (lari && l > .2) { p.napas = Math.max(0, p.napas - dt * .1); } else p.napas = Math.min(1, p.napas + dt * .22); const d = hyp(i.x, i.z) || 1; p.gerak(this.peta, dt, i.x / d * l, i.z / d * l, p.jongkok ? LAJU.jongkok : lari ? LAJU.lari * 1.16 : LAJU.lari * .74); }
  ke(p, dt, x, z, v) { const [a, b] = p.arah(this.peta, x, z); p.gerak(this.peta, dt, a, b, v); return hyp(p.x - x, p.z - z); }
pisah(l) { for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], d = jr(a, b) || .01; if (d < .6) { const k = (.6 - d) / 2 / d, x = (a.x - b.x) * k, z = (a.z - b.z) * k; a.x += x; a.z += z; b.x -= x; b.z -= z; this.peta.tabrak(a); this.peta.tabrak(b); } } }
}

/** Ucing sumput: ucing nutup mata di pohon hong, yang lain ngumpet. Ketahuan = adu lari ke hong. */
export class SumputSim extends Dasar {
  constructor(peta, o = {}) {
    super(peta, o); this.peran = o.peran || 'ucing'; const nama = ['ucup', 'asep', 'eneng', 'ujang', 'siti', 'dede'], aku = o.aku || 'asep', lain = nama.filter((n) => n !== aku); this.siap = this.manusia ? (this.peran === 'ucing' ? 9 : 13) : 9; this.siap0 = this.siap; this.waktu = this.peran === 'ucing' ? 180 : 120; this.fase = 'hitung';
    const u = this.peran === 'ucing' ? aku : lain[2]; this.semua = nama.map((n) => new Anak(n, 0, 0)); this.ucing = this.semua.find((a) => a.nama === u); this.aku = this.semua.find((a) => a.nama === aku); this.umpet = this.semua.filter((a) => a !== this.ucing); Object.assign(this.ucing, { x: HONG.x + .1, z: HONG.z + .62, face: Math.PI }); this.umpet.forEach((a, i) => { const q = -1 + i * .5; Object.assign(a, { x: HONG.x + 2 + Math.cos(q) * 1.4, z: HONG.z + 1.2 + Math.sin(q) * 1.6, face: -Math.PI / 2, st: 'cari', lihatT: 0 }); });
    this.tempat = this.cariTempat(); const pakai = []; for (const a of this.umpet) { if (a === this.aku && this.manusia) continue; const c = this.tempat.filter((t) => pakai.every((p) => hyp(p.x - t.x, p.z - t.z) > 4) && hyp(t.x - a.x, t.z - a.z) < 24); a.tuju = c[Math.floor(this.rng() * c.length)] || this.tempat[0]; pakai.push(a.tuju); } this.kena = []; this.lolos = []; this.balap = null; this.patroli = null; this.curiga = 0;
  }
  cariTempat() { const l = []; for (const o of this.peta.r) { if (o.tipis || o.h < .84 || o.x < -27 || o.x > 29.5 || o.z < -37 || o.z > -9) continue; const R = (o.r ?? 0) + .5, hw = o.r !== undefined ? R : o.hw + .5, hd = o.r !== undefined ? R : o.hd + .5; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = o.x + jepit(Math.cos(a) * 1.5, -1, 1) * hw * (o.r !== undefined ? Math.abs(Math.cos(a)) || 1 : 1), z = o.z + jepit(Math.sin(a) * 1.5, -1, 1) * hd * (o.r !== undefined ? Math.abs(Math.sin(a)) || 1 : 1); if (this.peta.g[this.peta.sel(x, z)] || this.peta.lihat(HONG.x, HONG.z + .8, x, z, .8)) continue; const d = hyp(x - HONG.x, z - HONG.z); if (d > 6 && d < 27) l.push({ x, z, o, d }); } } return l; }
  tampak(a) { const u = this.ucing, d = jr(a, u); if (d > (a.jongkok ? 8.5 : 13)) return false; const s = Math.atan2(a.x - u.x, a.z - u.z) - u.face, off = Math.abs(Math.atan2(Math.sin(s), Math.cos(s))); if (off > (d < 1.6 ? 2.2 : 1.15)) return false; return this.peta.lihat(u.x, u.z, a.x, a.z, a.jongkok ? .7 : 1.02); }
  mulaiBalap(a) { this.balap = a; a.st = 'balap'; a.jongkok = false; a.kaget = .55 / this.k; a.jalur = null; this.ucing.jalur = null; this.ucing.jongkok = false; this.kabar('ketahuan', { siapa: a }); }
  beres(a, menang) { a.st = menang ? 'lolos' : 'kena'; (menang ? this.lolos : this.kena).push(a); if (this.balap === a) this.balap = null; this.kabar(menang ? 'lolos' : 'kena', { siapa: a }); this.patroli = null; const sisa = this.umpet.filter((q) => q.st !== 'lolos' && q.st !== 'kena'); if (!sisa.length || (this.peran === 'ngumpet' && this.manusia && a === this.aku)) this.tamat(); }
  tamat() { if (this.selesai) return; this.fase = 'usai'; const m = this.peran === 'ucing' ? this.kena.length >= 3 : this.lolos.includes(this.aku); this.selesai = { menang: m, kena: this.kena.map((a) => a.nama), lolos: this.lolos.map((a) => a.nama) }; this.kabar('usai'); }
  langkah(dt, i) {
    this.t += dt; if (this.fase === 'usai') return; const u = this.ucing, aku = this.aku, uManusia = this.manusia && u === aku;
    if (this.fase === 'hitung') { const n = Math.ceil(this.siap / this.siap0 * 10); this.siap -= dt; const m = Math.ceil(this.siap / this.siap0 * 10); if (m !== n && m > 0) this.kabar('angka', { n: 11 - m }); if (this.siap <= 0) { this.fase = 'main'; this.kabar('mulai'); } } else if ((this.waktu -= dt) <= 0) { for (const a of this.umpet) if (!['lolos', 'kena'].includes(a.st)) this.lolos.push(a); return this.tamat(); }
    const main = this.fase === 'main', dU = hyp(u.x - HONG.x, u.z - HONG.z);
    if (main) { if (uManusia) this.kendali(u, dt, i); else this.otakUcing(dt); }
    for (const a of this.umpet) {
      if (a.st === 'kena' || a.st === 'lolos') { const n = this.umpet.indexOf(a); if (this.ke(a, dt, HONG.x + 2.2 + n * .55, HONG.z + 1.6 - (n % 2) * .6, LAJU.jalan) < .5) a.face += (Math.PI * .5 * 0 - a.face) * .05; continue; }
      const dH = hyp(a.x - HONG.x, a.z - HONG.z);
      if (a === aku && this.manusia) { this.kendali(a, dt, i); } else if (a.st === 'balap') { if ((a.kaget -= dt) <= 0) this.ke(a, dt, HONG.x + .6, HONG.z + .5, LAJU.lari * 1.0 * (uManusia ? this.k : 1)); else a.gerak(this.peta, dt, 0, 0, 0); } else if (a.st === 'cari') { const d = this.ke(a, dt, a.tuju.x, a.tuju.z, LAJU.lari * .95); if (d < .45) { a.st = 'ngumpet'; a.jongkok = true; a.sabar = 14 + this.rng() * 40; a.face = Math.atan2(a.tuju.o.x - a.x, a.tuju.o.z - a.z); } }
      else if (a.st === 'ngumpet') { a.gerak(this.peta, dt, 0, 0, 0); if (main && !this.balap && (a.sabar -= dt) < 0) { const aman = dU - dH * (uManusia ? 1.05 : 1.2); if (aman > 2.5 && !this.tampak(a)) { a.st = 'curi'; a.jongkok = false; } else a.sabar = 1; } }
      else if (a.st === 'curi') this.ke(a, dt, HONG.x + .6, HONG.z + .5, LAJU.lari * .92 * (uManusia ? this.k : 1));
      if (!main || a.st === 'lolos' || a.st === 'kena') continue;
      if (dH < 1.05 && a.st !== 'cari') { this.beres(a, true); if (this.selesai) return; continue; }
      if (!this.balap) { const lama = a.lihatT; a.lihatT = this.tampak(a) ? a.lihatT + dt * (jr(a, u) < 4 ? 2.2 : 1) * (a.jongkok ? .8 : 1.6) : Math.max(0, a.lihatT - dt * 1.5); if (a === aku && lama <= 0 && a.lihatT > 0) this.kabar('dilirik'); if (a.lihatT > (uManusia ? .4 : .75 / this.k)) this.mulaiBalap(a); }
    }
    if (this.balap && dU < 1.0) this.beres(this.balap, false); if (this.balap && this.balap === aku && !this.manusia) this.balap = null; this.pisah(this.semua);
  }
  otakUcing(dt) {
    const u = this.ucing; if (this.balap) { this.ke(u, dt, HONG.x + .3, HONG.z + .6, LAJU.lari * this.k * .98); return; }
    if (this.rng() < dt * .5) { const d = this.umpet.filter((a) => a.st === 'curi' || (a === this.aku && this.manusia && a.laju > 2 && jr(a, u) < 9)); if (d.length) this.patroli = { x: d[0].x, z: d[0].z, n: 1 }; }
    if (!this.patroli) { if (this.rng() < .16) this.patroli = { x: HONG.x + 1.5, z: HONG.z + 2.5, n: 2 }; else { let c = this.tempat[Math.floor(this.rng() * this.tempat.length)]; for (let k = 0; k < 3; k++) { const q = this.tempat[Math.floor(this.rng() * this.tempat.length)]; if (hyp(q.x - u.x, q.z - u.z) < hyp(c.x - u.x, c.z - u.z)) c = q; } this.patroli = { x: c.x, z: c.z, n: 1 }; } }
    if (this.toleh > 0) { this.toleh -= dt; u.gerak(this.peta, dt, 0, 0, 0); u.face += Math.sin(this.toleh * 3.2) * dt * 2.6; if (this.toleh <= 0) this.patroli = null; return; } if (this.ke(u, dt, this.patroli.x, this.patroli.z, LAJU.jalan * 1.25 * this.k) < 1.1) this.toleh = 1.1 + this.rng();
  }
}

/** Popolisian: polisi ngejar maling, yang ketangkap masuk pos ronda, maling lain bisa membebaskan. */
export const PENJARA = { x: 4.7, z: -8.5 };
export class PolisiSim extends Dasar {
  constructor(peta, o = {}) {
    super(peta, o); this.peran = o.peran || 'polisi'; const aku = o.aku || 'asep', nama = ['asep', 'ucup', 'eneng', 'ujang', 'siti', 'dede'], lain = nama.filter((n) => n !== aku), tim = this.peran === 'polisi' ? [aku, lain[0], lain[1]] : [lain[2], lain[3], lain[4]], mal = nama.filter((n) => !tim.includes(n));
    this.polisi = tim.map((n, i) => Object.assign(new Anak(n, -.1 + (i - .5) * 1.15, -11.4 + (i ? .7 : 0)), { face: Math.PI, polisi: true, terkam: 0, jeda: 0 })); const mulai = [[-1.2, -20], [2.4, -21], [.6, -25]]; this.maling = mal.map((n, i) => Object.assign(new Anak(n, ...mulai[i]), { st: 'bebas', terkam: 0, jeda: 0 })); this.semua = [...this.polisi, ...this.maling]; this.aku = this.semua.find((a) => a.nama === aku); this.waktu = this.peran === 'polisi' ? 90 : 60; this.fase = 'siap'; this.siap = 3; this.bebasT = 0; this.tangkap = 0; this.sudut = [[-26, -21], [27, -20.5], [-24, -34], [28, -34], [0, -36], [-14, -21], [13, -21.5], [-1, -28], [16, -34], [-26, -11], [18, -11.5], [0, -14]].map(([x, z]) => peta.titik(peta.bebas(x, z)));
  }
  tamat(m) { if (this.selesai) return; this.fase = 'usai'; this.selesai = { menang: m === (this.peran === 'polisi'), pihak: m ? 'polisi' : 'maling', penjara: this.maling.filter((a) => a.st !== 'bebas').length }; this.kabar('usai'); }
  langkah(dt, i) {
    this.t += dt; if (this.fase === 'usai') return; if (this.fase === 'siap') { if ((this.siap -= dt) <= 0) { this.fase = 'main'; this.kabar('mulai'); } }
    const main = this.fase === 'main'; if (main && (this.waktu -= dt) <= 0) return this.tamat(false); const bebas = this.maling.filter((a) => a.st === 'bebas');
    for (const p of this.semua) {
      p.jeda = Math.max(0, p.jeda - dt); p.terkam = Math.max(0, p.terkam - dt); if (!main && p.polisi) { p.gerak(this.peta, dt, 0, 0, 0); continue; } const saya = this.manusia && p === this.aku;
      if (p.st === 'digiring' || p.st === 'penjara') { const n = this.maling.indexOf(p), x = PENJARA.x - .8 + n * .8, d = this.ke(p, dt, x, PENJARA.z, LAJU.lari * .8); if (p.st === 'digiring' && d < .6) { p.st = 'penjara'; this.kabar('dipenjara', { siapa: p }); } continue; }
      if (p.terkam > 0) { p.gerak(this.peta, dt, Math.sin(p.face), Math.cos(p.face), LAJU.lari * 1.55); continue; }
      if (saya) { if (i.a && p.jeda <= 0 && p.napas > .15) { p.terkam = .36; p.jeda = 1.2; p.napas -= .12; const t = p.polisi && bebas.map((m) => { const a = Math.atan2(m.x - p.x, m.z - p.z), e = Math.atan2(Math.sin(a - p.face), Math.cos(a - p.face)); return [jr(m, p) + Math.abs(e), a, Math.abs(e), jr(m, p)]; }).filter((q) => q[3] < 2.6 && q[2] < 1.2).sort((a, b) => a[0] - b[0])[0]; if (t) p.face = t[1]; this.kabar('terkam', { siapa: p }); } this.kendali(p, dt, { ...i, b: false }); } else if (p.polisi) this.otakPolisi(p, dt, bebas); else this.otakMaling(p, dt);
    }
    if (!main) return; this.pisah(this.semua.filter((a) => a.st !== 'penjara' && a.st !== 'digiring'));
    for (const m of bebas) for (const p of this.polisi) if (m.st === 'bebas' && jr(m, p) < (p.terkam > 0 ? .82 : .64) && !(m.kebal > 0)) { m.st = 'digiring'; m.jalur = null; this.tangkap++; p.sasaran = null; this.kabar('tangkap', { siapa: m, oleh: p }); } for (const m of this.maling) m.kebal = Math.max(0, (m.kebal || 0) - dt);
    const isi = this.maling.filter((a) => a.st === 'penjara'), pen = this.maling.find((a) => a.st === 'bebas' && hyp(a.x - PENJARA.x, a.z - PENJARA.z) < 1.5); this.bebasT = isi.length && pen ? this.bebasT + dt : 0; if (this.bebasT > .7) { this.bebasT = 0; for (const a of isi) { a.st = 'bebas'; a.kebal = 2.2; a.jalur = null; a.lari = null; } this.kabar('bebas', { oleh: pen, n: isi.length }); }
    if (this.maling.every((a) => a.st !== 'bebas')) this.tamat(true);
  }
  otakPolisi(p, dt, bebas) {
    const isi = this.maling.some((a) => a.st === 'penjara'), jaga = isi && p === this.polisi[this.polisi.length - 1]; let s = p.sasaran; if (!s || s.st !== 'bebas' || (p.mikir -= dt) < 0) { p.mikir = 1.2 + this.rng(); s = p.sasaran = bebas.map((m) => [jr(m, p) + (this.polisi.some((q) => q !== p && q.sasaran === m) ? 5 : 0), m]).sort((a, b) => a[0] - b[0])[0]?.[1]; } if (!s) return p.gerak(this.peta, dt, 0, 0, 0); const d = jr(s, p);
    if (jaga && d > 5.5) { this.ke(p, dt, PENJARA.x + Math.sin(this.t * .7) * 2.6, PENJARA.z + .55, LAJU.jalan); return; } const k = jepit(d / 5, 0, .8); if (d < 1.7 && p.jeda <= 0 && this.rng() < dt * 1.3 * this.k) { p.terkam = .26; p.jeda = 3.4; p.face = Math.atan2(s.x - p.x, s.z - p.z); this.kabar('terkam', { siapa: p }); return; }
    p.napas = jepit(p.napas + dt * (p.capek ? .22 : -.085), 0, 1); if (p.napas <= 0) p.capek = true; if (p.napas > .8) p.capek = false; const v = LAJU.lari * (p.capek ? .72 : 1.0) * (this.peran === 'polisi' && this.manusia ? .84 : .3 + this.k * .46); if (d < 4 && this.peta.garis(p.x, p.z, s.x, s.z)) { const x = s.x + s.vx * k * .4 - p.x, z = s.z + s.vz * k * .4 - p.z, l = hyp(x, z) || 1; p.jalur = null; p.gerak(this.peta, dt, x / l, z / l, v); } else this.ke(p, dt, s.x, s.z, v);
  }
  otakMaling(p, dt) {
    let dk = 99, q = null; for (const a of this.polisi) { const d = jr(a, p); if (d < dk) { dk = d; q = a; } } const isi = this.maling.filter((a) => a.st === 'penjara').length, jaga = Math.min(...this.polisi.map((a) => hyp(a.x - PENJARA.x, a.z - PENJARA.z))); p.mikir -= dt;
    if (p.mikir < 0 || !p.lari || hyp(p.lari[0] - p.x, p.lari[1] - p.z) < 1) { p.mikir = .5 + this.rng() * .6; if (isi && dk > 3.5 && jaga > 2.6 && this.rng() < .8) p.lari = [PENJARA.x, PENJARA.z + .5]; else if (dk > 9) p.lari = p.lari && this.rng() < .8 && hyp(p.lari[0] - p.x, p.lari[1] - p.z) > 1 ? p.lari : this.sudut[Math.floor(this.rng() * this.sudut.length)]; else { let b = -1e9; for (const s of this.sudut) { const d = hyp(s[0] - p.x, s[1] - p.z); if (d < 3) continue; const ux = (s[0] - p.x) / d, uz = (s[1] - p.z) / d; let n = this.rng() * 2 + Math.min(...this.polisi.map((a) => hyp(a.x - s[0], a.z - s[1]))) * .5; for (const a of this.polisi) { const e = jr(a, p); if (e < 10) n -= ((a.x - p.x) * ux + (a.z - p.z) * uz) / e * (12 - e) * .8; } if (n > b) { b = n; p.lari = s; } } } }
    p.napas = jepit(p.napas + dt * (dk < 7 && !p.capek ? -.06 : .2), 0, 1); if (p.napas <= 0) p.capek = true; if (p.napas > .5) p.capek = false; if (dk < 1.5 && p.jeda <= 0 && this.rng() < dt * 1.4 * this.k) { p.terkam = .28; p.jeda = 3.5; return; }
    this.ke(p, dt, p.lari[0], p.lari[1], dk > 10 ? LAJU.jalan * 1.2 : LAJU.lari * (p.capek ? .8 : 1.06) * (this.peran === 'polisi' && this.manusia ? .5 + this.k * .55 : 1));
  }
}

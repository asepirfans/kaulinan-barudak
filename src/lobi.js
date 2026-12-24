// Lobi: tiap permainan punya panggung sendiri di kampung. Karakter pemain sedang memainkannya, kamera pindah kalau pilihannya diganti.
import * as THREE from 'three';
import { Adegan, Kaleci } from './adegan.js';
import { Renang } from './adegan-air.js';
import { VOLI, BALONG, petakVoli } from './tempat.js';
import { HONG } from './sim-kejar.js';
import { bolaVoli, bolaPlastik, hewan, layangan, Benang } from './properti.js';
import * as gaya from './gaya.js';
const { Vector3: V } = THREE, { clamp: jepit, lerp, smoothstep: halus } = THREE.MathUtils, S2 = [['L', 1], ['R', -1]], pilih = (a) => a[Math.floor(Math.random() * a.length)];
const ANAK = ['asep', 'ucup', 'eneng', 'ujang', 'siti', 'dede'], BISU = new Proxy({}, { get: () => () => {} }), KP = { x: 10.8, z: -21.3 };
// nama, tempat di layar lebar (x, z), tempat di layar tegak, arah
const JEJER = [['ujang', -1.28, -.35, -.64, .1, .2], ['asep', -.72, .12, .34, -.62, .12], ['eneng', -.2, .3, .02, .24, .05], ['siti', .3, -.2, -.32, -.62, -.05], ['ucup', .84, .2, .66, .16, -.18], ['dede', 1.34, -.25, .96, -.6, -.28]];
// p: titik tengah panggung, az: arah kamera, naik: tinggi kamera di atas titik lihat, liat: titik yang dilihat, tinggi & lebar: ruang yang harus kelihatan
const PANGGUNG = {
  kumpul: { p: [0, 0, -5.4], az: 0, naik: .36, liat: .84, tinggi: 1.9, lebar: 3.35, lebarT: 2.2, waktu: [.26, -.75], bayang: 7, kast: ANAK },
  bola: { p: [.2, 0, -3.4], az: .12, naik: .2, liat: .76, tinggi: 1.6, lebar: 2.6, lebarT: 1.9, waktu: [.26, -.75], bayang: 7, kast: ['asep', 'ucup', 'eneng'] },
  voli: { p: [VOLI.x - 1.75, VOLI.y, VOLI.z], az: Math.PI, naik: .3, liat: .93, tinggi: 2.0, lebar: 2.7, lebarT: 2.2, waktu: [.3, -2.55], bayang: 7, kast: ['asep', 'eneng'] },
  renang: { p: [BALONG.x, BALONG.y, BALONG.z], az: Math.PI + .5, naik: 1.5, liat: .1, tinggi: 1.5, lebar: 2.5, lebarT: 2, kast: [] },
  sumput: { p: [HONG.x, 0, HONG.z], az: .75, naik: .2, liat: .76, tinggi: 1.6, lebar: 2.5, lebarT: 1.9, waktu: [.42, -.6], bayang: 7, kast: ['asep', 'siti', 'dede'] },
  kaleci: { p: [KP.x, 0, KP.z], az: 0, naik: .5, liat: .36, tinggi: 1.0, lebar: 1.9, lebarT: 1.5, kast: [] },
  layang: { p: [0, 0, 10.05], az: Math.PI, naik: -.25, liat: 1.12, tinggi: 2.4, lebar: 3, lebarT: 2.2, waktu: [.24, -2.5], bayang: 7, kast: ['asep', 'siti', 'ujang'] },
  polisi: { p: [0, 0, -.8], az: 0, naik: .45, liat: .76, tinggi: 1.62, lebar: 2.3, lebarT: 2, waktu: [.34, -.75], bayang: 7, kast: ['asep', 'dede', 'ucup'] },
};
export class Lobi extends Adegan {
  constructor(d, { mulai = 'kumpul', geser, masuk } = {}) {
    super(d); this.geserKe = geser; this.masuk = masuk; this.percik = d.percik; this.o = {}; for (const n of ANAK) this.o[n] = this.orang(n);
    this.lay = [0, 3].map((n) => this.tambah(layangan(n))); this.bv = this.tambah(bolaVoli(.135)); this.bp = this.tambah(bolaPlastik(.13)); this.ay = [0, 1].map((i) => { const a = hewan(this.D, 'ayam'); a.position.set(-2.9 + i * 5.4, 0, -7.2 - i * .5); a.scale.setScalar(1.15); a.rotation.y = i * 2; return this.tambah(a); });
    this.bn = ['#ffe066', '#c99bff'].map((w) => { const b = new Benang(this.D, w); b.tebal = 1.2; this.tambah(b.m); return b; }); this.kaleng = [0, 1].map(() => { const g = new THREE.Group(), b = (r, h, w, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), new THREE.MeshStandardMaterial({ color: w, roughness: .7 })); m.position.y = y; m.castShadow = true; g.add(m); }; b(.055, .1, '#f4f1e6', 0); b(.075, .012, '#c8402e', -.055); b(.075, .012, '#c8402e', .055); g.rotation.z = Math.PI / 2; return this.tambah(g); });
    this.pasang(mulai);
  }
  buang() { this.lepas(); super.buang(); this.D.cam.clearViewOffset(); }
  lepas() {
    if (this.anak) { const a = this.anak; a.buang(); for (const g of [a.bungkus, a.riak?.m, ...(a.ikan || [])]) g?.traverse((m) => { m.geometry?.dispose(); for (const b of [].concat(m.material || [])) { for (const t of ['map', 'alphaMap', 'normalMap']) b[t]?.dispose(); b.dispose(); } }); } this.anak = null; if (this.lapang) this.D.scene.remove(this.lapang); this.lapang = null; this.D.lantaiMain = null; this.D.padi.count = this.D.padiPenuh; this.percik.dasar = .02; this.percik.l = []; }
  /** Pindah panggung sebentar lagi, pas layarnya lagi ketutup sapuan warna. */
  ke(k) { this.antri = k; this.antriT = this.tenang ? 0 : .17; }
  pasang(k) {
    this.lepas(); this.k = k; const P = this.P = PANGGUNG[k], D = this.D; this.u = 0; this.pt = new V(...P.p); this.az = P.az; this.fokusK = null; this.azK = undefined; if (P.waktu) { D.aturWaktu(...P.waktu); D.bayang(P.bayang); }
    for (const n of ANAK) { const o = this.o[n]; o.root.visible = P.kast.includes(n); o.cerita = false; o.lihat = null; o.mimik({ senyum: .7 }); }
    this.bp.visible = ['kumpul', 'bola'].includes(k); this.bv.visible = ['kumpul', 'voli'].includes(k); this.ay.forEach((a) => { a.visible = k === 'kumpul'; }); this.lay.forEach((l, n) => { l.visible = k === 'layang' || (k === 'kumpul' && !n); l.scale.setScalar(k === 'layang' ? (n ? .8 : 1.05) : .62); l.rotation.set(0, 0, 0); }); this.bn.forEach((b) => { b.m.visible = k === 'layang'; }); this.kaleng.forEach((b) => { b.visible = k === 'layang'; });
    if (k === 'voli') { D.padi.count = D.padiTanpaPetak; D.scene.add(this.lapang = D.voli ||= petakVoli(D)); D.lantaiMain = (x, z) => Math.abs(x - VOLI.x) < 8.2 && Math.abs(z - VOLI.z) < 3.5 ? VOLI.y - .022 : null; }
    const diam = { ...this.kawan, D, G: this.G, H: BISU, S: () => {}, peta: this.peta, percik: this.percik }; if (k === 'renang') { const a = this.anak = new Renang(diam, { tingkat: 'santai' }); a.s.manusia = false; for (let n = 0; n < 150; n++) a.s.langkah(1 / 30, {}); a.s.acara.length = 0; } if (k === 'kaleci') this.anak = new Kaleci(diam, { tingkat: 'santai' });
  }
  /** Titik di panggung: x ke kanan layar, z ke arah kamera. */
  W(x, y, z, az = this.P.az, p = this.pt) { return new V(p.x + Math.cos(az) * x + Math.sin(az) * z, p.y + y, p.z - Math.sin(az) * x + Math.cos(az) * z); }
  taruh(n, x, z, arah, klip = 'diam') { const o = this.o[n], r = o.root; r.position.copy(this.W(x, 0, z)).setY(0); r.rotation.set(0, this.P.az + arah, 0); o.putar(klip, { fade: .35 }); r.updateMatrixWorld(true); return o; }
  update(dt, i = {}) {
    this.t += dt; this.u += dt; if (this.antri && (this.antriT -= dt) <= 0) { const k = this.antri; this.antri = null; this.pasang(k); }
    if (i.kanan) this.geserKe?.(1); if (i.kiri) this.geserKe?.(-1); if (i.a) this.masuk?.(); if (Math.abs(i.x || 0) > .6) { if (!this.didorong) this.geserKe?.(Math.sign(i.x)); this.didorong = true; } else this.didorong = false;
    this[this.k](dt); this.bidikKamera(dt);
  }
  // ---------- panggungnya
  kumpul(dt) {
    if ((this.giliranT = (this.giliranT ?? .6) - dt) <= 0) { const l = ANAK.map((n) => this.o[n]).filter((o) => o !== this.bicara), o = this.bicara = pilih(l), t = 1.4 + Math.random() * 1.8; this.giliranT = t + .5 + Math.random() * .9; this.lucu = Math.random() < .45; this.tuju = pilih(l.filter((q) => q !== o)); o.ngomong(t); }
    const tegak = this.D.cam.aspect < 1, B = this.bicara, usai = B && B.jiwa.ngomongT <= 0; JEJER.forEach(([nm, lx, lz, tx, tz, r], n) => {
      const tawa = usai && this.lucu, o = this.taruh(nm, tegak ? tx : lx, tegak ? tz : lz, r, tawa && n % 2 && !['ujang', 'eneng'].includes(nm) ? 'ketawa' : 'diam'); o.cerita = nm === 'siti'; o.mimik(!B ? { senyum: .8 } : o === B ? { senyum: .45, alis: .3 } : tawa ? { ketawa: 1 } : { senyum: .6 }); o.lihat = !B || Math.sin(this.t * .33 + n * 1.9) > -.1 ? this.D.cam.position : (o === B ? this.tuju : B).mukaDi(o.lt ||= new V());
      const k = o.skala, T = (x, y, z) => o.titik(x * k, y * k, z * k); o.update(dt, nm === 'ujang' ? (e) => { for (const [S, s] of S2) e.tangan(S, T(s * .13, .56, .22), 1); this.lay[0].position.copy(T(0, .58, .26)); this.lay[0].rotation.set(0, o.root.rotation.y, 0); this.lay[0].ekor(this.t); } : nm === 'eneng' ? (e) => { this.bv.position.copy(T(0, .6, .25)); this.bv.rotation.set(.3, this.t * .1, .2); for (const [S, s] of S2) e.tangan(S, T(s * .118, .58, .25), 1); } : null);
    });
    this.bp.position.copy(this.W(tegak ? .36 : .55, .13, tegak ? .62 : .72)); this.ay.forEach((a, i) => { const j = Math.sin(this.t * .5 + i * 2) > 0; a.jalan(this.t, j ? 1 : 0); if (j) { a.rotation.y += Math.sin(this.t * .7 + i) * dt; a.position.x += Math.sin(a.rotation.y) * dt * .3; a.position.z += Math.cos(a.rotation.y) * dt * .3; } a.rotation.x = j ? 0 : Math.max(0, Math.sin(this.t * 7 + i)) * .5; });
  }
  /** Nimang bola: gantian kaki kanan dan kiri, bolanya kena punggung kaki beneran. */
  bola(dt) {
    const tegak = this.D.cam.aspect < 1, TT = .56, q = this.t / TT, n = Math.floor(q), u = q - n, S = u < .5 ? (n % 2 ? 'L' : 'R') : n % 2 ? 'R' : 'L', w = 1 - halus(Math.min(u, 1 - u), .04, .3), o = this.taruh('asep', tegak ? 0 : .1, .35, -.12), k = o.skala, sisi = (m) => (m % 2 ? 1 : -1) * .085, bx = lerp(sisi(n), sisi(n + 1), u), y = .36 + 4 * .36 * u * (1 - u);
    const B = this.bp.position.copy(o.titik(bx * k, y * k, .33 * k)); this.bp.rotation.x -= dt * 5; this.bp.rotation.z += dt * 1.5; o.mimik({ senyum: .9, alis: .2 }); o.lihat = B;
    o.update(dt, (e) => { const d = S === 'L' ? 1 : -1, l = S === 'L' ? 'R' : 'L'; e.kuda(1, { rendah: .03, lebar: .09, maju: .02, condong: -.05 }); e.b.hips.rotateZ(d * .05 * w); e.root.updateMatrixWorld(true); e.ik('thigh' + l, 'shin' + l, 'foot' + l, e.titik(-d * .07 * k, e.tapak, 0), e.arah(-d * .2, .1, 1), 1); e.putarDunia(e.b['foot' + l], e.root.quaternion.clone()); if (w > .01) { e.ik('thigh' + S, 'shin' + S, 'foot' + S, e.titik(d * lerp(.09, .08, w) * k, lerp(e.tapak, .235 * k, w), lerp(.02, .27, w) * k), e.arah(d * .25, .4, 1), 1); } for (const [H, s] of S2) e.tangan(H, e.titik(s * (.27 + .03 * w) * k, (.70 + (H === S ? -.02 : .06) * w) * k, .08 * k), .9); });
    const a = this.taruh('ucup', tegak ? -.72 : -1.05, -.55, .45), b = this.taruh('eneng', tegak ? .72 : 1.12, -.5, -.45); a.lihat = b.lihat = B; a.mimik({ kaget: .4, senyum: .8 }); b.mimik({ ketawa: .8 }); a.update(dt, (e) => gaya.minta(e, 1, this.t)); b.update(dt, (e) => gaya.tepuk(e, 1, this.t));
  }
  /** Umpan-umpanan: dua orang gantian mantulin bola di atas kepala. */
  voli(dt) {
    const TT = 1.05, q = this.t / TT, n = Math.floor(q), u = q - n, l = [this.taruh('asep', -.72, .15, Math.PI / 2 - .55), this.taruh('eneng', .78, -.1, -Math.PI / 2 + .55)], T = l.map((o) => o.titik(0, 1.13 * o.skala, .17 * o.skala)), A = T[n % 2], C = T[(n + 1) % 2], B = this.bv.position.lerpVectors(A, C, u); B.y += 4 * .62 * u * (1 - u) + .06; this.bv.rotation.z -= dt * 3 * (n % 2 ? -1 : 1);
    l.forEach((o, m) => { const w = m === n % 2 ? 1 - halus(u, .12, .42) : halus(u, .5, .9), k = o.skala, dekat = m === n % 2 ? u : 1 - u, tekan = 1 - halus(dekat, 0, .16); o.lihat = B; o.mimik(w > .6 ? { ngotot: .6, senyum: .3 } : { senyum: .9 }); o.update(dt, (e) => { e.kuda(1, { rendah: .03 + tekan * .05, lebar: .11, maju: .05, condong: -.04 }); e.root.updateMatrixWorld(true); for (const [S, s] of S2) { const siap = e.titik(s * .16 * k, .80 * k, .26 * k), kena = T[m].clone().add(e.arah(s * .115, -.03 - tekan * .03, -.02)); e.tangan(S, siap.lerp(kena, w), 1, e.arah(s, -.45, .1)); e.genggam(S, .12); } }); });
  }
  renang(dt) {
    const a = this.anak, s = a.s, o = a.o[0]; a.update(dt, {}); if (s.selesai || s.aku.kelar) { this.pasang('renang'); this.u = 9; return; } const p = o.pc; if (p) { this.fokusK ||= p.clone(); this.fokusK.lerp(p, Math.min(1, dt * 5)); this.pt.set(this.fokusK.x, BALONG.y, this.fokusK.z); const mau = Math.PI + .5 * -s.aku.arah; this.azR = lerp(this.azR ?? mau, mau, Math.min(1, dt * 1.2)); this.az = this.azR; }
  }
  /** Ucing nyari ke kejauhan, padahal yang dicari cekikikan di balik pohonnya. */
  sumput(dt) {
    const tegak = this.D.cam.aspect < 1, o = this.taruh('asep', tegak ? .42 : .62, .5, -.1); o.lihat = this.W(Math.sin(this.t * .9) * 2.4, 1.1, 5); o.mimik({ sipit: .35, alis: .4, senyum: .3 }); o.update(dt, (e) => { e.kuda(1, { rendah: .03, lebar: .1, maju: .05, condong: .1 }); gaya.nyari(e, 1, this.t); });
    const m = halus(Math.sin(this.t * .8), -.2, .7), s = this.taruh('siti', tegak ? -.42 : -.5, -.42, .15); s.lihat = Math.sin(this.t * .8) > .2 ? o.mukaDi(s.lt ||= new V()) : this.D.cam.position; s.mimik({ ketawa: m * .8, nyengir: .5, sipit: .3 * m }); s.update(dt, (e) => { e.kuda(1, { rendah: .06, lebar: .1, maju: .04, condong: .15 }); gaya.ngintip(e, 1, this.t); for (const [S, d] of S2) e.tangan(S, e.titik(d * .10 * e.skala, .84 * e.skala, .16 * e.skala), S === 'R' ? 1 : .6); });
    const d = this.taruh('dede', tegak ? .02 : -1.12, -.1 - (tegak ? 1 : 0), .35); d.lihat = this.D.cam.position; d.mimik({ monyong: .5, nyengir: .4 }); d.update(dt, (e) => { const k = e.skala; e.jongkok(1, .4, .12); e.tangan('L', e.titik(.12 * k, .27 * k, .19 * k), 1); const mk = e.mukaDi(); e.tangan('R', mk.add(e.arah(-.01, -.055, .085)), 1); e.genggam('R', .9); });
  }
  kaleci(dt) {
    const a = this.anak, s = a.s; if (s.giliran === 0 && s.fase === 'bidik') { this.bt = (this.bt || 0) + dt; this.bd ||= s.bidikBot(); a.arahB = lerp(a.arahB, this.bd.sudut - Math.atan2(-s.gacu.x, s.gacu.z), Math.min(1, dt * 4)); if (this.bt > 1.4) a.kuat = Math.min(1, (this.bt - 1.4) / .9) * this.bd.kuat; if (this.bt > 2.5) { a.lepas(this.bd.sudut, this.bd.kuat); this.bd = null; this.bt = 0; } }
    a.update(dt, { x: 0, z: 0, tunjuk: {} }); if (s.selesai) { this.pasang('kaleci'); this.u = 9; return; } const p = a.o[0].root.position, h = Math.atan2(p.x - KP.x, p.z - KP.z), giliran = s.giliran === 0 && s.fase === 'bidik'; if (this.azK === undefined || (giliran && !this.gl)) { const j = this.jarak || 4, buka = (q) => { const x = p.x + Math.sin(q) * j, z = p.z + Math.cos(q) * j; return this.peta.lihat(p.x, p.z, x, z, 1.2) && !this.peta.kena(x, z, .3); }; const f = a.o[0].root.rotation.y, sd = Math.sin(f - h - Math.PI) < 0 ? -1 : 1; this.azM = [.85, 1.1, .6, -1.5, 1.6].map((q) => f + sd * q).find(buka) ?? f + sd * .85; } this.gl = giliran; this.azK = this.azK === undefined ? this.azM : this.azK + Math.atan2(Math.sin(this.azM - this.azK), Math.cos(this.azM - this.azK)) * Math.min(1, dt * 1.6); this.az = this.azK; this.fokusK ||= new V(KP.x, 0, KP.z); const pm = s.giliran === 0 ? .84 : .5; this.fokusK.lerp(new V(lerp(KP.x, p.x, pm), 0, lerp(KP.z, p.z, pm)), Math.min(1, dt * 2)); this.pt.copy(this.fokusK);
  }
  layang(dt) {
    const tegak = this.D.cam.aspect < 1, t = this.t, l = [this.taruh('asep', tegak ? -.1 : .15, .3, -.62), this.taruh('ujang', tegak ? .62 : 1.12, -.35, -.6)], K = [this.W((tegak ? -.62 : -1) + Math.sin(t * .8) * .14, 1.98 + Math.sin(t * 1.3) * .09, -.5), this.W((tegak ? .15 : .28) + Math.sin(t * .7 + 2) * .12, 2.16 + Math.sin(t * 1.1 + 1) * .07, -1.6)];
    l.forEach((o, n) => { const k = o.skala, d = this.lay[n]; d.position.copy(K[n]); o.lihat = K[n]; o.mimik(n ? { ngotot: .5 } : { senyum: .9, ketawa: .3 }); const ph = (t * (n ? .55 : .7) + n * .4) % 1, tr = ph < .62 ? halus(ph, 0, .62) : 1 - (ph - .62) / .38; o.update(dt, (e) => { e.kuda(1, { rendah: .04, lebar: .11, maju: .1, condong: -.16 }); e.b.chest.rotateY(-.2 * tr); e.root.updateMatrixWorld(true); e.tangan('R', e.titik(lerp(-.10, -.17, tr) * k, lerp(.95, .72, tr) * k, lerp(.26, .13, tr) * k), 1); e.genggam('R', ph < .62 ? .95 : .35); e.tangan('L', e.titik(.11 * k, .66 * k, .22 * k), 1); e.genggam('L', .8); });
      const h = new V(), g = new V(); o.b.handR.updateWorldMatrix(true, false); h.setFromMatrixPosition(o.b.handR.matrixWorld); o.b.handL.updateWorldMatrix(true, false); g.setFromMatrixPosition(o.b.handL.matrixWorld).addScaledVector(o.arah(0, 0, 1), .05); this.kaleng[n].position.copy(g); this.kaleng[n].rotation.y = o.root.rotation.y; d.lookAt(this.D.cam.position); d.rotateX(-.25); d.rotateZ((n ? .16 : -.2) + Math.sin(t * 2.4 + n) * .12); d.ekor(t); this.bn[n].bentang(h, K[n], .1 * (1 - tr) + .02); });
    const s = this.taruh('siti', tegak ? -.72 : -1.02, .05, .7); s.lihat = K[0]; s.mimik({ ketawa: 1 }); s.update(dt, (e) => gaya.tepuk(e, 1, t));
  }
  /** Kejar-kejaran muterin lapang, kameranya mundur di depan mereka. */
  polisi(dt) {
    const R = 5.2, v = this.tenang ? 1.4 : 3.3, a = this.lari = (this.lari || 0) + v / R * dt, di = (m) => { const q = a + m / R; return { x: Math.sin(q) * R, z: -.8 + Math.cos(q) * R * .62, face: Math.atan2(Math.cos(q), -Math.sin(q) * .62), laju: v }; }, m = [['dede', 1.3], ['asep', .12], ['ucup', -1.15]].map(([n, j]) => [this.o[n], di(j + Math.sin(this.t * 1.1 + j) * .12), n]);
    m.forEach(([o, p, n], i) => { const sm = (i - 1) * .34 + (n === 'asep' ? -.12 : .1); p.x += Math.cos(p.face) * sm; p.z -= Math.sin(p.face) * sm; o.lihatT = n === 'dede' ? (Math.sin(this.t * 1.3) > -.2 ? m[1][0].mukaDi(o.lt ||= new V()) : null) : m[0][0].mukaDi(o.lt ||= new V()); o.mimik(n === 'dede' ? { ketawa: 1 } : { ngotot: .8, mangap: .3 }); this.hidup(o, p, dt, { pose: n === 'asep' ? (e) => { e.b.spine.rotateX(.14); e.root.updateMatrixWorld(true); e.tangan('R', e.titik(-.10 * e.skala, .92 * e.skala, .38 * e.skala), .9); e.genggam('R', .1); } : null }); });
    const p = m[1][1]; this.fokusK ||= new V(p.x, 0, p.z); this.fokusK.set(p.x, 0, p.z); this.pt.copy(this.fokusK); this.az = p.face + .85; if (Math.random() < dt * 9) this.percik.tebar(p.x, .05, p.z, 1, '#c9875f', { besar: .2, naik: .3, umur: .5 });
  }
  // ---------- kamera
  /** Ruang kosong di antara logo, judul, dan tombol dihitung dari halaman, terus panggungnya dipaskan di situ. */
  bidikKamera(dt) {
    const w = innerWidth, h = innerHeight, tegak = w < h, P = this.P, judul = this.k === 'kumpul'; if ((this.ukurT = (this.ukurT ?? 0) - dt) < 0 || this.lb !== w || this.tg !== h || this.kU !== this.k) {
      this.ukurT = this.t < 3 ? .1 : .7; const baru = this.lb !== w || this.tg !== h || this.kU !== this.k; this.lb = w; this.tg = h; this.kU = this.k; const q = (n) => { const r = document.getElementById(n)?.getBoundingClientRect(); return r?.height ? r : null; }, L = q('logo'), J = q('jdl'), K = q('daftar'), A = q('pintas'), G = q('gas'), T = q('judulKata');
      const R = judul ? (tegak ? { x0: 0, x1: 1, y0: L ? (L.bottom + 14) / h : .4, y1: T ? (T.top - 8) / h : .85 } : { x0: L ? L.right / w : .47, x1: .985, y0: .1, y1: T ? T.top / h : .86 }) : tegak ? { x0: 0, x1: 1, y0: L ? (L.bottom + 6) / h : .3, y1: J ? (J.top - 4) / h : .64 } : { x0: Math.min(.5, J ? (J.right - 10) / w : .4), x1: .965, y0: A ? (A.bottom + 6) / h : .14, y1: Math.min(K ? (K.top + 14) / h : .8, G ? (G.top + 10) / h : .8) };
      if (this.bingkai) Object.assign(R, this.bingkai); this.ruangBaru = R; if (baru || !this.ruang) this.ruang = { ...R };
    }
    const R = this.ruang; for (const n in R) R[n] = lerp(R[n], this.ruangBaru[n], Math.min(1, dt * 7)); const lebar = tegak ? P.lebarT : P.lebar, m = Math.max(P.tinggi / Math.max(.2, R.y1 - R.y0), lebar / ((R.x1 - R.x0) * w / h)), fov = 30, masuk = this.tenang ? 0 : (1 - Math.min(1, this.u / .75)) ** 3, j = m / 2 / Math.tan(fov * Math.PI / 360) * (1 + masuk * .3), az = this.az + (this.tenang ? 0 : Math.sin(this.t * .3) * .05) + masuk * .3, c = this.D.cam; this.jarak = m / 2 / Math.tan(fov * Math.PI / 360);
    c.fov = fov; this.mulus = 0; const g = this.pt, y = g.y + P.liat; this.kamera(g.x + Math.sin(az) * j, y + P.naik * Math.max(1, j / 5), g.z + Math.cos(az) * j, g.x, y, g.z, dt); c.setViewOffset(w, h, -((R.x0 + R.x1) / 2 - .5) * w, -((R.y0 + R.y1) / 2 - .5) * h, w, h); this.fokus.set(g.x, 0, g.z);
  }
}

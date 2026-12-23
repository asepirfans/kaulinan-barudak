// Jiwa: yang bikin muka hidup. Suasana hati dari permainan dicampur sifat tiap anak, gerak kecil spontan, lirikan mata, obrolan, dan ngos-ngosan.
import * as THREE from 'three';
const jepit = THREE.MathUtils.clamp, R = Math.random, antara = (a, b) => a + R() * (b - a), pilih = (a) => a[Math.floor(R() * a.length)], V = THREE.Vector3;
const A = new V(), B = new V(), Q = new THREE.Quaternion();
export const KUNCI = ['senyum', 'ketawa', 'sedih', 'ngotot', 'kaget', 'kedip', 'alis', 'alisKi', 'nyengir', 'sipit', 'monyong', 'mangap', 'cemas'];
// dasar: muka waktu santai. ulah: kebiasaan kecilnya. sering: jeda antar ulah (detik). peka: seberapa heboh emosinya.
const SIFAT = {
  ucup: { dasar: { senyum: .28, nyengir: .18 }, ulah: ['nyengir', 'monyong', 'alis', 'lirik', 'kekeh', 'lirik'], sering: [1.1, 2.8], peka: 1.15 },          // jail, nggak bisa diam
  asep: { dasar: { senyum: .16, sipit: .12 }, ulah: ['lirik', 'angguk', 'alis', 'senyum', 'sipit'], sering: [1.8, 4], peka: .95 },                          // percaya diri, fokus
  eneng: { dasar: { senyum: .36, alis: .18 }, ulah: ['alis', 'senyum', 'miring', 'kekeh', 'lirik', 'monyong'], sering: [1.2, 3], peka: 1.2 },               // ceria, ekspresif
  ujang: { dasar: { nyengir: .24, sipit: .2 }, ulah: ['alisKi', 'nyengir', 'lirik', 'angguk'], sering: [2.2, 4.8], peka: .85 },                             // kalem, sok jago
  siti: { dasar: { senyum: .3 }, ulah: ['senyum', 'miring', 'lirik', 'alis', 'angguk'], sering: [1.8, 4], peka: 1 },                                        // hangat, tenang
  dede: { dasar: { alis: .3, mangap: .1, senyum: .12 }, ulah: ['bengong', 'lirik', 'alis', 'miring', 'lirik', 'monyong'], sering: [1, 2.6], peka: 1.25 },    // polos, gampang kaget
  mang: { dasar: { senyum: .42, sipit: .15 }, ulah: ['angguk', 'senyum', 'alis', 'lirik'], sering: [1.8, 3.6], peka: 1 },
  imas: { dasar: { senyum: .14, ngotot: .12 }, ulah: ['alisKi', 'lirik', 'monyong', 'angguk'], sering: [1.6, 3.4], peka: 1.15 },
};
const ULAH = {
  nyengir: [{ nyengir: .9, sipit: .25 }, .7, 1.5], monyong: [{ monyong: .8 }, .4, .8], alis: [{ alis: .8 }, .25, .6], alisKi: [{ alisKi: 1, nyengir: .3 }, .6, 1.4], senyum: [{ senyum: .8 }, .9, 1.9], sipit: [{ sipit: .55 }, .5, 1.2],
  bengong: [{ alis: .5, mangap: .35 }, .6, 1.2], kekeh: [{ ketawa: .6, senyum: .3 }, .6, 1.2], angguk: [{ senyum: .25 }, .5, .7], miring: [{ senyum: .35 }, .9, 1.8], lirik: [{}, .35, 1],
};
export class Jiwa {
  constructor(o) {
    this.o = o; this.s = SIFAT[o.nama] || SIFAT.asep; this.n = Object.fromEntries(KUNCI.map((k) => [k, 0])); this.hati = {}; this.inti = '-'; this.ulah = null; this.jeda = antara(.3, 2); this.kedip = antara(.5, 3); this.capek = 0; this.ngomongT = 0; this.suku = 0; this.buka = 0; this.bukaMau = 0; this.sukuT = 0;
    this.mata = new THREE.Vector2(); this.mataMau = new THREE.Vector2(); this.goyang = new THREE.Vector2(); this.goyangT = 0; this.lir = new THREE.Vector2(); this.mir = 0; this.ang = 0; this.kejut = 0; this.sedih = 0; this.tawa = 0; this.f = antara(.85, 1.15); this.p = R() * 9;
  }
  /** Ngomong selama t detik: mulut ikut suku kata, kepala dan alis ikut menekankan. */
  ngomong(t) { this.ngomongT = Math.max(this.ngomongT, t); }
  rasa(m) { const inti = (q) => (q.kaget > .5 ? 'k' : q.ketawa > .5 ? 't' : q.sedih > .5 ? 's' : q.ngotot > .5 ? 'n' : q.cemas > .5 ? 'c' : '-'), a = inti(this.hati), b = inti(m); if (a !== b) { if (b === 'k' || (b === 't' && a !== 'k')) this.kejut = 1; if (R() < .6) this.kedip = 0; if (b !== '-') this.ulah = null; } this.hati = m; this.inti = b; }
  langkah(dt, laju) {
    const o = this.o, s = this.s, m = {}, t = (this.p += dt); for (const k in s.dasar) m[k] = s.dasar[k]; const kuat = this.inti !== '-'; if (kuat) for (const k in m) m[k] *= .25;
    const napasEmosi = 1 + .13 * Math.sin(t * 1.9 * this.f) + .08 * Math.sin(t * 4.7);         // emosi naik turun, tidak beku
    for (const k in this.hati) m[k] = Math.max(m[k] || 0, this.hati[k] * napasEmosi * (kuat ? s.peka : 1));
    this.capek = jepit(this.capek + dt * (laju > 2.4 ? .1 : laju > 1.2 ? .01 : -.12), 0, 1);
    // ulah kecil
    if (this.ulah) { if ((this.ulah.t -= dt) <= 0) { this.ulah = null; this.jeda = antara(...s.sering); } } else if ((this.jeda -= dt) <= 0) { const n = pilih(kuat ? ['lirik', 'lirik', 'alis'] : s.ulah), [w, a, b] = ULAH[n]; this.ulah = { n, w, t: antara(a, b), d: R() < .5 ? -1 : 1 }; if (n === 'lirik') { this.lir.set(this.ulah.d * antara(.22, .42), antara(-.12, .14)); if (R() < .4) this.kedip = 0; } }
    const u = this.ulah; if (u) for (const k in u.w) m[k] = Math.max(m[k] || 0, u.w[k] * (kuat ? .5 : 1)); if (u?.n !== 'lirik') this.lir.multiplyScalar(Math.exp(-dt * 14));
    if (this.inti === 'c') { const w = Math.sin(t * 1.7) + Math.sin(t * 2.9 + 1); this.lir.set(Math.sign(w) * .34, .02); }                               // cemas: mata lari ke sana sini
    // ngos-ngosan
    if (this.capek > .3 && !this.ngomongT) { const c = (this.capek - .3) / .7; m.mangap = Math.max(m.mangap || 0, c * (.38 + .2 * Math.sin(t * 8.5))); m.cemas = Math.max(m.cemas || 0, c * .3); }
    // ngobrol
    if (this.ngomongT > 0) { this.ngomongT -= dt; if ((this.sukuT -= dt) <= 0) { this.sukuT = antara(.07, .17); this.bukaMau = R() < .22 ? .05 : antara(.3, .95); this.bulat = R() < .3 ? antara(.3, .7) : 0; if (R() < .12) { this.sukuT = antara(.2, .4); this.bukaMau = 0; } if (R() < .1) this.tekan = 1; } } else { this.bukaMau = 0; this.bulat = 0; }
    this.buka += (this.bukaMau - this.buka) * Math.min(1, dt * 24); this.tekan = Math.max(0, (this.tekan || 0) - dt * 2.6); if (this.buka > .01 || this.ngomongT > 0) { m.mangap = Math.max(this.buka * .62, 0); m.monyong = Math.max(m.monyong || 0, this.bulat * .7); m.alis = Math.max(m.alis || 0, this.tekan * .7); if (m.ketawa) m.ketawa *= .55; }
    if ((m.ketawa || 0) > .3) m.mangap = Math.min(m.mangap || 0, .25); if ((m.kaget || 0) > .3) m.mangap = Math.min(m.mangap || 0, .3); m.senyum = Math.min(m.senyum || 0, Math.max(0, 1 - (m.ketawa || 0))) * (1 - Math.min(1, (m.sedih || 0) + (m.cemas || 0) * .5));
    // muka bergerak dengan kecepatan berbeda: kaget cepat datang, senyum pelan hilang
    for (const k of KUNCI) { if (k === 'kedip') continue; const mau = jepit(m[k] || 0, 0, 1), naik = mau > this.n[k], v = k === 'mangap' || k === 'monyong' ? 22 : k === 'kaget' ? (naik ? 18 : 4) : k === 'senyum' || k === 'ketawa' ? (naik ? 9 : 3.2) : naik ? 8 : 4.5; this.n[k] += (mau - this.n[k]) * Math.min(1, dt * v); }
    this.kedip -= dt * (this.inti === 'c' ? 1.8 : 1); if (this.kedip < -.16) this.kedip = R() < .16 ? .1 : antara(1.6, 4.6); const kd = this.kedip < 0 ? Math.sin(Math.min(1, -this.kedip / .16) ** .7 * Math.PI) : 0;
    this.n.kedip = Math.max(kd, jepit(-this.mata.y * .75 - .02, 0, .38) * (1 - this.n.kaget));    // kelopak ikut turun waktu mata melihat ke bawah
    this.kejut = Math.max(0, this.kejut - dt * 2.6); const h = Math.min(1, dt * 5); this.sedih += ((this.hati.sedih || 0) - this.sedih) * h * .7; this.tawa += (((m.ketawa || 0) > .45 ? 1 : 0) - this.tawa) * h;
    const mir = u?.n === 'miring' ? u.d * .17 : u?.n === 'alisKi' ? u.d * .07 : this.ngomongT > 0 ? Math.sin(t * 1.6) * .06 : Math.sin(t * .37 * this.f) * .035; this.mir += (mir - this.mir) * Math.min(1, dt * 4); const ang = u?.n === 'angguk' ? Math.sin(u.t * 15) * .085 : this.tekan * .07; this.ang += (ang - this.ang) * Math.min(1, dt * 14);
    return this.n;
  }
  /** Mata mengejar sasaran duluan, kepala menyusul. Dipanggil setelah posisi kepala jadi. */
  pandang(dt, sasaran) {
    const h = this.o.b.head; let yaw = 0, pit = 0; if (sasaran) { h.updateWorldMatrix(true, false); A.setFromMatrixPosition(h.matrixWorld); A.y += .09 * this.o.k0; B.copy(sasaran).sub(A); h.getWorldQuaternion(Q); B.applyQuaternion(Q.invert()); yaw = Math.atan2(B.x, B.z); pit = Math.atan2(B.y, Math.hypot(B.x, B.z)); if (Math.abs(yaw) > 1.6) yaw = pit = 0; }
    if ((this.goyangT -= dt) <= 0) { this.goyangT = antara(.25, 1.1); this.goyang.set(antara(-.05, .05), antara(-.035, .035)); }
    this.mataMau.set(jepit(yaw + this.goyang.x + this.lir.x, -.5, .5), jepit(pit + this.goyang.y + this.lir.y, -.42, .3)); this.mata.lerp(this.mataMau, Math.min(1, dt * 26));
  }
  /** Badan ikut merasa: bahu turun waktu sedih, tersentak waktu kaget, terguncang waktu ketawa. */
  badan() {
    const b = this.o.b, t = this.p, g = this.tawa * Math.sin(t * 19) * .022, c = Math.max(0, this.capek - .3); b.spine.rotateX(this.sedih * .1 - this.kejut * .1 + g); b.chest.rotateX(this.sedih * .09 - this.kejut * .07 + g + c * Math.sin(t * 8.5) * .035); b.neck.rotateX(this.sedih * .12 - this.kejut * .08 - this.tawa * .05);
    for (const [S, d] of [['L', 1], ['R', -1]]) b['clavicle' + S].rotateZ(d * (this.kejut * .12 + this.tawa * (.05 + Math.sin(t * 19) * .03) - this.sedih * .08 + c * Math.sin(t * 8.5) * .04));
  }
  kepala() { const h = this.o.b.head; h.rotateZ(this.mir); h.rotateX(this.ang + this.sedih * .1 + this.tawa * Math.sin(this.p * 9.5) * .025); }
}

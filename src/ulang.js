// Cuplikan gol: beberapa detik terakhir direkam sebagai pose tulang, lalu diputar lagi dari kamera lain.
import * as THREE from 'three';
const Q = THREE.Quaternion, qa = new Q(), qb = new Q(), { lerp, clamp } = THREE.MathUtils, V = THREE.Vector3;
const LAMA = 4.2;                                        // detik yang diingat

export class Rekaman {
  constructor(orang, bola) {
    this.bola = bola; this.f = []; this.bebas = []; this.o = orang.map((o) => ({ o, t: Object.values(o.b), w: o.wajah, m: o.gambarMuka?.bobot }));
    this.n = this.o.reduce((a, x) => a + 7 + 3 + x.t.length * 4 + (x.m ? x.m.length : 6), 0) + 7;
  }
  /** Simpan satu gambar; t = waktu permainan. */
  catat(t, a = new Float32Array(this.n)) {
    let i = 0; const q = (x) => { a[i++] = x.x; a[i++] = x.y; a[i++] = x.z; a[i++] = x.w; }, p = (x) => { a[i++] = x.x; a[i++] = x.y; a[i++] = x.z; };
    p(this.bola.position); q(this.bola.quaternion); for (const { o, t: tl, w, m: bm } of this.o) { p(o.root.position); q(o.root.quaternion); p(o.b.hips.position); for (const b of tl) q(b.quaternion); if (bm) { for (const v of bm) a[i++] = v; continue; } const m = w[0]?.morphTargetInfluences; for (let k = 0; k < 6; k++) a[i++] = m?.[k] || 0; }
    return { t, a };
  }
  rekam(t) { const l = this.f, x = this.catat(t, this.bebas.pop()); l.push(x); while (l.length && l[0].t < t - LAMA) this.bebas.push(l.shift().a); }
  kosong() { while (this.f.length) this.bebas.push(this.f.pop().a); }
  /** Pasang pose pada waktu t; di antara dua gambar dihaluskan supaya gerak lambat tetap mulus. */
  pasang(t, satu = null) {
    const l = this.f; let A = satu, B = satu, k = 0; if (!satu) { let n = 0; while (n < l.length - 2 && l[n + 1].t < t) n++; A = l[n]; B = l[Math.min(n + 1, l.length - 1)]; k = B.t > A.t ? clamp((t - A.t) / (B.t - A.t), 0, 1) : 0; }
    const a = A.a, b = B.a; let i = 0; const p = (x) => { x.set(lerp(a[i], b[i], k), lerp(a[i + 1], b[i + 1], k), lerp(a[i + 2], b[i + 2], k)); i += 3; }, q = (x) => { x.copy(qa.fromArray(a, i).slerp(qb.fromArray(b, i), k)); i += 4; };
    p(this.bola.position); q(this.bola.quaternion); for (const { o, t: tl, w, m: bm } of this.o) { p(o.root.position); q(o.root.quaternion); p(o.b.hips.position); for (const x of tl) q(x.quaternion); if (bm) { for (let j = 0; j < bm.length; j++, i++) bm[j] = lerp(a[i], b[i], k); o.jejakkan(); continue; } for (let j = 0; j < 6; j++, i++) for (const m of w) m.morphTargetInfluences[j] = lerp(a[i], b[i], k); }
  }
}

/** Dua potongan: dari samping mengikuti bola, lalu gerak lambat dari belakang gawang. */
export class Cuplikan {
  constructor(rek, tGol, sisi, gawang) {
    this.r = rek; this.sisi = sisi; this.gx = gawang; this.gol = tGol; const awal = rek.f[0].t; this.p = [{ a: Math.max(awal, tGol - 2.1), b: tGol + .35, laju: .85 }, { a: Math.max(awal, tGol - .75), b: tGol + .45, laju: .4 }]; this.n = 0; this.t = this.p[0].a; this.asli = rek.catat(0); this.lihat = new V(); this.baru = true;
  }
  /** Mengembalikan 'jalan', 'potong' (ganti kamera), 'gol' (bola masuk), atau 'habis'. */
  langkah(dt, cam) {
    const p = this.p[this.n], lalu = this.t; this.t += dt * p.laju; this.r.pasang(Math.min(this.t, p.b)); const b = this.r.bola.position, s = this.sisi, tegak = cam.aspect < 1, k = clamp((this.t - p.a) / (p.b - p.a), 0, 1);
    if (this.n === 0) { cam.position.set(b.x - s * (tegak ? 5 : 3.6), 1.35 + b.y * .3, Math.max(b.z, -3) + (tegak ? 6.2 : 4.6)); v.set(b.x + s * 1.1, .55 + b.y * .5, b.z); this.fov = tegak ? 58 : 44; } else { cam.position.set(s * (this.gx + 3.1 - k * .5), 1.75, b.z * .25 + 1.5 - k * .7); v.set(b.x - s * .8, .6 + b.y * .4, b.z); this.fov = tegak ? 66 : 46; }
    this.lihat.lerp(v, this.baru ? 1 : 1 - Math.exp(-dt * 9)); this.baru = false; cam.lookAt(this.lihat); if (Math.abs(cam.fov - this.fov) > .01) { cam.fov = this.fov; cam.updateProjectionMatrix(); }
    if (this.t >= p.b) { if (++this.n >= this.p.length) return 'habis'; this.t = this.p[this.n].a; this.baru = true; return 'potong'; }
    return lalu < this.gol && this.t >= this.gol ? 'gol' : 'jalan';
  }
  selesai() { this.r.pasang(0, this.asli); this.r.kosong(); }
}
const v = new V();

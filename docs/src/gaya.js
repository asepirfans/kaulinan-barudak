// Kumpulan gerak main: tiap fungsi menambah pose di atas gerak rekaman. o = Orang, k = jalannya gerak 0..1, w = kuatnya 0..1.
import * as THREE from 'three';
const { Vector3: V, Quaternion: Q } = THREE, { clamp, smoothstep: halus, lerp } = THREE.MathUtils, S2 = [['L', 1], ['R', -1]], Y = new V(0, 1, 0), X = new V(1, 0, 0);
const T = (o, x, y, z) => o.titik(x * o.skala, y * o.skala, z * o.skala);
/** Nilai di antara kunci-kunci waktu [t, a, b, ...], keluar-masuknya halus. */
export const kunci = (K, k) => { let n = 0; while (n < K.length - 2 && k > K[n + 1][0]) n++; const a = K[n], b = K[n + 1], u = clamp((k - a[0]) / (b[0] - a[0]), 0, 1), e = u * u * (3 - 2 * u); return a.map((x, i) => x + (b[i] - x) * e); };
const selimut = (k, a, b) => clamp(Math.min(k / a, (1 - k) / b), 0, 1);
const tumpu = (o, S, x, z, w, putar = 0) => { const d = S === 'L' ? 1 : -1; o.ik('thigh' + S, 'shin' + S, 'foot' + S, o.titik(d * x * o.skala, o.tapak, z * o.skala), o.arah(d * .15 + putar * .5, .1, 1), w); const f = o.b['foot' + S]; o.putarDunia(f, f.getWorldQuaternion(new Q()).slerp(o.root.quaternion.clone().multiply(new Q().setFromAxisAngle(Y, putar || d * .15)), w)); };

/** Ancang-ancang waktu tombol tendang ditahan: badan muter, kaki kanan ketarik ke belakang, makin lama makin jauh. */
export function ancang(o, c, w = 1) { const b = o.b, e = c * w; b.hips.rotateY(-.3 * c); b.spine.rotateX(.12 * c); b.chest.rotateY(.36 * c); o.root.updateMatrixWorld(true); if (e > .02) { tumpu(o, 'L', .075, .1, e); o.sudutKaki('R', lerp(-.15, -.58, c), .1, lerp(.5, 1.6, c), e); } o.tangan('L', T(o, .29, .84, .1), .75 * c + .1, o.arah(.6, -1, -.4)); o.tangan('R', T(o, -.27, .68, -.1), .6 * c); }
/** Oper pakai kaki dalam: ayunan pendek, telapak kanan dibuka keluar, badan ngikutin arah bola. */
export function oper(o, k) { const w = selimut(k, .1, .35), [, paha, lutut, pg] = kunci([[0, -.2, .7, -.1], [.16, -.42, .95, -.22], [.38, .34, .34, .12], [.6, .66, .3, .26], [1, .1, .3, 0]], k), b = o.b; b.hips.rotateY(pg * w); b.spine.rotateX(.1 * w); b.chest.rotateY(-pg * 1.2 * w); o.root.updateMatrixWorld(true); tumpu(o, 'L', .08, .06 - .1 * k, w, .12); o.sudutKaki('R', paha, .12, lutut, w); const f = b.footR; o.putarDunia(f, f.getWorldQuaternion(new Q()).slerp(o.root.quaternion.clone().multiply(new Q().setFromAxisAngle(Y, -1.15)).multiply(new Q().setFromAxisAngle(X, -paha * .35)), w * .9)); o.tangan('L', T(o, .27, .76, .12 - pg * .25), w * .8); o.tangan('R', T(o, -.25, .70, -.02 + pg * .3), w * .8); }
/** Lambung: badan rebah ke belakang, kaki nyongkel bola dari bawah, ayunannya tinggi. */
export function lambung(o, k) { o.tendang(k, { rebah: .26, angkat: 1.18 }); }
/** Nerima bola. Bola bawah diredam telapak kaki, bola setinggi badan diredam dada. */
export function terima(o, k, tinggi, laju = 6) {
  const w = selimut(k, .12, .45), e = halus(k, .1, .5), b = o.b; if (tinggi > .62) { b.spine.rotateX(-.30 * w * (1 - e * .4)); b.chest.rotateX(-.16 * w); o.kuda(w, { rendah: .05 + .03 * e, maju: .08, condong: -.05 }); for (const [S, d] of S2) o.tangan(S, T(o, d * .33, .80, .04), w, o.arah(d, -.6, -.6)); return; }
  b.spine.rotateX(.14 * w); b.hips.position.y -= .03 * o.skala * w; o.root.updateMatrixWorld(true); tumpu(o, 'L', .085, -.04, w); const y = clamp(tinggi * .75, .05, .30), z = lerp(.34, .20 - Math.min(.08, laju * .006), e); o.ik('thighR', 'shinR', 'footR', T(o, -.06, y + .05 * (1 - e) + .02, z), o.arah(-.1, .5, 1), w); const f = b.footR; o.putarDunia(f, f.getWorldQuaternion(new Q()).slerp(o.root.quaternion.clone().multiply(new Q().setFromAxisAngle(X, -.35)), w)); o.tangan('L', T(o, .30, .76, .08), w * .85); o.tangan('R', T(o, -.28, .78, -.02), w * .85);
}
/** Kiper siaga: jinjit kecil, lutut nekuk, telapak terbuka ke arah bola. */
export function siagaKiper(o, w, t, tekan = 0) { const n = Math.abs(Math.sin(t * 6.5)) * .012; o.kuda(w, { rendah: .07 + tekan * .05 - n, lebar: .155, maju: .02, condong: .34 + tekan * .12 }); for (const [S, d] of S2) { o.tangan(S, T(o, d * (.27 + n), .60 + tekan * .06 + Math.sin(t * 3 + d) * .012, .22), w, o.arah(d, -.7, -.4)); o.genggam(S, .1); } }
/** Nangkap: dua tangan nyambut bola di ketinggian aslinya, terus ditarik dan didekap di dada. */
export function dekap(o, k, tinggi) { const e = halus(k, .12, .6), y = lerp(clamp(tinggi / o.root.scale.x, .25, 1.12), .67, e), z = lerp(.36, .185, e), n = 1 - e; o.b.spine.rotateX(lerp((.7 - y) * .9, .16, e)); if (y < .5) o.kuda(n, { rendah: .14, condong: .35 }); o.root.updateMatrixWorld(true); o.tangan('L', T(o, .118, y - .065 * e, z - .02 * e), 1, o.arah(1, -.45, -.6)); o.tangan('R', T(o, -.118, y - .05 * e, z - .02 * e), 1, o.arah(-1, -.45, -.6)); for (const [S] of S2) o.genggam(S, .35 * e); return T(o, 0, y, z + .035); }
/** Kiper ngelempar: bola ditarik ke belakang kuping, kaki kiri melangkah, lempar. */
export function lempar(o, k) { const w = selimut(k, .1, .35), [, x, y, z, pg] = kunci([[0, -.17, .98, -.06, -.5], [.18, -.20, 1.05, -.14, -.62], [.42, -.10, 1.10, .24, .2], [.64, .03, .70, .27, .42], [1, -.14, .62, .1, 0]], k); o.b.chest.rotateY(pg * w); o.b.spine.rotateX(lerp(-.12, .3, halus(k, .2, .55)) * w); o.kuda(w, { rendah: .04, maju: .15, condong: .05 }); o.root.updateMatrixWorld(true); o.tangan('R', T(o, x, y, z), w, o.arah(-1, .1, -.4)); o.tangan('L', T(o, .15, lerp(.92, .62, halus(k, .15, .55)), lerp(.26, .08, halus(k, .15, .55))), w); }
/** Terbang nyamping: dua tangan ngejar bola beneran, kaki bawah lurus nolak, kaki atas nekuk. */
export function terbang(o, w, bola, sisi) { const p = bola.clone(), c = T(o, 0, .95, .1), d = p.sub(c); if (d.length() > .42 * o.root.scale.x) d.setLength(.42 * o.root.scale.x); const h = c.add(d), a = sisi > 0 ? 'L' : 'R', q = a === 'L' ? 'R' : 'L'; for (const [S, s] of S2) o.tangan(S, h.clone().add(o.arah(s * .07, 0, 0)), w, o.arah(s, -.2, .2)); o.sudutKaki(a, .15, .05, .35, w); o.sudutKaki(q, .75, .12, 1.25, w); }
/** Ketekel: oleng ke depan, tangan ngibas cari imbang. */
export function oleng(o, k, t) { const w = selimut(k, .15, .4), a = t * 17; o.b.hips.rotateX(.22 * w); o.b.spine.rotateX(.34 * w); o.b.spine.rotateZ(Math.sin(a * .6) * .2 * w); o.kuda(w * .8, { rendah: .08, maju: .16, condong: .2 }); for (const [S, d] of S2) o.tangan(S, T(o, d * (.29 + Math.sin(a + d) * .03), .86 + Math.sin(a + d * 1.6) * .14, .12 + Math.cos(a) * .1), w, o.arah(d, -.4, -.3)); }
/** Empat gaya merayakan, tiap anak punya sendiri. Mengembalikan tinggi loncatnya. */
export function rayakan(o, gaya, t) {
  const L = Math.max(0, Math.sin(t * 7)); if (gaya === 0) { for (const [S, d] of S2) { o.tangan(S, T(o, d * .20, 1.10 + L * .05, .08), 1, o.arah(d, -.4, .1)); o.genggam(S, 1); } return L * .24; }
  if (gaya === 1) { const m = Math.sin(t * 2.6) * .22; o.b.hips.rotateX(.18); o.b.spine.rotateX(.16); o.b.spine.rotateZ(m); o.root.updateMatrixWorld(true); for (const [S, d] of S2) o.tangan(S, T(o, d * .42, .84 - d * m * .35, -.02), 1, o.arah(d * .3, -1, -.6)); return 0; }                                  // pesawat
  if (gaya === 2) { const p = Math.max(0, Math.sin(t * 9)); o.kuda(1, { rendah: .05 + p * .05, maju: .1, condong: .12 }); o.tangan('R', T(o, -.16, .74 + p * .22, .24), 1); o.genggam('R', 1); o.tangan('L', T(o, .17, .62, .1), 1); o.genggam('L', 1); return 0; }   // kepal tangan
  const j = Math.sin(t * 6); o.b.hips.rotateZ(j * .16); o.b.chest.rotateZ(-j * .14); o.root.updateMatrixWorld(true); for (const [S, d] of S2) o.tangan(S, T(o, d * .19, .84 + j * d * .14, .22), 1, o.arah(d, -.7, -.2)); return Math.abs(Math.sin(t * 6)) * .05;                                                             // joget
}
/** Dua tangan di kepala, nggak percaya. */
export function pusing(o, w) { o.b.spine.rotateX(.08 * w); for (const [S, d] of S2) o.tangan(S, T(o, d * .138, 1.05, .05), w, o.arah(d, -.35, .1)); }
/** Minta bola: satu tangan diangkat, melambai. */
export function minta(o, w, t) { o.tangan('R', T(o, -.20 + Math.sin(t * 9) * .03, 1.13, .10), w, o.arah(-1, -.3, .1)); o.genggam('R', .05); }
/** Ngos-ngosan: tangan di lutut, punggung naik turun. */
export function ngos(o, w, t) { const n = Math.sin(t * 7) * .035; o.b.hips.position.z -= .05 * o.skala * w; o.b.hips.rotateX((.34 + n) * w); o.b.spine.rotateX((.40 + n) * w); o.b.chest.rotateX((.12 + n) * w); o.kuda(w, { rendah: .06, lebar: .12, maju: .02, condong: 0 }); for (const [S, d] of S2) o.tangan(S, T(o, d * .125, .395, .13), w, o.arah(d, .1, -.7)); }
/** Terkaman: badan rebah ke depan, dua tangan nyaut, satu kaki nolak. */
export function terkam(o, w) { o.b.hips.rotateX(.34 * w); o.b.spine.rotateX(.36 * w); o.b.chest.rotateX(-.12 * w); o.root.updateMatrixWorld(true); o.sudutKaki('L', 1.05, .05, 1.0, w); o.sudutKaki('R', -.62, .05, .32, w); for (const [S, d] of S2) { o.tangan(S, T(o, d * .13, .80, .47), w, o.arah(d, -.5, -.2)); o.genggam(S, .15); } }
/** Kaget waktu bajunya kesamber: dada ketarik ke belakang, tangan keangkat. */
export function kesamber(o, k) { const w = selimut(k, .12, .6); o.b.spine.rotateX(-.3 * w); o.b.chest.rotateX(-.16 * w); o.kuda(w * .7, { rendah: .06, maju: -.08, condong: -.1 }); for (const [S, d] of S2) o.tangan(S, T(o, d * .26, .98, .12), w, o.arah(d, -.8, 0)); }
/** Nepok batang pohon hong. */
export function tepok(o, k) { const w = selimut(k, .15, .4), p = kunci([[0, .10, .8], [.25, .02, 1.02], [.45, .33, .92], [1, .30, .88]], k); o.b.spine.rotateX(.14 * w); o.b.chest.rotateY(.25 * w); o.kuda(w, { rendah: .03, maju: .13, condong: .1 }); o.root.updateMatrixWorld(true); o.tangan('R', T(o, -.10, p[2], p[1]), w); }
/** Tangan di dahi, nyari ke kejauhan. */
export function nyari(o, w, t) { o.b.chest.rotateY(Math.sin(t * .9) * .25 * w); o.root.updateMatrixWorld(true); const h = o.b.head; h.updateWorldMatrix(true, false); o.tangan('R', h.localToWorld(new V(-.075, .115, .155)), w, o.arah(-1, -.35, .15)); o.genggam('R', .05); o.tangan('L', T(o, .165, .66, .02), w, o.arah(1, .1, -.7)); }
/** Ngintip dari balik barang: badan miring pelan ke samping, balik lagi. */
export function ngintip(o, w, t) { const m = halus(Math.sin(t * .8), .1, .8) * Math.sign(Math.sin(t * .4)); o.b.spine.rotateZ(m * .2 * w); o.b.chest.rotateZ(m * .16 * w); o.b.chest.rotateY(-m * .12 * w); o.root.updateMatrixWorld(true); }
/** Tepuk tangan. */
export function tepuk(o, w, t) { const j = .03 + Math.abs(Math.sin(t * 11)) * .075; for (const [S, d] of S2) o.tangan(S, T(o, d * j, .80, .26), w, o.arah(d, -.9, -.2)); }
/** Tos: telapak ketemu di titik tengah dua orang. */
export function tos(o, titik, w, S = 'R') { o.tangan(S, titik, w, o.arah(S === 'L' ? 1 : -1, -.5, -.1)); o.genggam(S, 0); }

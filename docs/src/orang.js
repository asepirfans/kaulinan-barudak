// Orang: memuat karakter (badan, kain, rambut), gerak rekaman, ekspresi, dan IK sederhana.
import * as THREE from 'three';
import { Jiwa, KUNCI } from './jiwa.js';
import { rakit, mukaSendiri, Jejak, cat } from './kartun.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const V = THREE.Vector3, Q = THREE.Quaternion;
const v1 = new V(), v2 = new V(), v3 = new V(), v4 = new V(), v5 = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q(), q4 = new Q(), m1 = new THREE.Matrix4();
const ANGGOTA = ['upperarmL', 'upperarmR', 'forearmL', 'forearmR', 'thighL', 'thighR', 'shinL', 'shinR'];
// batas putar tiap tulang dari pose berdiri, dalam radian
const BADAN = [['spine', .72], ['chest', .52], ['clavicleL', .42], ['clavicleR', .42], ['handL', .85], ['handR', .85], ['footL', .85], ['footR', .85], ['toeL', .7], ['toeR', .7]], LEHER = [['neck', .55], ['head', .8]];
/** Berkas biner disimpan sebagai base64 di dalam JSON supaya bisa dibuka lewat link publik juga. */
export async function ambilBiner(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return bytes((await r.json()).data).buffer; }
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const RAMBUT = { ucup: 'short02', asep: 'short01', eneng: 'toigo_blunt_bob_with_bangs', ujang: 'short02', dede: 'afro01', mang: 'short02' };
const NOMOR = { ucup: '1', asep: '10', eneng: '7', ujang: '1', siti: '9', dede: '11', jajang: '1', aceng: '9', engkos: '8', kabul: '7', dudung: '5', barna: '11', euis: '10', tini: '6' };
export const NAMA = { ucup: 'Ucup', asep: 'Asep', eneng: 'Eneng', ujang: 'Ujang', siti: 'Siti', dede: 'Dede' };

const NAMA_ASLI = { ...NAMA, jajang: 'Jajang', aceng: 'Aceng', engkos: 'Engkos', kabul: 'Kabul', dudung: 'Dudung', barna: 'Barna', euis: 'Euis', tini: 'Tini' };
/** Nomor dan nama di kaos: depan di kiri, belakang di kanan. Sedikit pudar seperti sablon yang sering dicuci. */
function sablon(nama, teks = NAMA[nama] || NAMA_ASLI[nama], tinta = null) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), w = tinta || (nama === 'asep' || nama === 'eneng' ? '#1d5a35' : '#ece5d4'); g.fillStyle = w; g.textAlign = 'center';
  g.font = '700 60px "Arial Narrow",Arial,sans-serif'; g.fillText(NOMOR[nama], 128, 92); g.font = '700 118px "Arial Narrow",Arial,sans-serif'; g.fillText(NOMOR[nama], 384, 178); g.font = '700 34px "Arial Narrow",Arial,sans-serif'; g.fillText(teks.toUpperCase(), 384, 66, 150);
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .5})`; g.fillRect(Math.random() * 512, Math.random() * 256, 1 + Math.random() * 3, 1); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** Butiran halus untuk pori kulit dan tenunan, dipakai lewat posisi di pose dasar. */
function berbulir(m, freq, amp, kulit, maju = 0) {
  m.onBeforeCompile = (s) => {
    majukan(s, maju);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDasar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDasar = position * 2.048;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vDasar;
      float acak(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
      float bintik(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(acak(i),acak(i+vec3(1,0,0)),f.x),mix(acak(i+vec3(0,1,0)),acak(i+vec3(1,1,0)),f.x),f.y),mix(mix(acak(i+vec3(0,0,1)),acak(i+vec3(1,0,1)),f.x),mix(acak(i+vec3(0,1,1)),acak(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float bl = bintik(vDasar*${freq.toFixed(1)})*.6+bintik(vDasar*${(freq / 5).toFixed(1)})*.4; diffuseColor.rgb *= 1.+(bl-.5)*${amp.toFixed(2)};`)
      .replace('#include <opaque_fragment>', kulit ? `
      float tepi = pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.); outgoingLight += diffuseColor.rgb*vec3(1.,.72,.6)*tepi*.16;
      #include <opaque_fragment>` : '#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `bulir${freq}${amp}${!!kulit}${maju}`; return m;
}
/** Lapisan kain luar digeser sedikit ke arah kamera di kedalaman saja, supaya celana dan kulit tidak nembus kaos. */
function majukan(s, m) { if (m) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\nvec4 mj = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + ${m.toFixed(3)}, 1.); gl_Position.z = mj.z / mj.w * gl_Position.w;`); }
/** Iris digeser lewat uPandang (radian), ditambah kilau kecil di mata yang selalu menghadap cahaya. */
function bermata(m) {
  const u = m.userData.pandang = new THREE.Vector2(); m.onBeforeCompile = (s) => { s.uniforms.uPandang = { value: u }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uPandang;').replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, clamp(vMapUv + vec2(-sin(uPandang.x), sin(uPandang.y)) * .485, .02, .98));').replace('#include <opaque_fragment>', `
      vec3 arahV = normalize(vViewPosition); float kilau = smoothstep(.962, .985, dot(reflect(-arahV, normal), normalize(vec3(-.42, .62, .66)))); outgoingLight += vec3(1., .97, .9) * kilau * .75;
      #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'mata'; return m;
}
function lapis(m, maju) { m.onBeforeCompile = (s) => majukan(s, maju); m.customProgramCacheKey = () => 'lapis' + maju; return m; }

export class Gudang {                                    // satu kali muat, dipakai semua permainan
  constructor(dasar = 'aset/') { this.dasar = dasar; this.lod = null; this.muatan = {}; this.klip = {}; this.laju = {}; }
  async gerak() {
    const d = await (await fetch(this.dasar + 'gerak.json')).json();
    for (const [nama, c] of Object.entries(d.gerak)) {
      const q = new Int16Array(bytes(c.q).buffer), p = new Int16Array(bytes(c.p).buffer), nb = d.tulang.length, times = Float32Array.from({ length: c.n }, (_, i) => i / c.fps), tr = [];
      d.tulang.forEach((b, k) => { const a = new Float32Array(c.n * 4); for (let i = 0; i < c.n; i++) for (let j = 0; j < 4; j++) a[i * 4 + j] = q[(i * nb + k) * 4 + j] / 32767; tr.push(new THREE.QuaternionKeyframeTrack(b + '.quaternion', times, a)); });
      const clip = new THREE.AnimationClip(nama, -1, tr); clip.pinggul = Float32Array.from(p, (x) => x / 10000); clip.fps = c.fps; this.klip[nama] = clip; this.laju[nama] = c.laju;
    }
  }
  tekstur(n) { this.tx ||= {}; return this.tx[n] ||= new THREE.TextureLoader().loadAsync(this.dasar + 'tekstur/' + n + (/rambut|bulu/.test(n) ? '.webp' : '.jpg')).then((t) => { t.flipY = false; if (!n.endsWith('_n')) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }); }
  async orang(nama) {
    if (this.kartun?.includes(nama)) { const d = await (await fetch(this.dasar + `kartun-${nama}.json`)).json(), dt = d.bagian.badan.t ? await new THREE.TextureLoader().loadAsync(this.dasar + `detail-${nama}.webp`) : null; if (dt) { dt.flipY = false; dt.anisotropy = 4; } this.muatan[nama] = rakit(d, NOMOR[nama] && sablon(nama), !!this.lod, dt); return; }
    const cewek = ['siti', 'eneng', 'imas'].includes(nama), k = cewek ? 'p' : 'l', kk = 'l', rb = RAMBUT[nama], [kulitMuka, bolaMata, kulitBadan, kaos, kaosN, bulu, rambut] = await Promise.all(['kulit_' + k, 'mata', 'badan_' + k, 'kaos_' + kk, 'kaos_' + kk + '_n', 'bulu', rb && 'rambut_' + rb].map((n) => n && this.tekstur(n))), terang = cewek ? 1.15 : ['ucup', 'dede'].includes(nama) ? 1.3 : 1.4;
    const g = (await new GLTFLoader().parseAsync(await ambilBiner(this.dasar + nama + '.json'), '')).scene;
    const ringkas = this.lod && (await this.lod)[nama];
    g.traverse((o) => {
      if (!o.isMesh) return;
      const c = o.geometry.attributes.color, a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = c.getComponent(i, k) ** 2; o.geometry.setAttribute('color', new THREE.BufferAttribute(a, 3));
      const lod = (ringkas || {})[o.name]; if (lod) o.geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(lod).buffer), 1));
      const n = o.name.replace(/_\d+$/, ''), two = o.material.side; let m;
      const T2 = terang * 2.2, S = (o) => new THREE.MeshStandardMaterial(o), helai = { alphaTest: .42, alphaToCoverage: true };
      if (n === 'kulit' || n === 'leher') m = berbulir(S({ roughness: .6, map: kulitBadan, color: new THREE.Color(T2, T2, T2) }), 420, .06, true);
      else if (n === 'muka') m = berbulir(S({ roughness: .56, map: kulitMuka, bumpMap: this.lod ? null : kulitMuka, bumpScale: 1.2, color: new THREE.Color(T2, T2, T2) }), 520, .05, true);
      else if (n === 'mulut') m = S({ roughness: .45 });
      else if (n === 'mata') m = bermata(S({ roughness: .06, map: bolaMata }));
      else if (n === 'rambut') m = S({ roughness: .58, map: rambut, envMapIntensity: .7, ...helai });
      else if (n === 'bulu') m = S({ roughness: .9, map: bulu, alphaTest: .3, alphaToCoverage: true });
      else if (n === 'kaos') m = lapis(S({ roughness: .92, map: kaos, normalMap: kaosN, normalScale: new THREE.Vector2(1.1, 1.1) }), .012);
      else if (n === 'nomor') m = lapis(S({ roughness: .8, map: sablon(nama), normalMap: null, transparent: true, depthWrite: false }), .02);
      else if (n === 'kain' || n === 'kerudung') m = berbulir(S({ roughness: .92 }), 300, .16, false, n === 'kain' ? 0 : .02);
      else m = S({ roughness: .7 });
      m.vertexColors = true; m.side = two; m.shadowSide = THREE.FrontSide; o.material = m; o.castShadow = !['bulu', 'mata', 'mulut', 'nomor'].includes(n) && !(this.lod && n === 'aksesori'); o.receiveShadow = n !== 'mata' && n !== 'bulu'; o.frustumCulled = false;
    });
    this.muatan[nama] = g;
  }
  async muat(names, lapor = () => {}) { let n = 0; const all = [this.gerak(), ...names.map((x) => this.orang(x))]; await Promise.all(all.map((p) => p.then(() => lapor(++n / all.length)))); }
  /** Muat badan yang belum ada, misalnya anak kampung lawan. */
  async butuh(nama) { await Promise.all([...new Set(nama)].filter((n) => !this.muatan[n]).map((n) => ((this.janji ||= {})[n] ||= this.orang(n)))); }
  buat(nama, dandan) { return new Orang(this, nama, dandan); }
}

const DUDUK = {};
export class Orang {
  /** Ganti baju: warna kaos dan celana dari daftar seragam, tulisan punggung dari nama pemain. */
  dandan({ asli, seragam, punggung, kulit }) {
    const N = this.nama, gd = this.gudang; if ((seragam || kulit) && asli) { const W = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }; this.badan.traverse((o) => { const j = o.name.replace('garis_', ''); if (!o.isSkinnedMesh || !['kaos', 'badan', 'kepala'].includes(j) || (j === 'kepala' && !kulit) || (j === 'kaos' && !seragam)) return; const ganti = !seragam || j === 'kepala' ? [] : j === 'kaos' ? [[0, 0], [1, 1]] : N === 'siti' ? [[2, 2]] : [[2, 2], [3, 3]], k = [N, j, o.geometry.index.count, ...(seragam || []), kulit?.[1]].join(); let g = (gd.lemari ||= {})[k]; if (!g) { g = gd.lemari[k] = new THREE.BufferGeometry(); for (const n in o.geometry.attributes) g.setAttribute(n, o.geometry.attributes[n]); g.setIndex(o.geometry.index); g.setAttribute('color', o.geometry.attributes.color.clone()); const c = g.attributes.color, P = ganti.map(([a, b]) => [W(asli[a]), W(seragam[b])]); if (kulit && j !== 'kaos') P.push(kulit.map(W)); for (let i = 0; i < c.count; i++) for (const [a, b] of P) if (Math.abs(c.getX(i) - a[0]) + Math.abs(c.getY(i) - a[1]) + Math.abs(c.getZ(i) - a[2]) < .02) { c.setXYZ(i, ...b); break; } c.needsUpdate = true; } o.geometry = g; }); }
    if (seragam || punggung) this.badan.traverse((o) => { if (o.name !== 'kaos' || !o.material.userData.pesan?.sablon) return; const l = seragam ? new THREE.Color(seragam[0]).getHSL({}, THREE.SRGBColorSpace).l : null, tinta = l === null ? null : l > .55 ? '#1d3a2a' : '#f4ecd8', k = ['sb', N, punggung, tinta].join(); const t = (gd.kainSablon ||= {})[k] ||= sablon(N, punggung || NAMA_ASLI[N], tinta); const lama = o.material; o.material = cat('kaos', { ...lama.userData.pesan, sablon: t }); });
  }
  constructor(gudang, nama, dandan = null) {
    this.nama = nama; this.gudang = gudang; this.root = new THREE.Group(); this.badan = clone(gudang.muatan[nama]); this.root.add(this.badan);
    this.b = {}; this.wajah = []; if (dandan) this.dandan(dandan);
    let rangka = null; this.badan.traverse((o) => { if (!o.isSkinnedMesh) return; const k = o.skeleton; if (!rangka) rangka = k; else if (k !== rangka && k.bones.length === rangka.bones.length && k.bones.every((b, i) => b === rangka.bones[i] && k.boneInverses[i].elements.every((e, j) => Math.abs(e - rangka.boneInverses[i].elements[j]) < 1e-5))) o.skeleton = rangka; });   // satu rangka untuk semua bagian: selalu serempak dan lebih ringan
    this.badan.traverse((o) => { if (o.isBone) this.b[o.name] = o; else if (o.morphTargetDictionary) this.wajah.push(o); if (o.isMesh && o.material.userData.pandang) { o.material = this.bolaMata = o.material.clone(); bermata(o.material); } });
    this.gambarMuka = mukaSendiri(this.badan, dandan?.muka); this.telapak = this.badan.userData.telapak; if (this.telapak) this.root.add(this.jejak = new Jejak()); this.turunan = 0; this.alas = 0; this.mixer = new THREE.AnimationMixer(this.badan); this.aksi = {}; this.main = ''; this.sekali = null;
    this.badan.updateMatrixWorld(true); this.pinggul0 = this.b.hips.position.clone(); this.skala = this.pinggul0.y / .609;
    this.kaki = this.b.thighL.getWorldPosition(v1).distanceTo(this.b.footL.getWorldPosition(v2)); this.tapak = this.b.footL.getWorldPosition(v1).y;
    this.jiwa = new Jiwa(this); this.k0 = this.skala; this.lihat = null; this.lihatH = null; this.t = Math.random() * 9; this.bobot = 0;
  }
  aksiOf(n) { return this.aksi[n] || (this.aksi[n] = this.mixer.clipAction(this.gudang.klip[n])); }
  /** Gerak berulang; speed = laju nyata di tanah supaya telapak tidak meluncur. */
  putar(n, { fade = .22, speed = null, skala = 1 } = {}) {
    const a = this.aksiOf(n), l = this.gudang.laju[n] * this.skala; a.timeScale = speed !== null && l > .2 ? THREE.MathUtils.clamp(speed / l, .5, 2.5) : skala;
    if (this.main === n && !this.sekali) return; if (this.sekali) { if (this.sekali.sisa > 0) return; this.sekali = null; }
    for (const [k, x] of Object.entries(this.aksi)) if (k !== n && x.isRunning()) x.fadeOut(fade);
    a.reset().setLoop(THREE.LoopRepeat).setEffectiveWeight(1).fadeIn(fade).play(); if (n !== 'lari' && n !== 'jalan') a.time = Math.random() * a.getClip().duration; this.main = n;
  }
  /** Gerak satu kali dari detik a sampai b. */
  sekaliMain(n, a = 0, b = 9, skala = 1, fade = .1) { const x = this.aksiOf(n); for (const [k, y] of Object.entries(this.aksi)) if (k !== n && y.isRunning()) y.fadeOut(fade); x.reset().setLoop(THREE.LoopOnce).fadeIn(fade).play(); x.time = a; x.timeScale = skala; x.clampWhenFinished = true; this.main = n; this.sekali = { sisa: (Math.min(b, x.getClip().duration) - a) / skala }; }
  /** Tempel satu saat dari rekaman gerak ke badan, seberat w, langsung per tulang. */
  tempel(n, t, w, kecuali = null) {
    if (w <= .005) return; const c = this.gudang.klip[n], f = Math.max(0, Math.min(t, c.duration - .001)) * c.fps, i = Math.floor(f), u = f - i, h = this.b.hips, p = c.pinggul, j = Math.min(i + 1, p.length / 3 - 1); for (const tr of c.tracks) { const nm = tr.name.slice(0, -11), b = this.b[nm]; if (!b || kecuali?.(nm)) continue; const v = tr.values, m = Math.min(i + 1, v.length / 4 - 1); b.quaternion.slerp(q1.fromArray(v, i * 4).slerp(q2.fromArray(v, m * 4), u), w); } h.position.y += (this.pinggul0.y + (p[i * 3 + 1] * (1 - u) + p[j * 3 + 1] * u) * this.skala - h.position.y) * w; this.root.updateMatrixWorld(true);
  }
  /** Samakan langkah lari dengan irama menggiring: f = bagian putaran langkah 0..1. */
  irama(f) { const a = this.aksi[this.main]; if (!a) return; a.timeScale = 0; a.time = (f - Math.floor(f)) * a.getClip().duration; }
  /** Lari kencang: paha diayun lebih lebar, lutut depan diangkat, lengan mompa berlawanan. f = putaran langkah, c = saat kaki kanan paling depan. */
  larilebar(f, c, w) {
    if (w <= .02) return; this.root.updateMatrixWorld(true); const X = this.arah(1, 0, 0), putar = (n, a) => { const b = this.b[n]; this.putarDunia(b, q4.setFromAxisAngle(X, a).multiply(b.getWorldQuaternion(new Q()))); b.updateMatrixWorld(true); }; putar('spine', .07 * w);
    for (const [S, s] of [['R', 0], ['L', .5]]) { const d = Math.cos((f - c - s) * Math.PI * 2), angkat = Math.max(0, Math.cos((f - c - s + .13) * Math.PI * 2)); putar('thigh' + S, -(d > 0 ? .40 * d : .20 * d) * w - angkat * .10 * w); if (angkat > 0) { const E = this.engsel('thigh' + S, 'shin' + S, 'foot' + S); this.b['shin' + S].quaternion.multiply(q1.setFromAxisAngle(E.n, angkat * angkat * .35 * w)); } }
    for (const S of ['R', 'L']) { const a = Math.cos((f - c + (S === 'R' ? .5 : 0)) * Math.PI * 2); this.sudutLengan(S, a > 0 ? .62 * a : .80 * a, .20 - Math.max(0, a) * .06, 1.62 + a * .22, w); this.genggam(S, .75 * w); }
  }
  putaran() { const a = this.aksi[this.main]; return a ? a.time / a.getClip().duration : 0; }
  mimik(k = {}) { this.jiwa.rasa(k); }
  ngomong(t = 1.5) { this.jiwa.ngomong(t); }
  /** Titik tengah muka di dunia. */
  mukaDi(t = new V()) { const h = this.b.head; h.updateWorldMatrix(true, false); return h.localToWorld(t.set(0, .035, .06)); }
  update(dt, pose = null) {
    this.t += dt; if (this.sekali) this.sekali.sisa -= dt;
    const al = this.gudang.tinggi?.(this.root.position.x, this.root.position.z) || 0; this.alas += (al - this.alas) * Math.min(1, dt * (al > this.alas ? 50 : 14)); if (Math.abs(al - this.alas) < 5e-4 || !this.pernah) this.alas = al; this.pernah = true; this.badan.position.y = this.alas / this.root.scale.y;   // naik ke teras atau jalan semen
    // Mixer cuma menulis tulang yang nilainya berubah, jadi gerak tambahan frame lalu dibatalkan dulu supaya tidak menumpuk.
    const B = this.bersih ||= Object.values(this.b).map((o) => ({ o, q: o.quaternion.clone() })); for (const e of B) e.o.quaternion.copy(e.q); this.mixer.update(dt); for (const e of B) e.q.copy(e.o.quaternion);
    let y = 0, x = 0, z = 0, w = 0;                      // naik-turun pinggul dari rekaman, dicampur sesuai bobot
    for (const [k, a] of Object.entries(this.aksi)) { const e = a.getEffectiveWeight(); if (!a.isRunning() && !(a.clampWhenFinished && e > 0 && a.paused) || e <= 0) continue; const c = a.getClip(), p = c.pinggul, f = a.time * c.fps, i = Math.min(Math.floor(f), p.length / 3 - 1), j = Math.min(i + 1, p.length / 3 - 1), u = f - i; y += e * (p[i * 3 + 1] * (1 - u) + p[j * 3 + 1] * u); if (a.loop === THREE.LoopRepeat) { x += e * (p[i * 3] * (1 - u) + p[j * 3] * u); z += e * (p[i * 3 + 2] * (1 - u) + p[j * 3 + 2] * u); } w += e; }
    if (w > 0) this.b.hips.position.set(this.pinggul0.x + x / w * this.skala, this.pinggul0.y + y / w * this.skala, this.pinggul0.z + z / w * this.skala);
    for (const s of ['L', 'R']) { const d = s === 'L' ? -1 : 1; this.b['fingers' + s].rotation.set(0, 0, d * .35); this.b['fingertips' + s].rotation.set(0, 0, d * .5); this.b['thumb' + s].rotation.set(0, d * .15, 0); }
    this.lentur(dt);
    { const y = this.root.position.y, d = this.yLalu ?? y; if (d > .05 && y < .02 && !this.renang) this.darat = Math.min(1, .45 + d * 3); this.yLalu = y; if (this.darat > 0) { if (!pose && Math.abs(this.vl || 0) < 2) this.kuda(this.darat, { rendah: .10, lebar: .10, maju: .03, condong: .22 }); this.darat = Math.max(0, this.darat - dt * 4.5); } }   // mendarat: lutut ngeredam
    if (pose) pose(this, dt); this.rapikan(); this.batas(BADAN); this.luwes(dt); if (this.jejak) this.jejak.visible = !this.renang; if (this.telapak && !this.renang) this.napak(dt);
    const n = this.jiwa.langkah(dt, Math.abs(this.vl || 0)); this.jiwa.badan(); if (this.lihat) { this.lihatH ||= this.lihat.clone(); this.lihatH.lerp(this.lihat, Math.min(1, dt * 7)); this.tatap(this.lihatH); } else this.lihatH = null;
    this.jiwa.kepala(); this.batas(LEHER); if (dt) this.jiwa.pandang(dt, this.lihat); this.bolaMata?.userData.pandang.copy(this.jiwa.mata);
    this.gambarMuka?.(n, this.jiwa.mata); for (const m of this.wajah) for (const k of KUNCI) { const i = m.morphTargetDictionary[k]; if (i !== undefined) m.morphTargetInfluences[i] = n[k]; }
  }
  /** Tinggi tumit dan ujung jari dari lantai; titiknya disimpan untuk bayangan kontak. */
  ukurKaki(S, y0) { const t = this.telapak[S], f = this.b['foot' + S], j = this.b['toe' + S], k = (this.kakiT ||= {})[S] ||= { a: new V(), b: new V(), c: new V(), h: 0 }; f.updateWorldMatrix(true, true); f.localToWorld(k.a.copy(t.tumit)); f.localToWorld(k.c.copy(t.bola)); j.localToWorld(k.b.copy(t.jari)); let m = Math.min(k.a.y, k.b.y, k.c.y); for (const e of t.tepi) m = Math.min(m, (e.jr ? j : f).localToWorld(v5.copy(e.p)).y); k.h = m - y0; return k; }
  /** Kaki selalu napak: telapak diratakan waktu menyentuh tanah, badan naik atau turun mengikuti kaki terendah, kaki satunya ditarik ke tanah kalau cuma melayang tipis. */
  napak(dt) {
    const y0 = this.root.position.y + this.alas, r = this.root.rotation, s = this.root.scale.x * this.skala, h = this.b.hips, S2 = ['L', 'R']; if (Math.abs(r.x) + Math.abs(r.z) > .15 || this.loncat || this.sl > .03) { this.root.updateMatrixWorld(true); const m = Math.min(this.ukurKaki('L', this.alas).h, this.ukurKaki('R', this.alas).h); if (m < 0) { this.root.position.y -= m; this.root.updateMatrixWorld(true); } this.jejakkan(); return; }   // terbang, salto, tekel: cukup dijaga supaya kaki tidak menembus tanah
    const rata = (S) => { const f = this.b['foot' + S], k = this.ukurKaki(S, y0), q = f.getWorldQuaternion(new Q()), u = v4.set(0, 1, 0).applyQuaternion(q), m = Math.acos(THREE.MathUtils.clamp(u.y, -1, 1)), w = (1 - THREE.MathUtils.smoothstep(k.h, .015 * s, .055 * s)) * (1 - THREE.MathUtils.smoothstep(m, .30, .62)); if (w > .01) { q1.setFromUnitVectors(u, v3.set(0, 1, 0)).slerp(q2.identity(), 1 - w); const t = q1.clone().multiply(q); this.putarDunia(f, t); this.b['toe' + S].quaternion.slerp(q2.identity(), w); } };
    this.root.updateMatrixWorld(true); for (const S of S2) rata(S); let a = this.ukurKaki('L', y0).h, b = this.ukurKaki('R', y0).h, m = Math.min(a, b); const terbang = this.main === 'lari' ? .022 * s : 0, mau = m > terbang ? Math.max(-.16 * s, terbang - m) : m < 0 ? -m : 0;
    this.turunan = mau > this.turunan || !dt ? mau : this.turunan + (mau - this.turunan) * Math.min(1, dt * 22); h.position.y += this.turunan / this.root.scale.y; h.updateWorldMatrix(true, true);
    for (const S of S2) { const k = this.ukurKaki(S, y0), w = k.h < 0 ? 1 : 1 - THREE.MathUtils.smoothstep(k.h, .014 * s, .034 * s); if (w < .02 || Math.abs(k.h) < 4e-4) continue; const f = this.b['foot' + S], g = this.b['shin' + S], q = f.getWorldQuaternion(new Q()), p = f.getWorldPosition(new V()), lt = g.getWorldPosition(new V()).sub(this.b['thigh' + S].getWorldPosition(v3)).addScaledVector(this.arah(0, 0, 1), .12 * s); p.y -= k.h * w; this.ik('thigh' + S, 'shin' + S, 'foot' + S, p, lt.normalize(), 1); this.putarDunia(f, q); }
    this.jejakkan();
  }
  jejakkan() { if (!this.jejak) return; const y = this.alas, s = this.root.scale.x * this.skala; ['L', 'R'].forEach((S, i) => { const k = this.ukurKaki(S, y); this.jejak.taruh(i, k.a, k.b, Math.max(0, k.h), y, s); }); }
  /** Gerak tambahan: tangan santai dan napas saat diam, badan condong waktu ngegas, ngerem, dan belok. */
  lentur(dt) {
    const p = this.root.position, s = this.skala, f = this.root.rotation.y; if (!dt) return; this.pl ||= p.clone(); this.fl ??= f; const vx = (p.x - this.pl.x) / dt, vz = (p.z - this.pl.z) / dt, loncat = Math.hypot(vx, vz) > 14; this.pl.copy(p);
    const maju = loncat ? 0 : vx * Math.sin(f) + vz * Math.cos(f), k = Math.min(1, dt * 7); this.vl = (this.vl || 0) + (maju - (this.vl || 0)) * k; const gas = THREE.MathUtils.clamp((maju - this.vl) * .13, -.32, .32), bl = Math.atan2(Math.sin(f - this.fl), Math.cos(f - this.fl)) / dt; this.fl = f; const mir = loncat ? 0 : THREE.MathUtils.clamp(-bl * Math.abs(maju) * .016, -.24, .24);
    this.cd = (this.cd || 0) + (gas + Math.max(0, maju - 2) * .022 - (this.cd || 0)) * k; this.mr = (this.mr || 0) + (mir - (this.mr || 0)) * k; if (Math.abs(this.cd) + Math.abs(this.mr) > .01) { this.b.spine.rotateX(this.cd); this.b.hips.rotateZ(this.mr); this.b.spine.rotateZ(this.mr * .4); }
    const mau = this.main === 'diam' && !this.cerita ? 1 : 0; this.sn = (this.sn || 0) + (mau - (this.sn || 0)) * Math.min(1, dt * 5); const n = Math.sin(this.t * 1.7); this.b.chest.rotateX(n * .018); if (this.sn < .02) return;
    this.b.hips.rotateZ(Math.sin(this.t * .45) * .03 * this.sn); this.root.updateMatrixWorld(true); for (const [S, d] of [['L', 1], ['R', -1]]) this.tangan(S, this.titik(d * .200 * s, (.592 + n * .004) * s, (.062 + Math.sin(this.t * .8 + d) * .012) * s), this.sn * .88, this.arah(d * .45, 0, -1));
  }
  /** Menoleh dibagi: leher dulu, kepala belakangan, dihitung dari arah dada. Kalau sasarannya di belakang, kepala balik ke depan pelan-pelan. */
  tatap(p) {
    const h = this.b.head, nk = this.b.neck; h.updateWorldMatrix(true, false); v1.setFromMatrixPosition(h.matrixWorld); v2.copy(p).sub(v1); this.root.getWorldQuaternion(q1); v2.applyQuaternion(q2.copy(q1).invert()); this.b.chest.getWorldQuaternion(q3); v3.set(0, 0, 1).applyQuaternion(q3).applyQuaternion(q2); const y0 = Math.hypot(v3.x, v3.z) > .3 ? Math.atan2(v3.x, v3.z) : 0;
    const sel = Math.atan2(Math.sin(Math.atan2(v2.x, v2.z) - y0), Math.cos(Math.atan2(v2.x, v2.z) - y0)), w = (1 - THREE.MathUtils.smoothstep(Math.abs(sel), 1.7, 2.5)) * .85, dy = THREE.MathUtils.clamp(sel, -1.05, 1.05), pit = THREE.MathUtils.clamp(-Math.atan2(v2.y, Math.hypot(v2.x, v2.z)), -.85, .6); if (w < .01) return;
    for (const [b, k] of [[nk, .45], [h, 1]]) { b.parent.updateWorldMatrix(true, false); q3.setFromEuler(new THREE.Euler(pit * k, y0 + dy * k, 0, 'YXZ')); b.parent.getWorldQuaternion(q2); q2.invert().multiply(q1).multiply(q3); b.quaternion.slerp(q2, b === h ? w : w * .8); }
  }
  /** Data engsel siku dan lutut dari pose dasar: arah ruas atas (a), ruas bawah (b), sumbu engsel (n), dan sudut tekuknya. */
  engsel(A, B, C) { const m = this.eng ||= {}; if (m[B]) return m[B]; const a = this.b[B].position.clone().normalize(), b = this.b[C].position.clone().normalize(); const n = a.clone().cross(b).normalize(); return m[B] = { a, b, n, th: a.angleTo(b), m0: new THREE.Matrix4().makeBasis(a, n.clone().cross(a), n).invert() }; }
  /** IK dua ruas: tangan atau kaki ke titik dunia. arah = ke mana siku atau lutut menunjuk. Sendi tengah cuma bisa menekuk di engselnya, tidak pernah terpuntir atau terbalik. */
  ik(a, b, c, target, arah, kuat = 1) {
    if (kuat <= 0) return; const A = this.b[a], B = this.b[b], C = this.b[c], E = this.engsel(a, b, c); A.updateWorldMatrix(true, true); const pa = new V().setFromMatrixPosition(A.matrixWorld), pb = v2.setFromMatrixPosition(B.matrixWorld), pc = v3.setFromMatrixPosition(C.matrixWorld);
    const l1 = pa.distanceTo(pb), l2 = pb.distanceTo(pc), d = target.clone().sub(pa), tk = b[0] === 's' ? 2.58 : 2.5, L = THREE.MathUtils.clamp(d.length(), Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(tk)), (l1 + l2) * .9965); d.normalize();
    const pole = arah.clone().addScaledVector(d, -arah.dot(d)); if (pole.lengthSq() < 1e-5) pole.copy(this.arah(.3, .2, b[0] === 's' ? 1 : -1)).addScaledVector(d, -pole.dot(d)); pole.normalize(); const k = Math.acos(THREE.MathUtils.clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)), d1 = d.clone().multiplyScalar(Math.cos(k)).addScaledVector(pole, Math.sin(k)).normalize(), n = pole.clone().cross(d).normalize(), tekuk = Math.PI - Math.acos(THREE.MathUtils.clamp((l1 * l1 + l2 * l2 - L * L) / (2 * l1 * l2), -1, 1));
    q1.setFromRotationMatrix(m1.makeBasis(d1, v4.copy(n).cross(d1), n).multiply(E.m0)); A.parent.getWorldQuaternion(q3).invert(); q3.multiply(q1); if (kuat < 1) A.quaternion.slerp(q3, kuat); else A.quaternion.copy(q3); q1.setFromAxisAngle(E.n, tekuk - E.th); if (kuat < 1) B.quaternion.slerp(q1, kuat); else B.quaternion.copy(q1); A.updateWorldMatrix(false, true);
  }
  /** Siku dan lutut dari gerak apa pun dirapikan: puntirannya dipindah ke pangkal lengan atau paha, tekuknya dibatasi seperti sendi asli. Letak tangan dan kaki tidak berubah. */
  rapikan() {
    for (const S of ['L', 'R']) for (const [a, b, c, maks] of [['upperarm', 'forearm', 'hand', 2.55], ['thigh', 'shin', 'foot', 2.62]]) { const A = this.b[a + S], B = this.b[b + S], E = this.engsel(a + S, b + S, c + S), t = v1.copy(E.b).applyQuaternion(B.quaternion), n = v2.copy(E.a).cross(t), sn = n.length(), tk = Math.atan2(sn, E.a.dot(t)); if (sn > 1e-4) { n.divideScalar(sn); const ph = Math.atan2(v3.copy(E.n).cross(n).dot(E.a), E.n.dot(n)), w = THREE.MathUtils.smoothstep(tk, .06, .3); if (Math.abs(ph) > 1.9 && tk < .5) { B.quaternion.setFromAxisAngle(E.n, .05 - E.th); continue; } A.quaternion.multiply(q1.setFromAxisAngle(E.a, ph * w)); } B.quaternion.setFromAxisAngle(E.n, THREE.MathUtils.clamp(tk, .05, maks) - E.th); }
  }
  /** Batas gerak tulang lain: makin dekat batas makin berat, jadi tidak ada leher terpelintir atau pinggang patah. */
  batas(daftar) { for (const [n, maks] of daftar) { const q = this.b[n].quaternion; if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z), r = 2 * Math.atan2(s, q.w), a = maks * .7; if (r <= a || s < 1e-5) continue; const u = a + (maks - a) * (1 - Math.exp(-(r - a) / (maks - a))), k = Math.sin(u / 2) / s; q.set(q.x * k, q.y * k, q.z * k, Math.cos(u / 2)); } }
  /** Otot punya kecepatan: tangan dan kaki tidak bisa pindah pose dalam sekejap. */
  luwes(dt) { const L = this.lama ||= {}; for (const n of ANGGOTA) { const q = this.b[n].quaternion, p = L[n]; if (!p) { L[n] = q.clone(); continue; } if (dt) { const a = p.angleTo(q), m = (n[0] === 'u' || n[0] === 'f' ? 17 : 15) * dt * (this.gesit || 1); if (a > m) q.copy(p.slerp(q, m / a)); } p.copy(q); } }
  /** Kaki diatur dari sudut sendi (radian): paha ke depan, paha ke samping, dan tekuk lutut. */
  sudutKaki(S, paha, buka, lutut, kuat = 1) { if (kuat <= 0) return; const d = S === 'L' ? 1 : -1, A = this.b['thigh' + S], B = this.b['shin' + S], E = this.engsel('thigh' + S, 'shin' + S, 'foot' + S); A.parent.updateWorldMatrix(true, false); const d1 = this.arah(d * Math.sin(buka), -Math.cos(paha) * Math.cos(buka), Math.sin(paha) * Math.cos(buka)).normalize(), depan = this.arah(d * .12, Math.sin(paha), Math.cos(paha)), n = depan.addScaledVector(d1, -depan.dot(d1)).normalize().cross(d1).normalize(); q1.setFromRotationMatrix(m1.makeBasis(d1, v4.copy(n).cross(d1), n).multiply(E.m0)); A.parent.getWorldQuaternion(q3).invert(); A.quaternion.slerp(q3.multiply(q1), kuat); B.quaternion.slerp(q1.setFromAxisAngle(E.n, lutut - E.th), kuat); A.updateWorldMatrix(false, true); }
  /** Lengan diatur dari sudut sendi (radian): ayunan bahu ke depan, bukaan ke samping, dan tekuk siku. Sikunya selalu nunjuk ke belakang, jadi tidak bisa terbalik. */
  sudutLengan(S, ayun, buka, siku, kuat = 1) { if (kuat <= 0) return; const d = S === 'L' ? 1 : -1, A = this.b['upperarm' + S], B = this.b['forearm' + S], E = this.engsel('upperarm' + S, 'forearm' + S, 'hand' + S); A.parent.updateWorldMatrix(true, false); const d1 = this.arah(d * Math.sin(buka), -Math.cos(ayun) * Math.cos(buka), Math.sin(ayun) * Math.cos(buka)).normalize(), blk = this.arah(d * .30, -Math.sin(ayun), -Math.cos(ayun)), n = blk.addScaledVector(d1, -blk.dot(d1)).normalize().cross(d1).normalize(); q1.setFromRotationMatrix(m1.makeBasis(d1, v4.copy(n).cross(d1), n).multiply(E.m0)); A.parent.getWorldQuaternion(q3).invert(); A.quaternion.slerp(q3.multiply(q1), kuat); B.quaternion.slerp(q1.setFromAxisAngle(E.n, siku - E.th), kuat); A.updateWorldMatrix(false, true); }
  /** Jari menggenggam: 0 terbuka, 1 mengepal. */
  /** Data jari: sumbu lipat (melintang telapak), dan letak ujung jari dari pangkalnya. */
  dataJari(S) { const m = this.dj ||= {}; if (m[S]) return m[S]; const f = this.b['fingers' + S].position.clone(), u = this.b['thumb' + S].position.clone(), t = this.b['fingertips' + S].position.clone(), fd = f.clone().normalize(), nt = fd.clone().cross(u).normalize(), sb = nt.clone().cross(fd).normalize(); if (t.clone().normalize().cross(fd).dot(sb) > 0) sb.negate(); const ujung = t.clone().normalize().multiplyScalar(.031 * this.k0);
    let k = null; this.badan.traverse((o) => { if (o.name === 'badan' && o.isSkinnedMesh) k = o; }); if (k) {   // ujung jari diukur dari kulitnya, bukan dari tulangnya
      const N = k.skeleton.bones.findIndex((b) => b.name === 'fingertips' + S), P = k.geometry.attributes.position, I = k.geometry.attributes.skinIndex, W = k.geometry.attributes.skinWeight, e = k.skeleton.boneInverses[N].elements, l = [], d = ujung.clone().normalize(); for (let i = 0; i < P.count; i++) for (let j = 0; j < 4; j++) if (I.getComponent(i, j) === N && W.getComponent(i, j) > .55) { const v = new V(P.getX(i) + e[12], P.getY(i) + e[13], P.getZ(i) + e[14]); l.push([v.dot(d), v]); } if (l.length) { const mx = Math.max(...l.map((q) => q[0])), u = l.filter((q) => q[0] > mx - .006 * this.k0); ujung.set(0, 0, 0); for (const [, v] of u) ujung.add(v); ujung.divideScalar(u.length); } }
    return m[S] = { f, t, sb, ujung }; }
  /** Lipat jari di sumbu yang benar: 0 lurus, 1 melipat ke telapak. */
  lipat(S, k) { const J = this.dataJari(S); this.b['fingers' + S].quaternion.setFromAxisAngle(J.sb, k * 1.15 - .12); this.b['fingertips' + S].quaternion.setFromAxisAngle(J.sb, k * 1.35 - .1); }
  /** Letak ujung jari di ruang tangan. */
  ujungJari(S, t = new V()) { const J = this.dataJari(S), a = this.b['fingers' + S], b = this.b['fingertips' + S]; return t.copy(J.ujung).applyQuaternion(b.quaternion).add(J.t).applyQuaternion(a.quaternion).add(J.f); }
  /** Nyentil kaleci. Mengembalikan melesetnya dan seberapa jauh badan perlu maju supaya tangan sampai. Telapak diatur supaya waktu jari diluruskan, ujungnya persis nempel di titik kena dan geraknya searah sentilan. k 1 = jari ketarik, 0 = nyentuh, di bawah 0 = kebablasan ke depan. */
  nyentil(S, titikKena, arah, k, siku) {
    const J = this.dataJari(S), H = this.b['hand' + S]; this.lipat(S, 0); const u0 = this.ujungJari(S), f0 = u0.clone().sub(J.f).normalize(), A = J.sb.clone().addScaledVector(f0, -J.sb.dot(f0)).normalize(), F = new V(0, -.80, 0).addScaledVector(arah, .34).add(new V(-arah.z, 0, arah.x).multiplyScalar(S === 'R' ? -.30 : .30)).normalize(), s = arah.clone().addScaledVector(F, -arah.dot(F)).normalize(), AW = F.clone().cross(s).negate(), q = new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, AW, F.clone().cross(AW))).multiply(new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f0, A, f0.clone().cross(A))).invert()), sk = this.root.scale.x, W = titikKena.clone().sub(u0.multiplyScalar(sk).applyQuaternion(q)), P = W.clone();
    for (let n = 0; n < 4; n++) { this.tangan(S, P, 1, siku); this.putarDunia(H, q); H.updateWorldMatrix(true, true); P.add(W.clone().sub(v4.setFromMatrixPosition(H.matrixWorld))); } this.lipat(S, k); H.updateWorldMatrix(false, true); const B = new V().setFromMatrixPosition(this.b['upperarm' + S].matrixWorld), jk = (this.b['forearm' + S].position.length() + H.position.length()) * sk * .965, dx = W.x - B.x, dz = W.z - B.z, L = Math.hypot(dx, dz) || 1, lebih = L - Math.sqrt(Math.max(.004, jk * jk - (W.y - B.y) ** 2));
    return { meleset: v5.setFromMatrixPosition(H.matrixWorld).distanceTo(W), x: dx / L * lebih, z: dz / L * lebih, lebih, tinggi: B.y - W.y - jk * .86 };
  }
  /** Letak ujung jari di dunia. */
  ujungDunia(S) { const u = this.ujungJari(S); return this.b['hand' + S].localToWorld(u); }
  genggam(S, k) { const d = S === 'L' ? 1 : -1; this.b['fingers' + S].rotation.set(0, 0, -d * k * 1.15); this.b['fingertips' + S].rotation.set(0, 0, -d * k * 1.3); }
  arahkan(bone, dari, ke, kuat = 1) { q1.setFromUnitVectors(dari.normalize(), ke.normalize()); if (kuat < 1) q1.slerp(q2.identity(), 1 - kuat); bone.getWorldQuaternion(q2); q1.multiply(q2); bone.parent.getWorldQuaternion(q3).invert(); bone.quaternion.copy(q3.multiply(q1)); }
  putarDunia(bone, q) { bone.parent.updateWorldMatrix(true, false); bone.parent.getWorldQuaternion(q3).invert(); bone.quaternion.copy(q3.multiply(q)); }
  titik(x, y, z) { return this.root.localToWorld(new V(x, y + this.badan.position.y, z)); }
  arah(x, y, z) { return new V(x, y, z).applyQuaternion(this.root.quaternion); }
  /** Satu tendangan penuh, k 0..1: kaki kiri numpu, paha kanan ditarik ke belakang sambil lutut nekuk, diayun, lutut baru dilurusin pas kena bola, terus kaki terbawa ke depan. Tangan kiri jadi penyeimbang. */
  tendang(k, { rebah = 0, angkat = 1 } = {}) {
    const at = (K) => { let n = 0; while (n < K.length - 2 && k > K[n + 1][0]) n++; const a = K[n], b = K[n + 1], u = THREE.MathUtils.clamp((k - a[0]) / (b[0] - a[0]), 0, 1), e = u * u * (3 - 2 * u); return a.map((x, i) => x + (b[i] - x) * e); }, w = Math.min(1, k / .12, (1 - k) / .3), s = this.skala, b = this.b;
    const [, paha, lutut, pg, cd] = at([[0, -.25, .7, -.25, .1], [.17, -.62, 1.75, -.42, .16], [.26, .02, 1.5, -.1, .16], [.36, .55, .32, .16, .04], [.58, 1.2, .3, .38, -.1], [1, .25, .35, .05, .04]]);
    const rb = rebah * THREE.MathUtils.smoothstep(k, .15, .4); b.hips.rotateY(pg * w); b.hips.rotateX(-(cd * .4 + rb * .4) * w); b.spine.rotateX((cd * 1.4 - rb) * w); b.spine.rotateZ(-.1 * w); b.chest.rotateY(-pg * 1.5 * w); this.root.updateMatrixWorld(true); this.sudutKaki('R', paha > 0 ? paha * angkat : paha, .1, lutut, w); this.ik('thighL', 'shinL', 'footL', this.titik(.075 * s, this.tapak, (.12 - .2 * k) * s), this.arah(.15, .1, 1), w); this.putarDunia(b.footL, b.footL.getWorldQuaternion(new Q()).slerp(this.root.quaternion, w)); b.footR.quaternion.slerp(q1.setFromAxisAngle(v4.set(1, 0, 0), .5), w);
    const a = at([[0, .1, .1], [.17, -.12, .16], [.36, .1, 0], [.58, .22, -.16], [1, .1, .02]]); this.tangan('L', this.titik(.31 * s, .80 * s, a[1] * s), w, this.arah(.5, -1, -.5)); this.tangan('R', this.titik(-.28 * s, .70 * s, a[2] * s), w, this.arah(-.6, -.5, -1));
  }
  /** Kuda-kuda: lutut nekuk, satu kaki di depan, badan condong. */
  kuda(k, { rendah = .07, lebar = .12, maju = .1, condong = .16 } = {}) { if (k <= 0) return; const s = this.skala, b = this.b; b.hips.position.y -= rendah * s * k; b.hips.position.z -= rendah * .45 * s * k; b.hips.rotateX(condong * .6 * k); b.spine.rotateX(condong * .7 * k); this.root.updateMatrixWorld(true); for (const [S, d] of [['L', 1], ['R', -1]]) { this.ik('thigh' + S, 'shin' + S, 'foot' + S, this.titik(d * lebar * s, this.tapak, (d * maju) * s), this.arah(d * .25, .1, 1), k); this.putarDunia(b['foot' + S], b['foot' + S].getWorldQuaternion(new Q()).slerp(this.root.quaternion.clone().multiply(q2.setFromAxisAngle(v4.set(0, 1, 0), d * .28)), k)); } }
  /** Setengah berlutut buat nyentil kaleci: lutut kanan di tanah, kaki kiri napak di depan, badan nunduk ke kaleci. */
  berlutut(k, condong = 1.05, turun = 0) {
    if (k <= 0) return; const s = this.skala, b = this.b; b.hips.position.lerp(v4.set(0, this.tapak + (.215 - turun) * s, -(.07 + turun * .5) * s), k); for (const [n, f] of [['hips', .36 + turun * 2.2], ['spine', .38], ['chest', .26]]) b[n].quaternion.slerp(q1.setFromEuler(new THREE.Euler(condong * f, 0, 0)), k); this.root.updateMatrixWorld(true);
    this.ik('thighL', 'shinL', 'footL', this.titik(.15 * s, this.tapak, .10 * s), this.arah(.75, .55, .75), k); this.putarDunia(b.footL, this.root.quaternion.clone().multiply(q2.setFromAxisAngle(v4.set(0, 1, 0), .5))); this.ik('thighR', 'shinR', 'footR', this.titik(-.10 * s, this.tapak + .045 * s, -.285 * s), this.arah(-.22, -1, .9), k); this.putarDunia(b.footR, this.root.quaternion.clone().multiply(q2.setFromAxisAngle(v4.set(1, 0, 0), 1.05)));
  }
  /** Pose jongkok: k 0..1; dipakai saat ngumpet dan main kaleci. */
  jongkok(k, condong = .5, lebar = .1) {
    if (k <= 0) return; const s = this.skala, h = this.b.hips; h.position.lerp(new V(0, this.tapak + .17 * s, -.09 * s), k); h.quaternion.slerp(q1.setFromEuler(new THREE.Euler(condong * .55, 0, 0)), k); this.b.spine.quaternion.slerp(q1.setFromEuler(new THREE.Euler(condong * .45, 0, 0)), k); this.b.chest.quaternion.slerp(q1.setFromEuler(new THREE.Euler(condong * .3, 0, 0)), k);
    for (const [S, d] of [['L', 1], ['R', -1]]) { this.ik('thigh' + S, 'shin' + S, 'foot' + S, this.titik(d * lebar * s, this.tapak + .015, (S === 'L' ? .06 : -.02) * s), this.arah(d * .35, .3, 1), k); this.putarDunia(this.b['foot' + S], this.root.quaternion.clone().multiply(q2.setFromAxisAngle(v4.set(0, 1, 0), d * .25))); }
  }
  /** Tangan ke titik dunia. Kalau siku tidak ditentukan, arahnya dipilih seperti orang: ke bawah-belakang waktu kerja di depan badan, ke samping waktu di atas kepala, ke belakang waktu lengan diayun ke belakang. */
  tangan(S, p, kuat = 1, siku = null) {
    if (!siku) { const d = S === 'L' ? 1 : -1, A = this.b['upperarm' + S]; A.updateWorldMatrix(true, false); const e = p.clone().sub(v1.setFromMatrixPosition(A.matrixWorld)).normalize().applyQuaternion(q1.copy(this.root.quaternion).invert()), atas = THREE.MathUtils.smoothstep(e.y, .1, .75), blk = THREE.MathUtils.smoothstep(-e.z, .1, .6) * (1 - atas); siku = this.arah(THREE.MathUtils.lerp(d * .5, d * 1, atas), THREE.MathUtils.lerp(THREE.MathUtils.lerp(-1, -.25, atas), .35, blk), THREE.MathUtils.lerp(THREE.MathUtils.lerp(-.55, .3, atas), -1, blk)); }
    this.ik('upperarm' + S, 'forearm' + S, 'hand' + S, p, siku, kuat);
  }
}

// Aturan main tanpa gambar sama sekali, jadi bisa dites di Node.
import { FIELD, RULES, RUN, SPRINT, GRAVITY, ROLL, LEVELS, VEHICLES, WINDOWS } from './config.js';

export const DT = 1 / 60;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hyp = Math.hypot;
const HOME = [[-15, 0], [-5, -2.2], [-8, 2.4]];
export const noInput = () => ({ x: 0, z: 0, sprint: false, shootDown: false, shootUp: false, pass: false, lob: false, skill: false });
/** Lama tiap jurus, dan kapan bolanya disentuh. */
export const JURUS = { gocek: 0.46, putar: 0.66, sombrero: 0.34, cungkil: 0.34 }, SALTO = { naik: 0.25, lama: 0.68 }, DIVE = 0.78;

export class Game {
  constructor({ level = 'biasa', human = true, rng = Math.random } = {}) {
    this.rng = rng;
    this.level = level;
    this.human = human;
    this.score = [0, 0];
    this.time = RULES.time;
    this.broken = [];                                  // kaca yang sudah pecah: [nomor jendela, pelaku]
    this.ending = '';
    this.events = [];
    this.vehicle = null;
    this.warning = null;
    this.nextTraffic = 5;
    this.menu = [];
    this.shot = 0;
    this.players = [0, 1].flatMap(team => HOME.map((_, n) => ({
      team, n, keeper: n === 0, dir: team ? -1 : 1, stamina: 1, stride: 0,
      x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0, face: 0,
    })));
    this.ball = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0 };
    this.kickoff(0);
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  mates(p) { return this.players.filter(q => q.team === p.team && q !== p); }
  foes(p) { return this.players.filter(q => q.team !== p.team); }
  near(list, o) { return list.reduce((a, b) => hyp(a.x - o.x, a.z - o.z) <= hyp(b.x - o.x, b.z - o.z) ? a : b); }
  skill(p) { return this.human && p.team === 0 ? LEVELS.biasa : LEVELS[this.level]; }

  kickoff(team) {
    this.phase = 'kickoff';
    this.phaseT = 1.3;
    for (const p of this.players) {
      const [hx, hz] = HOME[p.n];
      Object.assign(p, {
        x: hx * p.dir, z: hz * p.dir, y: 0, vx: 0, vy: 0, vz: 0, face: p.dir * Math.PI / 2,
        slideT: 0, stunT: 0, kickT: 0, diveT: 0, flipT: 0, holdT: 0, think: 0, wait: 0, charge: -1,
        lateral: 0, rolled: -1, lureT: 0, jenis: '', kuat: 0, terimaT: 0, tangkapT: 0, ayun: null, skill: null, skillT: 0, jedaSkill: 0, kecohT: 0, goyahT: 0, sentuhT: 0, aduT: 0, sisi: 1, bangunT: 0, lihatT: 0, baca: null, tuju: null,
      });
    }
    const first = this.players[team * 3 + 1];
    first.x = -0.7 * first.dir; first.z = 0;
    Object.assign(this.ball, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: first, last: first, lock: null, lockT: 0, target: null, via: null, move: '', gone: false, sentuh: 0, arah: 0, lengkung: 0 });
    this.me = this.players[team === 0 ? 1 : 1];
    for (const o of [...this.players, this.ball]) { o.px = o.x; o.py = o.y; o.pz = o.z; }
  }

  step(input = noInput()) {
    for (const o of [...this.players, this.ball]) { o.px = o.x; o.py = o.y; o.pz = o.z; }
    if (this.phase === 'over') return this.goHome();
    this.phaseT -= DT;
    if (this.phase === 'kickoff') {
      this.traffic();
      if (this.phaseT > 0) return this.carry();
      this.phase = 'play';
      this.emit('whistle');
    }
    if (this.phase === 'goal' && this.phaseT <= 0) {
      if (Math.max(...this.score) >= RULES.goals) return this.finish();
      return this.kickoff(this.conceded);
    }
    if (this.phase === 'out') return this.outside();
    if (this.phase === 'play') {
      this.time = Math.max(0, this.time - DT);
      if (this.time === 0) return this.finish('magrib');   // azan: bubar, berapa pun skornya
    }
    this.traffic();
    for (const p of this.players) {
      const mine = this.human && p === this.me && this.phase === 'play';
      this.move(p, mine ? this.control(p, input) : this.brain(p));
    }
    if (this.human && this.phase === 'play') this.humanKeeper(input);
    this.separate();
    if (this.phase === 'play') this.contest();
    this.moveBall();
  }

  finish(ending = 'menang') { this.phase = 'over'; this.phaseT = 0; this.ending = ending; this.ball.owner = null; this.emit('over', { ending }); }

  goHome() {                                           // habis azan, semua jalan pulang lewat gang
    this.phaseT += DT;
    if (this.ending !== 'magrib' || this.phaseT < 0.8) { for (const p of this.players) { p.vx *= 0.9; p.vz *= 0.9; p.stunT = p.slideT = 0; p.y = 0; } return; }
    for (const p of this.players) {
      const n = this.players.indexOf(p); let tx = (n - 2.5) * .5, tz = -8.2;
      if (this.peta && p.z < -7.4) { p.jalur ||= this.peta.cari(p.x, p.z, (n - 2.5) * .5, -34); while (p.jalur.length > 1 && hyp(p.jalur[0][0] - p.x, p.jalur[0][1] - p.z) < .5) p.jalur.shift(); [tx, tz] = p.jalur[0]; }
      this.move(p, this.toward(p, tx, tz), true); this.peta?.dorong(p);
    }
    this.separate();
  }

  // Bola melambung keluar ke arah kampung: kena kaca tetangga atau nyebur ke sawah.
  out() {
    const b = this.ball, free = WINDOWS.map((_, i) => i).filter(i => !this.broken.some(k => k[0] === i));
    const i = b.x > -5 && free.length ? free.reduce((a, c) => Math.abs(WINDOWS[a][0] - b.x) <= Math.abs(WINDOWS[c][0] - b.x) ? a : c) : -1;
    const [x, y, z] = i >= 0 ? WINDOWS[i] : [clamp(b.x, -15, 15) - 0.5, 0.1, b.x > -5 ? -9.6 : -12], t = 0.75;
    Object.assign(b, { owner: null, target: null, vx: (x - b.x) / t, vz: (z - b.z) / t, vy: (y - b.y + 0.5 * GRAVITY * t * t) / t });
    this.phase = 'out'; this.phaseT = t + (i >= 0 ? 3.6 : 2);
    this.spot = { x, y, z, win: i, t, hit: false, kind: i >= 0 ? 'kaca' : b.x > -5 ? 'halaman' : 'sawah', who: b.last };
    this.emit('wayward');
  }
  outside() {
    const b = this.ball, s = this.spot;
    this.traffic();
    for (const p of this.players) this.move(p, { x: 0, z: 0 });
    if (!s.hit) {
      b.vy -= GRAVITY * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
      if ((s.t -= DT) <= 0) {
        s.hit = b.gone = true;
        if (s.win >= 0) this.broken.push([s.win, s.who]);
        this.emit(s.kind, s);
      }
    }
    if (this.phaseT > 0) return;
    const team = 1 - s.who.team, x = clamp(s.x, -13, 13);
    const p = this.near(this.players.filter(q => q.team === team && !q.keeper), { x, z: -5 });
    Object.assign(p, { x, z: -4.8, px: x, pz: -4.8, vx: 0, vz: 0, face: 0, stunT: 0, slideT: 0 });
    Object.assign(b, { x, y: 0, z: -4.2, px: x, py: 0, pz: -4.2, gone: false, via: null, move: '' });
    for (const q of this.players) if (q.team !== team && hyp(q.x - x, q.z + 4.8) < 2.5) q.z = q.pz = Math.min(5, q.z + 3);
    this.take(p);
    this.phase = 'kickoff'; this.phaseT = 0.7;
  }

  // ---------- gerak ----------
  move(p, want, free = false) {
    for (const t of ['terimaT', 'tangkapT', 'lureT', 'kickT', 'diveT', 'flipT', 'stunT', 'skillT', 'jedaSkill', 'kecohT', 'goyahT', 'sentuhT', 'bangunT', 'aduT']) p[t] = Math.max(0, p[t] - DT);
    this.siapkan(p); const down = p.stunT > 0;
    if (p.slideT > 0) {
      p.slideT -= DT;
      const k = p.slideT > 0.3 ? 1 : 0.88;
      p.vx *= k; p.vz *= k;
    } else if (down) {
      if (p.y <= 0) { p.vx *= 0.93; p.vz *= 0.93; }
    } else if (p.flipT > 0 || p.diveT > 0) {             // lagi di udara: tidak ada pijakan buat belok
      if (p.y <= 0) { p.vx *= 0.88; p.vz *= 0.88; } else if (p.diveT > 0 && p.arahZ !== undefined && (p.z - p.arahZ) * p.lateral > 0) p.vz *= 0.86;
    } else if (p.kecohT > 0 || p.bangunT > 0) { p.vx *= 0.94; p.vz *= 0.94; } else if (p.skillT > 0) this.gerakSkill(p); else {
      const len = hyp(want.x, want.z), m = len > 1 ? 1 / len : 1;
      const sprint = want.sprint && len > 0.3 && p.stamina > 0.03;
      p.stamina = clamp(p.stamina + (sprint ? -0.26 : 0.17) * DT, 0, 1);
      let v = sprint ? SPRINT : RUN;
      if (this.ball.owner === p) v *= p.ayun ? 0.72 : p.charge >= 0 ? 0.62 : 0.92; if (p.goyahT > 0) v *= 0.7;
      if (!(this.human && p.team === 0)) v *= this.skill(p).speed;
      const g = this.vehicle;                            // wangi bakso bikin langkah berat
      if (g && !g.nyeruduk && hyp(p.x - g.x, p.z - g.z) < g.r + 1.3) v *= g.kind === 'bebek' ? 0.5 : 0.68;
      const ax = want.x * m * v - p.vx, az = want.z * m * v - p.vz, da = hyp(ax, az), rem = ax * p.vx + az * p.vz < 0 ? 40 : 30, a = da > 0 ? Math.min(1, rem * DT / da) * (1 - Math.exp(-da * 5 - 0.35)) : 0;   // tenaga kaki terbatas: ada ancang waktu ngegas, ada selip waktu balik badan
      p.vx += ax * a; p.vz += az * a;
      if (len > 0.15 && !p.ayun) {
        const target = Math.atan2(want.x, want.z);
        const d = Math.atan2(Math.sin(target - p.face), Math.cos(target - p.face));
        p.face += d * (1 - Math.exp(-14 * DT));
      }
    }
    if (p.y > 0 || p.vy > 0) {
      p.vy -= GRAVITY * DT;
      p.y = Math.max(0, p.y + p.vy * DT);
      if (p.y === 0) p.vy = 0;
    }
    p.x += p.vx * DT; p.z += p.vz * DT;
    if (!free) { p.x = clamp(p.x, -FIELD.x + 0.3, FIELD.x - 0.3); p.z = clamp(p.z, -FIELD.z + 0.2, FIELD.z - 0.2); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const dx = p.x - sx * FIELD.x, dz = p.z - sz * FIELD.goalZ; if (hyp(dx, dz) < 0.42) p.z = sz * FIELD.goalZ + (Math.sign(dz) || 1) * Math.sqrt(0.1764 - dx * dx); }   // tiang gawang
    p.stride += hyp(p.vx, p.vz) * DT;
  }

  control(p, i) {
    const b = this.ball, has = b.owner === p;
    if (p.stunT > 0 || p.slideT > 0) { p.charge = -1; return i; }
    if (has) {
      if (p.ayun || p.skillT > 0) return i;
      if (i.skill) return this.jurus(p, i), i;
      if (i.shootDown) p.charge = 0;
      if (p.charge >= 0) {
        p.charge = Math.min(1, p.charge + DT / 0.75);
        if (i.shootUp) { this.shoot(p, p.charge, i.z); p.charge = -1; }
      } else if (i.pass) this.pass(p, i, false);
      else if (i.lob) this.pass(p, i, true);
    } else {
      p.charge = -1;
      if (p.ayun || p.flipT > 0) return i;
      if (i.skill) { if (!this.salto(p, i.z)) this.jurusKosong = true; }
      else if (i.shootDown && !this.volley(p, i.z)) this.slide(p, i);
      else if (i.pass && b.owner?.team !== 0) this.me = this.players[p.n === 1 ? 2 : 1];
      if (b.target === p && !b.owner && p.skillT <= 0 && !p.ayun) { const mu = b.y > 0.6 ? 0.36 : 0, w = this.toward(p, b.x + b.vx * 0.22 - Math.sin(p.face) * mu, b.z + b.vz * 0.22 - Math.cos(p.face) * mu, true), k = hyp(b.x - p.x, b.z - p.z) < 1.2 ? 0.9 : 0.72; return { ...i, x: i.x * (1 - k) + w.x * k, z: i.z * (1 - k) + w.z * k, sprint: w.sprint }; }   // yang mau dioper menyambut bolanya
    }
    return i;
  }

  // Kiper kita jalan sendiri, tapi tombol oper bisa mempercepat lemparannya.
  humanKeeper(i) {
    const o = this.ball.owner;
    if (o?.keeper && o.team === 0 && !o.ayun && !(o.bangunT > 0) && o.holdT > 0.25 && (i.pass || i.lob)) this.pass(o, i, i.lob);
  }

  slide(p, dir) {
    if (p.slideT > 0 || p.stunT > 0 || p.y > 0 || p.kecohT > 0 || p.bangunT > 0) return;
    const l = hyp(dir.x, dir.z);
    const x = l > 0.2 ? dir.x / l : Math.sin(p.face), z = l > 0.2 ? dir.z / l : Math.cos(p.face);
    p.face = Math.atan2(x, z);
    p.vx = x * 10; p.vz = z * 10; p.slideT = 0.7;
    this.emit('slide', { x: p.x, z: p.z });
  }

  // ---------- tendangan ----------
  /** Kaki ditarik dan diayun dulu; f dijalankan tepat waktu kaki kena bola. */
  mulaiAyun(p, T, jenis, kuat, arah, f) { p.jenis = jenis; p.kuat = kuat; p.ayun = { t: T, T, f, jenis }; p.terimaT = p.tangkapT = 0; if (arah !== null) p.face = arah; }
  siapkan(p) {
    const a = p.ayun; if (!a) return; const b = this.ball, udara = ['sundul', 'salto', 'voli'].includes(a.jenis);
    if (p.stunT > 0 || (!udara && b.owner !== p) || (udara && b.owner)) { p.ayun = null; return; }
    if ((a.t -= DT) > 0) return; p.ayun = null; if (udara && hyp(b.x - p.x, b.z - p.z) > 1.25) return; a.f();
  }
  kick(p, vx, vy, vz, power, move = '') {
    const b = this.ball; p.terimaT = p.tangkapT = 0;
    Object.assign(b, { owner: null, last: p, lock: p, lockT: 0.35, vx, vy, vz, via: null, move, target: null, lengkung: 0 });
    this.shot++;
    p.kickT = 0.28;
    p.holdT = 0;
    if (hyp(vx, vz) > 0.5 && move !== 'salto') p.face = Math.atan2(vx, vz);
    this.emit('kick', { power, x: b.x, z: b.z, who: p });
  }

  shoot(p, charge, aimZ) { if (p.ayun) return; this.mulaiAyun(p, 0.2 + charge * 0.05, 'tembak', charge, Math.atan2(FIELD.x * p.dir - p.x, clamp(aimZ, -1, 1) * 1.35 - p.z), () => this.tembak(p, charge, aimZ)); }
  tembak(p, charge, aimZ, move = '') {
    const b = this.ball, r = this.rng;
    const gx = FIELD.x * p.dir, d = Math.max(1.5, hyp(gx - b.x, b.z));
    const human = this.human && p === this.me;
    if (human ? charge >= 0.99 && r() < 0.5 : r() < RULES.slice) {   // kekencengan: melenceng ke kampung
      this.kick(p, p.dir * r() * 4, 9.5, -(b.z + 6) / 0.62 - 1.5, 1, move);
      return this.emit('slice');
    }
    const err = (r() - 0.5) * (human ? 0.5 + d * 0.1 : 1.2 + d * 0.13);
    const tz = clamp(aimZ, -1, 1) * 1.35 + err;
    const ty = 0.3 + charge * 1.2 + r() * 0.25;
    const speed = 11.5 + charge * 9.5;
    const dx = gx - b.x, dz = tz - b.z, l = hyp(dx, dz) || 1, t = l / speed, lk = move ? 0 : -clamp(aimZ, -1, 1) * (3 + charge * 5);   // sepakan pinggir kaki: bolanya melengkung ke pojok
    const vy = clamp((ty - b.y + 0.5 * GRAVITY * t * t) / t, 0, 9);
    this.kick(p, dx / l * speed, vy, dz / l * speed - 0.5 * lk * t, 0.45 + charge * 0.55, move); b.lengkung = lk;
  }

  /** Letak bola t detik lagi kalau tidak disentuh siapa-siapa. */
  nanti(t) { const b = this.ball; let y = b.y + b.vy * t - 0.5 * GRAVITY * t * t; if (y < 0) y = 0; return { x: b.x + b.vx * t, y, z: b.z + b.vz * t }; }
  /** Bola di udara: tinggi disundul sambil loncat, setinggi pinggang divoli. */
  volley(p, aimZ) {
    const b = this.ball; if (b.owner || p.y > 0 || p.stunT > 0 || p.kecohT > 0 || (b.lock === p && b.lockT > 0.12)) return false;
    const T = 0.2, q = this.nanti(T), d = hyp(q.x - p.x, q.z - p.z); if (d > 1.6 || q.y < 0.4 || q.y > 2.4) return false;
    const kepala = q.y > 1.12, f = Math.atan2(FIELD.x * p.dir - p.x, -p.z); this.mulaiAyun(p, T, kepala ? 'sundul' : 'voli', 0.8, f, () => { this.tembak(p, kepala ? 0.55 : 0.92, aimZ, kepala ? 'sundul' : 'voli'); this.emit('volley', { move: kepala ? 'sundul' : 'voli', who: p }); });
    const k = 1; p.vx = (q.x - Math.sin(f) * (kepala ? 0.28 : 0.46) - p.x) / T * k; p.vz = (q.z - Math.cos(f) * (kepala ? 0.28 : 0.46) - p.z) / T * k; const sp = hyp(p.vx, p.vz); if (sp > 8) { p.vx *= 8 / sp; p.vz *= 8 / sp; } if (kepala) { p.vy = clamp((q.y - 1.26) / T + 0.5 * GRAVITY * T, 0, 5.4); p.y = 0.01; }
    return true;
  }
  /** Salto: punggung ke gawang, loncat, badan muter ke belakang, bola disambar di atas kepala. */
  salto(p, aimZ) {
    const b = this.ball; if (b.owner || p.y > 0 || p.stunT > 0 || p.kecohT > 0 || p.slideT > 0) return false;
    const T = SALTO.naik, q = this.nanti(T), d = hyp(q.x - p.x, q.z - p.z); if (d > 1.9 || q.y < 0.75 || q.y > 2.7) return false;
    const f = Math.atan2(-(FIELD.x * p.dir - p.x), p.z), yk = clamp(q.y, 1.95, 2.45), mx = Math.sin(f) * 0.30, mz = Math.cos(f) * 0.30; b.vy = (yk - b.y) / T + 0.5 * GRAVITY * T; this.mulaiAyun(p, T, 'salto', 1, f, () => { this.tembak(p, 0.9, aimZ, 'salto'); this.emit('volley', { move: 'salto', who: p }); });
    p.vx = (q.x + mx - p.x) / T; p.vz = (q.z + mz - p.z) / T; const sp = hyp(p.vx, p.vz); if (sp > 7) { p.vx *= 7 / sp; p.vz *= 7 / sp; } p.vy = 5.7; p.y = 0.01; p.flipT = SALTO.lama; p.stamina = Math.max(0, p.stamina - 0.12); this.emit('salto', { who: p }); return true;
  }

  // ---------- jurus gocek ----------
  jurus(p, dir) {
    const b = this.ball; if (p.jedaSkill > 0 || p.stamina < 0.08 || p.y > 0) return false; const l = hyp(dir.x, dir.z), fx = Math.sin(p.face), fz = Math.cos(p.face), maju = l > 0.3 ? (dir.x * fx + dir.z * fz) / l : 0, foe = this.near(this.foes(p).filter((q) => !q.keeper || hyp(q.x - p.x, q.z - p.z) < 3), p), fd = foe ? hyp(foe.x - p.x, foe.z - p.z) : 9, depan = foe && ((foe.x - p.x) * fx + (foe.z - p.z) * fz) / fd > 0.3;
    const j = l < 0.3 ? 'cungkil' : maju < -0.35 ? 'putar' : maju > 0.8 ? (depan && fd < 2.6 && Math.abs(b.x) < 12.5 ? 'sombrero' : 'gocek') : 'gocek';
    let ax = l > 0.3 ? dir.x / l : fx, az = l > 0.3 ? dir.z / l : fz, sisi = Math.sign(ax * fz - az * fx) || 1; if (j === 'putar') { ax = fx; az = fz; sisi = Math.sign(p.z) || 1; } if (j === 'gocek' && maju > 0.8) { sisi = depan ? -(Math.sign((foe.x - p.x) * fz - (foe.z - p.z) * fx) || 1) : -p.sisi; const a = p.face + sisi * 0.8; ax = Math.sin(a); az = Math.cos(a); }
    p.skill = { j, sisi, ax, az, f0: p.face, sudah: false }; p.skillT = JURUS[j]; p.jedaSkill = JURUS[j] + 0.3; p.stamina = Math.max(0, p.stamina - 0.12); p.charge = -1; this.emit('jurus', { j, who: p });
    if (j !== 'cungkil') for (const q of this.foes(p)) { const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz); if (d > 2.4 || q.stunT > 0 || q.keeper) continue; const kena = q.slideT > 0 ? 1 : ((q.kebal || 0) > 0 ? 0.35 : 1) * (this.human && q === this.me ? 0.35 : { santai: 0.92, biasa: 0.78, jago: 0.6 }[this.human && q.team === 0 ? 'biasa' : this.level]); q.kebal = 1; if (this.rng() < kena) { q.kecohT = 0.62; q.vx = -(az * sisi) * 0 + (q.vx * 0.4 - ax * 1.6); q.vz = q.vz * 0.4 - az * 1.6; this.emit('kecoh', { who: q, oleh: p }); } }
    return true;
  }
  /** Badan dan bola selama jurus. Bola selalu digerakkan oleh sentuhan, bukan ditempel. */
  gerakSkill(p) {
    const k = p.skill, b = this.ball, T = JURUS[k.j], u = 1 - p.skillT / T, a = 1 - Math.exp(-13 * DT), laju = (v, x = k.ax, z = k.az) => { p.vx += (x * v - p.vx) * a; p.vz += (z * v - p.vz) * a; }; if (b.owner !== p && !['sombrero', 'cungkil'].includes(k.j)) { p.skillT = 0; return; }
    if (k.j === 'gocek') { if (u < 0.42) laju(1.8, Math.sin(k.f0), Math.cos(k.f0)); else { laju(8.2); const t = Math.atan2(k.ax, k.az), d = Math.atan2(Math.sin(t - p.face), Math.cos(t - p.face)); p.face += d * 0.28; if (!k.sudah) { k.sudah = true; p.sentuhT = 0.2; this.emit('sentuh', { x: b.x, z: b.z, kuat: 7 }); } } }
    else if (k.j === 'putar') laju(4.4);
    else if (k.j === 'sombrero') { laju(u < 0.4 ? 3 : 7.8); if (!k.sudah && u > 0.38) { k.sudah = true; const t = 0.76; this.kick(p, k.ax * 5.2, 0.5 * GRAVITY * t - b.y / t, k.az * 5.2, 0.3); b.target = p; b.lock = null; p.jenis = 'cungkil'; } }
    else { laju(0.6); if (!k.sudah && u > 0.42) { k.sudah = true; const t = 1.0; this.kick(p, Math.sin(p.face) * 0.60 + p.vx * 0.5, 0.5 * GRAVITY * t, Math.cos(p.face) * 0.60 + p.vz * 0.5, 0.25); b.target = p; b.lockT = 0.3; p.jenis = 'cungkil'; } }
  }

  pass(p, dir, lob) {
    if (p.ayun) return; const b = this.ball, jenis = p.keeper ? 'lempar' : lob ? 'lambung' : 'oper';
    const list = this.mates(p).filter(q => !q.keeper && q.stunT <= 0);
    const ax = dir.x || 0, az = dir.z || 0;
    const to = list.length ? list.reduce((a, c) => {
      const s = q => { const l = hyp(q.x - p.x, q.z - p.z) || 1; return ((q.x - p.x) * ax + (q.z - p.z) * az) / l - l * 0.02; };
      return s(a) >= s(c) ? a : c;
    }) : null;
    if (to && this.human && p.team === 0) this.me = to;
    this.mulaiAyun(p, p.keeper ? 0.3 : lob ? 0.2 : 0.17, jenis, 0.4, to ? Math.atan2(to.x - p.x, to.z - p.z) : p.face, () => this.oper(p, to, lob));
  }
  oper(p, to, lob) {
    const b = this.ball, lead = lob ? 0.7 : 0.4;
    const tx = to ? clamp(to.x + to.vx * lead + (lob ? p.dir : 0), -15, 15) : p.x + p.dir * 7;
    const tz = to ? clamp(to.z + to.vz * lead, -5.3, 5.3) : p.z;
    const dx = tx - b.x, dz = tz - b.z, d = hyp(dx, dz) || 1;
    if (lob) {
      const t = 0.6 + d * 0.045;
      this.kick(p, dx / t, 0.5 * GRAVITY * t - b.y / t, dz / t, 0.45);
    } else {
      const v = Math.min(16, 5 + d * 0.95);
      this.kick(p, dx / d * v, p.keeper ? 1 : 0.4, dz / d * v, 0.3);
    }
    b.target = to;
  }

  // ---------- rebutan ----------
  contest() {
    const b = this.ball, o = b.owner;
    b.lockT -= DT;
    if (o) {
      if (o.keeper) return;
      for (const q of this.foes(o)) {
        q.kebal = Math.max(0, (q.kebal || 0) - DT * 0.4);
        if (q.stunT > 0 || q.kecohT > 0 || q.bangunT > 0 || q.keeper && hyp(q.x - b.x, q.z - b.z) > 0.9) continue;
        const d = hyp(q.x - b.x, q.z - b.z);
        if (q.slideT > 0.25 && d < 0.95 && !(o.skillT > 0.12)) {
          o.stunT = 1.05; o.charge = -1; o.ayun = null; o.skillT = 0; o.vy = 1.7; o.y = 0.01; o.vx = o.vx * 0.75 + q.vx * 0.2; o.vz = o.vz * 0.75 + q.vz * 0.2;
          Object.assign(b, { owner: null, last: q, lock: o, lockT: 0.8, vx: q.vx * 0.55, vz: q.vz * 0.55, vy: 2, target: null });
          return this.emit('tackle', { x: b.x, z: b.z });
        }
        const rate = this.human && q === this.me ? 2.4 : this.skill(q).steal * (q.keeper ? 3 : 1);
        if (d < 0.8 && q.slideT <= 0 && o.skillT <= 0 && !(b.lock === q && b.lockT > 0) && this.rng() < rate * DT) {
          this.take(q);
          b.lock = o; b.lockT = 0.7;
          return this.emit('steal');
        }
      }
      return;
    }
    const speed = hyp(b.vx, b.vz);
    for (const p of this.players) {
      if (p.stunT > 0 || p.slideT > 0.3 || p.flipT > 0 || p.kecohT > 0 || p.ayun || (b.lock === p && b.lockT > 0)) continue;
      const d = hyp(p.x - b.x, p.z - b.z);
      if (p.keeper && (p.lihatT > 0 || p.diveT > 0 || speed > 7)) { if (this.tangkis(p, speed)) return; if (speed > 7 || p.diveT > 0) continue; }
      if (b.y > 1.15 || d > (p.keeper ? 0.95 : b.y > 0.45 ? 0.55 : 0.75)) continue;
      if (speed > 13 && b.target !== p) {
        if (d > 0.5 || p.team === b.last.team) continue;
        b.vx *= -0.3; b.vz = b.vz * 0.3 + (this.rng() - 0.5) * 5; b.vy = 2.5;
        b.last = p; b.asal = null; b.lock = p; b.lockT = 0.25; b.lengkung = 0; this.shot++; p.goyahT = 0.3;
        return this.emit('block', { who: p });
      }
      p.terimaT = .42; p.terimaY = b.y; p.terimaV = speed; if (p.keeper) { p.tangkapT = .55; p.tangkapY = b.y; } this.emit('terima', { who: p, speed, x: b.x, z: b.z }); return this.take(p);
    }
  }

  take(p) {
    const b = this.ball;
    const r = p.keeper ? 0 : 0.22; Object.assign(b, { owner: p, last: p, vx: b.vx * r + p.vx * (1 - r), vy: 0, vz: b.vz * r + p.vz * (1 - r), target: null, via: null, move: '', sentuh: 0, umur: 0, arah: Math.atan2(b.x - p.x, b.z - p.z), lengkung: 0 }); p.ayun = null; p.skillT = 0; p.lihatT = 0;
    p.holdT = 0; p.wait = 0; p.think = 0.25;
    if (this.human && p.team === 0 && !p.keeper) this.me = p;
  }

  /** Kiper membaca bola: hitung kapan dan di mana bola lewat, geser atau terbang ke sana. Mengembalikan arah jalan, atau null kalau tidak ada ancaman. */
  baca(k) {
    const b = this.ball, s = this.skill(k); if (b.owner || b.gone || b.vx * k.dir > -5.5 || this.phase !== 'play') { k.lihatT = 0; k.baca = null; return null; }
    if (k.baca?.shot !== this.shot) { const r = this.rng; k.baca = { shot: this.shot, ez: (r() - 0.5) * 2 * (1.16 - s.keeper) * (b.move ? 1.5 : 1.05), lambat: 0.05 + (1 - s.keeper) * 0.34 + r() * 0.05 + (b.move || b.via ? 0.05 : 0) }; k.lihatT = 0.001; }
    k.lihatT += DT; const garis = k.x + k.dir * 0.28, t = (garis - b.x) / b.vx; if (t < -0.05 || t > 1.6 || k.lihatT < k.baca.lambat) return { x: 0, z: 0 };
    let y = b.y + b.vy * t - 0.5 * GRAVITY * t * t; if (y < 0) { const td = (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * GRAVITY * b.y))) / GRAVITY, vb = Math.max(0, (GRAVITY * td - b.vy) * 0.58), s2 = Math.max(0, t - td); y = Math.max(0, vb * s2 - 0.5 * GRAVITY * s2 * s2); } const z = b.z + b.vz * t + 0.5 * b.lengkung * t * t, dz = z + k.baca.ez * Math.min(1, t * 2.2) - k.z; k.tuju = { y, z, t };
    if (Math.abs(z) > FIELD.goalZ + 0.7 || y > FIELD.goalY + 0.5) return { x: 0, z: clamp(dz, -0.5, 0.5) }; const jauh = Math.abs(dz) - 0.42;
    if (k.diveT <= 0 && k.y <= 0 && k.bangunT <= 0) { if (jauh > 0 && t < jauh / 5.2 + 0.09) { k.diveT = DIVE; k.lateral = Math.sign(dz); k.vz = k.lateral * Math.min(5.8, jauh / Math.max(0.14, t) + 0.25); k.arahZ = k.z + dz - k.lateral * 0.5; k.vx *= 0.3; k.vy = clamp((y - 0.55) / Math.max(0.12, t) + 0.5 * GRAVITY * t, 1.4, 4.4); k.y = 0.01; k.bangunT = DIVE + 0.42; this.emit('terbang', { who: k }); } else if (jauh <= 0 && y > 1.55 && t < 0.24) { k.vy = 4.4; k.y = 0.01; } }
    return { x: 0, z: clamp(dz * 2.6, -0.85, 0.85) };
  }
  /** Bola menyentuh tangan kiper atau tidak: murni dari jangkauan badan waktu itu. Waktu terbang badannya melintang, dari kaki sampai ujung tangan. */
  tangkis(k, speed) {
    const b = this.ball, dx = b.x - k.x, terbang = k.diveT > 0, sisi = terbang ? k.lateral : 0, sb = (b.z - k.z) * sisi, dz = terbang ? (sb < -0.35 || sb > 1.1 ? 9 : (sb > 0.75 ? 1 : -1) * sisi * Math.min(0.5, Math.abs(sb - 0.75) * 0.5)) : b.z - k.z, rz = terbang ? 0.52 : 0.5, atas = terbang ? k.y + 0.95 : 1.62 + k.y; if (dx * k.dir > 0.62 || dx * k.dir < -0.3 || Math.abs(dz) > rz || b.y > atas || (k.bangunT > 0 && !terbang && b.y > 0.55)) return false; if (!terbang && speed > 7 && k.lihatT < (k.baca?.lambat || 0) && Math.abs(dz) > 0.3) return false;
    const s = this.skill(k), pas = 1 - Math.abs(dz) / rz, pegang = clamp(1.5 - speed * 0.062 + pas * 0.35 + (s.keeper - 0.8) - (b.move ? 0.2 : 0) - (terbang ? 0.12 : 0), 0.05, 0.97);
    if (this.rng() < pegang) { k.tangkapT = 0.55; k.tangkapY = b.y; k.diSana = { x: b.x, y: b.y, z: b.z }; this.take(k); this.emit('save', { held: true, team: k.team, keras: speed > 11, who: k }); return true; }
    b.asal = b.last; const ke = Math.sign(dz) || (this.rng() < 0.5 ? -1 : 1); Object.assign(b, { vx: k.dir * speed * (0.12 + this.rng() * 0.22), vz: b.vz * 0.35 + ke * (2.5 + speed * 0.22), vy: Math.abs(b.vy) * 0.3 + 2.2 + this.rng() * 3, last: k, lock: k, lockT: 0.45, via: null, move: '', lengkung: 0 }); k.lihatT = 0; this.shot++; this.emit('save', { held: false, team: k.team, who: k }); return true;
  }

  separate() {
    const ps = this.players;
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i], b = ps[j];
      let dx = b.x - a.x; const dz = b.z - a.z, d = hyp(dx, dz);
      if (d > 0.7 || a.slideT > 0 || b.slideT > 0 || a.y > 0.4 || b.y > 0.4) continue;
      if (a.team !== b.team && !(a.aduT > 0) && !(b.aduT > 0) && hyp(a.vx - b.vx, a.vz - b.vz) > 5.5) { for (const [p, q] of [[a, b], [b, a]]) { p.goyahT = 0.4; p.aduT = 1.6; p.vx = p.vx * 0.55 + q.vx * 0.3; p.vz = p.vz * 0.55 + q.vz * 0.3; } this.emit('adu', { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }); }   // adu badan: dua-duanya goyah
      if (d < 0.01) dx = 0.01;
      const k = (0.7 - d) / 2 / (d || 0.01);
      a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k;
    }
  }

  // ---------- bola ----------
  carry() {
    const b = this.ball, o = b.owner;
    if (!o) return; const fx = Math.sin(o.face), fz = Math.cos(o.face);
    if (o.keeper) { const a = 0.4; b.x += (clamp(o.x + fx * 0.4, -FIELD.x + 0.2, FIELD.x - 0.2) - b.x) * a; b.z += (clamp(o.z + fz * 0.4, -FIELD.z + 0.2, FIELD.z - 0.2) - b.z) * a; b.y += (0.85 + o.y - b.y) * a; b.vx = o.vx; b.vz = o.vz; b.vy = 0; return; }
    if (b.y > 0 || b.vy > 0) { b.vy -= GRAVITY * DT; b.y = Math.max(0, b.y + b.vy * DT); if (b.y === 0) b.vy = 0; }
    const v = hyp(o.vx, o.vz), sk = o.skillT > 0 ? o.skill : null; b.umur = (b.umur || 0) + DT;
    if (sk?.j === 'putar') { const u = 1 - o.skillT / JURUS.putar, th = o.face + sk.sisi * Math.PI * 2 * u, e = 1 - Math.exp(-22 * DT); b.x += (o.x + Math.sin(th) * 0.36 - b.x) * e; b.z += (o.z + Math.cos(th) * 0.36 - b.z) * e; b.vx = o.vx; b.vz = o.vz; b.sentuh = 0; o.sentuhT = 0.1; return; }   // telapak nempel di atas bola, bola ikut muter
    // Bola dan langkah satu irama: disentuh tepat waktu kaki ada di depan, melesat sedikit, lalu terkejar lagi di langkah berikutnya.
    const belok = Math.atan2(Math.sin(o.face - b.arah), Math.cos(o.face - b.arah)); b.arah += belok * (1 - Math.exp(-(sk ? 17 : 11) * DT)); const gx = Math.sin(b.arah), gz = Math.cos(b.arah); let maju = 0.46, samping = -0.10, ikut = 12;
    if (o.ayun) { maju = 0.44; samping = -0.17; ikut = 26; } else if (sk && !sk.sudah) { maju = 0.46; samping = 0; ikut = 26; } else if (v > 0.9) {
      const lama = o.fase || 0; o.fase = lama + v * DT / (o.L || 2.2); const dua = v < 6.3, c = o.fk ?? 0.35, u = o.fase - c - Math.floor(o.fase - c), t = dua ? (u % 0.5) * 2 : u, s = dua && u >= 0.5 ? 1 : -1, w = Math.sin(Math.PI * t ** 0.72); if (t < (o.tt ?? 0)) { o.sentuhT = 0.2; this.emit('sentuh', { x: b.x, z: b.z, kuat: v }); } o.tt = t; o.sisi = s;
      maju = 0.50 + w * (0.08 + v * (dua ? 0.022 : 0.042)); samping = s * 0.07 * (1 - t); ikut = b.umur < 0.3 ? 15 : 34;
    } else o.tt = 1;
    if (b.y > 0.05) { const k = Math.min(1, b.y / 0.5); maju += (0.25 - maju) * k; samping *= 1 - k; }   // bola yang diredam jatuh di sepanjang badan
    const e = 1 - Math.exp(-ikut * DT), nx = b.x + (o.x + gx * maju + gz * samping - b.x) * e, nz = b.z + (o.z + gz * maju - gx * samping - b.z) * e; b.vx = o.vx; b.vz = o.vz; b.x = clamp(nx, -FIELD.x + 0.2, FIELD.x - 0.2); b.z = clamp(nz, -FIELD.z + 0.2, FIELD.z - 0.2);
  }

  moveBall() {
    const b = this.ball;
    if (b.owner) return this.carry();
    b.vy -= GRAVITY * DT; if (b.lengkung) { b.vz += b.lengkung * DT; if (b.y <= 0 && b.vy < 0) b.lengkung *= 0.6; }
    b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
    if (b.y <= 0) {
      b.y = 0;
      if (b.vy < -2) { this.emit('bounce', { power: Math.min(1, -b.vy / 9) }); b.vx += (this.rng() - 0.5) * 0.35; b.vz += (this.rng() - 0.5) * 0.35; b.vx *= 0.94; b.vz *= 0.94; b.vy *= -0.58; } else b.vy = 0;   // tanah kampung tidak rata
      const k = Math.exp(-ROLL * DT); b.vx *= k; b.vz *= k;
    }
    if (b.z < -FIELD.z && b.y > 1.05 && this.phase === 'play') return this.out();
    if (Math.abs(b.z) > FIELD.z) { b.z = Math.sign(b.z) * FIELD.z; b.vz *= -0.65; this.emit('bounce', { power: 0.4 }); }
    if (this.phase === 'goal') {                       // bola nyangkut di jaring
      if (Math.abs(b.x) > FIELD.x + 0.9) { b.x = Math.sign(b.x) * (FIELD.x + 0.9); b.vx *= -0.1; b.vz *= 0.3; }
      if (Math.abs(b.x) > FIELD.x) b.z = clamp(b.z, -FIELD.goalZ + 0.2, FIELD.goalZ - 0.2);
      return;
    }
    if (Math.abs(b.x) < FIELD.x) return;
    const side = Math.sign(b.x), az = Math.abs(b.z);
    if (az < FIELD.goalZ - 0.1 && b.y < FIELD.goalY) return this.goal(side > 0 ? 0 : 1);
    const post = az < FIELD.goalZ + 0.2 && b.y < FIELD.goalY + 0.25;
    b.x = side * FIELD.x; b.vx *= post ? -0.75 : -0.5;
    this.shot++;
    this.emit(post ? 'post' : 'bounce', { power: 0.6 });
  }

  goal(team) {
    const b = this.ball; if (b.last.keeper && b.last.team !== team && b.asal?.team === team) b.last = b.asal;
    this.score[team]++;
    this.conceded = 1 - team;
    this.phase = 'goal'; this.phaseT = 2.6;
    this.emit('goal', { team, own: b.last.team !== team, via: b.via, move: b.move, scorer: b.last });
  }

  // ---------- lalu lintas ----------
  traffic() {
    if (this.warning) {
      if ((this.warning.t -= DT) <= 0) {
        const { kind } = this.warning, r = this.rng, k = VEHICLES[kind], s = r() < 0.5 ? -1 : 1;
        const x = s * (3 + r() * 6.5), z = -3 + r() * 6;
        const path = kind === 'kerbau' ? [[s, -7], [x, 2.5], [-x, 3.5], [-s, -7], [-s, -19]] : k.stop ? [[s * 0.8, -7.7], [x, -7.7], [s * 0.8, -7.7], [s * 0.8, -19]]          // pedagang mangkal di luar garis
          : [[s * 0.8, -7], [x, z], [s * 0.8, -7], [s * 0.8, -19]];
        this.vehicle = { kind, ...k, x: s * 0.8, z: kind === 'kerbau' ? -17 : -12, px: s * 0.8, pz: -12, vx: 0, vz: 1, face: 0, path, wait: 0, hit: new Map(), lured: new Set() };
        this.vehicle.pz = this.vehicle.z;
        this.warning = null;
      }
    } else if (!this.vehicle && this.phase === 'play' && (this.nextTraffic -= DT) <= 0) {
      if (!this.menu.length) this.menu = ['bakso', 'es', 'cilok', 'bebek', 'kerbau'].map(k => [this.rng(), k]).sort((a, b) => a[0] - b[0]).map(k => k[1]);
      const kind = this.menu.pop();
      this.warning = { kind, t: RULES.warn };
      this.nextTraffic = RULES.traffic[0] + this.rng() * (RULES.traffic[1] - RULES.traffic[0]);
      for (const p of this.players) p.careless = this.rng() < 0.2;
      this.emit('warning', { kind });
    }
    const v = this.vehicle;
    if (!v) return;
    v.px = v.x; v.pz = v.z;
    if (v.wait > 0) { v.wait -= DT; v.vx = v.vz = 0; } else {
      const [tx, tz] = v.path[0], dx = tx - v.x, dz = tz - v.z, d = hyp(dx, dz), step = v.speed * DT;
      if (d <= step) {
        v.path.shift();
        if (!v.path.length) { this.vehicle = null; return; }
        if (v.stop && v.path.length === 2) { v.wait = v.stop; this.emit('mangkal', { kind: v.kind }); }
      } else {
        v.vx = dx / d * v.speed; v.vz = dz / d * v.speed; v.x += v.vx * DT; v.z += v.vz * DT;
        const a = Math.atan2(dx, dz) - v.face; v.face += Math.atan2(Math.sin(a), Math.cos(a)) * 0.12;
      }
    }
    const b = this.ball;
    for (const p of this.players) {
      const dx = p.x - v.x, dz = p.z - v.z, d = hyp(dx, dz) || 0.01, min = v.r + 0.28;
      if (v.wait > 0 && d < 4.6 && !p.keeper && !v.lured.has(p) && !(this.human && p === this.me)) {
        v.lured.add(p);
        if (this.rng() < 0.45) { p.lureT = 1.8; this.emit('lure', { who: p }); }
      }
      if (d > min || p.y > v.h) continue;
      if (!v.nyeruduk) { p.x = v.x + dx / d * min; p.z = v.z + dz / d * min; continue; }
      if (v.hit.get(p) > 0) { v.hit.set(p, v.hit.get(p) - DT); continue; }
      v.hit.set(p, 2);
      Object.assign(p, { vx: dx / d * 6 + v.vx * 0.3, vz: dz / d * 6 + v.vz * 0.3, vy: 6.5, y: 0.01, stunT: 1.6, slideT: 0, charge: -1 });
      if (b.owner === p) Object.assign(b, { owner: null, lock: p, lockT: 1, vx: p.vx, vy: 5, vz: p.vz, via: v.kind, target: null });
      this.emit('crash', { kind: v.kind, x: p.x, z: p.z, who: p });
    }
    if (b.owner || b.gone || b.y > v.h || this.phase === 'out') return;
    const dx = b.x - v.x, dz = b.z - v.z, d = hyp(dx, dz) || 0.01, min = v.r + 0.24;
    if (d > min) return;
    const nx = dx / d, nz = dz / d, dot = (b.vx - v.vx) * nx + (b.vz - v.vz) * nz, hard = Math.abs(dot);
    b.x = v.x + nx * min; b.z = v.z + nz * min;
    if (dot < 0) { b.vx -= 1.75 * dot * nx; b.vz -= 1.75 * dot * nz; }
    if (hard < 2) { b.vx += nx * 2; b.vz += nz * 2; }
    if (hard > 9) b.vy += 3;
    b.via = v.kind; b.lockT = 0; this.shot++;
    if (hard > 2) this.emit('ricochet', { kind: v.kind, hard: hard > 9 });
  }

  // ---------- otak bot ----------
  brain(p) {
    const w = p.stunT > 0 || p.slideT > 0 || p.kecohT > 0 ? { x: 0, z: 0 } : p.keeper ? this.keeperBrain(p) : this.fieldBrain(p);
    const v = this.vehicle;
    if (!v || p.keeper) return w;
    const dx = p.x - v.x, dz = p.z - v.z, d = hyp(dx, dz) || 1;
    if (p.lureT > 0) { p.face = Math.atan2(-dx, -dz); return { x: 0, z: 0 }; }     // ngiler, lupa main
    if (v.nyeruduk) {
      if (d < 4.2 && !p.careless && (dx * v.vx + dz * v.vz) > 0) {                 // minggir dari jalur kerbau
        const side = Math.sign(dx * v.vz - dz * v.vx) || 1, l = hyp(v.vx, v.vz) || 1;
        return { x: side * v.vz / l, z: -side * v.vx / l, sprint: true };
      }
    } else if (d < v.r + 1.1 && w.x * dx + w.z * dz < 0) {                         // muter lewat samping gerobak
      const side = Math.sign(w.x * dz - w.z * dx) || 1;
      w.x += side * dz / d * 1.2; w.z -= side * dx / d * 1.2;
    }
    return w;
  }

  toward(p, x, z, sprint = false) {
    const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz);
    if (d < 0.15) return { x: 0, z: 0 };
    const k = Math.min(1, d / 0.7) / d;
    return { x: dx * k, z: dz * k, sprint: sprint && d > 1.5 };
  }

  keeperBrain(p) {
    const b = this.ball;
    if (b.owner === p) {
      p.holdT += DT;
      p.face = p.dir * Math.PI / 2;
      if (this.phase === 'play' && !p.ayun && !(p.bangunT > 0) && p.holdT > (this.human && p.team === 0 ? 1.5 : 1)) this.pass(p, { x: p.dir, z: 0 }, this.rng() < 0.35);
      return { x: 0, z: 0 };
    }
    const mau = this.baca(p); if (mau) { p.face = p.dir * Math.PI / 2; p.kunciMuka = true; return mau; }
    const own = -p.dir * FIELD.x, dist = Math.abs(b.x - own);
    if (!b.owner && dist < 4 && Math.abs(b.z) < 4 && hyp(b.vx, b.vz) < 6 && this.near(this.players, b) === p) return this.toward(p, b.x, b.z, true);
    const out = b.owner && b.owner.team !== p.team && dist < 7 ? 1.5 : 0.7;
    const w = this.toward(p, own + p.dir * out, clamp(b.z * 0.42, -1.35, 1.35));
    if (hyp(w.x, w.z) < 0.15) p.face = p.dir * Math.PI / 2;
    return w;
  }

  fieldBrain(p) {
    const b = this.ball, o = b.owner, s = this.skill(p);
    if (this.phase !== 'play') return { x: 0, z: 0 };
    if (o === p) return this.attack(p, s);
    p.charge = -1; if (!o && !p.ayun && b.last?.team === p.team && Math.abs(FIELD.x * p.dir - p.x) < 9 && b.y > 0.7 && this.rng() < (s.gaya || 0.3) * 5 * DT) { if (this.rng() < 0.4 ? this.salto(p, this.rng() * 2 - 1) : this.volley(p, this.rng() * 2 - 1)) return { x: 0, z: 0 }; }
    if (b.target === p) return this.toward(p, b.x + b.vx * 0.3, b.z + b.vz * 0.3, true);
    const mate = this.mates(p).find(q => !q.keeper);
    if (o && o.team === p.team) {                      // bantu serang: cari ruang kosong
      const ahead = clamp(o.x + p.dir * (o.keeper ? 9 : 4.5), -13, 13);
      const side = o.keeper ? (p.n === 1 ? -3 : 3) : (o.z > 0 ? -3 : 3);
      return this.toward(p, o.keeper && p.n === 2 ? ahead - p.dir * 4 : ahead, side, true);
    }
    const chase = !(o?.keeper) && (mate.stunT > 0 || this.near([p, mate], b) === p);
    if (chase) {
      const d = hyp(b.x - p.x, b.z - p.z);
      if (o && d < 2 && d > 1.1 && this.rng() < s.slide * DT) this.slide(p, { x: b.x - p.x, z: b.z - p.z });
      const t = Math.min(0.6, d / 9);
      return this.toward(p, b.x + b.vx * t - (o ? p.dir * 0.3 : 0), b.z + b.vz * t, d > 2.5);
    }
    const other = this.near(this.foes(p).filter(q => !q.keeper && q !== o), p);  // jaga lawan yang bebas
    return this.toward(p, clamp(other.x - p.dir * 1.8, -13, 13), other.z * 0.75, hyp(other.x - p.x, other.z - p.z) > 4);
  }

  attack(p, s) {
    const gx = FIELD.x * p.dir, d = hyp(gx - p.x, p.z);
    const foe = this.near(this.foes(p).filter(q => q.stunT <= 0).concat(this.foes(p)[0]), p);
    const fd = hyp(foe.x - p.x, foe.z - p.z);
    p.think -= DT; if (p.ayun || p.skillT > 0) return { x: p.dir, z: 0 };
    if (p.charge < 0 && fd < 2.1 && !foe.keeper && (foe.x - p.x) * p.dir > -0.2 && this.rng() < (s.gaya || 0) * DT) { const sd = this.rng() < 0.5 ? -1 : 1; this.jurus(p, this.rng() < 0.3 ? { x: -Math.sin(p.face), z: -Math.cos(p.face) } : { x: Math.sin(p.face) * 0.4 + Math.cos(p.face) * sd, z: Math.cos(p.face) * 0.4 - Math.sin(p.face) * sd }); }
    if (p.charge >= 0) {
      p.charge += DT / 0.75;
      if (p.charge >= p.goal) { this.shoot(p, p.goal, this.rng() * 2 - 1); p.charge = -1; }
      return this.toward(p, gx, 0);
    }
    if (p.think <= 0) {
      p.think = 0.25;
      const mate = this.mates(p).find(q => !q.keeper);
      const open = hyp(...['x', 'z'].map(k => this.near(this.foes(p), mate)[k] - mate[k]));
      if (d < 5 || d < 10 && this.rng() < s.shoot) { p.charge = 0; p.goal = 0.2 + this.rng() * 0.6; }
      else if (mate.stunT <= 0 && open > 2 && this.rng() < (fd < 2 ? 0.4 : 0.05)) {
        this.pass(p, { x: p.dir, z: 0 }, this.rng() < 0.25);
        return { x: p.dir, z: 0 };
      }
    }
    const w = this.toward(p, gx, clamp(p.z * 0.6, -3, 3), fd > 2);
    if (fd < 2.8 && (foe.x - p.x) * p.dir > -0.4) {
      const side = Math.sign(p.z - foe.z) || 1;
      w.z += (Math.abs(p.z) > 4.8 && Math.sign(p.z) === side ? -side : side) * 0.9;
    }
    return w;
  }
}

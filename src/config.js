// Semua angka yang enak diutak-atik ada di sini.
export const FIELD = { x: 16, z: 6, goalZ: 1.8, goalY: 2.1 };
export const RULES = { goals: 5, time: 120, traffic: [4, 8], warn: 1.2, slice: 0.13 };
export const RUN = 5.3, SPRINT = 7.8, GRAVITY = 18, ROLL = 0.9;

// players: kiper dulu, lalu dua pemain lapangan. Bentuknya dibuat di tools/build_kids.py.
export const TEAMS = [
  { name: 'Pisang', players: ['Ucup', 'Asep', 'Eneng'], shirt: 0xffc81e, shorts: 0x2f7d3b, css: '#ffc81e' },
  { name: 'Terong', players: ['Ujang', 'Siti', 'Dede'], shirt: 0x7a3fc0, shorts: 0xf4ecff, css: '#8d50d6' },
];

// speed: kecepatan lari, steal: rebutan per detik, keeper: jago nangkis, shoot: nafsu nembak
export const LEVELS = {
  santai: { speed: 0.84, steal: 0.7, keeper: 0.66, shoot: 0.28, slide: 0.1, gaya: 0.25 },
  biasa: { speed: 0.95, steal: 1.3, keeper: 0.8, shoot: 0.42, slide: 0.3, gaya: 0.8 },
  jago: { speed: 1.04, steal: 2.1, keeper: 0.92, shoot: 0.6, slide: 0.6, gaya: 1.8 },
};

// Yang lewat waktu main: pedagang (punya stop) mangkal di pinggir garis, hewan nyelonong ke lapangan. r: lebar badan, stop: berapa detik mangkal, nyeruduk: bikin pemain terpental.
export const VEHICLES = {
  bakso: { r: 0.95, h: 2, speed: 2.8, stop: 5, name: 'gerobak bakso', cry: 'Baksooo!' },
  es: { r: 0.9, h: 2, speed: 3, stop: 5, name: 'tukang es', cry: 'Es dung-dung!' },
  cilok: { r: 0.8, h: 1.7, speed: 4, stop: 4.5, name: 'tukang cilok', cry: 'Cilok, cilok!' },
  bebek: { r: 1.25, h: 0.7, speed: 3.2, stop: 0, name: 'bebek', cry: 'Wek wek wek' },
  kerbau: { r: 1, h: 1.8, speed: 8.5, stop: 0, nyeruduk: true, name: 'kerbau', cry: 'Moooo!' },
};
// Kaca rumah tetangga yang bisa pecah: [x, y, z, x pintu rumahnya]
export const WINDOWS = [[8.54, 1.75, -11.9, 10.4], [12.26, 1.75, -11.9, 10.4], [20.54, 1.75, -12.5, 22.4], [24.26, 1.75, -12.5, 22.4]];
// Rekaman azan sendiri: taruh file mp3 di folder aset, lalu tulis alamatnya di sini, misalnya 'aset/azan.mp3'.
export const AZAN = '';

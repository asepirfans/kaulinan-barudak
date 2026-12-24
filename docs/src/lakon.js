// Siapa main jadi siapa. Di aturan game, pemain selalu di peran 'asep'; di sini peran itu dipasangkan ke anak pilihan pemain.
import { NAMA } from './orang.js';
const ASLI = { ...NAMA }, CEWEK = new Set(['siti', 'eneng', 'imas', 'euis', 'tini']), ANAK = ['ucup', 'asep', 'eneng', 'ujang', 'siti', 'dede'];
/** Warna baju asli tiap anak: kaos, lis kerah dan lengan, celana, garis celana. */
export const KAIN = { asep: ['#ffc52e', '#1f7a4a', '#1f6b45', '#fff1d2'], ucup: ['#f2622e', '#27457a', '#2f5488', '#ffd24a'], eneng: ['#ffc52e', '#1f7a4a', '#1f6b45', '#fff1d2'], ujang: ['#17a08b', '#ffc52e', '#ead9b4', '#17806f'], siti: ['#7b43c4', '#f3ecf4', '#2f2c5c', '#f3ecf4'], dede: ['#7b43c4', '#ffe9c4', '#f0e2c2', '#7b43c4'],
  jajang: ['#3f86d8', '#ffffff', '#22416f', '#9cc7f5'], aceng: ['#e5484d', '#ffe9c4', '#5b1f22', '#ffb3a8'], engkos: ['#5fae3e', '#fff3d8', '#33571f', '#c9f06a'], kabul: ['#18a0b5', '#ffe066', '#0f5663', '#b8f2f7'], dudung: ['#f08a24', '#3a2412', '#3a2412', '#ffd7a3'], barna: ['#e24f9a', '#ffffff', '#6a1f49', '#ffc4de'], euis: ['#3f86d8', '#ffffff', '#22416f', '#9cc7f5'], tini: ['#f08a24', '#3a2412', '#3a2412', '#ffd7a3'] };
/** Warna kulit asli badan anak kampung lain, supaya bisa diganti. */
export const KULIT = { jajang: '#c68a5e', aceng: '#a9714a', engkos: '#b67d54', kabul: '#8f5a3b', dudung: '#d29a6c', barna: '#c9946a', euis: '#dba67b', tini: '#b8815a' };
export const LAKON = { badan: 'asep', nama: '', kampung: null, game: '' };
const MUSUH = { bola: ['ujang', 'siti', 'dede'], voli: ['ujang', 'siti'], kaleci: ['siti', 'ucup', 'dede'], renang: ['dede', 'siti', 'ujang'], layang: ['ujang', 'dede', 'ucup'], polisi: ['ujang', 'siti', 'dede'], sumput: ['ucup', 'eneng', 'ujang', 'siti', 'dede'] }, REGU = ['bola', 'voli'];
/** Peran di game -> badan yang dipakai. Anak pilihan bertukar tempat dengan Asep. */
const ruas = (peran) => (LAKON.kampung?.regu && LAKON.game ? LAKON.kampung.regu[(MUSUH[LAKON.game] || []).indexOf(peran)] : null);
/** Ciri tambahan pemain lawan: warna kulit, ukuran badan, dan muka. */
export const ciri = (peran) => { const r = ruas(peran); return r ? { kulit: r[1] ? [KULIT[r[0]], r[1]] : null, skala: r[2] || 1, muka: r[3] || null } : null; };
export const regu = (game, k) => (MUSUH[game] || []).map((_, i) => k.regu[i][0]);
export const badan = (peran) => (ruas(peran) ? ruas(peran)[0] : peran === 'asep' ? LAKON.badan : peran === LAKON.badan ? 'asep' : peran);
function lawan(peran) { return !!LAKON.kampung && !!MUSUH[LAKON.game]?.includes(peran); }
/** Baju yang dipakai peran ini, atau null kalau pakai baju sendiri. */
export function seragam(peran) { if (!ANAK.includes(peran)) return null; if (lawan(peran)) return LAKON.kampung.kain; return REGU.includes(LAKON.game) && badan(peran) !== peran ? KAIN[peran] : null; }
/** Tulisan di punggung; null = nama aslinya. */
export const punggung = (peran) => (NAMA[peran] !== ASLI[badan(peran)] ? NAMA[peran] : null);
/** Isi ulang daftar nama sesuai pemain dan kampung lawan. */
export function siapkan(game = '', kampung = null) {
  LAKON.game = game; LAKON.kampung = kampung; for (const p of ANAK) NAMA[p] = ASLI[badan(p)]; if (LAKON.nama) NAMA.asep = LAKON.nama; if (!kampung) return; const l = [...kampung.cowok], w = [...kampung.cewek]; for (const p of MUSUH[game] || []) NAMA[p] = (CEWEK.has(badan(p)) ? w : l).shift() || ASLI_LAIN[badan(p)] || NAMA[p];
}
const ASLI_LAIN = { jajang: 'Jajang', aceng: 'Aceng', engkos: 'Engkos', kabul: 'Kabul', dudung: 'Dudung', barna: 'Barna', euis: 'Euis', tini: 'Tini' };
export const isiNama = (t) => t.replace(/\{(\w+)\}/g, (m, p) => NAMA[p] || m);
export const namaAsli = (n) => ASLI[n];

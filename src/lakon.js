// Siapa main jadi siapa. Di aturan game, pemain selalu di peran 'asep'; di sini peran itu dipasangkan ke anak pilihan pemain.
import { NAMA } from './orang.js';
const ASLI = { ...NAMA }, CEWEK = new Set(['siti', 'eneng', 'imas']), ANAK = ['ucup', 'asep', 'eneng', 'ujang', 'siti', 'dede'];
/** Warna baju asli tiap anak: kaos, lis kerah dan lengan, celana, garis celana. */
export const KAIN = { asep: ['#ffc52e', '#1f7a4a', '#1f6b45', '#fff1d2'], ucup: ['#f2622e', '#27457a', '#2f5488', '#ffd24a'], eneng: ['#ffc52e', '#1f7a4a', '#1f6b45', '#fff1d2'], ujang: ['#17a08b', '#ffc52e', '#ead9b4', '#17806f'], siti: ['#7b43c4', '#f3ecf4', '#2f2c5c', '#f3ecf4'], dede: ['#7b43c4', '#ffe9c4', '#f0e2c2', '#7b43c4'] };
export const LAKON = { badan: 'asep', nama: '', kampung: null, game: '' };
const MUSUH = { bola: ['ujang', 'siti', 'dede'], voli: ['ujang', 'siti'], kaleci: ['siti', 'ucup', 'dede'], renang: ['dede', 'siti', 'ujang'], layang: ['ujang', 'dede', 'ucup'], polisi: ['ujang', 'siti', 'dede'], sumput: ['ucup', 'eneng', 'ujang', 'siti', 'dede'] }, REGU = ['bola', 'voli'];
/** Peran di game -> badan yang dipakai. Anak pilihan bertukar tempat dengan Asep. */
export const badan = (peran) => (peran === 'asep' ? LAKON.badan : peran === LAKON.badan ? 'asep' : peran);
const lawan = (peran) => !!LAKON.kampung && !!MUSUH[LAKON.game]?.includes(peran);
/** Baju yang dipakai peran ini, atau null kalau pakai baju sendiri. */
export function seragam(peran) { if (!ANAK.includes(peran)) return null; if (lawan(peran)) return LAKON.kampung.kain; return REGU.includes(LAKON.game) && badan(peran) !== peran ? KAIN[peran] : null; }
/** Tulisan di punggung; null = nama aslinya. */
export const punggung = (peran) => (NAMA[peran] !== ASLI[badan(peran)] ? NAMA[peran] : null);
/** Isi ulang daftar nama sesuai pemain dan kampung lawan. */
export function siapkan(game = '', kampung = null) {
  LAKON.game = game; LAKON.kampung = kampung; for (const p of ANAK) NAMA[p] = ASLI[badan(p)]; if (LAKON.nama) NAMA.asep = LAKON.nama; if (!kampung) return; const l = [...kampung.cowok], w = [...kampung.cewek]; for (const p of MUSUH[game] || []) NAMA[p] = (CEWEK.has(badan(p)) ? w : l).shift() || NAMA[p];
}
export const isiNama = (t) => t.replace(/\{(\w+)\}/g, (m, p) => NAMA[p] || m);
export const namaAsli = (n) => ASLI[n];

// Album umbul: daftar kartu, cara dapatnya, dan simpanan pemain di HP.
export const KARTU = [
  ['ucup', 'Ucup', 'Topinya nggak pernah lepas, tidur juga dipakai.'], ['asep', 'Asep', 'Plester di pipinya ganti tiap minggu. Ceritanya juga.'], ['eneng', 'Eneng', 'Paling kecil, paling berani ngadu ke emak.'], ['ujang', 'Ujang', 'Pecinya rapi, sendalnya beda sebelah.'], ['siti', 'Siti', 'Diam-diam yang paling jago ngitung skor.'], ['dede', 'Dede', 'Rambutnya bisa nyimpen tiga kaleci.'],
  ['mang', 'Mang Udin', 'Baso uratnya dua, sisanya janji.'], ['imas', 'Bu Imas', 'Kacanya pecah lagi. Sabarnya juga.'], ['kerbau', 'Si Kebo', 'Lepas tiap ada pertandingan.'], ['bebek', 'Rombongan Bebek', 'Nggak pernah nengok kanan kiri.'], ['ayam', 'Ayam Kampung', 'Alarm paling pagi sekampung.'], ['ikan', 'Ikan Balong', 'Suka loncat kalau ada yang ngelamun.'],
  ['plastik', 'Bola Plastik', 'Kena duri dikit, wassalam.'], ['bvoli', 'Bola Voli', 'Hadiah lomba tujuh belasan.'], ['layang', 'Layangan', 'Kertas minyak, bambu, dan doa.'], ['kaleng', 'Kaleng Benang', 'Bekas susu. Isinya gelasan.'], ['gacoan', 'Kaleci Gacoan', 'Nggak pernah dipinjemin.'], ['sendal', 'Sendal Jepit', 'Bisa jadi gawang, bisa jadi senjata emak.'],
  ['warung', 'Warung Bu Imas', 'Boleh ngutang asal nggak pecahin kaca.'], ['balong', 'Balong', 'Kolam renang gratis, bonus ikan.'], ['pos', 'Pos Ronda', 'Rame malam, penjara siang.'], ['pohon', 'Pohon Hong', 'Ditepok tiap sore dari zaman kakek.'], ['musala', 'Musala', 'Begitu azan, semua game bubar.'], ['saung', 'Saung', 'Tempat makan nasi liwet habis nyebur.'],
  ['kaca', 'Kaca Pecah!', 'Semua lari. Yang ketangkep ganti rugi.', 'Pecahin kaca Bu Imas di Bola Sawah'], ['seruduk', 'Kena Seruduk', 'Terbangnya tinggi, malunya lebih tinggi.', 'Tim kamu diseruduk kerbau'], ['salto', 'Gol Salto', 'Sendalnya ikut masuk gawang.', 'Cetak gol salto di Bola Sawah'], ['pesta', 'Pesta Gol', 'Gawangnya sampai minta istirahat.', 'Menang Bola Sawah selisih 3 gol'],
  ['nyungsep', 'Nyungsep!', 'Demi satu bola, satu baju.', 'Nyungsep nyelametin bola di Voli Sawah'], ['geledek', 'Smes Geledek', 'Kedengeran sampai kampung sebelah.', 'Smes dengan waktu yang pas banget'], ['mulus', 'Anak Balong', 'Bambu lewat, bebek lewat, semua lewat.', 'Juara renang tanpa nabrak apa pun'], ['langit', 'Raja Langit', 'Tiga putus, benangnya masih panjang.', 'Menang Langlayangan, sisa benang 50%'],
  ['borong', 'Bandar Kaleci', 'Celananya melorot keberatan.', 'Dapat 10 poin di Ngadu Kaleci'], ['mata', 'Mata Elang', 'Nggak ada semak yang aman.', 'Jadi ucing dan temukan kelimanya'], ['hansip', 'Hansip Cilik', 'Belum lima menit, penjara penuh.', 'Tangkap semua maling, sisa 30 detik'], ['piala', 'Juara Kampung', 'Diarak keliling kampung naik gerobak baso.', 'Juara Piala Antar Kampung'],
].map(([id, nama, isi, syarat], i) => ({ id, nama, isi, syarat, no: i + 1, langka: !!syarat }));
export const BAGIAN = [['Barudak', 0, 6], ['Warga kampung', 6, 12], ['Kaulinan', 12, 18], ['Tempat', 18, 24], ['Kejadian langka', 24, 36]];
const cari = Object.fromEntries(KARTU.map((k) => [k.id, k])), WARNA = ['#d63d22', '#1f7a45', '#1470b8', '#d97a06', '#8a5a00'];
export const warna = (k) => WARNA[k.no <= 6 ? 0 : k.no <= 12 ? 1 : k.no <= 18 ? 2 : k.no <= 24 ? 3 : 4];
export class Simpanan {
  constructor(simpan) { this.s = simpan; let d = {}; try { d = JSON.parse(simpan.get('buku') || '{}') || {}; } catch { /* rusak: mulai baru */ } this.d = { badan: null, nama: '', kartu: {}, piala: { ke: 0, musim: 0, juara: 0 }, bintang: {}, ...d }; for (const k in this.d.kartu) if (!cari[k]) delete this.d.kartu[k]; }
  tulis() { this.s.set('buku', JSON.stringify(this.d)); }
  punya(id) { return this.d.kartu[id] || 0; }
  get jumlah() { return KARTU.filter((k) => this.punya(k.id)).length; }
  get dobel() { return KARTU.reduce((a, k) => a + (k.langka ? 0 : Math.max(0, this.punya(k.id) - 1)), 0); }
  tambah(id) { const baru = !this.punya(id); this.d.kartu[id] = this.punya(id) + 1; return { ...cari[id], baru }; }
  /** Satu kartu biasa; kartu yang belum punya lebih sering keluar. */
  acak(rng = Math.random) { const b = KARTU.filter((k) => !k.langka), n = b.filter((k) => !this.punya(k.id)), l = n.length && rng() < .4 ? n : b; return this.tambah(l[Math.floor(rng() * l.length)].id).id; }
  /** Hadiah habis main: kartu langka dari kejadian, ditambah kartu biasa. */
  hadiah(capai, menang, piala, bonus = 0) { const h = []; for (const id of capai) if (!this.punya(id)) h.push(this.tambah(id)); const n = (piala && menang ? 3 : menang ? 2 : 1) + bonus; for (let i = 0; i < n; i++) { const awal = { ...this.d.kartu }, id = this.acak(); h.push({ ...cari[id], baru: !awal[id] }); } this.tulis(); return h; }
  /** Tiga kartu dobel ditukar satu kartu yang belum punya. */
  tukar() { const n = KARTU.filter((k) => !k.langka && !this.punya(k.id)); if (this.dobel < 3 || !n.length) return null; for (let s = 3; s > 0; s--) { const k = KARTU.filter((q) => !q.langka).sort((a, b) => this.punya(b.id) - this.punya(a.id))[0]; this.d.kartu[k.id]--; } const h = this.tambah(n[Math.floor(Math.random() * n.length)].id); this.tulis(); return h; }
}
/** Kejadian langka yang dihitung waktu permainan selesai. */
export function capaiAkhir(game, a, menang) {
  const s = a.s, l = new Set(a.capai || []); if (game === 'bola' && menang && a.g.score[0] - a.g.score[1] >= 3) l.add('pesta'); if (game === 'renang' && menang && !a.nabrak) l.add('mulus'); if (game === 'layang' && menang && s.aku.benang >= 50) l.add('langit'); if (game === 'kaleci' && s.pemain[0].dapat >= 10) l.add('borong'); if (game === 'sumput' && s.peran === 'ucing' && s.kena.length >= 5) l.add('mata'); if (game === 'polisi' && s.peran === 'polisi' && menang && s.waktu >= 30) l.add('hansip'); return [...l];
}

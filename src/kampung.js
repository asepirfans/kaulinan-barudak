// Piala Antar Kampung: delapan lawan, tiap kampung punya permainan andalan dan jagoannya sendiri.
const K = (id, nama, game, tingkat, kain, cowok, cewek, kata, peran) => ({ id, nama, game, tingkat, kain, cowok, cewek, kata, peran });
export const KAMPUNG = [
  K('cibodas', 'Cibodas', 'kaleci', 0, ['#3f86d8', '#ffffff', '#22416f', '#9cc7f5'], ['Jajang', 'Cecep', 'Oman'], ['Euis', 'Iis'], 'Gacoan aing teu pernah éléh. Kaleci maneh siap-siap pindah saku!'),
  K('leuwi', 'Leuwi Gede', 'bola', 0, ['#e5484d', '#ffe9c4', '#5b1f22', '#ffb3a8'], ['Aceng', 'Dadang', 'Uus'], ['Neneng', 'Wati'], 'Lapang di kampung kami lebih gede. Di sini mah pemanasan.'),
  K('pasir', 'Pasir Kaliki', 'sumput', 0, ['#5fae3e', '#fff3d8', '#33571f', '#c9f06a'], ['Engkos', 'Yayat', 'Encep', 'Tatang'], ['Lilis', 'Cucu'], 'Barudak kami ahli ngumpet. Emaknya aja nyari dari pagi.', 'ucing'),
  K('hilir', 'Muara Hilir', 'renang', 1, ['#18a0b5', '#ffe066', '#0f5663', '#b8f2f7'], ['Kabul', 'Oding', 'Asmin'], ['Yuyun', 'Rukmi'], 'Dari orok kami udah nyemplung di muara. Kamu bisa ngapung?'),
  K('karang', 'Karang Tengah', 'voli', 1, ['#f08a24', '#3a2412', '#3a2412', '#ffd7a3'], ['Dudung', 'Ajat'], ['Tini', 'Enur'], 'Smes kami bikin kerbau minggir. Jaga muka!'),
  K('puncak', 'Puncak Angin', 'layang', 1, ['#e24f9a', '#ffffff', '#6a1f49', '#ffc4de'], ['Barna', 'Iwan', 'Kosim'], ['Nyai', 'Dewi'], 'Gelasan kami ditumbuk pakai beling tujuh rupa. Benangmu cuma benang jait.'),
  K('jembatan', 'Jembatan Dua', 'polisi', 1, ['#4a4f63', '#ffcf2e', '#23263a', '#ffcf2e'], ['Kardun', 'Unang', 'Sardi'], ['Mimin', 'Entin'], 'Hansip aja nyerah ngejar kami. Coba kamu.', 'polisi'),
  K('gunung', 'Gunung Batu', 'bola', 2, ['#2a2230', '#e8b93a', '#e8b93a', '#2a2230'], ['Rahwana', 'Gagak', 'Badra'], ['Srikandi', 'Mayang'], 'Tujuh musim piala nggak pernah pindah dari kampung kami. Hari ini juga nggak.'),
];
export const TINGKAT = ['santai', 'biasa', 'jago'];
/** Musim berikutnya lawannya naik satu tingkat. */
export const tingkatKe = (k, musim) => TINGKAT[Math.min(2, k.tingkat + musim)];

// Kaca pembesar: dua benang bersilang dilihat dari dekat, lengkap dengan luka goresannya dan aba-aba.
import { AWAS, BAHAYA } from './sim-layangan.js';
const S = 280, C = S / 2, R = 122;
export class Lup {
  constructor(el) { this.el = el; this.g = el.getContext('2d'); this.k = 0; this.la = this.lb = this.t = 0; this.api = []; }
  /** s = permainan, atau null kalau tidak ada yang diadu. */
  gambar(dt, s) {
    const kena = s?.sentuh; this.k = s ? Math.max(0, Math.min(1, this.k + dt * (kena ? 7 : -3))) : 0; this.el.hidden = this.k <= .01; if (this.el.hidden) return; const g = this.g, a = s.aku, b = s.lawan; this.t += dt; this.el.style.transform = `scale(${(.6 + this.k * .4).toFixed(3)})`; this.el.style.opacity = this.k;
    const jl = (p) => (p.tarik > .5 ? -95 : 60) * (kena ? 1 : 0); this.la += jl(a) * dt; this.lb += jl(b) * dt; g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(C, C, R, 0, 7); g.fillStyle = '#9fd0ea'; g.fill(); g.clip(); g.fillStyle = '#ffffff66'; g.beginPath(); g.ellipse(80, 205, 80, 26, 0, 0, 7); g.ellipse(210, 90, 70, 20, 0, 0, 7); g.fill();
    const gt = kena ? 1 : 0, y = Math.sin(this.t * 53) * 2.4 * gt; this.tali(b, .62, this.lb, ['#b98af2', '#7a45c4'], -y); this.tali(a, -.62, this.la, ['#ffe066', '#e0960f'], y);
    if (kena) { if (Math.random() < dt * 60) this.api.push({ x: C, y: C, vx: (Math.random() - .5) * 260, vy: -Math.random() * 220, u: 0 }); } this.api = this.api.filter((p) => (p.u += dt) < .4); for (const p of this.api) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; g.fillStyle = p.u < .15 ? '#fffbe0' : '#ff9a2e'; g.beginPath(); g.arc(p.x, p.y, 5 * (1 - p.u / .4) + 1, 0, 7); g.fill(); }
    g.restore(); const saran = a.tegang > BAHAYA - .06 ? ['ULUR!', '#ff4b2b'] : b.tegang > AWAS ? ['TARIK!', '#ffd23e'] : a.tarik > .5 ? ['Gores terus', '#fff3d8'] : ['Tarik!', '#fff3d8']; g.lineWidth = 13; g.strokeStyle = '#2b140b'; g.beginPath(); g.arc(C, C, R, 0, 7); g.stroke(); g.lineWidth = 6; g.strokeStyle = saran[1]; g.beginPath(); g.arc(C, C, R, 0, 7); g.stroke();
    if (kena) { g.font = `900 ${saran[0].length > 7 ? 32 : 44}px Grandstander, "Arial Black", sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#2b140b'; g.strokeText(saran[0], C, S - 22); g.fillStyle = saran[1]; g.fillText(saran[0], C, S - 22); }
  }
  /** Satu benang tebal berpilin; makin tipis benangnya, makin dalam lukanya di tengah. */
  tali(p, sudut, geser, [w1, w2], y) {
    const g = this.g, luka = 1 - Math.max(0, Math.min(1, p.benang / p.penuh)), T = 17, tipis = (x) => T * (1 - luka * .78 * Math.exp(-((x / 26) ** 2))); g.save(); g.translate(C, C + y); g.rotate(sudut); const merah = p.tegang > BAHAYA ? .55 + Math.sin(this.t * 24) * .25 : p.tegang > AWAS ? .3 : 0;
    g.beginPath(); for (let x = -150; x <= 150; x += 6) g.lineTo(x, -tipis(x)); for (let x = 150; x >= -150; x -= 6) g.lineTo(x, tipis(x)); g.closePath(); g.lineWidth = 9; g.strokeStyle = '#2b140b'; g.stroke(); g.fillStyle = w1; g.fill(); g.save(); g.clip(); g.strokeStyle = w2; g.lineWidth = 7; const o = ((geser % 24) + 24) % 24; for (let x = -190 + o; x < 190; x += 24) { g.beginPath(); g.moveTo(x, -T - 4); g.quadraticCurveTo(x + 14, 0, x + 18, T + 4); g.stroke(); } if (merah) { g.fillStyle = `rgba(255,40,10,${merah})`; g.fillRect(-160, -40, 320, 80); } g.restore();
    g.strokeStyle = w1; g.lineWidth = 3.4; g.lineCap = 'round'; const n = Math.floor(luka * 9); for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, x = (i - 4) * 6.5; g.beginPath(); g.moveTo(x, s * tipis(x)); g.quadraticCurveTo(x + s * 5, s * (T + 6), x + (i % 3 - 1) * 13, s * (T + 13 + i % 4 * 3)); g.stroke(); } g.restore();
  }
}

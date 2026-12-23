# Menggambar logo Kaulinan Barudak jadi SVG. Pakai: python3 tools/logo.py <folder font> <keluar.svg>
import sys, math
import numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon, Point, LineString, box, MultiPolygon
from shapely.ops import unary_union
from shapely import transform
from shapely import affinity as af
import uharfbuzz as hb
F, OUT = sys.argv[1], sys.argv[2]
def kontur(gs, nm, n=9):
    p = DecomposingRecordingPen(gs); gs[nm].draw(p); L, c = [], []
    for op, a in p.value:
        if op == 'moveTo': c = [a[0]]
        elif op == 'lineTo':
            q = c[-1]; c += [(q[0]+(a[0][0]-q[0])*i/6, q[1]+(a[0][1]-q[1])*i/6) for i in range(1, 7)]
        elif op == 'qCurveTo':
            P = list(a); q = c[-1]
            if P[-1] is None: P = P[:-1]; P.append(P[0])
            for i in range(len(P)-1):
                k = P[i]; e = P[i+1] if i == len(P)-2 else ((P[i][0]+P[i+1][0])/2, (P[i][1]+P[i+1][1])/2)
                c += [((1-t)**2*q[0]+2*t*(1-t)*k[0]+t*t*e[0], (1-t)**2*q[1]+2*t*(1-t)*k[1]+t*t*e[1]) for t in [j/n for j in range(1, n+1)]]; q = e
        elif op == 'curveTo':
            q = c[-1]; k, m, e = a
            c += [tuple((1-t)**3*q[d]+3*t*(1-t)**2*k[d]+3*t*t*(1-t)*m[d]+t**3*e[d] for d in (0, 1)) for t in [j/n for j in range(1, n+1)]]
        elif op in ('closePath', 'endPath'):
            q, e = c[-1], c[0]; c += [(q[0]+(e[0]-q[0])*i/6, q[1]+(e[1]-q[1])*i/6) for i in range(1, 6)]; L.append(c)
    g = Polygon()
    for c in L: g = g.symmetric_difference(Polygon(c).buffer(0))
    return g
f = TTFont(F + '/SigmarOne.ttf'); gs, cm = f.getGlyphSet(), f.getBestCmap()
def baris(kata, x0, x1, atas, bawah, tuk=34, ubah=None):
    """Huruf ditata rapat, lalu dilengkungkan di antara garis atas dan bawah."""
    G, x = [], 0
    for i, h in enumerate(kata):
        g = kontur(gs, cm[ord(h)]); a = g.bounds; w = a[2]-a[0]
        if ubah and h in ubah: w = ubah[h]; g = box(0, a[1], w, a[3])
        g = af.translate(g, x - g.bounds[0]); G.append(g); x += w + tuk + {'UD': 38, 'LI': 26, 'IN': 30, 'UL': 14, 'DA': -14, 'RU': 10}.get(kata[i:i+2], 0)
    W, H0, H1 = x - tuk, 0, f['OS/2'].sCapHeight or 700; H1 = max(g.bounds[3] for g in G); out = []
    for i, g in enumerate(G):
        r = [-2.6, 2.2, -1.6, 2.4, -1.2, 1.8, -2.4, 2.6][i % 8]
        def w(X, Y):
            u = np.asarray(X)/W*2-1; t = (np.asarray(Y)-H0)/(H1-H0); a, b = atas(u), bawah(u); return x0+(u+1)/2*(x1-x0), b+(a-b)*t
        q = transform(g, w, interleaved=False).buffer(2.4, join_style=1).buffer(-1.4); c = q.centroid; out.append(af.rotate(af.translate(q, 0, [3, -4, 4, -3, 0, 3, -3, 2][i % 8]), r, c))
    return out
at1 = lambda u: 92 - 52*(1-u*u); bw1 = lambda u: 262 - 40*(1-u*u)
at2 = lambda u: 282 - 40*(1-u*u); bw2 = lambda u: 474 + 26*(1-u*u)
isiD = lambda L: [Polygon((g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area)).exterior) if i == 4 else g for i, g in enumerate(L)]
B1 = baris('KAULINAN', 80, 905, at1, bw1, ubah={'I': 250}); B2 = baris('BARUDAK', 70, 880, at2, bw2, 40); B2 = isiD(B2)
def d(g, tol=.35):
    g = g.simplify(tol); P = [g] if g.geom_type == 'Polygon' else [q for q in getattr(g, 'geoms', []) if q.geom_type == 'Polygon' and q.area > 3]; s = ''
    for p in P:
        for r in [p.exterior, *p.interiors]:
            c = list(r.coords)[:-1]; s += 'M' + 'L'.join(f'{x:.1f} {y:.1f}'.replace('.0', '') for x, y in c) + 'Z'
    return s
def tebal(g, dx, dy, n=14): return unary_union([af.translate(g, dx*i/n, dy*i/n) for i in range(n+1)]).buffer(.6).buffer(-.6)
S = []; a = S.append; el = lambda g, w, x='': a(f'<path d="{d(g)}" fill="{w}"{x}/>')
# ---- mega mendung: gumpalan awan, tiap lapis menyusut
el0 = lambda x, y, r, k=1: af.scale(Point(x, y).buffer(r, 24), 1, k)
awan = unary_union([el0(*p) for p in [(120,210,92,.9),(215,120,92,.86),(350,78,96,.8),(500,62,104,.78),(655,76,98,.8),(790,120,92,.86),(892,205,88,.9),(905,330,96,.9),(860,440,88,.8),(735,500,92,.7),(590,520,96,.7),(420,522,98,.7),(265,500,92,.72),(140,440,88,.8),(92,325,92,.9)]] + [box(120,120,890,480)])
def ujung(x, y, s, L, h):   # ekor awan yang runcing mendatar
    t = [i/30 for i in range(31)]; return Polygon([(x+s*L*u, y - h*(1-u)**1.5 + math.sin(u*3.1)*h*.25) for u in t] + [(x+s*L*u, y + h*.55*(1-u)**1.8 + math.sin(u*3.1)*h*.25) for u in reversed(t)]).buffer(1)
awan = unary_union([awan, ujung(60, 392, -1, 104, 58), ujung(940, 262, 1, 104, 54)]).buffer(-7).buffer(7).buffer(5).buffer(-5)
a('<g id="lgAwan">'); el(awan.buffer(9), '#fff3d8')
for i, w in enumerate(['#12305f', '#1c4f93', '#2f78bd', '#5ba4d8', '#9accec', '#d8eef6']): el(awan.buffer(-i*10.5).buffer(-3).buffer(3), w)
a('</g>')
# ---- layangan dan benang
semua = unary_union(B1+B2); I = B1[4]; ix, iy = I.centroid.x, I.bounds[1]
a(f'<g id="lgLayang"><path d="M{ix:.0f} {iy+16:.0f}C{ix+60:.0f} -52 {ix+170:.0f} 46 858 6" fill="none" stroke="#fff3d8" stroke-width="3.4" stroke-linecap="round"/><g transform="translate(874 -8) rotate(-26) scale(1.42)"><path d="M0 34C-16 58 18 70 -4 96S10 126 -8 140" fill="none" stroke="#2b140b" stroke-width="9" stroke-linecap="round"/><path d="M0 34C-16 58 18 70 -4 96S10 126 -8 140" fill="none" stroke="#ff5d3a" stroke-width="4.5" stroke-linecap="round"/><path d="M0 -58L44 -10L0 44L-44 -10Z" fill="#2b140b" stroke="#2b140b" stroke-width="13" stroke-linejoin="round"/><path d="M0 -58L44 -10L0 -10Z" fill="#ffd23e"/><path d="M0 -58L-44 -10L0 -10Z" fill="#e8452e"/><path d="M0 44L44 -10L0 -10Z" fill="#e8452e"/><path d="M0 44L-44 -10L0 -10Z" fill="#fff3d8"/><path d="M0 -58V44M-44 -10Q0 -30 44 -10" fill="none" stroke="#2b140b" stroke-width="3"/></g></g>')
# ---- badan logo
def huruf(L, warna, idb, ganti={}):
    dasar = unary_union(L); garis = dasar.buffer(9, join_style=1); a(f'<g id="{idb}">'); el(tebal(garis, 0, 24).buffer(4), '#2b140b'); el(tebal(garis, 0, 20).buffer(-3), '#8f2f12'); el(tebal(garis, 0, 9).buffer(-3), '#c8481d'); el(garis, '#2b140b')
    for i, g in enumerate(L):
        if i in ganti: ganti[i](g); continue
        el(g, f'url(#{warna})'); el(g.difference(af.translate(g, -3.5, -8)).buffer(-.6), '#d9630f', ' opacity=".55"'); m = g.buffer(-7); el(m.difference(af.translate(m, 3.5, 7.5)).buffer(-1).buffer(1), '#fffbe6', ' opacity=".95"')
    a('</g>')
def bambu(g):
    x0, y0, x1, y1 = g.bounds; c, w, h = (x0+x1)/2, (x1-x0), y1-y0; el(g, 'url(#lgBambu)'); 
    for t in (.3, .66): y = y0+h*t; a(f'<path d="M{x0-3:.1f} {y-5:.1f}Q{c:.1f} {y+3:.1f} {x1+3:.1f} {y-5:.1f}L{x1+3:.1f} {y+5:.1f}Q{c:.1f} {y+13:.1f} {x0-3:.1f} {y+5:.1f}Z" fill="#cfe58a" stroke="#2b140b" stroke-width="4" stroke-linejoin="round"/>')
    for t0, t1 in ((.06, .24), (.4, .6), (.77, .92)): a(f'<path d="M{x0+9:.1f} {y0+h*t0:.1f}V{y0+h*t1:.1f}" stroke="#e6f7a8" stroke-width="6" stroke-linecap="round"/>')
huruf(B2, 'lgOranye', 'lgBawah'); huruf(B1, 'lgKuning', 'lgAtas', {4: bambu})
x0, y0, x1, y1 = I.bounds
daun = lambda x, y, r, k=1: a(f'<path transform="translate({x:.0f} {y:.0f}) rotate({r}) scale({k})" d="M0 0Q18 -20 56 -6Q26 14 0 0Z" fill="#58a83a" stroke="#2b140b" stroke-width="5" stroke-linejoin="round"/>')
daun(x1-3, y0+26, -38, .85); daun(x0+3, y0+40, 205, .72)
# ---- kelereng di lubang D
D = B2[4]; cx, cy = D.centroid.x + 1, D.centroid.y + 2; R = 33
a(f'<g transform="translate({cx:.0f} {cy:.0f})"><circle r="{R}" fill="url(#lgKaca)" stroke="#2b140b" stroke-width="6"/><path d="M-20 10C-10 -20 4 18 21 -8C14 14 -4 26 -20 10Z" fill="#ff5d3a"/><path d="M-16 -4C-4 -22 6 4 18 -14C12 4 0 8 -16 -4Z" fill="#ffd23e"/><ellipse cx="-10" cy="-15" rx="8" ry="5" transform="rotate(-35 -10 -15)" fill="#fff"/></g>')
# ---- sandal jepit di kaki K terakhir, lagi nendang bola
K = B2[6]; kx, ky = K.bounds[2]-34, K.bounds[3]
a(f'<g transform="translate({kx:.0f} {ky-10:.0f}) rotate(-7) scale(1.32 1.6)"><path d="M-44 6Q-46 24 -24 25L44 24Q62 23 58 10Q50 1 28 4L-24 1Q-42 -2 -44 6Z" fill="#2f7de0" stroke="#2b140b" stroke-width="7" stroke-linejoin="round"/><path d="M-40 9Q0 15 55 10" fill="none" stroke="#fff3d8" stroke-width="5"/><path d="M-18 4Q4 -26 38 5" fill="none" stroke="#2b140b" stroke-width="17" stroke-linecap="round"/><path d="M-18 4Q4 -26 38 5" fill="none" stroke="#ff5d3a" stroke-width="8.5" stroke-linecap="round"/></g>')
bx, by = kx+128, ky-62
a(f'<g id="lgBola"><path d="M{bx-62} {by+38}q14 -4 22 -14M{bx-54} {by+56}q22 -2 34 -14" fill="none" stroke="#fff3d8" stroke-width="7" stroke-linecap="round"/><g transform="translate({bx:.0f} {by:.0f}) rotate(-18)"><circle r="40" fill="#fff6e2"/><path d="M-40 0A40 40 0 0 1 0 -40Q-14 0 0 40A40 40 0 0 1 -40 0Z" fill="#e8452e"/><path d="M0 -40Q30 0 0 40Q-14 0 0 -40Z" fill="#fff6e2"/><path d="M0 -40A40 40 0 0 1 0 40Q30 0 0 -40Z" fill="#2f7de0"/><path d="M0 -40Q-14 0 0 40M0 -40Q30 0 0 40" fill="none" stroke="#2b140b" stroke-width="3"/><circle r="40" fill="none" stroke="#2b140b" stroke-width="7"/><ellipse cx="-17" cy="-20" rx="10" ry="6" transform="rotate(-40 -17 -20)" fill="#fff" opacity=".9"/></g></g>')
# ---- papan kayu berisi aksara Sunda
font = hb.Font(hb.Face(hb.Blob.from_file_path(F + '/NotoSansSundanese.ttf'))); buf = hb.Buffer(); buf.add_str('ᮊᮅᮜᮤᮔᮔ᮪ ᮘᮛᮥᮓᮊ᮪'); buf.guess_segment_properties(); hb.shape(font, buf)
sf = TTFont(F + '/NotoSansSundanese.ttf'); sg, od = sf.getGlyphSet(), sf.getGlyphOrder(); x, G = 0, []
for i, p in zip(buf.glyph_infos, buf.glyph_positions):
    assert i.codepoint; g = kontur(sg, od[i.codepoint], 6)
    if not g.is_empty: G.append(af.translate(g, x+p.x_offset, p.y_offset))
    x += p.x_advance
g = unary_union(G); k = 42/1000; g = af.scale(g, k, -k, origin=(0, 0)); g0 = g.bounds; g = af.translate(g, 470-(g0[0]+g0[2])/2, 564-(g0[1]+g0[3])/2).buffer(.7); w = (g0[2]-g0[0])/2+34
a(f'<g id="lgPapan"><path d="M{470-w:.0f} 530Q470 520 {470+w:.0f} 530L{470+w+12:.0f} 562L{470+w:.0f} 590Q470 598 {470-w:.0f} 590L{470-w-12:.0f} 562Z" fill="#1f6b3f" stroke="#2b140b" stroke-width="8" stroke-linejoin="round"/><path d="M{470-w+6:.0f} 537Q470 527 {470+w-6:.0f} 537" stroke="#6fbf62" stroke-width="4" fill="none" stroke-linecap="round"/>'); el(g, '#fff3d8'); a('</g>')
grad = lambda i, y0, y1, st: f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{y0}" y2="{y1}">' + ''.join(f'<stop offset="{o}" stop-color="{c}"/>' for o, c in st) + '</linearGradient>'
defs = grad('lgKuning', 40, 262, [(0, '#fff06a'), (.5, '#ffd021'), (1, '#ff9d14')]) + grad('lgOranye', 245, 500, [(0, '#fff9e6'), (.45, '#fff0c4'), (1, '#ffc65a')]) + f'<linearGradient id="lgBambu"><stop offset="0" stop-color="#5a9a2e"/><stop offset=".35" stop-color="#a4d14e"/><stop offset="1" stop-color="#4a8426"/></linearGradient><radialGradient id="lgKaca" cx=".35" cy=".3"><stop offset="0" stop-color="#e2fbff"/><stop offset=".6" stop-color="#6fd0e6"/><stop offset="1" stop-color="#1f7fae"/></radialGradient>'
open(OUT, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-62 -92 1124 704" role="img" aria-label="Kaulinan Barudak"><defs>{defs}</defs>{"".join(S)}</svg>')

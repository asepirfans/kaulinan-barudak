# Karakter versi realistis: tubuh lama + rambut, alis, bulu mata, dan baju asli dari paket MakeHuman CC0 (ara3d-data).
# MH=... ARA=.../assets OUT=... python realis.py [nama ...]      (tekstur: python realis.py tekstur)
import os, sys, gzip, struct
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kid; from kid import *
ARA = os.environ['ARA']; asli = kid.target; TIPE = {'Uint32Array': 'u4', 'Float32Array': 'f4', 'Uint8Array': 'u1', 'Uint16Array': 'u2', 'Int16Array': 'i2'}
def pak(f):
    u = gzip.decompress(open(f, 'rb').read()); n = struct.unpack('<I', u[4:8])[0]; h = json.loads(u[8:8 + n]); o = 8 + n; o += -o % 4
    return h['meta'], {a['name']: np.frombuffer(u, TIPE[a['type']], a['length'], o + a['offset']) for a in h['arrays']}
def target(name):                                       # target yang tidak ada di folder lama diambil dari paket
    if os.path.exists(T + name + '.target'): return asli(name)
    m, a = pak(f'{ARA}/web/targets/{name.replace("/", "_")}.pack'); s, n, k = m['targets'][name]; d = np.zeros_like(BASE); idx = a['idx'][s:s + n].astype(int); idx = np.cumsum(idx) if len(set(idx.tolist())) < n or (np.diff(idx) < 0).any() else idx
    q = np.stack([(a[c + 'lo'][s:s + n].astype(np.uint16) | a[c + 'hi'][s:s + n].astype(np.uint16) << 8).astype(np.int16) for c in 'xyz'], 1); d[idx] = q * k; return d
kid.target = target
import build_kids as bk; from build_kids import *

lr = lambda n, k: {f'{n.split("/")[0]}/{s}-{n.split("/")[1]}': k for s in 'lr'}
RUPA = {
    'ucup': dict(young=.12, skin='sawo', shirt='#c2572c', shorts='#3b4048', hair='short02', face={'head/head-round': .5, 'head/head-fat-incr': .45, 'nose/nose-scale-horiz-incr': .35, 'nose/nose-volume-incr': .3, 'mouth/mouth-scale-horiz-decr': .2, **lr('cheek/cheek-volume-incr', .5)}),
    'asep': dict(young=.06, skin='gelap', shirt='#d2a21c', shorts='#2f5a3e', hair='short01', face={'head/head-oval': .6, 'nose/nose-scale-horiz-incr': .3, 'nose/nose-flaring-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .3, 'chin/chin-prominent-incr': .25, **lr('eyes/eye-scale-incr', .15)}),
    'eneng': dict(young=.15, skin='langsat', shirt='#d2a21c', shorts='#2f5a3e', hair='toigo_blunt_bob_with_bangs', face={'head/head-round': .4, 'nose/nose-scale-vert-decr': .3, 'mouth/mouth-upperlip-volume-incr': .25, **lr('eyes/eye-scale-incr', .35), **lr('cheek/cheek-volume-incr', .3)}),
    'ujang': dict(young=.02, skin='gelap', shirt='#24685e', shorts='#5a5648', hair='short02', face={'head/head-rectangular': .45, 'nose/nose-scale-vert-incr': .25, 'nose/nose-scale-horiz-incr': .2, 'chin/chin-height-incr': .3, 'mouth/mouth-scale-horiz-incr': .2, **lr('ears/ear-wing-incr', .5), **lr('cheek/cheek-bones-incr', .4)}),
    'siti': dict(young=.08, skin='langsat', shirt='#6f5f93', shorts='#2c2a3a', scarf='#d9d2dc', hair='hijab', face={'head/head-oval': .7, 'nose/nose-point-up': .2, 'mouth/mouth-lowerlip-volume-incr': .35, 'mouth/mouth-upperlip-volume-incr': .25, **lr('eyes/eye-scale-incr', .25)}),
    'dede': dict(young=.08, skin='sawo', shirt='#6f5f93', shorts='#8b8474', hair='afro01', face={'head/head-triangular': .4, 'nose/nose-scale-horiz-incr': .5, 'nose/nose-flaring-incr': .4, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .4, 'chin/chin-width-decr': .2}),
    'mang': dict(skin='gelap', shirt='#5d7488', shorts='#4a453c', hair='short02', face={'head/head-square': .4, 'head/head-age-incr': .7, 'nose/nose-scale-horiz-incr': .4, 'nose/nose-hump-incr': .3, **lr('cheek/cheek-bones-incr', .6)}),
    'imas': dict(skin='sawo', shirt='#7a4f38', shorts='#37303a', scarf='#9c4a63', hair='hijab', face={'head/head-round': .5, 'head/head-age-incr': .5, 'nose/nose-scale-horiz-incr': .3, **lr('cheek/cheek-volume-incr', .4)}),
}
def proksi(jenis, id, P, W, extra=None):
    """Pasang proxy MakeHuman ke tubuh P (sumbu Blender, meter). Hasil per sudut (titik, uv) yang unik."""
    m, a = pak(f'{ARA}/proxies/{jenis}_{id}.pack'); MHP = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1) * 10; s = np.array([abs(MHP[i][k] - MHP[j][k]) / d for k, (i, j, d) in enumerate(m['scale'])]); r = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3)
    v = (MHP[r] * w[..., None]).sum(1) + a['offsets'].reshape(-1, 3) * s; v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) * .1; wt = (W[r] * w[..., None]).sum(1).clip(0); wt /= wt.sum(1, keepdims=True); uv = a['uvs'].reshape(-1, 2).copy(); uv[:, 1] = 1 - uv[:, 1]
    fs, fv, fu = a['faceSizes'], a['faceVerts'], a['faceUVs']; n4 = len(fv) // len(fs); fv, fu = fv.reshape(-1, n4), fu.reshape(-1, n4); F, U = [], []
    for k, q, u in zip(fs, fv, fu):
        for i in range(1, k - 1): F.append([q[0], q[i], q[i + 1]]); U.append([u[0], u[i], u[i + 1]])
    F, U = np.array(F, int), np.array(U, int); n = vnorm(v, F); pas, inv = np.unique(np.stack([F.ravel(), U.ravel()], 1), axis=0, return_inverse=True); i = pas[:, 0]
    o = dict(v=v[i], n=n[i], f=inv.reshape(-1, 3), uv=uv[pas[:, 1]], w=wt[i]); 
    if extra: o['morph'] = {k: (x[r] * w[..., None]).sum(1)[i] for k, x in extra.items()}
    return o, a['deleteVerts']
def saring(p, ok):
    """Sisakan segitiga terpilih dan rapatkan titiknya."""
    f = p['f'][ok]; u, inv = np.unique(f, return_inverse=True); q = {k: (x[u] if isinstance(x, np.ndarray) and k != 'f' else x) for k, x in p.items()}; q['f'] = inv.reshape(-1, 3)
    if 'morph' in p: q['morph'] = {k: x[u] for k, x in p['morph'].items()}
    return q
def potong(p, co, no):
    """Potong rapi dengan bidang; sisi yang searah `no` dibuang."""
    d = (p['v'] - co) @ np.array(no); keys = [k for k in ('v', 'n', 'uv', 'w', 'col') if k in p]; X = {k: list(p[k]) for k in keys}; F, tepi = [], {}
    def mid(i, j):
        k = (min(i, j), max(i, j))
        if k not in tepi: t = d[i] / (d[i] - d[j]); tepi[k] = len(X['v']); [X[q].append(X[q][i] * (1 - t) + X[q][j] * t) for q in keys]
        return tepi[k]
    for f in p['f']:
        o = [i for i in range(3) if d[f[i]] <= 0]
        if len(o) == 3: F.append(f)
        elif len(o) == 1: a, b, c = f[o[0]], f[(o[0] + 1) % 3], f[(o[0] + 2) % 3]; F.append([a, mid(a, b), mid(a, c)])
        elif len(o) == 2: x = ({0, 1, 2} - set(o)).pop(); c, a, b = f[x], f[(x + 1) % 3], f[(x + 2) % 3]; m1, m2 = mid(b, c), mid(a, c); F += [[a, b, m1], [a, m1, m2]]
    return saring({**p, **{k: np.array(x) for k, x in X.items()}, 'f': np.array(F)}, slice(None))
def pulau(p):
    """Nomor komponen terhubung per segitiga (sudut kembar disatukan lewat posisi)."""
    _, id = np.unique(np.round(p['v'], 6), axis=0, return_inverse=True); id = id.ravel(); ak = np.arange(id.max() + 1)
    def r(x):
        while ak[x] != x: ak[x] = ak[ak[x]]; x = ak[x]
        return x
    for t in id[p['f']]: a, b, c = map(r, t); ak[b] = a; ak[r(c)] = a
    return np.array([r(id[t[0]]) for t in p['f']])

DS = [.80, .64, .53]; DASAR = np.array([((x + .055) / 1.055) ** 2.4 for x in DS]); bk.DASAR = DASAR
def pudar(h, k=.24):                                    # warna kain yang sudah sering dicuci
    q = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; l = .3 * q[0] + .59 * q[1] + .11 * q[2]; return '#' + ''.join('%02x' % int(min(255, (x + (l - x) * k) * .94 + 16)) for x in q)
SEN = {}                                                 # segitiga kulit yang pernah kelihatan, untuk membatasi tekstur badan
def rupa(name):
    c = {**CAST[name], **RUPA[name]}; c['face'] = {**c['face'], 'mouth/mouth-angles-up': .45}; c['shirt'], c['shorts'] = pudar(c['shirt']), pudar(c['shorts'])
    if c.get('age') == 'young': c['young'] = 0
    P0 = to_blender(body_shape(c)); P0[:, 2] -= P0[FACES['joint-ground'][0]].mean(0)[2]; P = P0
    parts, H, J = build(name, {**c, 'hair': 'hijab' if c['hair'] == 'hijab' else 'cepak', 'garis': .014}); naik = np.array([0, 0, .0135]); b = BONES.index; dom = W.argmax(1); e = J['l-eye']; L = c.get('long')
    keep = [p for p in parts if p['mat'] not in ('baju', 'celana', 'rambut', 'bulu', 'kulit')]; lin = lambda h: np.array(srgb(h))
    BUKA = {k: sum(w for n, w in l if n == 'mouth-open') for k, l in kid.RESEP.items()}; mlt = []; gb = sorted({i for q in FACES['helper-lower-teeth'] for i in q}); buka = to_blender(target('expression/units/asian/mouth-open'))[gb].mean(0) * [0, 1, .92]
    for p in keep:
        if p['mat'] == 'mulut':                          # gigi dan lidah benda keras: ikut rahang saja, tidak ikut tarikan bibir
            m0 = p['v'].mean(0); gigi = p['col'].mean() > .3; mlt.append(p); atas = gigi and len([q for q in mlt if q['col'].mean() > .3]) == 1; p['v'] = m0 + (p['v'] - m0) * ([.5, .8, .9] if atas else [.6, .8, .9]) + ([0, .0095, -.0042] if atas else [0, .0095, -.0052])
            p['morph'] = {k: np.zeros_like(p['v']) if atas else np.repeat([buka * w * (1 if gigi else .8)], len(p['v']), 0) for k, w in BUKA.items()}
        if p['mat'] == 'aksesori' and c.get('hat') == 'peci' and p['v'][:, 2].min() > e[2]: p['n'] = np.where(p['v'][:, 2:] > p['v'][:, 2].max() - .013, [0, 0, 1.], p['n'])
    q0 = mlt[0]; a = np.linspace(0, 2 * np.pi, 13)[:-1]; m0 = q0['v'].mean(0); vv = np.array([m0 + [0, .022, -.012]] + [m0 + [.024 * np.cos(x), .020, -.012 + .026 * np.sin(x)] for x in a]); keep.append(dict(mat='mulut', v=vv, n=np.repeat([[0, -1., 0]], 13, 0), f=np.array([[0, 1 + k, 1 + (k + 1) % 12] for k in range(12)]), col=np.repeat([[.10, .018, .016]], 13, 0), w=one(13, ('head', 1)), morph={k: np.zeros((13, 3)) for k in EXPR}))   # rongga mulut gelap
    for j, p in enumerate(keep):                        # lapisan dalam mulut dibuang: waktu mangap ia nembus pipi. Dalam = ketutup muka kalau dilihat dari depan
        if p['mat'] != 'muka': continue
        V, F = p['v'], p['f']; T = V[F]; mm = mlt[0]['v'].mean(0); dekat = np.where((np.abs(V[:, 0]) < .06) & (np.abs(V[:, 2] - mm[2]) < .075) & (V[:, 1] < mm[1] + .06))[0]; dlm = np.zeros(len(V), bool); a0, b0, c0 = T[:, 0], T[:, 1], T[:, 2]
        def tutup(o, ax, s, m):                         # sinar dari titik o ke arah sumbu ax kena muka?
            p1, p2 = [k for k in range(3) if k != ax]; d = (b0[:, p1] - a0[:, p1]) * (c0[:, p2] - a0[:, p2]) - (c0[:, p1] - a0[:, p1]) * (b0[:, p2] - a0[:, p2]); d = np.where(np.abs(d) < 1e-12, 1e-12, d)
            u = ((o[p1] - a0[:, p1]) * (c0[:, p2] - a0[:, p2]) - (c0[:, p1] - a0[:, p1]) * (o[p2] - a0[:, p2])) / d; v = ((b0[:, p1] - a0[:, p1]) * (o[p2] - a0[:, p2]) - (o[p1] - a0[:, p1]) * (b0[:, p2] - a0[:, p2])) / d
            return ((u >= 0) & (v >= 0) & (u + v <= 1) & (s * (a0[:, ax] + u * (b0[:, ax] - a0[:, ax]) + v * (c0[:, ax] - a0[:, ax]) - o[ax]) > m)).any()
        for i in dekat: o = V[i]; dlm[i] = tutup(o, 1, -1, .0035) and tutup(o, 0, 1 if o[0] >= 0 else -1, .003) and tutup(o, 2, -1, .003) and tutup(o, 2, 1, .003)
        keep[j] = saring(p, ~(dlm[F].sum(1) > 1)); print('dalam mulut', int((dlm[F].sum(1) > 1).sum()))
    # ---- kaos dan celana
    S = ('outfit', 'male_casualsuit04'); o, hapus = proksi(*S, P, W); kp = pulau(o); z = o['v'][:, 2]; pin = J['l-upper-leg'][2]; atas = np.zeros(len(o['f']), bool)
    for k in np.unique(kp): q = kp == k; atas[q] = z[o['f'][q]].max() > J['l-shoulder'][2] - .06
    kaos, cel = saring(o, atas), saring(o, ~atas); lutut = J['l-knee'][2]
    if not L: cel = potong(cel, [0, 0, lutut + .058], (0, 0, -1))
    kaos['v'] = kaos['v'] + kaos['n'] * (.0045 + .010 * smooth(J['l-shoulder'][2] - .10, pin + .02, kaos['v'][:, 2]))[:, None]; cel['v'] = cel['v'] + cel['n'] * (.004 + (0 if L else .016) * smooth(pin + .02, lutut, cel['v'][:, 2]))[:, None]
    if L and name == 'siti':                            # kain di bawah kerudung dibuang supaya tidak nembus
        ce = kaos['v'][kaos['f']]; kaos = saring(kaos, ~((ce[..., 2] > e[2] - .185) & (np.abs(ce[..., 0]) < J['l-shoulder'][0] + .055)).all(1))
    for q, h in ((kaos, c['shirt']), (cel, c['shorts'])): q['n'] = halus(q); q['col'] = np.repeat([lin(h) / .62], len(q['v']), 0); q['mat'] = 'kaos'; keep.append({**q, 'v': q['v'] + naik})
    # ---- nomor dan nama: salinan tipis kain di dada dan punggung
    if c['no']:
        for sisi in ((-1, 1) if c['hair'] != 'hijab' else (1,)):
            nz = kaos['n'][kaos['f']].mean(1)[:, 1] * sisi; ce = kaos['v'][kaos['f']].mean(1); q = saring(kaos, (nz > .25) & (np.abs(ce[:, 0]) < .125) & (ce[:, 2] > pin + .03) & (ce[:, 2] < J['l-shoulder'][2] + .03)); v = q['v'] + q['n'] * .0016; z0, z1 = pin + .03, J['l-shoulder'][2] + .02; u = v[:, 0] / .26 * (1 if sisi < 0 else -1) + .5
            keep.append(dict(mat='nomor', v=v + naik, n=q['n'], f=q['f'], w=q['w'], col=np.ones((len(v), 3)), uv=np.stack([u * .5 + (0 if sisi < 0 else .5), 1 - (v[:, 2] - z0) / (z1 - z0)], 1)))
    # ---- kulit lengan, tangan, kaki dengan tekstur asli
    ft = np.array([t for f in FACES['body'] for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])[:len(f) - 2]]); ut = np.array([t for f in FUV['body'] for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])[:len(f) - 2]])
    au = np.linalg.norm(P - np.where(P[:, :1] > 0, 1, -1) * np.array([J['l-shoulder'][0], 0, 0]) - np.array([0, J['l-shoulder'][1], J['l-shoulder'][2]]), axis=1); ual = np.linalg.norm(J['l-elbow'] - J['l-shoulder']); arm = np.isin(dom, [b('upperarm.L'), b('upperarm.R')]); fore = np.isin(dom, [b('forearm.L'), b('forearm.R')]); paha = np.isin(dom, [b('thigh.L'), b('thigh.R')])
    hid = np.isin(dom, [b('hips'), b('spine'), b('clavicle.L'), b('clavicle.R'), b('head'), b('jaw')]) | (arm & (au < ual * .34)) | (np.isin(dom, [b('chest'), b('neck')]) & (P[:, 2] < J['neck'][2] - .05)) | (paha & (P[:, 2] > lutut + .135))
    if L: hid |= np.isin(dom, [b('shin.L'), b('shin.R')]) & (P[:, 2] > J['l-ankle'][2] + .09) | paha
    ok = ~hid[ft].all(1) & ~np.isin(dom, [b('head'), b('jaw')])[ft].any(1); nb = vnorm(P, ft); base = lin(SKIN[c['skin']])
    if L:                                               # manset lengan panjang mengikuti lengan
        la = (arm | fore)[ft].all(1) & (np.abs(P[ft].mean(1)[:, 0]) < J['l-hand'][0] + .02); la &= ~((name == 'siti') & (P[ft][..., 2] > e[2] - .185) & (np.abs(P[ft][..., 0]) < J['l-shoulder'][0] + .055)).all(1); li, inv = np.unique(ft[la], return_inverse=True); keep.append(dict(mat='kain', v=P[li] + nb[li] * .006 + naik, n=nb[li], f=inv.reshape(-1, 3), w=W[li], col=np.repeat([lin(c['shirt']) * .9], len(li), 0), uv=np.zeros((len(li), 2))))
        for s in (1, -1): keep[-1] = potong(keep[-1], [s * (J['l-hand'][0] - .028), 0, 0], (s, 0, 0))
        ok &= ~((arm | fore)[ft].all(1) & (np.abs(P[ft].mean(1)[:, 0]) < J['l-hand'][0] - .05))
    SEN[name] = ut[ok]; pas, inv = np.unique(np.stack([ft[ok].ravel(), ut[ok].ravel()], 1), axis=0, return_inverse=True); i, t2 = pas[:, 0], VT[pas[:, 1]]; uv = np.stack([t2[:, 0], 1 - t2[:, 1]], 1); tx = badan(c['sex']); smp = tx[np.clip((uv[:, 1] * 64).astype(int), 0, 63), np.clip((uv[:, 0] * 64).astype(int), 0, 63)]; rata = smp.mean(0); k = np.repeat((base / DASAR)[None], len(i), 0)
    kl = dict(mat='kulit', v=P[i] + naik, n=nb[i], f=inv.reshape(-1, 3), w=W[i], col=k / 2.2, uv=uv, morph={q: x[i] for q, x in EXPR.items()}); ge = (np.max([np.abs(x).max(1) for x in kl['morph'].values()], 0) > 1e-5)[kl['f']].any(1)
    keep.append({**saring(kl, ge), 'mat': 'leher'}); kl = saring(kl, ~ge); del kl['morph']; keep.append(kl)
    # ---- alis dan bulu mata (satu atlas: kiri atas cowok, kanan atas cewek, bawah bulu mata)
    cw = c['sex'] == 'female'; al, _ = proksi('eyebrows', 'eyebrow005' if cw else 'eyebrow004', P, W, EXPR); al['uv'] = al['uv'] * .5 + [.5 if cw else 0, 0]; bl, _ = proksi('eyelashes', 'eyelashes02' if cw else 'eyelashes01', P, W, EXPR); bl['uv'] = bl['uv'] * .5 + [.5 if cw else 0, .5]
    xx = np.abs(al['v'][:, 0]); t = 1 - (xx - xx.min()) / np.ptp(xx); al['v'][:, 2] += .0068 * t - .0018; al['morph'] = {k: x.copy() for k, x in al['morph'].items()}; al['morph']['ngotot'][:, 2] -= .0062 * t; al['morph']['kaget'][:, 2] += .003 * t; al['morph']['alis'][:, 2] += .002 * t   # pangkal alis diangkat: ramah, tidak galak
    for q in (al, bl): keep.append({**q, 'mat': 'bulu', 'v': q['v'] + naik + (0 if q is bl else 1) * np.array([0, -.0019, 0]), 'w': one(len(q['v']), ('head', 1)), 'col': np.ones((len(q['v']), 3)) * (.5 if q is bl else .75)})
    # ---- rambut
    if c['hair'] != 'hijab':
        r, _ = proksi('hair', c['hair'], P, W); hc = np.array([0, e[1] + .088, e[2]]); r['w'] = one(len(r['v']), ('head', 1)); r['col'] = np.ones((len(r['v']), 3)); hat = c.get('hat')
        if hat: batas = {'peci': .062, 'topi': .05, 'caping': .07}[hat]; ce = r['v'][r['f']].mean(1); r = saring(r, (ce[:, 2] < e[2] + batas) & ~((hat == 'topi') & (ce[:, 1] < hc[1] - .035) & (ce[:, 2] > e[2] + .022))); lb = r['v'][:, 2] > e[2] + batas - .022; r['v'][lb] = hc + (r['v'][lb] - hc) * [.925, .925, 1]
        keep.append({**r, 'mat': 'rambut', 'v': r['v'] + naik})
        # kulit kepala di bawah rambut gelap supaya sela-sela rambut tidak botak
    for p in keep:
        if 'uv' not in p and any(q['mat'] == p['mat'] and 'uv' in q for q in keep): p['uv'] = np.zeros((len(p['v']), 2))
        if p['mat'] == 'sandal': p['mat'] = 'aksesori'
    return keep, H
def ratakan(im, mk=None, kuat=.78, s=60):               # samakan rona besar ke warna dasar, detail pori dan lekuk tetap
    from PIL import ImageFilter; a = np.asarray(im.convert('RGB'), float) / 255; m = np.ones(a.shape[:2]) if mk is None else np.asarray(mk, float) / 255; bl = lambda x: np.asarray(Image.fromarray((x * 255).clip(0, 255).astype('u1')).resize((256, 256), Image.BOX).filter(ImageFilter.GaussianBlur(s / 4)).resize(im.size, Image.BICUBIC), float) / 255
    bm = np.maximum(bl(m), .02)[..., None]; lo = np.stack([bl(a[..., k] * m) for k in range(3)], 2) / bm; o = a * (np.array(DS) / np.maximum(lo, .05)) ** kuat; o = np.where(m[..., None] > .5, o, np.array(DS)); return Image.fromarray((o * 255).clip(0, 255).astype('u1'))
def halus(q):                                           # normal disatukan di jahitan UV
    _, id = np.unique(np.round(q['v'], 5), axis=0, return_inverse=True); id = id.ravel(); n = vnorm(q['v'], q['f']); s = np.zeros((id.max() + 1, 3)); np.add.at(s, id, n); s = s[id]; return s / np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-9)
def badan(sex):
    im = Image.open(f'{ARA}/textures/skin_young_asian_{"male" if sex == "male" else "female"}.jpg').convert('RGB'); a = np.asarray(im.resize((64, 64), Image.BOX), float) / 255; return np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92)
def tekstur_semua(ut):
    from PIL import ImageDraw, ImageFilter; D = 'aset/tekstur/'; A = ARA + '/textures/'
    for sex, o, nm in (('male', 'badan_l', [n for n in RUPA if CAST[n]['sex'] == 'male']), ('female', 'badan_p', [n for n in RUPA if CAST[n]['sex'] != 'male'])):
        im = Image.open(f'{A}skin_young_asian_{sex}.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS); mk = Image.new('L', (1024, 1024)); d = ImageDraw.Draw(mk)
        for n in nm:
            for t in ut[n]: d.polygon([(VT[i][0] * 1024, (1 - VT[i][1]) * 1024) for i in t], fill=255)
        mk = mk.filter(ImageFilter.MaxFilter(9)); ratakan(im.filter(ImageFilter.UnsharpMask(2, 60, 2)), mk, .82, 36).save(D + o + '.jpg', quality=86); q = 'kulit_' + o[-1]; ratakan(Image.open(f"{os.environ['MUKA']}/{q}.jpg"), None, .72, 90).save(D + q + '.jpg', quality=88)
    for id, o in (('male_casualsuit04', 'kaos_l'),):
        im = Image.open(f'{A}outfit_{id}_dye.jpg').convert('L'); w = im.width; a = np.asarray(im).astype(float).copy()
        # logo bawaan ditutup kain polos bertekstur halus
        rng = np.random.default_rng(3); cx, cy, rr = [q * w for q in ((.564, .17, .085) if id[0] == 'm' else (.782, .19, .10))]; yy, xx = np.mgrid[0:w, 0:w]; d = np.hypot(xx - cx, yy - cy) / rr; cincin = (d > 1.02) & (d < 1.15); rata = np.median(a[cincin]); ns = np.asarray(Image.fromarray((rng.random((w // 2, w // 2)) * 255).astype('u1')).resize((w, w), Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)), float); m = 1 - smooth(.94, 1.06, d); a = a * (1 - m) + (rata + (ns - ns.mean()) * .12) * m
        Image.fromarray(a.clip(0, 255).astype('u1')).resize((1024, 1024), Image.LANCZOS).save(D + o + '.jpg', quality=84); Image.open(f'{A}outfit_{id}_normal.jpg').convert('RGB').resize((1024, 1024), Image.LANCZOS).save(D + o + '_n.jpg', quality=84)
    for id in ('short01', 'short02', 'afro01', 'toigo_blunt_bob_with_bangs'):
        im = Image.open(f'{A}hair_{id}.png').convert('RGBA'); g = np.asarray(im).astype(float); l = g[..., :3].mean(2); m = g[..., 3] > 128; l = l / max(l[m].mean(), 1) * 62; l = l.clip(0, 105); c = np.stack([l * 1.0, l * .86, l * .78, g[..., 3]], 2).clip(0, 255).astype('u1'); s = 1024 if id != 'afro01' else 512; Image.fromarray(c, 'RGBA').resize((s, s), Image.LANCZOS).save(D + 'rambut_' + id + '.webp', quality=82, alpha_quality=90)
    at = Image.new('RGBA', (1024, 1024))
    for f, x, y in (('eyebrows_eyebrow004', 0, 0), ('eyebrows_eyebrow005', 512, 0), ('eyelashes_eyelashes01', 0, 512), ('eyelashes_eyelashes02', 512, 512)): at.paste(Image.open(f'{A}{f}.png').convert('RGBA').resize((512, 512), Image.LANCZOS), (x, y))
    at.save(D + 'bulu.webp', quality=85, alpha_quality=92)
if __name__ == '__main__':
    import pickle
    if sys.argv[1] == 'tekstur': tekstur_semua({n: pickle.load(open(f'{OUT}/{n}.uv', 'rb')) for n in RUPA})
    else:
        for n in sys.argv[1:]: parts, H = rupa(n); export(n, parts, H); pickle.dump(SEN[n], open(f'{OUT}/{n}.uv', 'wb')); print(n, sum(len(p['f']) for p in parts), 'segitiga')

import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kid import *

SKIN = {'sawo': '#ab8060', 'gelap': '#946b4d', 'langsat': '#cba183'}
from kulit import KOTAK
from PIL import Image
def tekstur(sex):
    im = Image.open(f'aset/tekstur/kulit_{"l" if sex == "male" else "p"}.jpg').convert('RGB'); a = np.asarray(im.resize((im.width // 16, im.height // 16), Image.BOX), float) / 255; return np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92)
CAST = {
    'ucup': dict(sex='male', weight='max', height=-.1, skin='sawo', hair='cepak', hat='topi', shirt='#e8632a', shorts='#2b3a4a', no='1', face={'head/head-round': .8, 'head/head-fat-incr': .5}),
    'asep': dict(sex='male', weight='average', skin='gelap', hair='jabrik', shirt='#f2b90f', shorts='#1f5f38', no='10', face={'head/head-oval': .5}),
    'eneng': dict(sex='female', weight='average', height=-.15, skin='langsat', hair='kuncir', shirt='#f2b90f', shorts='#1f5f38', no='7', face={'head/head-round': .6}),
    'ujang': dict(sex='male', weight='min', height=.25, skin='gelap', hair='cepak', hat='peci', shirt='#1d8f7e', shorts='#e9e4da', no='1', face={'head/head-rectangular': .4}),
    'siti': dict(sex='female', weight='average', skin='langsat', hair='hijab', scarf='#efe6f2', shirt='#6a35a8', shorts='#2b2340', long=True, no='9', face={'head/head-oval': .6}),
    'dede': dict(sex='male', weight='average', height=-.05, skin='sawo', hair='kribo', shirt='#6a35a8', shorts='#e9e4da', no='11', face={'head/head-triangular': .4}),
    'mang': dict(sex='male', age='young', young=0, weight='average', height=-.35, skin='gelap', hair='cepak', hat='caping', shirt='#5b7fa6', shorts='#4a4036', no='', face={'head/head-square': .3, 'head/head-age-incr': .7}),
    'imas': dict(sex='female', age='young', young=0, weight='max', height=-.3, skin='sawo', hair='hijab', scarf='#c2557a', shirt='#8a5a3c', shorts='#3a2c3a', long=True, no='', face={'head/head-round': .5, 'head/head-age-incr': .6}),
}
def build(name, c):
    random.seed(name); np.random.seed(sum(map(ord, name)))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    P = to_blender(body_shape(c)); P[:, 2] -= P[FACES['joint-ground'][0]].mean(0)[2]; J = joints(P)
    H = P[[i for f in FACES['body'] for i in f]]; top = H[:, 2].max()
    print(name, 'tinggi', round(top, 3), {k: J[k].round(3).tolist() for k in ('head', 'neck', 'l-shoulder', 'l-elbow', 'l-hand', 'l-upper-leg', 'l-knee', 'l-ankle', 'pelvis', 'l-eye', 'mouth')})
    body, bid = take(P, FACES['body'], 'body')
    col = body; col.modifiers.new('tabrak', 'COLLISION'); col.collision.thickness_outer = .003; col.collision.thickness_inner = .02
    dom = W.argmax(1)
    sh, el, wr, hip, knee, ank = (Vector(J['l-' + k]) for k in ('shoulder', 'elbow', 'hand', 'upper-leg', 'knee', 'ankle'))
    # ---- kaos
    shirt, _ = take(P, FACES['helper-tights'], 'shirt'); hem = hip.z + .03; hem_to = hip.z - .05
    cut(shirt, (0, 0, hem), (0, 0, -1), BONES)
    cut(shirt, (0, 0, J['neck'][2] + .012), Vector((0, -.45, 1)), ['neck', 'head', 'chest', 'clavicle.L', 'clavicle.R'])
    for s in (1, -1):
        a, b, w = (Vector((v.x * s, v.y, v.z)) for v in (sh, el, wr)); S = '.L' if s > 0 else '.R'
        if c.get('long'): cut(shirt, b.lerp(w, .93), (w - b).normalized(), ['forearm' + S, 'hand' + S, 'fingers' + S, 'thumb' + S, 'fingertips' + S])
        else: cut(shirt, a.lerp(b, .68), (b - a).normalized(), ['upperarm' + S, 'forearm' + S, 'hand' + S, 'fingers' + S, 'thumb' + S, 'fingertips' + S])
    tube(shirt, J, hem, hem_to)
    # ---- celana
    shorts, _ = take(P, FACES['helper-tights'], 'shorts'); waist = hip.z + .075
    cut(shorts, (0, 0, waist), (0, 0, 1), BONES)
    cut(shorts, hip.lerp(knee, .84) if not c.get('long') else knee.lerp(ank, .86), (0, 0, -1), BONES)
    legs = lambda v: .012 + .022 * max(0, min(1, (hip.z - v.co.z) / .15))
    drape(shorts, col, 26, legs, 1, pin=lambda p: 1 if p.z > waist - .02 else 0, stiff=8)
    island(shorts); shorts.modifiers.new('tabrak', 'COLLISION'); shorts.collision.thickness_outer = .006; shorts.collision.thickness_inner = .02
    island(shirt)
    drape(shirt, col, 34, lambda v: .003 + .010 * max(0, min(1, (J['neck'][2] - .01 - v.co.z) / .05)) + .024 * max(0, min(1, (J['neck'][2] - .12 - v.co.z) / .2)) * (1 if abs(v.co.x) < sh.x * 1.05 else .55), 1, pin=lambda p: 1 if p.z > J['neck'][2] - .028 and abs(p.x) < .058 else 0, stiff=4)
    return finish(name, c, P, J, body, bid, shirt, shorts, dom, top)

def tube(o, J, hem, to):
    m = o.data; ax = J['l-shoulder'][0]; cy = J['pelvis'][1]; Z0 = J['l-shoulder'][2] - .09
    v = coords(o); body = (np.abs(v[:, 0]) < ax * 1.12) & (v[:, 2] < Z0 + .02); q = v[body]; ang = np.arctan2(q[:, 1] - cy, q[:, 0]); rad = np.hypot(q[:, 0], q[:, 1] - cy); new = rad.copy()
    for i in range(len(q)):                            # jari-jari terjauh di sekitar arah dan tinggi yang sama
        da = np.abs((ang - ang[i] + math.pi) % (2 * math.pi) - math.pi); near = (da < .55) & (np.abs(q[:, 2] - q[i, 2]) < .03); new[i] = np.max(rad[near] * np.cos(da[near]))
    k = smooth(Z0 + .02, Z0 - .05, q[:, 2]) if False else 1 - smooth(Z0 - .05, Z0 + .02, q[:, 2]); s = 1 + (new / np.maximum(rad, 1e-4) - 1) * k
    v[np.where(body)[0], 0] = q[:, 0] * s; v[np.where(body)[0], 1] = cy + (q[:, 1] - cy) * s; m.vertices.foreach_set('co', v.ravel()); m.update()
    bm = bmesh.new(); bm.from_mesh(m); e = [x for x in bm.edges if x.is_boundary and all(abs(p.co.z - hem) < .004 for p in x.verts)]
    for i in range(4):
        g = bmesh.ops.extrude_edge_only(bm, edges=e)['geom']; e = [x for x in g if isinstance(x, bmesh.types.BMEdge)]
        for p in {p for x in e for p in x.verts}: p.co.z = hem + (to - hem) * (i + 1) / 4
    bm.to_mesh(m); bm.free()

def island(o):                                         # buang serpihan, simpan potongan kain terbesar
    bm = bmesh.new(); bm.from_mesh(o.data); left = set(bm.verts); best = []
    while left:
        st = [left.pop()]; comp = [st[0]]
        while st:
            for e in st.pop().link_edges:
                for v in e.verts:
                    if v in left: left.remove(v); st.append(v); comp.append(v)
        if len(comp) > len(best): best = comp
    keep = set(best); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context='VERTS'); bm.to_mesh(o.data); bm.free()

def cards(paths, nrm, width, uv=True):
    """Pita rambut: paths (n, k, 3), nrm (n, k, 3) arah luar; ujungnya meruncing."""
    n, k, _ = paths.shape; tan = np.gradient(paths, axis=1); side = np.cross(tan, nrm); side /= np.linalg.norm(side, axis=2, keepdims=True) + 1e-9
    w = np.asarray(width).reshape(-1, 1, 1) * (1 - np.linspace(0, 1, k) ** 2.2 * .92).reshape(1, -1, 1) * .5
    v = np.stack([paths - side * w, paths + side * w], 2).reshape(-1, 3); N = np.repeat(nrm, 2, axis=1).reshape(-1, 3)
    f = [[a, a + 1, a + 3, a + 2] for i in range(n) for a in range(i * k * 2, i * k * 2 + (k - 1) * 2, 2)]
    return v, N, f, np.repeat(np.tile(np.linspace(0, 1, k), n), 2)

def scalp_mask(p, J, top):
    e = J['l-eye']; ear = e[2] - .004; f = (e[1] + .03 - p[:, 1]) / .05          # f>0: makin ke depan
    line = np.interp(p[:, 1] - e[1], [-.03, .02, .045, .075, .10, .16], [e[2] + .062, e[2] + .056, e[2] + .036, e[2] + .012, e[2] - .02, e[2] - .034])
    return smooth(-.004, .005, p[:, 2] - line)

def hair_for(c, J, top, bvh, head, rng):
    st = c['hair']; tri = head[0]; P = head[1]; a, b, d = P[tri[:, 0]], P[tri[:, 1]], P[tri[:, 2]]; cen = (a + b + d) / 3; m = np.maximum.reduce([scalp_mask(x, J, top) for x in (a, b, d, cen)]) > .02
    area = np.linalg.norm(np.cross(b - a, d - a), axis=1) * m; n = {'cepak': 2300, 'jabrik': 1700, 'kribo': 2100, 'kuncir': 1300}[st]
    k = rng.choice(len(area), n * 4, p=area / area.sum()); u, v = rng.random((2, n * 4, 1)); q = u + v > 1; u, v = np.where(q, 1 - u, u), np.where(q, 1 - v, v)
    ok = np.where(scalp_mask(a[k] + (b - a)[k] * u + (d - a)[k] * v, J, top) > rng.uniform(.25, .75, n * 4))[0][:n]; k, u, v = k[ok], u[ok], v[ok]; n = len(ok)   # garis rambut mengikuti kulit kepala, bukan tepi segitiga
    root = a[k] + (b - a)[k] * u + (d - a)[k] * v; N = np.cross(b - a, d - a)[k]; N /= np.linalg.norm(N, axis=1, keepdims=True)
    C = np.array([0, J['l-eye'][1] + .085, J['l-eye'][2] + .02]); O = root - C; O /= np.linalg.norm(O, axis=1, keepdims=True); N = O * .6 + N * .4
    crown = np.array([0, C[1] + .045, top]); jit = lambda s: rng.normal(0, s, (n, 3)); t = np.linspace(0, 1, 4).reshape(1, -1, 1); paths, norms, wid = [], [], []
    hug = lambda q, off: np.array([(lambda r: np.array(r[0]) + (np.array(x) - C) / np.linalg.norm(np.array(x) - C) * o)(bvh.find_nearest(Vector(x))) for x, o in zip(q.reshape(-1, 3), np.broadcast_to(off, q.shape[:2]).ravel())]).reshape(q.shape)
    if st in ('cepak', 'jabrik'):
        flow = root - crown; flow -= (flow * N).sum(1, keepdims=True) * N; flow /= np.linalg.norm(flow, axis=1, keepdims=True) + 1e-6
        up = np.clip((root[:, 2:] - (J['l-eye'][2] + .035)) / .05, 0, 1)
        if st == 'cepak': L = .016 + .014 * up + rng.random((n, 1)) * .006; D = flow + N * (.35 + .25 * up) + jit(.13)
        else: L = .017 + .020 * up ** 1.2 + rng.random((n, 1)) * .010; D = flow * (1 - .3 * up) + N * (.4 + .3 * up) + np.array([[.25, -.45, .1]]) * up + jit(.2)
        D /= np.linalg.norm(D, axis=1, keepdims=True); p = root[:, None] + D[:, None] * L[:, None] * t + (np.array([[0, 0, -1.]]) * L * .22)[:, None] * t ** 2
        paths.append(p); norms.append(np.repeat(N[:, None], 4, 1)); wid.append(rng.uniform(.0035, .0075, n))
    elif st == 'kribo':
        L = .022 + .03 * np.clip((root[:, 2:] - J['l-eye'][2]) / .07, 0, 1) + rng.random((n, 1)) * .008; t = np.linspace(0, 1, 7).reshape(1, -1, 1); ph = rng.random((n, 1, 1)) * 6.28
        s1 = np.cross(N, [0, .3, 1]); s1 /= np.linalg.norm(s1, axis=1, keepdims=True); s2 = np.cross(N, s1); r = .0065 * np.minimum(1, t * 3)
        paths.append(root[:, None] + N[:, None] * L[:, None] * t + s1[:, None] * np.cos(ph + t * 9) * r + s2[:, None] * np.sin(ph + t * 9) * r); norms.append(np.repeat(N[:, None], 7, 1)); wid.append(rng.uniform(.004, .007, n))
    else:                                              # kuncir dua + poni
        e = J['l-eye']; sx = np.where(root[:, :1] >= 0, 1, -1); tie = np.concatenate([sx * .066, np.full((n, 1), e[1] + .105), np.full((n, 1), e[2] + .02)], 1); t = np.linspace(0, 1, 7).reshape(1, -1, 1)
        p = root[:, None] * (1 - t) + tie[:, None] * t; p = hug(p, (.003 + .007 * np.sin(np.clip(t[..., 0], 0, 1) * 2.6) + rng.random((n, 1)) * .004)); p[:, -1] = tie + jit(.004)
        paths.append(p); norms.append((lambda o: o / np.linalg.norm(o, axis=2, keepdims=True))(p - C)); wid.append(rng.uniform(.006, .011, n))
        for s in (-1, 1):                             # ekor kuncir
            m2 = 260; T0 = np.array([s * .070, e[1] + .108, e[2] + .018]); a0 = rng.random((m2, 1)) * 6.28; r0 = np.sqrt(rng.random((m2, 1))); L = .13 + rng.random((m2, 1)) * .035
            off = np.concatenate([np.cos(a0), np.sin(a0)], 1); tt = np.linspace(0, 1, 7).reshape(1, -1, 1); bulge = (.007 + .021 * np.sin(np.clip(tt * 1.25 + .1, 0, 1) * 2.7)) * r0[:, None]
            cent = T0 + np.concatenate([np.repeat(s * .035 * np.sin(tt * 1.7), m2, 0), np.repeat(.012 * tt, m2, 0), -L[:, None] * tt ** 1.25 + .012 * np.sin(tt * 3)], 2); q = cent + np.concatenate([off[:, None, :1] * bulge, off[:, None, 1:] * bulge, np.zeros((m2, 7, 1))], 2)
            paths.append(q); norms.append(np.repeat(np.concatenate([off, np.full((m2, 1), .25)], 1)[:, None], 7, 1)); wid.append(rng.uniform(.005, .009, m2))
        m3 = 330; x = rng.uniform(-.062, .062, m3); r = np.stack([x, np.full(m3, e[1] - .01) + np.abs(x) * .5, np.full(m3, e[2] + .068) + rng.normal(0, .006, m3)], 1); tt = np.linspace(0, 1, 5).reshape(1, -1, 1)
        q = r[:, None] + np.concatenate([x.reshape(-1, 1, 1) * .22 * tt, np.repeat(-.02 * np.sin(tt * 2), m3, 0), -(.045 + rng.random((m3, 1, 1)) * .012) * tt], 2); q = hug(q, .0045 + rng.random((m3, 1)) * .003); paths.append(q); norms.append((q - C) / np.linalg.norm(q - C, axis=2, keepdims=True)); wid.append(rng.uniform(.004, .008, m3))
    V, NN, F, TT, off = [], [], [], [], 0
    for p, nn, w in zip(paths, norms, wid):
        v, nv, f, tv = cards(p, nn, w); V.append(v); NN.append(nv); F += [[i + off for i in q] for q in f]; TT.append(tv); off += len(v)
    return np.concatenate(V), np.concatenate(NN), F, np.concatenate(TT)

def dump(o):                                           # mesh Blender -> array siap ekspor
    me = o.data; me.calc_loop_triangles(); return coords(o), np.array([t.vertices[:] for t in me.loop_triangles])
def vweights(o):
    w = np.zeros((len(o.data.vertices), len(BONES)))
    for v in o.data.vertices:
        for g in v.groups:
            if g.group < len(BONES): w[v.index, g.group] = g.weight
    return w / np.maximum(w.sum(1, keepdims=True), 1e-6)
def one(n, *bs):
    w = np.zeros((n, len(BONES)))
    for b, k in bs: w[:, BONES.index(b)] = k
    return w
def vnorm(v, f):
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, f[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def tri(F): return np.array([[f[0], f[i], f[i + 1]] for f in F for i in range(1, len(f) - 1)])
def prim(shape):                                       # bentuk dasar bmesh -> array
    bm = bmesh.new(); shape(bm); bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.index_update(); v = np.array([x.co[:] for x in bm.verts]); f = np.array([[x.index for x in y.verts] for y in bm.faces]); bm.free(); return v, f

def finish(name, c, P, J, body, bid, shirt, shorts, dom, top):
    rng = np.random.default_rng(sum(map(ord, name))); parts = []; e = J['l-eye']; bid = np.array(bid)
    # ---- kulit: hanya bagian yang tidak tertutup baju yang disimpan
    B = P[bid]; ftri = np.array([t for f in FACES['body'] for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])[:len(f) - 2]]); utri = np.array([t for f in FUV['body'] for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])[:len(f) - 2]])
    bvh_body = BVHTree.FromPolygons([Vector(x) for x in P], [tuple(t) for t in ftri])
    b = lambda n: BONES.index(n); d = dom; arm = np.isin(d, [b('upperarm.L'), b('upperarm.R')])
    sleeve = np.linalg.norm(P - np.array([1, 0, 0]) * 0 - np.where(P[:, :1] > 0, 1, -1) * np.array([J['l-shoulder'][0], 0, 0]) - np.array([0, J['l-shoulder'][1], J['l-shoulder'][2]]), axis=1); ual = np.linalg.norm(J['l-elbow'] - J['l-shoulder'])
    hid = np.isin(d, [b('hips'), b('spine'), b('clavicle.L'), b('clavicle.R')]) | (arm & (sleeve < ual * .5)) | (np.isin(d, [b('chest'), b('neck')]) & (P[:, 2] < J['neck'][2] - .035)) | (np.isin(d, [b('thigh.L'), b('thigh.R')]) & (P[:, 2] > J['l-knee'][2] + .075))
    if c.get('long'): hid |= arm | np.isin(d, [b('forearm.L'), b('forearm.R')]) & (np.abs(P[:, 0]) < J['l-hand'][0] - .035) | np.isin(d, [b('thigh.L'), b('thigh.R')]) | np.isin(d, [b('shin.L'), b('shin.R')]) & (P[:, 2] > J['l-ankle'][2] + .075)
    tampak = ~hid[ftri].all(1); ft = ftri[tampak]; ut = utri[tampak]; ids = np.unique(ft); at = np.full(len(P), -1); at[ids] = range(len(ids)); f = at[ft]; v = P[ids]; n = vnorm(P, ftri)[ids]
    base = np.array(srgb(SKIN[c['skin']])); col = np.repeat(base[None], len(v), 0); red = np.array([1.12, .72, .66])
    def tintc(m, k): nonlocal col; col = col * (1 - m[:, None]) + col * np.array(k) * m[:, None]
    mouth = P[ids][np.argmin(np.abs(v[:, 0]) * 3 + np.abs(v[:, 2] - J['mouth'][2]) * 3 + (v[:, 1] - v[:, 1].min()))]
    for s in (-1, 1):
        tintc(gauss(v, (s * .036, e[1] + .012, e[2] - .034), .018) * .32, red); tintc(gauss(v, (s * .068, e[1] + .07, e[2] - .01), .016) * .45, red)
        tintc(gauss(v, (s * e[0], e[1] - .012, e[2] - .011), .010) * .3, (.72, .66, .68)); tintc(gauss(v, (s * e[0], e[1] - .014, e[2] + .009), .009) * .25, (.8, .72, .72))
        for j, r in (('l-knee', .04), ('l-elbow', .03)): tintc(gauss(v, J[j] * np.array([s, 1, 1]), r) * .45, (.78, .68, .66))
    tintc(gauss(v, (0, e[1] - .026, e[2] - .026), .010) * .12, red)
    lc = P[sorted({i for g in ('helper-upper-teeth', 'helper-lower-teeth') for q in FACES[g] for i in q})].mean(0); lip = np.exp(-(np.abs(v[:, 0] / .0175) ** 4)) * np.exp(-(np.abs((v[:, 2] - lc[2]) / (.0082 * (1.05 - .5 * (v[:, 0] / .0175) ** 2).clip(.3))) ** 6)) * (v[:, 1] < lc[1]) * np.isin(dom[ids], [b('head'), b('jaw')]); tintc(lip * 0, (1.0, .56, .58))
    palm = np.isin(dom[ids], [b(x + s) for x in ('hand', 'thumb', 'fingers', 'fingertips') for s in ('.L', '.R')]) * smooth(-.1, .7, -n[:, 2] * .4 + n[:, 1] * 0 - n[:, 0] * np.sign(v[:, 0]) * .8); tintc(palm * .5, (1.5, 1.45, 1.4)); tintc(smooth(.3, .9, -n[:, 2]) * (v[:, 2] < .03) * .5, (1.4, 1.35, 1.3))
    col *= (1 + rng.normal(0, .012, (len(v), 1)));
    if c['hair'] != 'hijab': m = scalp_mask(v, J, top) * (np.isin(dom[ids], [b('head')])) * (np.abs(v[:, 0]) < .078); col = col * (1 - m[:, None] * .93) + np.array([.012, .008, .007]) * m[:, None] * .93
    morph = {k: x[ids] for k, x in EXPR.items()}
    hd = np.isin(dom[ids], [b('head'), b('jaw')])[f].any(1)
    for mt, sel in (('muka', hd), ('kulit', ~hd)):
        if mt == 'muka':                               # titik di jahitan UV dipecah; warna titik = pengali tekstur
            pas = np.stack([f[sel].ravel(), ut[sel].ravel()], 1); q, inv = np.unique(pas, axis=0, return_inverse=True); u = q[:, 0]; t2 = VT[q[:, 1]]; uvk = np.stack([(t2[:, 0] - KOTAK[0]) / (KOTAK[2] - KOTAK[0]), (1 - t2[:, 1] - KOTAK[1]) / (KOTAK[3] - KOTAK[1])], 1); tx = tekstur(c['sex']); hh, ww, _ = tx.shape
            smp = tx[np.clip((uvk[:, 1] * hh).astype(int), 0, hh - 1), np.clip((uvk[:, 0] * ww).astype(int), 0, ww - 1)]; pipi = smp[np.linalg.norm(v[u] - np.array([.036, e[1] + .012, e[2] - .034]), axis=1).argsort()[:40]].mean(0); lh = 1 - smooth(e[2] - .125, e[2] - .085, v[u][:, 2] + .35 * (v[u][:, 1] - e[1] - .03)); k = np.repeat((base / DASAR)[None], len(u), 0)
            gelap = np.ones(len(u))
            if c['hair'] != 'hijab': gelap = 1 - (scalp_mask(v[u] - np.array([0, 0, c.get('garis', 0)]), J, top) * np.isin(dom[ids][u], [b('head')]) * (np.abs(v[u][:, 0]) < .078)) * .9
            parts.append(dict(mat='muka', v=v[u], n=n[u], f=inv.reshape(-1, 3), col=k * gelap[:, None] / 2.2, w=W[ids][u], uv=uvk, morph={kk: x[u] for kk, x in morph.items()})); continue
        u = np.unique(f[sel]); mp = np.zeros(len(v), int); mp[u] = range(len(u)); parts.append(dict(mat=mt, v=v[u], n=n[u], f=mp[f[sel]], col=col[u], w=W[ids][u], **({'morph': {k: x[u] for k, x in morph.items()}} if mt == 'muka' else {})))
    for gg, bn in (('helper-upper-teeth', 'head'), ('helper-lower-teeth', 'jaw'), ('helper-tongue', 'jaw')):
        li = np.array(sorted({i for q in FACES[gg] for i in q})); la = {i: k for k, i in enumerate(li)}; t = tri([[la[i] for i in q] for q in FACES[gg]])
        parts.append(dict(mat='mulut', v=P[li], n=vnorm(P[li], t), f=t, col=np.repeat([[.45, .41, .34] if 'teeth' in gg else [.42, .11, .10]], len(li), 0), w=one(len(li), (bn, 1)), morph={k: x[li] for k, x in EXPR.items()}))
    # ---- mata, alis, bulu mata
    hb = BVHTree.FromPolygons([Vector(x) for x in v], [tuple(t) for t in f])
    for s, g, S in ((1, 'helper-l-eye', 'L'), (-1, 'helper-r-eye', 'R')):
        ev = P[sorted({i for q in FACES[g] for i in q})]; cen = (ev.max(0) + ev.min(0)) / 2 + np.array([0, .0009, 0]); r = (ev[:, 0].max() - ev[:, 0].min()) / 2 * .955; ang = np.array([0, .10, .17, .20, .30, .40, .47, .52, .62, .8, 1.1, 1.5, 1.9]); V, C = [], []
        shade = lambda a: [.004] * 3 if a < .185 else ([.10, .042, .016] if a < .33 else [.045, .018, .009] if a < .45 else [.012, .007, .006] if a < .5 else [.66, .60, .56] if a < 1 else [.5, .36, .32])
        for a in ang:
            for k in range(20): q = k / 20 * 2 * math.pi; V.append(cen + r * np.array([math.sin(a) * math.cos(q), -math.cos(a) - (.03 if a < .5 else 0), math.sin(a) * math.sin(q)])); C.append(np.array(shade(a)) * (1 + .25 * math.sin(q * 7) * (.2 < a < .45)))
        F = [[i * 20 + k, i * 20 + (k + 1) % 20, (i + 1) * 20 + (k + 1) % 20, (i + 1) * 20 + k] for i in range(len(ang) - 1) for k in range(20)]; V = np.array(V); t = tri(F); nn = vnorm(V, t)
        if (nn[60] * (V[60] - cen)).sum() < 0: t = t[:, ::-1]; nn = -nn
        parts.append(dict(mat='mata', v=V, n=nn, f=t, uv=np.array([[.5 + .485 * math.sin(a) * math.cos(k / 20 * 2 * math.pi), .5 - .485 * math.sin(a) * math.sin(k / 20 * 2 * math.pi)] for a in ang for k in range(20)]), col=np.array([[1 - .5 * max(0, min(1, (math.sin(a) * math.sin(k / 20 * 2 * math.pi) + .05) / .4))] * 3 for a in ang for k in range(20)]), w=one(len(V), ('head', 1))))
        for gg in (f'helper-{S.lower()}-eyelashes-1',):
            li = np.array(sorted({i for q in FACES[gg] for i in q})); la = {i: k for k, i in enumerate(li)}; t = tri([[la[i] for i in q] for q in FACES[gg]]); parts.append(dict(mat='bulu', v=P[li], n=np.repeat([[0, -1., .2]], len(li), 0), f=t, col=np.full((len(li), 3), .03), w=one(len(li), ('head', 1)), morph={k: x[li] for k, x in EXPR.items()}))
        m = 95; u = rng.random(m); bx = s * (.0095 + u * .031); bz = e[2] + .0185 + .0055 * np.sin(u * 2.3) - .003 * u + rng.normal(0, .0013, m) * (1.2 - u); pts = []
        for x, z in zip(bx, bz):
            h = hb.ray_cast(Vector((x, e[1] - .2, z)), Vector((0, 1, 0))); pts.append(h[0] if h[0] else Vector((x, e[1], z)))
        R = np.array([p[:] for p in pts]) - [0, .0008, 0]; t = np.linspace(0, 1, 3).reshape(1, -1, 1); D = np.stack([np.full(m, s * .0085), np.full(m, .0022), .0035 * (1 - u * 1.4)], 1); q = R[:, None] + D[:, None] * t; V, NN, F, TT = cards(q, np.repeat(np.array([[[0, -1., .1]]]), m, 0).repeat(3, 1), rng.uniform(.0011, .0019, m))
        near = np.array([hb.find_nearest(Vector(x))[2] for x in V]); vi = f[near][:, 0]; parts.append(dict(mat='bulu', v=V, n=NN, f=tri(F), col=np.full((len(V), 3), .012), w=one(len(V), ('head', 1)), morph={k: x[vi] for k, x in morph.items()}))
    # ---- rambut atau kerudung
    if c['hair'] != 'hijab':
        ht = ftri[np.isin(dom[ftri], [b('head')]).all(1)]; ht = ht[np.abs(P[ht].mean(1)[:, 0]) < .074]; V, NN, F, TT = hair_for(c, J, top, bvh_body, (ht, P), rng)
        g = rng.uniform(.7, 1.25, len(V) // 2).repeat(2); pal = np.array([.020, .013, .010]); parts.append(dict(mat='rambut', v=V, n=NN, f=tri(F), col=pal * g[:, None] * (1 + TT[:, None] * .35), w=one(len(V), ('head', 1))))
        if c['hair'] == 'kuncir':
            for s in (-1, 1): vv, ff = prim(lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=8, radius=.0135)); vv = vv * [.8, 1, .8] + [s * .069, e[1] + .107, e[2] + .018]; parts.append(dict(mat='aksesori', v=vv, n=vnorm(vv, ff), f=ff, col=np.repeat([srgb('#e0357f')], len(vv), 0), w=one(len(vv), ('head', 1))))
    else: parts.append(scarf(c, P, J, top, body, shirt))
    hc = np.array([0, e[1] + .088, e[2]])
    if c.get('hat') == 'peci':
        V, F = [], []; prof = [(.97, .047), (.98, .05), (.95, .106), (.92, .110), (.6, .108), (0.01, .105)]
        for r, z in prof:
            for k in range(28): a = k / 28 * 2 * math.pi; V.append(hc + [math.cos(a) * r * .083, math.sin(a) * r * .1025, z + math.sin(a) * .010 * r])
        F = [[i * 28 + k, i * 28 + (k + 1) % 28, (i + 1) * 28 + (k + 1) % 28, (i + 1) * 28 + k] for i in range(len(prof) - 1) for k in range(28)]; V = np.array(V); t = tri(F); parts.append(dict(mat='aksesori', v=V, n=vnorm(V, t), f=t, col=np.repeat([[.012, .011, .016]], len(V), 0), w=one(len(V), ('head', 1))))
    if c.get('hat') == 'caping':
        V, F = [], []; prof = [(.02, .165), (.35, .135), (.7, .098), (1.05, .058), (1.42, .018), (1.40, .012), (.9, .060), (.3, .125)]
        for r, z in prof:
            for k in range(30): a = k / 30 * 2 * math.pi; V.append(hc + [math.cos(a) * r * .15, math.sin(a) * r * .15, z + .025])
        F = [[i * 30 + k, i * 30 + (k + 1) % 30, (i + 1) * 30 + (k + 1) % 30, (i + 1) * 30 + k] for i in range(len(prof) - 1) for k in range(30)]; V = np.array(V); t = tri(F)[:, ::-1]; parts.append(dict(mat='aksesori', v=V, n=vnorm(V, t), f=t, col=np.array([srgb('#c9a565')]) * (.82 + .18 * (np.arange(len(V)) % 2))[:, None], w=one(len(V), ('head', 1))))
    if c.get('hat') == 'topi':
        V, F = [], []; rings = 9
        for i in range(rings):
            h = i / (rings - 1); r = math.cos(h * 1.5) ** .75
            for k in range(28): a = k / 28 * 2 * math.pi; V.append(hc + [math.cos(a) * r * .086, math.sin(a) * r * .106, .040 + math.sin(h * 1.57) * .083 + math.sin(a) * -.004])
        F = [[i * 28 + k, i * 28 + (k + 1) % 28, (i + 1) * 28 + (k + 1) % 28, (i + 1) * 28 + k] for i in range(rings - 1) for k in range(28)]; o0 = len(V)
        for j in range(5):                             # lidah topi
            for k in range(13): a = -math.pi / 2 + (k / 12 - .5) * 2.1; g = j / 4; V.append(hc + [math.cos(a) * .0855, math.sin(a) * .1055 - g * .066 * math.cos((k / 12 - .5) * 2.9), .044 - g * .004 - (k / 12 - .5) ** 2 * .05 * g])
        F += [[o0 + j * 13 + k, o0 + j * 13 + k + 1, o0 + (j + 1) * 13 + k + 1, o0 + (j + 1) * 13 + k] for j in range(4) for k in range(12)]; V = np.array(V); t = tri(F); parts.append(dict(mat='aksesori', v=V, n=vnorm(V, t), f=t, col=np.repeat([srgb('#b8321c')], len(V), 0), w=one(len(V), ('head', 1))))
    # ---- baju dan celana
    for o, key in ((shirt, 'shirt'), (shorts, 'shorts')):
        v, f = dump(o); n = vnorm(v, f); x = abs(v[:, 0]).max(); fr = n[f].mean(1)[:, 1] < 0; V, N, UV, F, w, seen = [], [], [], [], vweights(o), {}
        idx = []; box = (-.26, .26, hc[2] * 0 + (J['l-upper-leg'][2] - .06), J['neck'][2] + .03)
        for q, front in zip(f, fr):
            r = []
            for i in q:
                k = (i, bool(front))
                if k not in seen: seen[k] = len(idx); idx.append(i); u = (v[i][0] - box[0]) / (box[1] - box[0]); UV.append((u * .5 if front else 1 - u * .5, 1 - (v[i][2] - box[2]) / (box[3] - box[2])))
                r.append(seen[k])
            F.append(r)
        idx = np.array(idx); w0 = w[idx]
        ed = {}
        for q in f:
            for i, j in ((q[0], q[1]), (q[1], q[2]), (q[2], q[0])): ed[(i, j)] = ed.get((i, j), 0) + 1
        rim = {i for (i, j) in ed if (j, i) not in ed} | {j for (i, j) in ed if (j, i) not in ed}; trim = np.array([i in rim for i in idx])
        cl = np.repeat([srgb(c[key])], len(idx), 0); cl[trim] *= .72
        parts.append(dict(mat='baju' if key == 'shirt' else 'celana', v=v[idx], n=n[idx], f=np.array(F), col=cl, uv=np.array(UV), w=w0))
    # ---- sandal jepit
    for s in (-1, 1):
        S = '.L' if s > 0 else '.R'; fp = P[ids][(np.sign(P[ids][:, 0]) == s) & (P[ids][:, 2] < .035)][:, :2]; cxy = fp.mean(0); a = np.linspace(0, 2 * math.pi, 26, endpoint=False); r = np.array([((fp - cxy) @ [math.cos(q), math.sin(q)]).max() for q in a]) + .004
        pol = np.stack([np.cos(a) * r, np.sin(a) * r], 1); pol = sum(np.roll(pol, k, 0) for k in (-1, 0, 1)) / 3 + cxy; V, C = [], []
        for z, k, cc in ((-.0135, .97, '#1d1d22'), (-.012, 1, '#f3f0e8'), (-.004, 1.01, '#2a6fc0'), (.0005, .985, '#2a6fc0')): V += [[*(cxy + (p - cxy) * k), z] for p in pol]; C += [srgb(cc)] * 26
        V += [[*cxy, -.0135], [*cxy, .0005]]; C += [srgb('#1d1d22'), srgb('#e9edf2')]; F = [[i * 26 + k, i * 26 + (k + 1) % 26, (i + 1) * 26 + (k + 1) % 26, (i + 1) * 26 + k] for i in range(3) for k in range(26)] + [[k, 104, (k + 1) % 26] for k in range(26)] + [[78 + k, 78 + (k + 1) % 26, 105] for k in range(26)]
        t1 = (P[FACES[f'joint-{"l" if s > 0 else "r"}-toe-1-1'][0]].mean(0) + P[FACES[f'joint-{"l" if s > 0 else "r"}-toe-2-1'][0]].mean(0)) / 2 + [0, -.022, 0]; heel = fp[:, 1].max(); mid = t1[1] + (heel - t1[1]) * .55
        for q in (-1, 1):                              # tali Y mengikuti punggung kaki
            row = []
            for k in range(9):
                g = k / 8; x = t1[0] + (cxy[0] + q * .036 - t1[0]) * g ** .8; y = t1[1] + (mid - t1[1]) * g; h = bvh_body.ray_cast(Vector((x, y, .12)), Vector((0, 0, -1))); z = max(.002, h[0].z if h[0] and k < 7 else (.012 if k == 7 else .001)) + .003 if k else .004; row.append(np.array([x, y, z]))
            for k, p in enumerate(row): V += [p + [-.0042, 0, 0], p + [0, 0, .003], p + [.0042, 0, 0]]; C += [srgb('#2a6fc0')] * 3
            o0 = len(V) - 27; F += [[o0 + k * 3 + j, o0 + k * 3 + j + 1, o0 + k * 3 + j + 4, o0 + k * 3 + j + 3] for k in range(8) for j in range(2)]
        V = np.array(V); t = tri(F); toe = smooth(-.01, .02, (P[FACES['joint-l-toe-2-1'][0]].mean(0)[1]) - V[:, 1]); w = np.zeros((len(V), len(BONES))); w[:, b('foot' + S)] = 1 - toe; w[:, b('toe' + S)] = toe; parts.append(dict(mat='sandal', v=V, n=vnorm(V, t), f=t, col=np.array(C), w=w))
    for p in parts: p['v'] = p['v'] + [0, 0, .0135]
    mean = lambda l: np.mean([J[x] for x in l], 0); sp = sorted([J[f'spine-{i}'] for i in range(1, 5)], key=lambda q: q[2])
    H = {'hips': J['pelvis'], 'spine': sp[0], 'chest': sp[2], 'neck': J['neck'], 'head': J['head'], 'jaw': J['jaw']}
    for s, S in (('l', '.L'), ('r', '.R')):
        H.update({'clavicle' + S: J[s + '-clavicle'], 'upperarm' + S: J[s + '-shoulder'], 'forearm' + S: J[s + '-elbow'], 'hand' + S: J[s + '-hand'], 'thumb' + S: J[s + '-finger-1-1'], 'fingers' + S: mean([f'{s}-finger-{i}-1' for i in (2, 3, 4, 5)]), 'fingertips' + S: mean([f'{s}-finger-{i}-2' for i in (2, 3, 4, 5)]), 'thigh' + S: J[s + '-upper-leg'], 'shin' + S: J[s + '-knee'], 'foot' + S: J[s + '-ankle'], 'toe' + S: mean([f'{s}-toe-{i}-1' for i in (1, 2, 3, 4, 5)])})
    return parts, {k: v + [0, 0, .0135] for k, v in H.items()}, J

def scarf(c, P, J, top, body, shirt):
    e = J['l-eye']; hc = np.array([0, e[1] + .088, e[2] + .012]); bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=1)
    for v in bm.verts: v.co = Vector((v.co.x * .088, v.co.y * .108 + hc[1], v.co.z * .125 + hc[2] - .006))
    n0 = len(bm.verts); bm.verts.ensure_lookup_table(); rows = []
    for i in range(14):
        g = i / 13; z = e[2] - .035 - g * .235; rx = .074 + (.198 - .074) * smooth(.18, .85, np.array(g)) ; ry = .082 + .055 * smooth(.1, .9, np.array(g)); y = hc[1] - .012 - .012 * g; rows.append([bm.verts.new((math.cos(k / 48 * 2 * math.pi) * rx, y + math.sin(k / 48 * 2 * math.pi) * ry, z)) for k in range(48)])
    for a, b2 in zip(rows, rows[1:]):
        for k in range(48): bm.faces.new((a[k], b2[k], b2[(k + 1) % 48], a[(k + 1) % 48]))
    bm.faces.new(rows[0]); bm.faces.new(rows[-1][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); m = bpy.data.meshes.new('k'); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('kerudung', m); bpy.context.collection.objects.link(o); activate(o)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = .0065; bpy.ops.object.modifier_apply(modifier='r')
    bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(6): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    fz = e[2] - .012; opening = lambda p: (p.x / .054) ** 2 + ((p.z - fz) / (.064 if p.z > fz else .058)) ** 2
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if (opening(v.co) < 1 and v.co.y < hc[1] - .03) or v.co.z < e[2] - .255], context='VERTS')
    for _ in range(3): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    rx = [v.co.copy() for v in bm.verts if v.is_boundary and v.co.z > e[2] - .1]; bm.to_mesh(o.data); bm.free()
    for k, b in enumerate(BONES): o.vertex_groups.new(name=b)
    shirt.modifiers.new('tabrak', 'COLLISION'); shirt.collision.thickness_outer = .011
    drape(o, body, 22, 0, 0, pin=lambda p: 1 if p.y < hc[1] - .02 and opening(p) < 1.45 and p.z > e[2] - .085 else (.35 if p.z > e[2] + .02 else 0), stiff=2)
    bm = bmesh.new(); bm.from_mesh(o.data)
    for _ in range(5): bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(o.data); bm.free(); activate(o); dd = o.modifiers.new('d', 'DECIMATE'); dd.ratio = .45; bpy.ops.object.modifier_apply(modifier='d')
    v, f = dump(o); n = vnorm(v, f); z = v[:, 2]; k = smooth(J['neck'][2] - .05, J['neck'][2] + .035, z); w = np.zeros((len(v), len(BONES))); w[:, BONES.index('head')] = k
    from scipy.spatial import cKDTree; near = cKDTree(P[:13380]).query(v, 12)[1]; bw = W[near].mean(1); up = [BONES.index('upperarm' + q) for q in ('.L', '.R')]; ch = BONES.index('chest')
    for i in range(len(BONES)):
        if BONES[i] not in ('chest', 'clavicle.L', 'clavicle.R', 'upperarm.L', 'upperarm.R'): bw[:, i] = 0
    bw[:, up] *= .8; bw[:, ch] += np.maximum(0, 1 - bw.sum(1)); w += bw / bw.sum(1, keepdims=True) * (1 - k[:, None])
    return dict(mat='kerudung', v=v, n=n, f=f, col=np.repeat([srgb(c['scarf'])], len(v), 0), w=w, uv=v[:, [0, 2]] * 2)

def export(name, parts, H):
    """GLB buatan sendiri: semua tulang berotasi nol di pose dasar, jadi gampang digerakkan dari kode."""
    import struct; g = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); buf = bytearray(); views, acc = [], []
    def put(a, typ, comp, tgt=None, mm=False, norm=False, ):
        stride = None
        if a.ndim > 1 and a.dtype.itemsize * a.shape[1] % 4 and tgt == 34962: pad = np.zeros((len(a), 4 // a.dtype.itemsize - a.shape[1] % (4 // a.dtype.itemsize)), a.dtype); raw = np.concatenate([a, pad], 1); stride = raw.dtype.itemsize * raw.shape[1]
        else: raw = a
        while len(buf) % 4: buf.append(0)
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': raw.nbytes, **({'target': tgt} if tgt else {}), **({'byteStride': stride} if stride else {})}); buf.extend(raw.tobytes()); x = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(a) if a.ndim > 1 or typ == 'SCALAR' else len(a), 'type': typ}
        if mm: x['min'] = a.min(0).tolist(); x['max'] = a.max(0).tolist()
        if norm: x['normalized'] = True
        acc.append(x); return len(acc) - 1
    groups = {}
    for p in parts: groups.setdefault(p['mat'], []).append(p)
    prims, mats, exp = [], [], list(EXPR); meshes = []
    for mat, l in groups.items():
        off = 0; F = []
        for p in l: F.append(p['f'] + off); off += len(p['v'])
        cat = lambda k: np.concatenate([p[k] for p in l]); v = g(cat('v')).astype('f4'); n = g(cat('n')); n = (n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)).astype('f4'); w = cat('w'); top4 = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, top4, 1); ww = ww / np.maximum(ww.sum(1, keepdims=True), 1e-9)
        a = {'POSITION': put(np.round(v * 16000).astype('i2'), 'VEC3', 5122, 34962, True, True), 'NORMAL': put(np.round(n * 127).astype('i1'), 'VEC3', 5120, 34962, False, True), 'COLOR_0': put(np.c_[np.round(np.clip(cat('col'), 0, 1) ** .5 * 65535), np.full(len(v), 65535)].astype('u2'), 'VEC4', 5123, 34962, False, True), 'JOINTS_0': put(top4.astype('u1'), 'VEC4', 5121, 34962), 'WEIGHTS_0': put(np.round(ww * 255).astype('u1'), 'VEC4', 5121, 34962, False, True)}
        if 'uv' in l[0]: a['TEXCOORD_0'] = put(cat('uv').astype('f4'), 'VEC2', 5126, 34962)
        pr = {'attributes': a, 'indices': put(np.concatenate(F).astype('u2' if off < 65000 else 'u4').ravel(), 'SCALAR', 5123 if off < 65000 else 5125, 34963), 'material': len(mats)}
        if any('morph' in p for p in l): pr['targets'] = [{'POSITION': put(np.round(g(np.concatenate([p['morph'][k] if 'morph' in p else np.zeros_like(p['v']) for p in l])) * 16000).astype('i2'), 'VEC3', 5122, 34962, True, True)} for k in exp]
        mats.append({'name': mat, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, 1], 'metallicFactor': 0, 'roughnessFactor': .7}, 'doubleSided': mat in ('rambut', 'bulu', 'baju', 'celana', 'kerudung', 'sandal', 'aksesori')}); meshes.append({'name': mat, 'primitives': [pr], **({'extras': {'targetNames': exp}, 'weights': [0] * len(exp)} if 'targets' in pr else {})}); print('  ', mat, len(v), 'titik', sum(len(x) for x in F), 'segitiga')
    par = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'jaw': 'head'}
    for s in ('.L', '.R'): par.update({'clavicle' + s: 'chest', 'upperarm' + s: 'clavicle' + s, 'forearm' + s: 'upperarm' + s, 'hand' + s: 'forearm' + s, 'thumb' + s: 'hand' + s, 'fingers' + s: 'hand' + s, 'fingertips' + s: 'fingers' + s, 'thigh' + s: 'hips', 'shin' + s: 'thigh' + s, 'foot' + s: 'shin' + s, 'toe' + s: 'foot' + s})
    Hg = {k: g(np.array([v]))[0] for k, v in H.items()}; nodes = [{'name': k.replace('.', ''), 'translation': (Hg[k] - (Hg[par[k]] if par[k] else 0)).tolist(), 'children': [BONES.index(q) for q in BONES if par[q] == k]} for k in BONES]
    for q in nodes:
        if not q['children']: del q['children']
    ib = np.zeros((len(BONES), 16), 'f4'); Q = 32767 / 16000
    for i, k in enumerate(BONES): m = np.diag([Q, Q, Q, 1.]); m[3, :3] = -Hg[k]; ib[i] = m.ravel()
    skin = {'joints': list(range(len(BONES))), 'inverseBindMatrices': put(ib, 'MAT4', 5126), 'skeleton': 0}; root = [0]
    for i, m in enumerate(meshes): root.append(len(nodes)); nodes.append({'name': m['name'], 'mesh': i, 'skin': 0})
    js = json.dumps({'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'asset': {'version': '2.0', 'generator': 'kaulinan', 'copyright': 'Basis tubuh MakeHuman, CC0'}, 'scene': 0, 'scenes': [{'nodes': root}], 'nodes': nodes, 'meshes': meshes, 'materials': mats, 'skins': [skin], 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(buf)}]}).encode(); js += b' ' * (-len(js) % 4); buf += b'\0' * (-len(buf) % 4)
    open(f'{OUT}/{name}.glb', 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(buf)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(buf), 0x004E4942) + buf)

if __name__ == '__main__':
    for name in sys.argv[1:] or CAST:
        c = CAST[name]; parts, H, J = build(name, c); export(name, parts, H)
        json.dump({k: v.tolist() for k, v in H.items()}, open(f'{OUT}/{name}.json', 'w'))

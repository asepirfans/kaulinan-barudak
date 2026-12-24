# Tahap Blender: memahat jaring rapat (lipatan kain, helai rambut), membuat jaring ringan + UV, lalu memanggang normal dan bayangan celah.
# Pakai (python dengan modul bpy 5.x): python blender_karakter.py <folder mentah> <folder aset> nama [ukuran tekstur] [sampel]
import sys, json, math, time, os
import numpy as np, bpy
D, ASET, NAMA = sys.argv[1:4]; UK = int(sys.argv[4]) if len(sys.argv) > 4 else 1024; SP = int(sys.argv[5]) if len(sys.argv) > 5 else 24; T0 = time.time()
M = json.load(open(f'{D}/mentah-{NAMA}.json')); H = np.array(M['H']); DY = M['DY']; h = M['h']
def log(*a): print(f'[{NAMA} {time.time()-T0:5.1f}s]', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.gravity = (0, -9.81, 0)
# ---------- alat
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def acak(ix): v = np.sin(ix @ np.array([127.1, 311.7, 74.7])) * 43758.5453; return v - np.floor(v)
def noise(p):
    i = np.floor(p); f = p - i; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): o = o + acak(i + [a, b, c]) * (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
    return o * 2 - 1
def fbm(p, n=3): return sum(noise(p * 2 ** k + k * 7.3) / 2 ** k for k in range(n)) / 1.6
def N3(*a): return np.stack([np.broadcast_to(np.asarray(x, float), a[0].shape) for x in a], 1)
def obyek(nm, P, I):
    m = bpy.data.meshes.new(nm); P = np.asarray(P, float).reshape(-1, 3); I = np.asarray(I, int).reshape(-1, 3); m.from_pydata(P.tolist(), [], I.tolist()); m.update(); o = bpy.data.objects.new(nm, m); sc.collection.objects.link(o); m.shade_smooth(); return o
def pilih(*L):
    for o in sc.objects: o.select_set(False)
    for o in L: o.select_set(True)
    bpy.context.view_layer.objects.active = L[-1]
def terap(o, tipe, **k):
    pilih(o); m = o.modifiers.new(tipe, tipe)
    for a, v in k.items(): setattr(m, a, v)
    bpy.ops.object.modifier_apply(modifier=m.name)
def baca(o): P = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', P); N = np.empty_like(P); o.data.vertices.foreach_get('normal', N); return P.reshape(-1, 3), N.reshape(-1, 3)
def tulis(o, P): o.data.vertices.foreach_set('co', P.ravel()); o.data.update()
def geser(o, d): P, N = baca(o); tulis(o, P + N * d[:, None])
def salin(o, nm): q = o.copy(); q.data = o.data.copy(); q.name = nm; sc.collection.objects.link(q); return q
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
# ---------- kaos: satu lembar kain dijatuhkan di badan, dijepit di kerah dan ujung lengan
def kaos(sisa):
    L = M['lembar']; o = obyek('kain', L['p'], L['i']); pilih(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.delete_loose(); bpy.ops.object.mode_set(mode='OBJECT'); log('kain', len(o.data.vertices), 'titik')
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data)   # sambungan dobel membuat simulasi kain diam total
    while (dob := [e for e in bm.edges if len(e.link_faces) > 2]): bmesh.ops.delete(bm, geom=[min(dob[0].link_faces, key=lambda f: f.calc_area())], context='FACES')
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=.0009); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=.0004); bmesh.ops.triangulate(bm, faces=bm.faces[:])
    while (dob := [e for e in bm.edges if len(e.link_faces) > 2]): bmesh.ops.delete(bm, geom=[min(dob[0].link_faces, key=lambda f: f.calc_area())], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(o.data); bm.free(); log('bersih', len(o.data.vertices), 'titik, luas terkecil', min(f.area for f in o.data.polygons))
    P, N = baca(o); badan = salin(o, 'tubuh'); tulis(badan, P - N * .011); pilih(badan); terap(badan, 'DECIMATE', ratio=.35); badan.modifiers.new('c', 'COLLISION'); badan.collision.thickness_outer = .002; badan.collision.cloth_friction = 12
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); tepi = np.array([v.is_boundary for v in bm.verts]); bm.free(); E = P[tepi]; leher = np.array(M['NECK']); from mathutils.kdtree import KDTree
    def dekat(mask):
        k = KDTree(int(mask.sum())); [k.insert(p, i) for i, p in enumerate(E[mask])]; k.balance(); return np.array([k.find(p)[2] for p in P])
    atas = E[:, 1] > leher[1] - .09; lengan = (~atas) & (np.abs(E[:, 0]) > .125 * 1.0) & (E[:, 1] > M['KH'] + .05); w = np.maximum(1 - ss(.004, .055, dekat(atas)), 1 - ss(.004, .040, dekat(lengan))) if lengan.any() else 1 - ss(.004, .055, dekat(atas)); w = np.maximum(w, .35 * ss(M['bahu'][1] - .02, M['bahu'][1] + .03, P[:, 1]))
    g = o.vertex_groups.new(name='jepit'); [g.add([i], float(x), 'REPLACE') for i, x in enumerate(w) if x > .01]
    pilih(o); c = o.modifiers.new('kain', 'CLOTH'); s = c.settings; s.quality = 5; s.mass = .12; s.tension_stiffness = s.compression_stiffness = 14; s.shear_stiffness = 4; s.bending_stiffness = .35; s.vertex_group_mass = 'jepit'; s.pin_stiffness = 6; s.shrink_min = -.095; s.air_damping = 2.5; s.time_scale = .8; c.collision_settings.distance_min = .002; c.collision_settings.collision_quality = 2; c.point_cache.frame_end = 60
    for f in range(1, 37): sc.frame_set(f)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); Q = np.empty(len(e.data.vertices) * 3); e.data.vertices.foreach_get('co', Q); Q = Q.reshape(-1, 3); g2 = np.linalg.norm(Q - P, axis=1); log('kain jatuh: geser rata', (g2.mean() * 1000).round(1), 'mm, terbesar', (g2.max() * 1000).round(1), 'mm'); o.modifiers.clear(); sc.frame_set(1)
    if g2.max() > .09 or np.isnan(Q).any(): log('KAIN GAGAL, pakai bentuk awal'); Q = P
    if g2.max() < .001: log('KAIN GAGAL, simulasi tidak bergerak')
    d = Q - P; jauh = (d * N).sum(1); batas = np.clip(jauh, -.011, .021 if M['rambut'] else .021 * ss(M['bahu'][1] - .10, M['bahu'][1] - .16, P[:, 1]) - .009); Q = Q + N * (batas - jauh)[:, None]; tulis(o, Q); bpy.data.objects.remove(badan); terap(o, 'SMOOTH', factor=.5, iterations=5); low = salin(o, 'lowkaos'); terap(low, 'TRIANGULATE'); terap(o, 'SUBSURF', levels=1); acuan = salin(o, 'acuan'); terap(acuan, 'SMOOTH', factor=.5, iterations=12)
    terap(low, 'DECIMATE', ratio=min(1, sisa / tris(low)))
    terap(o, 'SOLIDIFY', thickness=.0048, offset=-1, use_rim=True)   # jaring ringan tetap satu lembar: tidak ada lapisan dalam yang bisa menyembul
    return o, low, acuan
# ---------- pahatan tiap bahan di jaring yang sudah dirapatkan
def pahat(o, w, urut):
    P, N = baca(o); q = (P - H) / h if urut < 3 else P - H; az = np.arctan2(q[:, 0], q[:, 2] + .02); r3 = np.hypot(q[:, 0], q[:, 2]); jenis = M['rambut']
    if w == 'rambut':
        kr = q - np.array([0, .150, -.012]); el = np.arctan2(kr[:, 1], np.hypot(kr[:, 0], kr[:, 2])); d = np.zeros(len(P)); az2 = np.arctan2(kr[:, 0], kr[:, 2])
        if jenis == 'jabrik':
            best = np.full(len(P), 9.); th = np.zeros(len(P)); idn = np.zeros(len(P)); tt = np.zeros(len(P))
            for k, l in enumerate(M['helai']):
                l = np.array(l)
                for i in range(len(l) - 1):
                    a, b = l[i, :3], l[i + 1, :3]; ab = b - a; L = ab @ ab; t = np.clip(((P - a) @ ab) / L, 0, 1); c = P - a - t[:, None] * ab; dd = np.linalg.norm(c, axis=1) - (l[i, 3] + (l[i + 1, 3] - l[i, 3]) * t); s = dd < best
                    u = ab / math.sqrt(L); e1 = np.cross(u, [.3, 1, .1]); e1 /= np.linalg.norm(e1); e2 = np.cross(u, e1); ang = np.arctan2(c @ e2, c @ e1); best = np.where(s, dd, best); th = np.where(s, ang, th); idn = np.where(s, k, idn); tt = np.where(s, (i + t) / len(l), tt)
            alur = np.abs(np.sin(th * 4.5 + idn * 1.7 + np.sin(tt * 5 + idn) * .5)) ** .7 + .45 * np.abs(np.sin(th * 11 + idn * 3.1 + tt * 2)); d = (alur - .9) * .0015 * ss(.02, .12, tt)
        elif jenis == 'kriwil':
            B = np.array(M['ikal']); best = np.full(len(P), 9.); d = np.zeros(len(P))
            for k, (x, y, z, rr) in enumerate(B):
                v = P - [x, y, z]; l = np.linalg.norm(v, axis=1); dd = l - rr; s = dd < best
                if not s.any(): continue
                o0 = np.array([x, y, z]) - H; o0 /= np.linalg.norm(o0); e1 = np.cross(o0, [.2, .9, .4]); e1 /= np.linalg.norm(e1); e2 = np.cross(o0, e1); vv = v[s] / l[s][:, None]; pol = np.arccos(np.clip(vv @ o0, -1, 1)); fi = np.arctan2(vv @ e2, vv @ e1); sg = 1 if k % 2 else -1; d[s] = .0042 * np.sin(pol * 7.5 + sg * fi + k); best = np.where(s, dd, best)
        elif jenis in ('bob', 'gondrong', 'kuncir', 'ekor'):
            f = az2 * 1.0; d = .0030 * (np.abs(np.sin(f * 17 + noise(N3(f * 3, el * 2, f * 0)) * 1.6)) ** .6 - .7) + .0014 * noise(N3(f * 60, el * 5, f * 0)); d *= ss(1.45, 1.15, el)
        else: d = .0015 * noise(N3(az2 * 34, el * 9, az2 * 0)) + .0011 * noise(N3(az2 * 80, el * 16, az2 * 0))
        geser(o, d * h)
    elif w == 'celana':
        a = np.arctan2(P[:, 2], np.abs(P[:, 0]) - .075); y = P[:, 1] - DY; d = .0042 * fbm(N3(a * 1.6 + np.sign(P[:, 0]) * 3, y * 9 + a * .8, a * 0), 2) + .0030 * noise(N3(np.abs(P[:, 0]) * 14, y * 55 + np.abs(P[:, 0]) * 30, P[:, 2] * 10)) * ss(.50, .57, y) * ss(.66, .60, y); d += .0022 * np.sin(a * 5 + noise(N3(y * 20, a * 0, a * 0)) * 2) * ss(.44, .33, y) * (0 if M['PJ'] else 1); geser(o, d)
    elif w == 'kerudung':
        y = q[:, 1]; bw = ss(.03, -.05, y); f = az * 3.0; d = .0075 * bw * (np.abs(np.sin(f * 1.25 + y * 14 + noise(N3(f, y * 9, y * 0)) * 1.3)) - .55) + .0032 * (1 - bw) * noise(N3(r3 * 20 + y * 16, az * 1.7, y * 12)) + .0016 * noise(N3(az * 9, y * 26, r3 * 30)); geser(o, d)
    elif w in ('kaos', 'handuk'): geser(o, .0003 * noise(P * 160) + (.0016 * np.sin(P[:, 1] * 420) if w == 'handuk' else 0))
    elif w == 'topi' and M['nama'] == 'ucup': geser(o, -.0016 * (np.abs(np.sin(az * 3)) < .045) + .0004 * noise(P * 320))
    elif w == 'topi' and M['nama'] == 'mang': geser(o, .0016 * np.sin(az * 46 + np.sin(r3 * 150) * .6) + .0014 * np.sin(r3 * 260))
    elif w == 'topi': geser(o, .0005 * noise(P * 420))
    elif w == 'sol': geser(o, -.0012 * (np.sin(P[:, 1] * 1700) > .3))
    elif w == 'kulit' and urut > 0: geser(o, .0004 * noise(P * 120))
# ---------- bahan panggang: bayangan celah (AO jarak pendek) dikali cekungan
def bahan():
    m = bpy.data.materials.new('celah'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); ao = t.nodes.new('ShaderNodeAmbientOcclusion'); ao.samples = 16; ao.inputs['Distance'].default_value = .055; ge = t.nodes.new('ShaderNodeNewGeometry'); ra = t.nodes.new('ShaderNodeMapRange'); ra.inputs['From Min'].default_value = .40; ra.inputs['From Max'].default_value = .58; ra.inputs['To Min'].default_value = .68; ra.inputs['To Max'].default_value = 1.12; mu = t.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; em = t.nodes.new('ShaderNodeEmission'); ou = t.nodes.new('ShaderNodeOutputMaterial'); k = t.links.new
    k(ge.outputs['Pointiness'], ra.inputs['Value']); k(ao.outputs['AO'], mu.inputs[0]); k(ra.outputs['Result'], mu.inputs[1]); k(mu.outputs[0], em.inputs['Color']); k(em.outputs[0], ou.inputs['Surface']); return m
def bahan_low(img): m = bpy.data.materials.new('low'); m.use_nodes = True; n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n; return m
# ---------- susun
if os.environ.get('UJI_KAIN'): kaos(1700); sys.exit()
mc = bahan(); im = bpy.data.images.new('n', UK, UK, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; ic = bpy.data.images.new('c', UK, UK, float_buffer=True); ic.colorspace_settings.name = 'Non-Color'; ml = bahan_low(im); T, R = [], []
for u, b in enumerate(M['bagian']):
    w = b['w']
    if w == 'kaos': dasar, low, acuan = kaos(b['sisa'] * 1.15)
    else:
        dasar = acuan = obyek(f'{u}{w}', b['p'], b['i']); low = salin(dasar, f'low{u}'); n = tris(low); terap(low, 'TRIANGULATE')
        if n > b['sisa']: terap(low, 'DECIMATE', ratio=b['sisa'] * (1.5 if w == 'kerudung' else 1.12 if w == 'rambut' else 1) / n)
        acuan = salin(dasar, 'acuan')
    low.data.shade_smooth(); acuan.data.shade_smooth()   # arah permukaan jaring ringan meminjam bentuk rapatnya, supaya cahayanya tidak bersudut
    terap(low, 'DATA_TRANSFER', object=acuan, use_loop_data=True, data_types_loops={'CUSTOM_NORMAL'}, loop_mapping='POLYINTERP_NEAREST'); bpy.data.objects.remove(acuan)
    hi = dasar; lv = 1 if w in ('rambut', 'kerudung', 'celana', 'topi', 'handuk') else 0
    if lv: terap(hi, 'SUBSURF', levels=lv)
    pahat(hi, w, u); hi.data.shade_smooth(); hi.data.materials.clear(); hi.data.materials.append(mc); low.data.materials.clear(); low.data.materials.append(ml); T.append(hi); R.append(low); log(w, 'rapat', tris(hi), 'ringan', tris(low))
# UV: tiap bagian dibuka sendiri, lalu dikemas jadi satu lembar
for o in R:   # potongan UV ditentukan di salinan yang dihaluskan, supaya tidak pecah jadi serpihan
    q = salin(o, 'uv'); q.data.uv_layers.new(name='UVMap'); o.data.uv_layers.new(name='UVMap'); terap(q, 'SMOOTH', factor=.5, iterations=6); pilih(q); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=.002, area_weight=.6); bpy.ops.object.mode_set(mode='OBJECT')
    a = np.empty(len(q.data.loops) * 2); q.data.uv_layers.active.data.foreach_get('uv', a); assert len(q.data.loops) == len(o.data.loops); o.data.uv_layers.active.data.foreach_set('uv', a); bpy.data.objects.remove(q)
pilih(*R); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
SK = {'rambut': 1.25, 'topi': .9, 'sol': .6, 'alas': .6, 'tali': .8, 'putih': .6, 'kerudung': 1.1}
for o, b in zip(R, M['bagian']):
    s = SK.get(b['w'], 1); uv = o.data.uv_layers.active.data; a = np.empty(len(uv) * 2); uv.foreach_get('uv', a); uv.foreach_set('uv', a * s)
pilih(*R); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.004, rotate=True, scale=True, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT'); log('UV beres')
# panggang
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SP; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = int(os.environ.get('UTAS', 4)); bk = sc.render.bake; bk.use_selected_to_active = True; bk.margin = 6; bk.use_clear = False
for o in R: o.hide_render = True
for k, (hi, low) in enumerate(zip(T, R)):
    low.hide_render = False; w = M['bagian'][k]['w']; tb = w in ('kaos', 'rambut', 'kerudung', 'topi'); bk.cage_extrusion = .010 if tb else .006; bk.max_ray_distance = .026 if tb else .016; pilih(hi, low); nd = ml.node_tree.nodes.active; nd.image = im; sc.cycles.samples = 1; [setattr(o, 'hide_render', o is not hi) for o in T]; bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT'); [setattr(o, 'hide_render', False) for o in T]; nd.image = ic; sc.cycles.samples = SP; bpy.ops.object.bake(type='EMIT'); low.hide_render = True
log('panggang beres'); A = np.empty(UK * UK * 4, np.float32); im.pixels.foreach_get(A); B = np.empty_like(A); ic.pixels.foreach_get(B); A = A.reshape(UK, UK, 4)[::-1]; B = B.reshape(UK, UK, 4)[::-1]; kosong = (A[..., 3] < .01) | (A[..., 2] < .12) | (B[..., 0] < .02); X = np.dstack([np.where(kosong, .5, A[..., 0]), np.where(kosong, .5, A[..., 1]), np.where(kosong, 1, np.clip(B[..., 0], 0, 1.12) / 1.12)])
from PIL import Image; Image.fromarray((np.clip(X, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{ASET}/detail-{NAMA}.webp', quality=86, method=6); log('tekstur', os.path.getsize(f'{ASET}/detail-{NAMA}.webp') // 1024, 'KB')
# simpan jaring ringan
J = []
for o, b in zip(R, M['bagian']):
    m = o.data; m.calc_loop_triangles(); P, _ = baca(o); cn = np.empty(len(m.loops) * 3); m.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3); lv = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', lv); uv = np.empty(len(m.loops) * 2); m.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); m.calc_tangents(); tg = np.empty(len(m.loops) * 3); m.loops.foreach_get('tangent', tg); tg = tg.reshape(-1, 3); bs = np.empty(len(m.loops)); m.loops.foreach_get('bitangent_sign', bs); cn = np.empty(len(m.loops) * 3); m.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3); peta, V, I = {}, [], []
    for t in m.loop_triangles:
        for l in t.loops:
            k = (lv[l], round(uv[l, 0], 5), round(uv[l, 1], 5), bs[l] > 0, *(tg[l] * 5).round().astype(int))
            if k not in peta: peta[k] = len(V); V.append(l)
            I.append(peta[k])
    V = np.array(V); J.append(dict(w=b['w'], p=P[lv[V]].round(5).ravel().tolist(), n=cn[V].round(4).ravel().tolist(), t=tg[V].round(4).ravel().tolist(), s=[1 if x > 0 else -1 for x in bs[V]], uv=np.stack([uv[V, 0], 1 - uv[V, 1]], 1).round(5).ravel().tolist(), i=I))
json.dump(dict(nama=NAMA, bagian=J), open(f'{D}/jadi-{NAMA}.json', 'w')); log('selesai', sum(len(x['i']) for x in J) // 3, 'segitiga', sum(len(x['p']) for x in J) // 3, 'titik')

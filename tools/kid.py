# Membangun karakter anak dari basis MakeHuman (CC0) di Blender: badan, baju bersimulasi kain, rambut, tulang.
import bpy, bmesh, json, math, os, sys, random
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
MH = os.environ['MH']; OUT = os.environ['OUT']
T = MH + '/targets/'

def load_base():
    v, uv, faces, g = [], [], {}, None; global FUV, VT; FUV = {}
    for l in open(MH + '/3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': uv.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f': faces.setdefault(g, []).append([int(x.split('/')[0]) - 1 for x in p[1:]]); FUV.setdefault(g, []).append([int(x.split('/')[1]) - 1 for x in p[1:]])
    VT = np.array(uv); return np.array(v), faces
BASE, FACES = load_base()
WEIGHTS = json.load(open(MH + '/rigs/default_weights.mhw'))['weights']

def target(name):
    d = np.zeros_like(BASE)
    f = T + name + '.target'
    if not os.path.exists(f): print('!! tidak ada', name); return d
    for l in open(f):
        if l[0] == '#' or not l.strip(): continue
        i, x, y, z = l.split(); d[int(i)] = float(x), float(y), float(z)
    return d

def bone_of(n):
    s = n[-2:] if n[-2:] in ('.L', '.R') else ''; b = n[:len(n) - len(s)]
    if b in ('root',) : return 'hips'
    if b in ('spine05', 'spine04'): return 'spine'
    if b in ('spine03', 'spine02', 'spine01', 'breast'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b.startswith(('clavicle', 'shoulder')): return 'clavicle' + s
    if b.startswith('upperarm'): return 'upperarm' + s
    if b.startswith('lowerarm'): return 'forearm' + s
    if b.startswith(('wrist', 'metacarpal')): return 'hand' + s
    if b.startswith('finger1'): return 'thumb' + s
    if b.startswith('finger'): return ('fingers' if b.endswith('-1') else 'fingertips') + s
    if b.startswith(('pelvis', 'upperleg')): return 'thigh' + s
    if b.startswith('lowerleg'): return 'shin' + s
    if b.startswith('foot'): return 'foot' + s
    if b.startswith('toe'): return 'toe' + s
    if b in ('jaw', 'oris07', 'oris05') or b.startswith(('tongue',)): return 'jaw'
    return 'head'
BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw'] + [b + s for s in ('.L', '.R') for b in ('clavicle', 'upperarm', 'forearm', 'hand', 'thumb', 'fingers', 'fingertips', 'thigh', 'shin', 'foot', 'toe')]
W = np.zeros((len(BASE), len(BONES)))
for n, l in WEIGHTS.items():
    k = BONES.index(bone_of(n))
    for i, w in l: W[i, k] += w
W /= np.maximum(W.sum(1, keepdims=True), 1e-6)

def body_shape(c):
    sex, age, w = c['sex'], c.get('age', 'child'), c.get('weight', 'average')
    y = c.get('young', .3)
    V = BASE + sum(k * (target(f'macrodetails/asian-{sex}-{a}') + target(f'macrodetails/universal-{sex}-{a}-averagemuscle-{w}weight')) for a, k in ((age, 1 - y), ('baby', y)))
    V += c.get('ideal', .5) * target(f'macrodetails/proportions/{sex}-{age}-averagemuscle-{w}weight-idealproportions')
    h = c.get('height', 0)
    V += abs(h) * target(f'macrodetails/height/{sex}-{age}-averagemuscle-{w}weight-{"max" if h > 0 else "min"}height')
    for t, k in c.get('face', {}).items(): V += k * target(t)
    for t, k in REST: V += k * target('expression/units/asian/' + t)
    return V
REST = [('mouth-corner-puller', .06)]
def to_blender(V): return np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1) * .1

def joints(P):
    J = {}
    for g, f in FACES.items():
        if g.startswith('joint-'): J[g[6:]] = P[sorted({i for q in f for i in q})].mean(0)
    return J

def mesh_obj(name, verts, faces, mat=None):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(v) for v in verts], [], faces); m.update()
    o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
    if mat: m.materials.append(mat)
    for p in m.polygons: p.use_smooth = True
    return o
def take(P, faces, name, mat=None, extra=None):
    ids = sorted({i for f in faces for i in f}); at = {i: k for k, i in enumerate(ids)}
    o = mesh_obj(name, P[ids], [[at[i] for i in f] for f in faces], mat)
    for k, b in enumerate(BONES):
        g = o.vertex_groups.new(name=b)
        for j, i in enumerate(ids):
            if W[i, k] > .004: g.add([j], float(W[i, k]), 'REPLACE')
    return o, ids

def material(name, color, rough=.6, attr=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough
    if attr:
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
    return m
def srgb(h): return tuple(((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i + 2], 16) > 10 else int(h[i:i + 2], 16) / 3294.6 for i in (1, 3, 5))
def paint(o, cols):
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.clip(cols, 0, 1), np.ones(len(cols))].ravel()); o.data.color_attributes.active_color = a
def activate(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def coords(o): a = np.zeros(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def normals(o): return np.array([v.normal for v in o.data.vertices])
smooth = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
gauss = lambda P, c, r: np.exp(-((P - np.array(c)) ** 2).sum(1) / (2 * r * r))

D2 = lambda n, k: [(n.replace('*', s), k) for s in ('left', 'right')]
EXPR = {                                               # bahan ekspresi; dicampur di src/jiwa.js
    'senyum': [('mouth-corner-puller', .72), *D2('eye-*-slit', .28)],
    'ketawa': [('mouth-corner-puller', .95), ('mouth-open', .52), ('mouth-upward-retraction', .22), *D2('eye-*-slit', .6), *D2('eyebrows-*-up', .3), *D2('nose-*-elevation', .3)],
    'sedih': [('mouth-depression', .95), ('mouth-elevation', .25), *D2('eyebrows-*-inner-up', 1.25), *D2('eye-*-slit', .25)],
    'ngotot': [('mouth-compression', .8), *D2('eyebrows-*-down', 1), *D2('eye-*-slit', .3), *D2('nose-*-dilatation', .6)],
    'kaget': [('mouth-open', .55), *D2('eyebrows-*-up', .8), *D2('eyebrows-*-inner-up', .5), *D2('eye-*-opened-up', .42)],
    'kedip': D2('eye-*-closure', 1),
    'alis': [*D2('eyebrows-*-up', .85), *D2('eye-*-opened-up', .12)],
    'alisKi': [('eyebrows-left-up', 1), ('eyebrows-left-extern-up', .5), ('eyebrows-right-down', .35), ('eye-right-slit', .25)],
    'nyengir': [('mouth-corner-puller:kiri', 1.05), ('eye-left-slit', .35), ('mouth-corner-puller', .15)],
    'sipit': D2('eye-*-slit', .8),
    'monyong': [('mouth-protusion', .55), ('mouth-compression', .35), ('mouth-pursing', .25)],
    'mangap': [('mouth-open', .75)],
    'cemas': [*D2('eyebrows-*-inner-up', 1.1), *D2('eye-*-opened-up', .18), ('mouth-retraction', .5), ('mouth-parling', .3)],
}
def unit(t):
    n, _, sisi = t.partition(':'); d = target('expression/units/asian/' + n); return d * smooth(-.12, .12, BASE[:, :1]) if sisi else d
RESEP = EXPR
EXPR = {k: to_blender(sum(w * unit(t) for t, w in l)) for k, l in EXPR.items()}

def cut(o, co, no, bones):
    bm = bmesh.new(); bm.from_mesh(o.data); d = bm.verts.layers.deform.active; ok = {o.vertex_groups[b].index for b in bones}
    fs = [f for f in bm.faces if any(max(v[d].items(), key=lambda x: x[1])[0] in ok for v in f.verts if len(v[d]))]
    geom = list({*fs, *(e for f in fs for e in f.edges), *(v for f in fs for v in f.verts)})
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no, clear_outer=True)
    bm.to_mesh(o.data); bm.free()

def drape(o, collider, frames, inflate, sub=1, pin=None, stiff=6, shrink=0, mass=.18):
    bm = bmesh.new(); bm.from_mesh(o.data)
    if sub: bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=sub, use_grid_fill=True, smooth=.6)
    bm.normal_update()
    for v in bm.verts: v.co += v.normal * (inflate(v) if callable(inflate) else inflate)
    for _ in range(4): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.to_mesh(o.data); bm.free()
    if not frames: return
    m = o.modifiers.new('kain', 'CLOTH'); s = m.settings
    s.quality = 6; s.mass = mass; s.tension_stiffness = s.compression_stiffness = 12; s.shear_stiffness = 5; s.bending_stiffness = stiff * .05; s.shrink_min = shrink
    if pin:
        g = o.vertex_groups.new(name='pin')
        for v in o.data.vertices:
            w = pin(v.co)
            if w > 0: g.add([v.index], w, 'REPLACE')
        s.vertex_group_mass = 'pin'
    m.collision_settings.distance_min = .004; m.collision_settings.use_self_collision = False; m.collision_settings.collision_quality = 3
    m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    activate(o); bpy.ops.object.modifier_apply(modifier='kain')
    if pin: o.vertex_groups.remove(o.vertex_groups['pin'])
    sc.frame_set(1)
def thicken(o, t):
    activate(o); m = o.modifiers.new('tebal', 'SOLIDIFY'); m.thickness = t; m.offset = 1; m.use_rim_only = True
    bpy.ops.object.modifier_apply(modifier='tebal')

def fabric_uv(o, box):                                 # depan di kiri tekstur, belakang di kanan
    x0, x1, z0, z1 = box; uv = o.data.uv_layers.new(name='UVMap')
    for p in o.data.polygons:
        back = p.normal.y > 0
        for li in p.loop_indices:
            c = o.data.vertices[o.data.loops[li].vertex_index].co; u = (c.x - x0) / (x1 - x0); v = (c.z - z0) / (z1 - z0)
            uv.data[li].uv = ((1 - u) * .5 + .5 if back else u * .5, v)

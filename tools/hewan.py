# Kerbau, bebek, ayam: dibentuk dari gumpalan (metaball), dihaluskan, diberi warna per titik.
import bpy, bmesh, numpy as np, sys, math, random
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True); rng = np.random.default_rng(2); col = bpy.context.collection
def gumpal(name, balls, res, target, warna, rough=0):
    mb = bpy.data.metaballs.new(name); mb.resolution = res; mb.threshold = .12; o = bpy.data.objects.new(name + '_', mb); col.objects.link(o)
    for x, y, z, r in balls: e = mb.elements.new(); e.co = (x, y, z); e.radius = r * 1.28; e.stiffness = 4
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); q = bpy.data.objects.new(name, me); col.objects.link(q); bpy.context.view_layer.objects.active = q; q.select_set(True)
    m = q.modifiers.new('s', 'SMOOTH'); m.iterations = 6; bpy.ops.object.modifier_apply(modifier='s'); n = len(q.data.polygons)
    if n * 2 > target: d = q.modifiers.new('d', 'DECIMATE'); d.ratio = target / (n * 2); bpy.ops.object.modifier_apply(modifier='d')
    q.select_set(False); return cat(q, warna)
def cat(q, warna):
    me = q.data; a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); 
    for i, v in enumerate(me.vertices): c = warna(v.co, v.normal); k = 1 + rng.normal(0, .05); a.data[i].color = (*[min(1, max(0, x * k)) for x in c], 1)
    for p in me.polygons: p.use_smooth = True
    me.color_attributes.active_color = a; me.materials.append(mat); return q
mat = bpy.data.materials.new('hewan'); mat.use_nodes = True; vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mat.node_tree.links.new(vc.outputs[0], mat.node_tree.nodes['Principled BSDF'].inputs[0])
def tali(a, b, r0, r1, n): return [(*(np.array(a) + (np.array(b) - np.array(a)) * i / (n - 1)), r0 + (r1 - r0) * i / (n - 1)) for i in range(n)]
def tanduk(name, pts, r, warna, n=9):
    vs, fs = [], []
    for i, p in enumerate(pts):
        t = Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)]); s = t.cross(Vector((0, 1, .3))).normalized(); u = t.cross(s).normalized(); rr = r * (1 - (i / (len(pts) - 1)) ** 1.5 * .92)
        for k in range(n): a = k / n * 2 * math.pi; vs.append(Vector(p) + (s * math.cos(a) + u * math.sin(a) * .7) * rr)
    for i in range(len(pts) - 1): fs += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
    m = bpy.data.meshes.new(name); m.from_pydata(vs, [], fs); m.update(); o = bpy.data.objects.new(name, m); col.objects.link(o); return cat(o, warna)
def bola(name, c, r, w):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=r); m = bpy.data.meshes.new(name); bm.to_mesh(m); o = bpy.data.objects.new(name, m); col.objects.link(o)
    for v in m.vertices: v.co += Vector(c)
    return cat(o, lambda p, n: w)
def satu(name, obs):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); obs[0].name = name; return obs[0]
def poros(o, p):
    for v in o.data.vertices: v.co -= Vector(p)
    o.location = p
# --- kerbau, hadap -Y (jadi +Z di glTF)
abu = lambda p, n: (.075 + .05 * max(0, n.z), .066 + .042 * max(0, n.z), .060 + .035 * max(0, n.z)) if p.z > .75 else (.11, .085, .062)
B = [(0, -.55, 1.12, .40), (0, -.25, 1.10, .47), (0, .1, 1.08, .50), (0, .45, 1.10, .47), (0, .75, 1.14, .40), (.15, .8, 1.08, .3), (-.15, .8, 1.08, .3), (.17, -.55, 1.0, .3), (-.17, -.55, 1.0, .3), (0, -.45, 1.36, .24), (0, .75, 1.36, .22), *tali((0, -.75, 1.18), (0, -1.12, 1.22), .29, .21, 5), (0, -1.22, 1.24, .20), *tali((0, -1.28, 1.19), (0, -1.62, .98), .165, .115, 6), (0, -1.66, .95, .12)]
bd = gumpal('b', B, .055, 5200, abu); hw = lambda p, n: (.05, .045, .04)
H = [tanduk('t', [(s * (.12 + .42 * math.sin(i / 9 * 2.0)), -1.16 + .42 * (1 - math.cos(i / 9 * 1.6)), 1.40 + .02 * i - .012 * max(0, i - 4) ** 1.3) for i in range(10)], .062, lambda p, n: (.16, .14, .12)) for s in (-1, 1)]
E = [gumpal('k', tali((s * .16, -1.14, 1.28), (s * .40, -1.06, 1.24), .055, .06, 5), .03, 260, abu) for s in (-1, 1)]; Y = [bola('m', (s * .135, -1.33, 1.24), .032, (.01, .008, .006)) for s in (-1, 1)]; N = [bola('n', (s * .05, -1.755, .97), .022, (.015, .01, .01)) for s in (-1, 1)]
satu('kerbau', [bd, *H, *E, *Y, *N]); 
for n, x, y in (('kerbauA', .2, -.55), ('kerbauB', -.2, -.55), ('kerbauC', .2, .72), ('kerbauD', -.2, .72)):
    b = .06 if y > 0 else 0; o = gumpal(n, [*tali((x, y, .98), (x, y + b, .55), .19, .10, 5), *tali((x, y + b, .5), (x, y - .01, .14), .088, .07, 5), (x, y - .03, .07, .095), (x, y - .04, .05, .09)], .04, 700, lambda p, n: (.03, .026, .022) if p.z < .1 else (.12, .09, .062)); poros(o, (x, y, .95))
o = gumpal('kerbauE', [*tali((0, 1.08, 1.25), (0, 1.22, .7), .035, .025, 9), (0, 1.23, .62, .05), (0, 1.23, .54, .045)], .025, 300, abu); poros(o, (0, 1.08, 1.25))
def unggas(nm, W, leher, paruh, kaki, jengger):
    Q = [gumpal('u', [(0, 0, .2, .10), (0, .06, .21, .095), (0, -.06, .21, .09), (0, .14, .25, .05), (0, .18, .29, .035), *tali((0, -.09, .25), leher, .05, .034, 6), (leher[0], leher[1] - .012, leher[2] + .02, .042)], .016, 1500, W)]
    for s in (-1, 1): Q.append(gumpal('w', tali((s * .083, -.04, .23), (s * .07, .13, .22), .04, .016, 6), .016, 260, lambda p, n: tuple(.8 * x for x in W(p, n)))); Q.append(bola('m', (s * .03, leher[1] - .025, leher[2] + .035), .0065, (.005, .005, .005)))
    Q.append(tanduk('p', [(0, leher[1] - .04, leher[2] + .015), (0, leher[1] - .065, leher[2] + .01), (0, leher[1] - .09, leher[2] + .004)], .016 if paruh > 1 else .012, lambda p, n: (.85, .42, .05)))
    if jengger: Q += [bola('j', (0, leher[1] - .01 + i * .014, leher[2] + .066 - abs(i) * .006), .013, (.65, .03, .02)) for i in (-1, 0, 1)] + [bola('j', (0, leher[1] - .05, leher[2] - .02), .012, (.65, .03, .02))]
    satu(nm, Q)
    for s, c in ((1, 'A'), (-1, 'B')): o = gumpal(nm + c, [*tali((s * .045, 0, .15), (s * .045, 0, .02), .014, .009, 8), *[(s * .045 + dx, -.02 - q * .012, .012, .009) for dx in (-.018, 0, .018) for q in range(3)]], .008, 160, lambda p, n: (.80, .40, .06)); poros(o, (s * .045, 0, .15))
unggas('bebek', lambda p, n: (.62, .55, .44) if p.z < .34 else (.50, .40, .28), (0, -.14, .42), 2, 0, False)
unggas('ayam', lambda p, n: (.36, .13, .035) if p.y < .1 else (.03, .035, .03), (0, -.13, .35), 1, 0, True)
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_yup=True, export_vertex_color='MATERIAL', export_animations=False); print('selesai', sum(len(o.data.polygons) for o in bpy.data.objects))

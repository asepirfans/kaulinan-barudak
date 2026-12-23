# Rekaman gerak CMU (bebas dipakai) -> rotasi untuk kerangka karakter kita.
import numpy as np, json, sys, base64, subprocess, os
from scipy.spatial.transform import Rotation as R, Slerp
CMU, REST, OUT = sys.argv[1:4]
J = {k: np.array([v[0], v[2], -v[1]]) for k, v in json.load(open(REST)).items()}
MAP = {'hips': 'Hips', 'spine': 'LowerBack', 'chest': 'Spine1', 'neck': 'Neck1', 'head': 'Head'}
for s, L in (('.L', 'Left'), ('.R', 'Right')): MAP.update({k + s: L + v for k, v in dict(clavicle='Shoulder', upperarm='Arm', forearm='ForeArm', hand='Hand', thigh='UpLeg', shin='Leg', foot='Foot', toe='ToeBase').items()})
PAR = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck'}
for s in ('.L', '.R'): PAR.update({'clavicle' + s: 'chest', 'upperarm' + s: 'clavicle' + s, 'forearm' + s: 'upperarm' + s, 'hand' + s: 'forearm' + s, 'thigh' + s: 'hips', 'shin' + s: 'thigh' + s, 'foot' + s: 'shin' + s, 'toe' + s: 'foot' + s})
NAMES = list(MAP); NEXT = {'upperarm': 'forearm', 'forearm': 'hand', 'thigh': 'shin', 'shin': 'foot', 'foot': 'toe'}
def bvh(t):
    a, name = t.split('_'); txt = subprocess.run(['git', '-C', CMU, 'show', f'HEAD:data/{int(a):03d}/{t}.bvh'], capture_output=True, text=True).stdout; head, mo = txt.split('MOTION')
    js, st = [], []
    for l in head.split('\n'):
        p = l.split()
        if not p: continue
        if p[0] in ('ROOT', 'JOINT'): js.append(dict(n=p[1], par=st[-1] if st else None, ch=0)); cur = len(js) - 1
        elif p[0] == 'End': cur = None
        elif p[0] == '{': st.append(cur)
        elif p[0] == '}': st.pop()
        elif p[0] == 'OFFSET':
            if st[-1] is not None: js[st[-1]]['off'] = np.array(list(map(float, p[1:])))
            else: js[st[-2]].setdefault('end', np.array(list(map(float, p[1:]))))
        elif p[0] == 'CHANNELS': js[st[-1]]['ch'] = int(p[1]); js[st[-1]]['ord'] = ''.join(x[0] for x in p[2:] if 'rot' in x)
    d = np.array([list(map(float, l.split())) for l in mo.strip().split('\n')[2:]])[::4]                # 120 -> 30 fps
    G, at, i = {}, {}, 0
    for j in js:
        pos = d[:, i:i + 3] if j['ch'] == 6 else None; i += j['ch'] - 3; rot = R.from_euler(j['ord'], d[:, i:i + 3], degrees=True); i += 3
        par = js[j['par']] if j['par'] is not None else None; G[j['n']] = rot if par is None else G[par['n']] * rot
        if par is None: root = pos
        at[j['n']] = j
    return G, root, at
def align(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c); return R.from_rotvec(c / (s + 1e-9) * np.arctan2(s, a @ b))
CL = {}
def clip(name, src, a=0, b=None, loop=None, flip=False, turn=True):
    G, root, js = bvh(src); g = {}
    for k in NAMES:
        base, sx = k.split('.')[0], k[len(k.split('.')[0]):]; al = R.identity()
        if base in NEXT: al = align(J[NEXT[base] + sx] - J[k], js[MAP[NEXT[base] + sx]]['off'])
        elif base == 'hand': al = align(J[k] - J['forearm' + sx], js[MAP[k]]['off'])
        elif base == 'toe': al = align(J['toe' + sx] - J['foot' + sx], js[MAP[k]]['off'])
        g[k] = G[MAP[k]] * al
    leg = np.linalg.norm(js['LeftLeg']['off']) + np.linalg.norm(js['LeftFoot']['off']); ours = np.linalg.norm(J['shin.L'] - J['thigh.L']) + np.linalg.norm(J['foot.L'] - J['shin.L']); root = root * ours / leg
    n = len(root); a = int(a * 30); b = min(n, int(b * 30) if b else n); f = g['hips'].apply([0, 0, 1]); yaw = np.unwrap(np.arctan2(f[:, 0], f[:, 2]))
    if loop:                                           # cari satu putaran langkah yang paling mirip ujung-pangkalnya
        feat = np.concatenate([(R.from_euler('y', -yaw[:, None]) * g[k]).as_matrix().reshape(n, -1) for k in ('thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'upperarm.L', 'upperarm.R')], 1); best = (9e9,)
        for i in range(a, b - 8):
            for q in range(int(loop[0] * 30), int(loop[1] * 30) + 1):
                if i + q + 1 < b:
                    e = np.abs(feat[i] - feat[i + q]).sum() + np.abs((feat[i + 1] - feat[i]) - (feat[i + q + 1] - feat[i + q])).sum()
                    if e < best[0]: best = (e, i, i + q)
        a, b = best[1], best[2]; mean = np.arctan2(*(root[b] - root[a])[[0, 2]]); speed = np.linalg.norm((root[b] - root[a])[[0, 2]]) / ((b - a) / 30)
        if speed > .3: un = R.from_euler('y', -mean)
        else: un = R.from_euler('y', -yaw[a:b].mean())
        drift = root[a] + (root[b] - root[a]) * (np.arange(b - a) / (b - a))[:, None]; pos = un.apply(root[a:b] - drift); pos[:, 1] = root[a:b, 1]; idx = np.arange(a, b); rots = {k: un * g[k][idx] for k in NAMES}; m = min(5, (b - a) // 3)
    else:
        un = R.from_euler('y', -yaw[a]); pos = un.apply(root[a:b] - root[a]); pos[:, 1] = root[a:b, 1]; speed = 0; rots = {k: un * g[k][np.arange(a, b)] for k in NAMES}; m = 0
        if flip: pos -= pos[0] * [1, 0, 1]
    loc = {k: (rots[k] if PAR[k] is None else rots[PAR[k]].inv() * rots[k]).as_quat() for k in NAMES}
    if loop is None and flip == 'putar':                # putaran bebas: lebur ujung ke pangkal
        m = 18
        for k in NAMES:
            q = loc[k]; L = len(q) - m
            for i in range(m):
                w = i / m; x, y = q[L + i], q[i]; y = y if x @ y > 0 else -y; z = x * (1 - w) + y * w; q[i] = z / np.linalg.norm(z)
            loc[k] = q[:L]
        L = len(pos) - m
        for i in range(m): pos[i] = pos[L + i] * (1 - i / m) + pos[i] * i / m
        pos = pos[:L]
    # telapak harus menyentuh tanah: hitung posisi kaki dengan kerangka kita
    wr = {}; wp = {}
    for k in NAMES:
        q = R.from_quat(loc[k]); p = PAR[k]; wr[k] = q if p is None else wr[p] * q; wp[k] = pos.copy() if p is None else wp[p] + wr[p].apply(J[k] - J[p])
    low = np.min([wp[k][:, 1] - J[k][1] for k in ('foot.L', 'foot.R', 'toe.L', 'toe.R')], 0); pos = pos - [0, np.percentile(low, 4), 0] if name != 'duduk' else pos - [0, pos[:, 1].min() - .075, 0]
    if loop: 
        for k in NAMES: loc[k] = np.concatenate([loc[k], loc[k][:1]])
        pos = np.concatenate([pos, pos[:1]])
    elif flip == 'putar':
        for k in NAMES: loc[k] = np.concatenate([loc[k], loc[k][:1]])
        pos = np.concatenate([pos, pos[:1]])
    for k in NAMES:
        for i in range(1, len(loc[k])):
            if loc[k][i] @ loc[k][i - 1] < 0: loc[k][i] *= -1
    Q = np.stack([loc[k] for k in NAMES], 1); st = 1 if len(Q) < 50 else 2; Q = Q[::st]; pos = pos[::st]
    CL[name] = dict(fps=30 // st, n=len(Q), laju=round(float(speed), 3), q=base64.b64encode(np.round(Q * 32767).astype('<i2').tobytes()).decode(), p=base64.b64encode(np.round((pos - [0, J['hips'][1], 0]) * 10000).astype('<i2').tobytes()).decode()); print(name, src, len(Q), 'bingkai laju', round(speed, 2), 'pinggul', (pos[:, 1].min() / J['hips'][1]).round(2), (pos[:, 1].max() / J['hips'][1]).round(2))
clip('jalan', '35_01', loop=(.8, 1.4)); clip('lari', '09_01', loop=(.5, .95)); clip('joging', '16_35', loop=(.55, 1.0)); clip('ngendap', '139_29', 1, 9, loop=(.9, 2.4))
clip('diam', '19_08', 2, 11, flip='putar'); clip('tengok', '18_08', 2.5, 13, flip='putar'); clip('girang', '79_69', 1, 7, flip='putar'); clip('sedih', '79_71', 1, 6, flip='putar'); clip('ketawa', '79_70', 1, 6, flip='putar'); clip('duduk', '82_05', 3, 9, flip='putar')
clip('tendang', '10_01'); clip('lempar', '111_33', 0, 4); clip('jongkok', '69_70', 0, 8); clip('takut', '79_73', 1, 6, flip='putar'); clip('mundur', '136_11', loop=(.8, 1.8)); clip('ngendapjongkok', '136_09', loop=(.8, 1.8))
json.dump({'tulang': [k.replace('.', '') for k in NAMES], 'gerak': CL}, open(OUT, 'w')); print(os.path.getsize(OUT) // 1024, 'KB')

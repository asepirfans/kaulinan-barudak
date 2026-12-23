# Tekstur bahan bangunan kampung, dibuat dari peta ketinggian (warna + normal), semuanya bisa disambung.
import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter as G
O = sys.argv[1]; N = 1024; rng = np.random.default_rng(4); y, x = np.mgrid[0:N, 0:N] / N
def noise(s, a=None):
    n = rng.random((N, N)); n = G(n, a or s, mode='wrap'); n -= n.min(); return n / n.max()
def fbm(b=128): return sum(noise(b / 2 ** i) / 2 ** i for i in range(6)) / 1.97
def save(name, c, h, k=6, q=84, size=N):
    c = np.clip(c, 0, 1); Image.fromarray((c * 255).astype('u1')).resize((size, size), 3).save(f'{O}/{name}.jpg', quality=q)
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, dy, np.ones_like(h)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).astype('u1')).resize((size, size), 3).save(f'{O}/{name}_n.jpg', quality=88)
mix = lambda a, b, t: np.array(a) * (1 - t[..., None]) + np.array(b) * t[..., None]
f1, f2, f3, fine = fbm(150), fbm(60), fbm(20), noise(1.2)
# genteng: 8 kolom, 6 baris
cx, cy = 8, 6; r = np.floor(y * cy); u = (x * cx + .5 * (r % 2)) % 1; v = (y * cy) % 1; idc = (np.floor(x * cx + .5 * (r % 2)) % cx).astype(int); tone = rng.random((cy, cx))[r.astype(int), idc]
h = .5 + .5 * np.cos((u - .5) * 2 * np.pi); h = h ** .7 * .5 + v * .5; edge = np.exp(-((v - .02) / .04) ** 2) + np.exp(-(np.minimum(u, 1 - u) / .035) ** 2) * .6
c = mix([.55, .24, .14], [.72, .37, .22], tone * .6 + f3 * .4); c = mix(c, [.26, .20, .16], np.clip(f1 * 1.9 - .75, 0, .75)) ; c = mix(c, [.33, .36, .22], np.clip(f2 * 2.2 - 1.25, 0, .6)); c *= (1 - .62 * np.clip(edge, 0, 1))[..., None] * (.86 + .28 * fine)[..., None]
save('genteng', c, G(h + f3 * .08, 1), 34)
# tembok plester
st = np.clip(fbm(40) * 1.8 - .8, 0, 1); drip = G(rng.random((N, N)) ** 8, (90, 1.5), mode='wrap'); drip = (drip - drip.min()) / np.ptp(drip); c = mix([.93, .91, .86], [.78, .74, .66], f1 * .6 + st * .3); c *= (.95 + .08 * fine - .10 * drip ** 2)[..., None]; crack = np.exp(-(np.abs(f2 - .5) / .0035) ** 2) * (f1 > .56); c *= (1 - .3 * crack)[..., None]; save('tembok', c, G(f3 * .5 + fine * .06 - crack * .1, .8), 9)
# bilik bambu anyam
k = 16; a, b = x * k, y * k; i, j = np.floor(a), np.floor(b); w = ((i + j) // 2) % 2; ua, ub = a % 1, b % 1; along = np.where(w == 0, ub, ua); h = np.sin(np.where(w == 0, ua, ub) * np.pi) ** .5; seam = np.minimum(np.where(w == 0, ua, ub), 1 - np.where(w == 0, ua, ub)); t = rng.random((k, k))[j.astype(int), i.astype(int)]; fib = np.where(w == 0, noise(1, (14, .7)), noise(1, (.7, 14)))
c = mix([.62, .46, .26], [.80, .65, .42], t * .5 + fib * .6); c = mix(c, [.38, .28, .17], np.clip(f1 * 1.6 - .7, 0, .6)); c *= np.clip(.35 + seam * 9, 0, 1)[..., None]; save('bilik', c, G(h * .6 + fib * .1, 1), 22)
# papan kayu tua, tegak
k = 6; a = x * k; i = np.floor(a).astype(int); u = a % 1; sh = rng.random(k)[i]; gr = noise(1, (60, 1.1)); gr2 = noise(1, (120, 5)); c = mix([.30, .20, .13], [.55, .40, .27], np.clip(gr * .7 + gr2 * .4 + sh * .35 - .25, 0, 1)); gap = np.minimum(u, 1 - u); c *= np.clip(.15 + gap * 28, 0, 1)[..., None]; save('papan', c, G(np.clip(gap * 12, 0, 1) + gr * .3, .9), 16)
# semen lantai/gang
c = mix([.56, .54, .50], [.70, .67, .62], f3 * .6 + f1 * .4) * (.9 + .16 * fine)[..., None]; crack = np.exp(-(np.abs(f1 - .5) / .0025) ** 2); c = mix(c, [.44, .36, .26], np.clip(f2 * 2 - 1.1, 0, .6)) * (1 - .5 * crack)[..., None]; save('semen', c, G(fine * .12 + f3 * .4 - crack * .3, .8), 10)
# tanah merah lapangan
peb = np.clip(noise(3) * 2.4 - 1.55, 0, 1); c = mix([.50, .28, .17], [.70, .44, .28], f1 * .5 + f3 * .6); c = mix(c, [.62, .50, .38], peb * .7) * (.84 + .3 * fine)[..., None]; save('merah', c, G(f3 * .7 + peb * .5 + fine * .1, .9), 13)
# lumpur sawah
c = mix([.22, .16, .10], [.36, .27, .18], f2 * .6 + f3 * .5); save('lumpur', c, G(f3 + f2, 2), 14, size=512)
# awan: kepadatan dalam skala abu
cl = np.clip((fbm(170) - .47) * 3.4, 0, 1) * (.55 + .45 * fbm(30)); Image.fromarray((np.clip(cl, 0, 1) * 255).astype('u1')).save(f'{O}/awan.jpg', quality=85)
# daun pisang (alfa) dan pelepah kelapa
H, Wd = 1024, 256; yy, xx = np.mgrid[0:H, 0:Wd]; yy = yy / H; xx = xx / Wd - .5; width = .47 * np.sin(np.clip(yy * 1.02 + .02, 0, 1) * np.pi) ** .42; vein = np.sin((yy * 95 - np.abs(xx) * 24) * 2 * np.pi); n = G(rng.random((H, Wd)), (2, 9)); n = (n - n.min()) / np.ptp(n)
c = mix([.16, .33, .07], [.42, .60, .16], n * .5 + .3 + vein * .1); rib = np.exp(-(xx / .022) ** 2); c = mix(c, [.72, .74, .38], rib); br = np.clip((np.abs(xx) - width + .035) / .035, 0, 1) * (n > .4); c = mix(c, [.50, .36, .15], br * .8)
tear = np.zeros((H, Wd), bool)
for _ in range(26): p = rng.uniform(.08, .95); s = rng.choice([-1, 1]); d = rng.uniform(.05, .36); w = rng.uniform(.002, .007); tear |= (np.sign(xx) == s) & (np.abs(xx) > .47 - d) & (np.abs(yy - p - np.abs(xx) * .25) < w * (np.abs(xx) - .47 + d) / d)
al = (np.abs(xx) < width) & ~tear; Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255).astype('u1')).save(f'{O}/pisang.webp', quality=86)
c = np.zeros((H, Wd, 3)) + [.30, .42, .14]; al = np.abs(xx) < .02 * (1.3 - yy)
for i in range(52):
    p = i / 52; L = .47 * np.sin(min(1, p * 1.05 + .12) * np.pi) ** .55
    for s in (-1, 1): q = np.abs(yy - p - .012 * s * 0 - np.abs(xx) * .16 - .01 * np.sin(np.abs(xx) * 7)) < .0068 * (1 - np.abs(xx) / (L + 1e-3)).clip(0) ** .5; q &= (np.sign(xx) == s) & (np.abs(xx) < L); al |= q; c[q] = np.array([.24, .38, .10]) * rng.uniform(.7, 1.5)
c = mix(c, [.62, .55, .26], np.exp(-(xx / .016) ** 2)); Image.fromarray((np.dstack([np.clip(c, 0, 1), al]) * 255).astype('u1')).save(f'{O}/kelapa.webp', quality=86)

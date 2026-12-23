# Menyusun versi web app (PWA) yang mandiri: semua berkas satu folder, tanpa CDN. Pakai: python3 tools/pwa.py <three/> <folder font> <keluar/>
import sys, os, re, shutil, json, hashlib, subprocess
THREE, FONT, OUT = sys.argv[1:4]; A = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); shutil.rmtree(OUT, ignore_errors=True); os.makedirs(OUT)
def salin(src, dst): os.makedirs(os.path.dirname(f'{OUT}/{dst}'), exist_ok=True); shutil.copy(src, f'{OUT}/{dst}')
for f in os.listdir(f'{A}/src'):
    if f != 'contoh.js': salin(f'{A}/src/{f}', f'src/{f}')
TAK = {f'{n}.json' for n in ('asep', 'ucup', 'eneng', 'ujang', 'siti', 'dede', 'mang', 'imas')}; TEK = re.compile(r'^(badan_|kaos_|kulit_|mata|bulu|rambut_)')
for r, _, L in os.walk(f'{A}/aset'):
    for f in L:
        p = os.path.relpath(f'{r}/{f}', A)
        if f in TAK or (r.endswith('tekstur') and TEK.match(f)): continue
        salin(f'{A}/{p}', p)
# three.js dan tambahannya, cuma yang dipakai
def modul(p, seen=set()):
    if p in seen: return
    seen.add(p); salin(f'{THREE}/{p}', 'pustaka/' + p)
    for m in re.findall(r'''from\s*['"](\.[^'"]+)['"]''', open(f'{THREE}/{p}').read()): modul(os.path.normpath(os.path.join(os.path.dirname(p), m)))
modul('build/three.module.min.js')
for f in os.listdir(f'{A}/src'):
    for m in re.findall(r"from 'three/addons/([^']+)'", open(f'{A}/src/{f}').read()): modul('examples/jsm/' + m)
salin(f'{THREE}/LICENSE', 'pustaka/LISENSI-three.txt')
css = ''
for n, w, f in (('Figtree', '300 900', 'figtree.woff2'), ('Grandstander', '900', 'grandstander.woff2'), ('Shrikhand', '400', 'shrikhand.woff2')): salin(f'{FONT}/{f}', 'huruf/' + f); css += f"@font-face{{font-family:{n};font-weight:{w};font-display:swap;src:url(../huruf/{f}) format('woff2')}}\n"
os.makedirs(f'{OUT}/css'); open(f'{OUT}/css/gaya.css', 'w').write(css + open(f'{A}/css/gaya.css').read() + '''
#unduh{width:auto!important;padding:4px 16px 0!important;border-radius:23px!important;font:900 17px/1 Grandstander,sans-serif!important;color:var(--tua)}#unduh::before{display:none}body:not([data-mode=menu]) #unduh{display:none!important}
#pasang{position:fixed;z-index:20;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,calc(100vw - 32px));background:var(--kertas);color:var(--tua);border:5px solid var(--tua);border-radius:22px;box-shadow:0 10px 0 #1d0c06b0,0 0 0 100vmax #2b140b80;padding:22px;display:flex;flex-wrap:wrap;gap:14px}#pasang p{width:100%;font-weight:600;font-size:17px}
#pasang button{min-height:48px;padding:0 20px;border-radius:12px;background:#ecd6ae;box-shadow:0 0 0 3px var(--tua),0 5px 0 3px var(--tua)}#pasang .ya{flex:1;background:linear-gradient(#ffd84a,#ff9d14);font:900 20px/1 Grandstander,sans-serif}
''')
for f in ('pwa.js',): salin(f'{A}/tools/pwa/{f}', f)
h = open(f'{A}/index.html').read(); h = re.sub(r'<link rel="preconnect".*?>\n?', '', h); h = re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n?', '', h); h = re.sub(r'<meta name="claude:search"[^>]*>', '<meta name="description" content="Tujuh permainan anak kampung Sunda dalam satu game: bola sawah, voli, balap renang, ucing sumput, ngadu kaleci, langlayangan, popolisian.">', h)
h = re.sub(r'<link rel="preconnect"[^>]*>', '', h).replace('https://cdn.jsdelivr.net/npm/three@0.180.0/build/', './pustaka/build/').replace('https://cdn.jsdelivr.net/npm/three@0.180.0/examples/', './pustaka/examples/')
h = h.replace('</head>', '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#a8441f"><link rel="icon" href="ikon/ikon-192.png"><link rel="apple-touch-icon" href="ikon/ikon-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Kaulinan"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n</head>').replace('</body>', '<script type="module" src="pwa.js"></script>\n</body>')
assert 'https://' not in re.sub(r'xmlns="[^"]*"', '', h).replace('http://www.w3.org', ''), re.findall(r'https://[^"\' ]+', h); open(f'{OUT}/index.html', 'w').write(h)
for f in os.listdir(f'{A}/tools/pwa'):
    if f.endswith('.png'): salin(f'{A}/tools/pwa/{f}', 'ikon/' + f)
json.dump(dict(id='./', name='Kaulinan Barudak', short_name='Kaulinan', description='Tujuh permainan anak kampung Sunda dalam satu game 3D.', lang='id', start_url='./', scope='./', display='fullscreen', display_override=['fullscreen', 'standalone'], orientation='any', background_color='#a8441f', theme_color='#a8441f', categories=['games', 'kids'], icons=[dict(src='ikon/ikon-192.png', sizes='192x192', type='image/png'), dict(src='ikon/ikon-512.png', sizes='512x512', type='image/png'), dict(src='ikon/ikon-topeng-512.png', sizes='512x512', type='image/png', purpose='maskable')], screenshots=[dict(src='ikon/layar-lebar.png', sizes='1280x720', type='image/png', form_factor='wide'), dict(src='ikon/layar-tegak.png', sizes='720x1280', type='image/png', form_factor='narrow')]), open(f'{OUT}/manifest.webmanifest', 'w'), indent=1)
L = []
for r, _, fs in os.walk(OUT):
    for f in fs:
        p = os.path.relpath(f'{r}/{f}', OUT)
        if 'layar-' in p or p.endswith('.txt'): continue
        L.append(['./' + p, hashlib.sha1(open(f'{r}/{f}', 'rb').read()).hexdigest()[:10]])
L.sort(); v = hashlib.sha1(json.dumps(L).encode()).hexdigest()[:10]; open(f'{OUT}/sw.js', 'w').write(open(f'{A}/tools/pwa/sw.js').read().replace('@@VERSI@@', v).replace('@@BERKAS@@', json.dumps(L, separators=(',', ':'))))
open(f'{OUT}/.nojekyll', 'w').close(); open(f'{OUT}/_headers', 'w').write('/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n')
print(len(L), 'berkas', round(sum(os.path.getsize(f'{OUT}/{p[2:]}') for p, _ in L)/1e6, 1), 'MB versi', v)

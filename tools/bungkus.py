# GLB -> JSON base64 (link publik tidak melayani .glb). python bungkus.py <folder>
import sys, json, base64
for n in 'ucup asep eneng ujang siti dede mang imas'.split(): open(f'aset/{n}.json', 'w').write(json.dumps({'data': base64.b64encode(open(f'{sys.argv[1]}/{n}.glb', 'rb').read()).decode()}))

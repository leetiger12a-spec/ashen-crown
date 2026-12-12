# Poly Haven 1K glTF 받기: python3 tools/art/props/fetch.py <작업폴더>  (api.polyhaven.com, dl.polyhaven.org 허용 필요)
import json, os, sys, subprocess
out = sys.argv[1]; items = json.load(open(os.path.join(os.path.dirname(__file__), 'props.json')))['items']
for it in items:
    s = it['src']; d = os.path.join(out, 'src', s); os.makedirs(os.path.join(d, 'textures'), exist_ok=True)
    f = json.loads(subprocess.run(['curl', '-s', '-m', '30', f'https://api.polyhaven.com/files/{s}'], capture_output=True, check=True).stdout)
    g = f['gltf']['1k']['gltf']
    subprocess.run(['curl', '-s', '-m', '60', '-o', os.path.join(d, f'{s}.gltf'), g['url']], check=True)
    for k, v in g['include'].items(): subprocess.run(['curl', '-s', '-m', '60', '-o', os.path.join(d, k), v['url']], check=True)
    print(s, 'ok')

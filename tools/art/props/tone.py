# 소품 그림을 게임 화면에 맞춤: 512 로 줄이고, 바탕색(diff)은 평균 밝기를 예전 대체물 색 밝기에, 색은 절반쯤 그쪽으로,
# 채도·대비는 조금 낮춤(바닥 그림 apply_tiles.py 와 같은 생각). python3 -I tools/art/props/tone.py <작업폴더>
import json, os, sys, glob
import numpy as np
from PIL import Image
out = sys.argv[1]; items = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'props.json')))['items']
S, MIX, CON, SAT = 512, .5, .85, .8
lum = lambda c: c @ np.array([.2126, .7152, .0722])
for it in items:
    s = it['src']; src = os.path.join(out, 'src', s, 'textures'); dst = os.path.join(out, 'tex', s); os.makedirs(dst, exist_ok=True)
    t = np.array([int(it['tone'][i:i + 2], 16) for i in (0, 2, 4)]) / 255.
    for p in glob.glob(os.path.join(src, '*.jpg')):
        im = Image.open(p).convert('RGB').resize((S, S), Image.LANCZOS); n = os.path.basename(p)
        if '_diff_' in n and 'glass' not in n and 'flame' not in n:
            a = np.asarray(im).astype(np.float32) / 255.; m = a.reshape(-1, 3).mean(0)
            want = (1 - MIX) * m + MIX * t; want *= lum(t) / max(lum(want), 1e-4)
            a = (a - m) * CON + m; a = a * (want / np.maximum(m, 1e-4))
            g = lum(a)[..., None]; a = g + (a - g) * SAT
            im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
            print(s, 'mean', np.round(m * 255).astype(int), '->', np.round(np.asarray(im).reshape(-1, 3).mean(0)).astype(int))
        im.save(os.path.join(dst, n), quality=82)

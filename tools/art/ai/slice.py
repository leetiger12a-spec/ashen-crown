# AI 2x2 격자 → 칸 4개 자동 분리(밝은 틈·테두리 제외) → 64px 아이콘(얇은 검정 테두리)
import json, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
m = json.load(open('manifest.json')); os.makedirs('out', exist_ok=True); os.makedirs('big', exist_ok=True)
def tile_box(a, x0, y0, x1, y1):
    sub = a[y0:y1, x0:x1].astype(int); g = sub.mean(2); sat = sub.max(2) - sub.min(2)
    bad = (g > 200) & (sat < 25)   # 흰 틈
    rows = np.where((~bad).mean(1) > .6)[0]; cols = np.where((~bad).mean(0) > .6)[0]
    return x0 + cols[0], y0 + rows[0], x0 + cols[-1], y0 + rows[-1]
for g, ids in m.items():
    im = Image.open(g + '.webp').convert('RGB'); W, H = im.size; a = np.asarray(im)
    for k, id_ in enumerate(ids):
        if not id_: continue
        cx, cy = k % 2, k // 2; bx = tile_box(a, cx * W // 2, cy * H // 2, (cx + 1) * W // 2, (cy + 1) * H // 2)
        x0, y0, x1, y1 = bx; s = min(x1 - x0, y1 - y0); ins = int(s * .035)   # 그림 속 테두리 살짝 깎음
        t = im.crop((x0 + ins, y0 + ins, x0 + s - ins, y0 + s - ins)).resize((256, 256), Image.LANCZOS)
        t.save(f'big/{id_}.png')
        o = t.resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 0)); d = ImageDraw.Draw(o); d.rectangle([0, 0, 63, 63], outline=(0, 0, 0), width=2)
        o.save(f'out/{id_}.png')
print(len(os.listdir('out')))

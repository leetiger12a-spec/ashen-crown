# icons_wep.py 렌더 → src/assets/icons/<bow|staff>_<id>.webp(어두운 틀 + 무기 색 배경), src/assets/loot 에 투명 그림도
import sys, json, os
from PIL import Image, ImageFilter, ImageEnhance
import numpy as np
D = sys.argv[1]; BOSS = 'boss' in sys.argv[2:]; ONLY = os.environ.get('ONLY', '').split(',') if os.environ.get('ONLY') else None;   # boss: 보스 무기 21종만(icons_stick.ts 로 찍은 것)
A = 'src/assets'; BASE = {'dagger': (96, 34, 20), 'sword': (30, 62, 120), 'great': (70, 82, 110), 'ember': (120, 34, 8)}
yy, xx = np.mgrid[0:256, 0:256]; r = np.clip(np.hypot(xx - 128, yy - 128) / 181, 0, 1)[..., None]
if 'shape' in sys.argv[2:]:   # 239 모양 그림: <t>_<id>-<l|m|h>.png 있는 것만
    C = dict(json.load(open(os.path.join(os.path.dirname(__file__), 'wep/wep.json'))))
    for f in sorted(os.listdir(D)):
        if not f.endswith('.png') or f[:4] not in ('bow_', 'staf'): continue
        im = Image.open(f'{D}/{f}').convert('RGBA').resize((256, 256), Image.LANCZOS); h = np.array([int(C[f[:-4].split('_')[1].split('-')[0]][k:k + 2], 16) for k in (1, 3, 5)], float); col = (h / h.max()) ** 2.6 * 125
        bg = Image.fromarray(np.uint8(np.clip(col * (1.15 - r) + 8, 0, 255))).convert('RGBA'); gl = Image.new('RGBA', im.size, (*[int(v) for v in np.clip(h * .5 + 90, 0, 255)], 0)); gl.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .55)))
        o = Image.alpha_composite(Image.alpha_composite(bg, gl), im).convert('RGB'); q = Image.new('RGB', (256, 256), (6, 5, 5)); q.paste(o.crop((8, 8, 248, 248)), (8, 8))
        ImageEnhance.Contrast(q.resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 70, 0))).enhance(1.08).save(f'{A}/icons/{f[:-4]}.webp', quality=84, method=6)
        im.resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 70, 0)).save(f'{A}/loot/{f[:-4]}.webp', quality=80, method=6, alpha_quality=80)
    sys.exit()
for t in ('sword', 'bow', 'staff') if ONLY else ('bow', 'staff'):   # ONLY=hesb: 그 무기만, 검까지(sword_<id>.png → <id>.webp)
    for i, c in json.load(open(os.path.join(os.path.dirname(__file__), 'wep/wep.json'))):
        if (BOSS and i in BASE) or (ONLY and i not in ONLY): continue
        N = i if t == 'sword' else f'{t}_{i}'
        im = Image.open(f'{D}/{t}_{i}.png').convert('RGBA').resize((256, 256), Image.LANCZOS)
        h = np.array([int(c[k:k + 2], 16) for k in (1, 3, 5)], float); col = np.array(BASE[i], float) if i in BASE else (h / h.max()) ** 2.6 * 125
        bg = Image.fromarray(np.uint8(np.clip(col * (1.15 - r) + 8, 0, 255))).convert('RGBA')
        gl = Image.new('RGBA', im.size, (*[int(v) for v in np.clip(h * .5 + 90, 0, 255)], 0)); gl.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .55)))
        o = Image.alpha_composite(Image.alpha_composite(bg, gl), im).convert('RGB'); q = Image.new('RGB', (256, 256), (6, 5, 5)); q.paste(o.crop((8, 8, 248, 248)), (8, 8))
        ImageEnhance.Contrast(q.resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 70, 0))).enhance(1.08).save(f'{A}/icons/{N}.webp', quality=88, method=6)
        im.resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 70, 0)).save(f'{A}/loot/{N}.webp', quality=86, method=6, alpha_quality=90)

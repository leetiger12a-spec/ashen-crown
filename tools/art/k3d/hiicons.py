# 208 가방 그림 마무리: hiicons.ts 의 투명 그림에 단계 색 배경을 깔아 icons, 투명한 채로 loot. 로브·경갑은 비슷한 기존 그림의 빛깔을 바꿔 대신함(대역)
# 사용: python3 tools/art/k3d/hiicons.py <hiicons.ts 결과 폴더> [단계…] (비우면 모두)
import sys, colorsys, numpy as np
from PIL import Image, ImageFilter
D = sys.argv[1]; T = {'crm': (200, 24, 44), 'gla': (90, 170, 230), 'pht': (30, 170, 120), 'drd': (120, 50, 210), 'drc': (220, 140, 30), 'phx': (240, 90, 20), 'csm': (90, 80, 220), 'aeo': (24, 150, 136), 'imm': (20, 130, 74)}
BASE = {'crm': 'obsp', 'gla': 'rimep', 'pht': 'silentp', 'drd': 'voidp', 'drc': 'sunp', 'phx': 'flamep', 'csm': 'starp', 'aeo': 'sunp', 'imm': 'obsp'}
def bg(c, k=1.):
    y, x = np.mgrid[0:64, 0:64]; r = np.hypot(x - 31.5, y - 28) / 44; v = np.clip(1.05 - r, .12, 1)[..., None] * np.array(c) * .62 * k; e = np.minimum.reduce([x, y, 63 - x, 63 - y])[..., None]; v = np.where(e < 1, 8, v); return Image.fromarray(np.clip(v, 0, 255).astype('uint8')).convert('RGBA')
def out(n, im, c):
    im.save(f'src/assets/loot/{n}.webp', quality=82, method=6); b = bg(c); sh = Image.new('RGBA', (64, 64)); a = im.split()[3].filter(ImageFilter.GaussianBlur(2)); sh.paste((0, 0, 0, 170), (0, 0), a.point(lambda v: v * 2 // 3)); b.alpha_composite(sh, (1, 2)) if False else b.alpha_composite(sh); b.alpha_composite(im); b.convert('RGB').save(f'src/assets/icons/{n}.webp', quality=82, method=6)
def tint(im, c, k):
    a = np.asarray(im.convert('RGBA')).astype(float) / 255; l = (a[..., :3] @ [.3, .59, .11])[..., None]; h, s, _ = colorsys.rgb_to_hsv(*[v / 255 for v in c]); full = np.array(colorsys.hsv_to_rgb(h, s, 1)); t = np.where(l < .5, full * l * 2, 1 - (1 - full) * (1 - l) * 2 * .9); m = np.clip(t * k + a[..., :3] * (1 - k), 0, 1); return Image.fromarray((np.dstack([m, a[..., 3:]]) * 255).astype('uint8'))
for i, (k, c) in enumerate(T.items()):
    if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
    for p, s in (('', 'b'), ('staff_', 'b'), ('bow_', 'b'), ('', 'a'), ('', 'r'), ('', 'n')):
        im = Image.open(f'{D}/{p}{k}{s}.png').convert('RGBA'); bx = im.getbbox(); im = im.crop(bx); q = 60 / max(im.size); im = im.resize((max(1, round(im.size[0] * q)), max(1, round(im.size[1] * q))), Image.LANCZOS); f = Image.new('RGBA', (64, 64)); f.alpha_composite(im, ((64 - im.size[0]) // 2, (64 - im.size[1]) // 2)); out(f'{p}{k}{s}', f, c)
    for p in ('robe', 'lite'): out(f'{p}_{k}a', tint(Image.open(f'src/assets/loot/{p}_{BASE[k]}.webp'), c, .62), c)

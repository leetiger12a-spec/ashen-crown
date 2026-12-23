# title_heroes.ts 가 찍은 검은·흰 배경 두 장 → 투명 그림. 사용: python3 tools/art/title_heroes.py <폴더> <이름(직업_무기_갑옷)> <나갈 파일>
import sys, numpy as np
from PIL import Image
d, n, out = sys.argv[1:4]
B, W = (np.asarray(Image.open(f'{d}/{n}_{i}.webp').convert('RGB')).astype(float) for i in (0, 1))
a = np.clip(1 - (W - B).mean(2) / 255, 0, 1); a[a < .04] = 0; c = np.clip(B / np.maximum(a, .02)[..., None], 0, 255)
im = Image.fromarray(np.dstack([c, a * 255]).astype('uint8'), 'RGBA'); im = im.crop(im.getbbox()); h = 760; im.resize((round(im.width * h / im.height), h), 3).save(out, quality=86, method=6); print(n, im.size)
# 네 장이 다 있으면 대표 그림(첫 화면)도 다시 만듦
import os
from PIL import ImageFilter, ImageEnhance
T = os.path.dirname(out)
if all(os.path.exists(f'{T}/{k}.webp') for k in ('bg', 'knight', 'lord', 'archer', 'mage')):
    o = Image.open(f'{T}/bg.webp').convert('RGBA')
    for k, x, y, h, f in (('archer', 1330, 852, 520, 0), ('mage', 258, 856, 560, 0), ('lord', 1080, 884, 650, 0), ('knight', 500, 884, 640, 0)):   # 발 가운데 x, 발 y, 키
        a = Image.open(f'{T}/{k}.webp').convert('RGBA'); a = a.resize((round(a.width * h / a.height), h), 3); al = np.asarray(a)[..., 3]; foot = np.where(al[int(h * .93):].max(0) > 60)[0].mean(); X, Y = int(x - foot), y - h
        s = Image.new('RGBA', o.size); s.paste(Image.new('RGBA', (240, 34), (0, 0, 0, 210)), (x - 120, y - 22)); o.alpha_composite(s.filter(ImageFilter.GaussianBlur(16)))
        c = np.asarray(a).astype(float); g = np.linspace(1, .62, h)[:, None, None]; c[..., :3] = np.clip(c[..., :3] * g * [1.04, .96, .94], 0, 255)   # 아래로 갈수록 어둡고 조금 따뜻하게
        side = 1 if x < 800 else -1; m = al.astype(float); rim = np.clip(m - np.roll(m, -5 * side, 1), 0, 255) / 255 * .75; c[..., :3] = c[..., :3] * (1 - rim[..., None]) + np.array([255, 150, 80]) * rim[..., None]; q = Image.fromarray(c.astype('uint8'), 'RGBA'); o.paste(q, (X, Y), q)
    o.convert('RGB').save(f'{T}/key.webp', quality=82, method=6)

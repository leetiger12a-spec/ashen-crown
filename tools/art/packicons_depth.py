# 지하던전 물건 그림 묶기: 바닥용(투명) src/assets/loot, 가방용(어두운 바탕에 물건 빛) src/assets/icons. python3 tools/art/packicons_depth.py <폴더>
import sys, glob, os
import numpy as np
from PIL import Image, ImageFilter
TINT = dict(sshard=(120, 84, 190), dkey=(150, 110, 50), vscale=(170, 100, 40), rcoin=(100, 112, 130), rmedal=(150, 70, 40), rcuff=(70, 110, 92), rspore=(110, 128, 48), rsigil=(70, 120, 160), rslag=(160, 70, 30), rcrown=(120, 90, 140), ocoin=(132, 104, 62), **{f'soul{k}{n}': c for k, c in dict(r=(150, 50, 36), b=(40, 84, 160), g=(40, 130, 72)).items() for n in (1, 2, 3)})
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA')
    # 쇠붙이답게: 어두운 데는 더 눌러 깊이를 주고 빛깔을 조금 가라앉힘
    if n != 'sshard' and n[:4] != 'soul':
        q = np.asarray(im).astype(float) / 255; c = q[..., :3]; g = c.mean(-1, keepdims=True); c = g + (c - g) * .86; c = np.clip(c ** 1.7 * 1.12, 0, 1); im = Image.fromarray(np.uint8(np.dstack([c, q[..., 3:]]) * 255))
    if n[:4] == 'soul':   # 보석: 어두운 면을 눌러 면이 또렷하게
        q = np.asarray(im).astype(float) / 255; c = np.clip(q[..., :3], 0, 1) ** 1.8; g = c.mean(-1, keepdims=True); c = np.clip(g + (c - g) * 1.1, 0, 1); im = Image.fromarray(np.uint8(np.dstack([c, q[..., 3:]]) * 255))
    sharp = lambda i: i.resize((64, 64), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.6, 70, 0))
    sharp(im).save(f'src/assets/loot/{n}.webp', lossless=True)
    y, x = np.mgrid[0:512, 0:512] / 255.5 - 1; d = np.clip(1 - np.hypot(x, y + .1) / 1.25, 0, 1)[..., None] ** 1.5
    bg = np.array([20, 18, 20]) + np.array(TINT[n]) * .55 * d; out = Image.fromarray(np.uint8(np.clip(bg, 0, 255))).convert('RGBA')
    s = im.resize((456, 456), Image.LANCZOS); sh = Image.new('RGBA', s.size, (0, 0, 0, 0)); sh.putalpha(s.getchannel('A').point(lambda a: int(a * .65))); sh = sh.filter(ImageFilter.GaussianBlur(9)); out.alpha_composite(sh, (34, 40)); out.alpha_composite(s, (28, 28))
    sharp(out.convert('RGB')).save(f'src/assets/icons/{n}.webp', lossless=True)

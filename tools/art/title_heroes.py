# title_heroes.ts 가 찍은 검은·흰 배경 두 장 → 투명 그림. 사용: python3 tools/art/title_heroes.py <폴더> <이름(직업_무기_갑옷)> <나갈 파일>
import sys, numpy as np
from PIL import Image
d, n, out = sys.argv[1:4]
B, W = (np.asarray(Image.open(f'{d}/{n}_{i}.webp').convert('RGB')).astype(float) for i in (0, 1))
a = np.clip(1 - (W - B).mean(2) / 255, 0, 1); a[a < .04] = 0; c = np.clip(B / np.maximum(a, .02)[..., None], 0, 255)
im = Image.fromarray(np.dstack([c, a * 255]).astype('uint8'), 'RGBA'); im = im.crop(im.getbbox()); h = 760; im.resize((round(im.width * h / im.height), h), 3).save(out, quality=86, method=6); print(n, im.size)

# 3D 주인공 렌더(LAYERS=1, RES 640) → 게임 시트 조각(4방향 × 6칸 = 3840×2560, 휴대폰 최대 텍스처 4096 안)
# 겹: body(판금 포함 원래 색, 큰 칸은 갑옷 색을 덧칠하지 않으므로 합침) / w0(검 → 회색 ×WK, 무기 색 곱하기용)
# 시트: 기본(대기 4칸) · x(피격 1 + 사망 3) · m(걷기 N) · a(공격 N) → <직업>_<시트><겹>-r<행>c<열>.webp
# 사용: python3 pack640.py <렌더폴더> <저장소 assets/hero> <직업>   (MISSING=1: 없는 칸은 비움, 시험용)
import sys, os, glob, numpy as np
from PIL import Image
G, O, CLS = sys.argv[1:4]; C, TR, TC, WK = int(os.environ.get('C', 640)), 4, 6, float(os.environ.get('WK', 1.35))
def gray(a, k):
    o = a.copy(); l = (a[..., :3] @ [.299, .587, .114]) * k; o[..., 0] = o[..., 1] = o[..., 2] = np.clip(l, 0, 255); return o
def frame(ly, an, d, f):
    p = f'{G}/{"body" if ly == "body" else "w"}_{an}_d{d}_f{f}.png'
    if not os.path.exists(p):
        if os.environ.get('MISSING'): return Image.new('RGBA', (C, C))
        raise SystemExit(f'없음 {p}')
    im = Image.open(p).convert('RGBA')
    if im.size != (C, C): im = im.resize((C, C), Image.LANCZOS)
    return im if ly == 'body' else Image.fromarray(gray(np.array(im).astype(float), WK).astype(np.uint8), 'RGBA')
def count(an):
    n = 0
    while os.path.exists(f'{G}/body_{an}_d0_f{n}.png'): n += 1
    return n
SH = {'': [('idle', f) for f in range(4)], 'x': [('hit', 0)] + [('die', f) for f in range(3)],
      'm': [('walk', f) for f in range(count('walk'))], 'a': [('atk', f) for f in range(count('atk'))]}
for old in glob.glob(f'{O}/{CLS}_*.webp'): os.remove(old)
tot = 0
for p, cols in SH.items():
    for ly in ('body', 'w0'):
        for r in range(8 // TR):
            for c in range((len(cols) + TC - 1) // TC):
                cc = cols[c * TC:(c + 1) * TC]; sh = Image.new('RGBA', (C * len(cc), C * TR))
                for dd in range(TR):
                    for k, (an, f) in enumerate(cc): sh.paste(frame(ly, an, r * TR + dd, f), (k * C, dd * C))
                fn = f'{O}/{CLS}_{p}{ly}-r{r}c{c}.webp'; sh.save(fn, 'WEBP', quality=80, method=6); tot += os.path.getsize(fn)
print('합계 바이트', tot, '파일', len(glob.glob(f'{O}/{CLS}_*.webp')))

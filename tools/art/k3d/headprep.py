# 허깅페이스 TRELLIS.2 에 넣을 머리 그림을 만들고 점검한다(한도를 쓰지 않음).
# 왜: generate_3d 를 직접 부르면 그 Space 의 배경 제거(preprocess_image)가 돌지 않고(preprocess_image=False),
#     투명도도 버리고 색만 읽는다(convert('RGB')). 배경이 남으면 네모 상자가 된다(2026-12-25 실패).
#     그래서 preprocess_image 와 같은 결과(물체에 꼭 맞춘 정사각형, 배경은 완전한 검정, 불투명 RGB)를 미리 만든다.
# 만들기: python headprep.py make <배경 지운 RGBA.png> <나갈.png> [옷을 지울 시작 높이 0~1]
# 점검:   python headprep.py check <그림 파일>   (어긋나면 종료 코드 1 → 변환을 부르지 말 것)
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

def make(src, out, cut=None):
    a = np.array(Image.open(src).convert('RGBA')); A = a[..., 3]; h, w = A.shape; keep = A > 8
    if cut is not None:   # 두건·목도리 아래 어두운 옷(아래 가장자리에 이어진 것)만 지움: 잘린 어깨가 판이 되지 않게
        c = nd.gaussian_filter(a[..., :3].astype(float), (1.5, 1.5, 0)); L = c.mean(2); brown = (c[..., 0] - c[..., 2] > 5) & (L < 100)
        d = keep & ((L < 48) | brown); d[:int(h * cut)] = False
        l, _ = nd.label(d); b = np.isin(l, list(set(l[-3:].ravel()) - {0})); keep &= ~nd.binary_dilation(b, iterations=3)
    keep = nd.binary_opening(keep, iterations=2); l, n = nd.label(keep)
    keep = nd.binary_fill_holes(l == np.argmax(nd.sum(keep, l, range(1, n + 1))) + 1)
    al = np.minimum(A / 255, nd.gaussian_filter(keep.astype(float), .8)); al[al < .04] = 0
    ys, xs = np.where(al > .8); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2; s = max(np.ptp(xs), np.ptp(ys)) + 1
    rgb = Image.fromarray((a[..., :3] * al[..., None]).astype(np.uint8)); x0, y0 = round(cx - s / 2), round(cy - s / 2)
    rgb.crop((x0, y0, x0 + s, y0 + s)).resize((1024, 1024), Image.LANCZOS).save(out)

def check(p):
    im = Image.open(p); a = np.array(im.convert('RGB')).max(2); h, w = a.shape; bad = []; q = h // 12
    if im.mode != 'RGB': bad.append(f'불투명 RGB 가 아님({im.mode}): 투명도는 버려짐')
    if h != w or h < 768: bad.append(f'정사각형 768 이상이 아님({w}x{h})')
    for n, r in {'왼쪽 위': a[:q, :q], '오른쪽 위': a[:q, -q:], '왼쪽 아래': a[-q:, :q], '오른쪽 아래': a[-q:, -q:]}.items():
        if r.max() > 6: bad.append(f'{n} 모서리에 배경이 남음(밝기 {r.max()})')
    m = a > 6; ys, xs = np.where(m)
    if len(ys) == 0: return ['그림이 비었음']
    if max(np.ptp(xs) / w, np.ptp(ys) / h) < .9: bad.append('물체가 화면에 꼭 맞지 않음')
    f = m.mean()
    if not .3 < f < .8: bad.append(f'물체가 차지하는 넓이가 이상함({f:.2f})')
    for n, e in {'왼쪽': m[:, :3], '오른쪽': m[:, -3:], '아래': m[-3:].T, '위': m[:3].T}.items():
        r = e.any(1).mean()
        if r > .3: bad.append(f'{n} 가장자리에서 곧게 잘림({r:.0%})')
    l, n = nd.label(nd.binary_opening(m, iterations=2)); s = np.sort(nd.sum(m, l, range(1, n + 1)))[::-1]
    if n > 1 and s[1] > s[0] * .005: bad.append('떨어진 조각이 있음')
    return bad

if __name__ == '__main__':
    if sys.argv[1] == 'make': make(sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else None)
    b = check(sys.argv[3] if sys.argv[1] == 'make' else sys.argv[2]); print('불합격: ' + ' / '.join(b) if b else '합격'); sys.exit(bool(b))

"""화풍 유사도: 원작 게임 몬스터 그림과 우리 시트의 '화풍 지표'만 비교한다 (모양·색 조합은 비교하지 않음 — 오마쥬 원칙).
사용: python3 tools/art/stylesim.py <원작.png> <우리시트.webp> <칸px> <게임표시배율> [이름]
지표 6개(불투명 픽셀만): 밝기 평균, 채도 평균, 대비(밝기 표준편차), 색 수(32단계 양자화), 질감 거칠기(이웃 밝기 차), 해골 대비 키
지표별 유사도 = 1 - |a-b| / max(a,b), 전체 = 평균. 기준 90% (decisions.md 2026-12-07, 사용자 요청)
원작 그림은 보기 전용: 저장소에 넣지 않는다."""
import sys, os, colorsys
from PIL import Image

def metrics(im: Image.Image):
    im = im.convert('RGBA'); w, h = im.size; px = im.load()
    pts = [(x, y) for y in range(h) for x in range(w) if px[x, y][3] > 115]
    if not pts: return None
    L, Sat, cols, rough = [], [], set(), []
    lum = lambda p: (.299 * p[0] + .587 * p[1] + .114 * p[2]) / 255
    for x, y in pts:
        p = px[x, y]; l = lum(p); L.append(l)
        Sat.append(colorsys.rgb_to_hsv(p[0] / 255, p[1] / 255, p[2] / 255)[1])
        cols.add((p[0] // 32, p[1] // 32, p[2] // 32))
        if x + 1 < w and px[x + 1, y][3] > 115: rough.append(abs(l - lum(px[x + 1, y])))
        if y + 1 < h and px[x, y + 1][3] > 115: rough.append(abs(l - lum(px[x, y + 1])))
    n = len(L); mL = sum(L) / n
    ys = [y for _, y in pts]
    return {'밝기': mL, '채도': sum(Sat) / n, '대비': (sum((v - mL) ** 2 for v in L) / n) ** .5,
            '색 수': len(cols), '거칠기': sum(rough) / max(1, len(rough)), '키': max(ys) - min(ys) + 1}

def sim(a, b): return 1 - abs(a - b) / max(a, b, 1e-6)

if __name__ == '__main__':
    orig, ours, cell, scale = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
    name = sys.argv[5] if len(sys.argv) > 5 else ours
    o = metrics(Image.open(orig))
    fr = Image.open(ours).crop((cell, cell, 2 * cell, 2 * cell))   # 1번 방향 대기 프레임
    s = round(cell * scale); u = metrics(fr.resize((s, s), Image.BOX))   # 게임 화면 크기로 줄여 비교
    # 키는 절대 px 가 아니라 '해골 병사 대비 비율'로 비교 (두 게임의 화면 확대가 달라서). 해골: 원작 25.png, 우리 skel.webp
    import os
    ro = metrics(Image.open(os.path.join(os.path.dirname(orig), '25.png')))['키']
    sk = Image.open(os.path.join(os.path.dirname(ours), 'skel.webp')).crop((160, 160, 320, 320)); s2 = round(160 * .674)
    ru = metrics(sk.resize((s2, s2), Image.BOX))['키']
    o['키'] = o['키'] / ro; u['키'] = u['키'] / ru
    r = {k: sim(o[k], u[k]) for k in o}; skp = [x for x in os.environ.get("SKIP", "").split(",") if x]; rt = [v for k, v in r.items() if k not in skp]; tot = sum(rt) / len(rt)   # SKIP=키: 설계상 크기가 다른 대응 몬스터는 키 제외(10 설계서 7장)
    print(f"{name:8s} 전체 {tot * 100:5.1f}%  " + '  '.join(f"{k} {r[k] * 100:3.0f}%({o[k]:.2f}/{u[k]:.2f})" if isinstance(o[k], float) else f"{k} {r[k] * 100:3.0f}%({o[k]}/{u[k]})" for k in r))

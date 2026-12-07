"""주인공 화풍 유사도: 원작 게임 화면에서 오린 주인공 그림(여러 장 평균)과 우리 주인공(몸+갑옷+무기, 게임과 같은 색 물들임)을 비교.
사용: python3 tools/art/herosim.py <직업> <갑옷색#> <무기겹|-> <무기색#> <원작1.png> [원작2.png ...]   (원작 그림은 보기 전용, 저장소 밖)
지표 5개 = stylesim 의 키를 뺀 것. 원작 캡처는 화면 확대 배율을 몰라 키 비교 불가 → 우리 그림을 원작 키에 맞춰 줄여서 비교(해상도 영향 지표 공정하게)
환경변수 SHEET_DIR 로 다른 시트 폴더 지정 가능(보정 시험용)"""
import sys, os
from PIL import Image, ImageChops
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from stylesim import metrics, sim
cls, arm, wl, wc, *refs = sys.argv[1:]
D = os.environ.get('SHEET_DIR', 'src/assets/hero'); C = 128
def tint(im, col):
    c = tuple(int(col[i:i + 2], 16) for i in (1, 3, 5)); r, g, b, a = im.split()
    rgb = ImageChops.multiply(Image.merge('RGB', (r, g, b)), Image.new('RGB', im.size, c)); return Image.merge('RGBA', (*rgb.split(), a))
def layer(n, col=None):
    p = f'{D}/{cls}_{n}.webp'; im = Image.open(p).convert('RGBA'); return tint(im, col) if col else im
sheet = layer('body'); sheet.alpha_composite(layer('armor', arm))
if wl != '-': sheet.alpha_composite(layer(wl, wc))
O = [metrics(Image.open(r)) for r in refs]; o = {k: sum(m[k] for m in O) / len(O) for k in O[0]}
U = []
for d in (1, 2, 6, 7):   # 원작 캡처와 비슷한 비스듬한 방향 4개, 대기 첫 칸
    fr = sheet.crop((0, d * C, C, (d + 1) * C)); bb = fr.getchannel('A').point(lambda v: 255 if v > 115 else 0).getbbox()
    k = o['키'] / (bb[3] - bb[1]); s = max(1, round(C * k)); U.append(metrics(fr.resize((s, s), Image.BOX)))
u = {k: sum(m[k] for m in U) / len(U) for k in U[0]}
del o['키'], u['키']
r = {k: sim(o[k], u[k]) for k in o}; tot = sum(r.values()) / len(r)
print(f"{cls:8s} 전체 {tot * 100:5.1f}%  " + '  '.join(f"{k} {r[k] * 100:3.0f}%({o[k]:.2f}/{u[k]:.2f})" if isinstance(o[k], float) else f"{k} {r[k] * 100:3.0f}%({o[k]:.0f}/{u[k]:.0f})" for k in r))

# 새 3D 몬스터 시트를 게임에 넣을 때 sprites.ts 의 칸 크기·발 위치·배율·lay 를 맞춘다.
# 배율은 1m 당 화면 픽셀을 예전과 같게 둔다(예전 시트 카메라 2.9m, 3D 시트 OS=3.7m, 모델은 rig3d 가 1.86m 로 맞춤). tests/unit/sprites.test.ts 크기 시험과 같은 기준
# 사용: python3 swapmon.py <저장소> <id> <새 시트.webp> '<lay JSON>'   예전 시트는 git HEAD 에서 읽음(되돌리기 = 이 커밋 되돌리기)
import sys, re, json, subprocess, io
import numpy as np
from PIL import Image
REPO, ID, NEW, LAY = sys.argv[1], sys.argv[2], sys.argv[3], json.loads(sys.argv[4])
TS = f'{REPO}/src/render/sprites.ts'; src = open(TS).read()
m = re.search(rf"^  {ID}: \{{ url: new URL\('\.\./assets/{ID}\.webp', import\.meta\.url\)\.href, cell: (\d+), ax: ([\d.]+), ay: ([\w.]+), scale: ([\d.]+)(?:, lay: \{{[^}}]*\}})? \}},$", src, re.M)
if not m: raise SystemExit(f'sprites.ts 에 {ID} 줄 없음')
c0, ay0, s0 = int(m[1]), m[3], float(m[4])
if not re.match(r'^[\d.]+$', ay0): ay0 = re.search(rf"\b{ay0.split('.')[-1]}: ([\d.]+)", src)[1]
ay0 = float(ay0)
old = Image.open(io.BytesIO(subprocess.run(['git', '-C', REPO, 'show', f'HEAD:src/assets/{ID}.webp'], capture_output=True, check=True).stdout)).convert('RGBA')
new = Image.open(NEW).convert('RGBA'); c1 = new.height // 8
def box(im, c, col):   # 대기 첫 칸 8방향: (위, 아래) 불투명 행
    out = []
    for d in range(8):
        a = np.asarray(im.crop((col * c, d * c, col * c + c, d * c + c)))[..., 3] > 40
        r = np.where(a.any(1))[0]
        if len(r): out.append((r[0], r[-1]))
    return np.median([o[0] for o in out]), np.median([o[1] for o in out])
t0, _ = box(old, c0, 0); t1, b1 = box(new, c1, 0)
h0 = (ay0 * c0 - t0) * s0                         # 예전: 발 기준점에서 머리끝까지 화면 높이
OS0, OS1 = 2.9, float(__import__('os').environ.get('OS', 3.7))
ay1 = round((b1 + 1) / c1, 4); s1 = round(s0 * (c0 / OS0) / (c1 / OS1), 4)
h1 = (ay1 * c1 - t1) * s1
lay = '{ ' + ', '.join(f"{k}: {LAY[k]}" for k in ['idle', 'walk', 'atk', 'hit', 'die']) + ' }'
line = f"  {ID}: {{ url: new URL('../assets/{ID}.webp', import.meta.url).href, cell: {c1}, ax: .5, ay: {ay1}, scale: {s1}, lay: {lay} }},"
open(TS, 'w').write(src[:m.start()] + line + src[m.end():])
print(f'swap {ID}: cell {c0}->{c1} ay {ay0}->{ay1} scale {s0}->{s1} 화면 키 예전 {h0:.1f}px → 새 {h1:.1f}px')

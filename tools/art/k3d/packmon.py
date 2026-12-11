# 3D 몬스터 렌더(rig3d.py, LAYERS 없이) → 게임 몬스터 시트 1장: 행 = 방향 d0~d7, 열 = 대기→걷기→공격→피격→사망 (src/render/dir.ts Lay)
# 사용: python3 packmon.py <렌더폴더> <출력.webp> [칸 크기]   → 마지막 줄에 sprites.ts SHEETS 에 넣을 lay 를 출력
# 휴대폰 최대 텍스처 4096 을 넘는 폭은 게임(sprites.ts)이 열 묶음으로 잘라 올리므로 그대로 둔다. webp 한 변 최대 16383.
import sys, os, json
from PIL import Image
G, OUT = sys.argv[1], sys.argv[2]; C = int(sys.argv[3]) if len(sys.argv) > 3 else 256
def count(an):
    n = 0
    while os.path.exists(f'{G}/{an}_d0_f{n}.png'): n += 1
    return n
ORDER = ['idle', 'walk', 'atk', 'hit', 'die']; N = {a: count(a) for a in ORDER}
miss = [a for a in ORDER if N[a] == 0]
if miss: raise SystemExit(f'칸 없음: {miss} ({G})')
cols = sum(N.values())
if cols * C > 16383: raise SystemExit(f'폭 {cols * C} > 16383: 칸 크기를 줄일 것')
sh = Image.new('RGBA', (cols * C, 8 * C)); x = 0
for a in ORDER:
    for f in range(N[a]):
        for d in range(8):
            im = Image.open(f'{G}/{a}_d{d}_f{f}.png').convert('RGBA')
            if im.size != (C, C): im = im.resize((C, C), Image.LANCZOS)
            sh.paste(im, (x * C, d * C))
        x += 1
sh.save(OUT, 'WEBP', quality=int(os.environ.get('Q', 80)), method=6)
print('크기', sh.size, '바이트', os.path.getsize(OUT))
print('lay', json.dumps({'idle': N['idle'], 'walk': N['walk'], 'atk': N['atk'], 'hit': N['hit'], 'die': N['die']}))

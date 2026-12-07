"""화풍 보정값 찾기: packc.sh 와 같은 처리를 프레임 1장(idle_d1_f1)에 걸어 stylesim 점수가 가장 높은 BRI·SAT·CON·NOI·NC 를 좌표 하강으로 찾는다.
사용: python3 tools/art/styletune.py <원작.png> <프레임폴더> <칸px> <게임표시배율>  → 마지막 줄: BRI=.. SAT=.. CON=.. NOI=.. NC=.. 점수
키(크기)는 보정으로 바뀌지 않음(표시 배율 문제)."""
import sys, subprocess, tempfile, os
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__)); from stylesim import metrics, sim
orig, D, C, sc = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
o = metrics(Image.open(orig)); S = round(C * min(1, sc)); src = f"{D}/idle_d1_f1.png"; S2 = round(C * sc); tmp = tempfile.mktemp(suffix='.webp')
def score(p):
    subprocess.run(['convert', src, '-filter', 'Box', '-resize', f'{S}x{S}', '-channel', 'A', '-threshold', '45%', '+channel', '(', '+clone', '-alpha', 'off', '-seed', '7',
        '-blur', f"0x{p['BLR']}", '-modulate', f"{p['BRI']},{p['SAT']}", '-sigmoidal-contrast', f"{p['CON']}x50%", '-attenuate', str(p['NOI']), '+noise', 'Uniform', '-dither', 'FloydSteinberg', '-colors', str(p['NC']), ')',
        '+swap', '-compose', 'CopyOpacity', '-composite', '-filter', 'point', '-resize', f'{C}x{C}', '-define', 'webp:lossless=false', '-quality', '82', tmp], check=True)
    u = metrics(Image.open(tmp).convert('RGBA').resize((S2, S2), Image.BOX))   # stylesim 과 같은 길: 칸 크기로 늘렸다 다시 줄임
    r = {k: sim(o[k], u[k]) for k in o}; return sum(r.values()) / len(r), r
G = {'BRI': list(range(50, 260, 10)), 'SAT': list(range(30, 200, 10)), 'CON': [.5, 1, 2, 3, 4, 6, 8, 10], 'BLR': [0, .3, .5, .8, 1.2], 'NOI': [0, .2, .4, .6, .9, 1.3, 1.8], 'NC': [8, 12, 16, 20, 24, 32, 40, 48, 64]}
p = {'BRI': 100, 'SAT': 90, 'CON': 3, 'NOI': .6, 'NC': 32, 'BLR': 0}; best = score(p)[0]
for _ in range(3):
    for k, vs in G.items():
        for v in vs:
            q = dict(p, **{k: v}); s_ = score(q)[0]
            if s_ > best + 1e-4: best, p = s_, q
t, r = score(p)
print(' '.join(f"{k}={v}" for k, v in p.items()), f"{t * 100:.1f}%", ' '.join(f"{k}{v * 100:.0f}" for k, v in r.items()))

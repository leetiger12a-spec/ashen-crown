"""주인공 화풍 보정값 찾기: herograde.json 값에서 시작해 packhero(FAST) → herosim 점수로 이웃 값을 시험, 오르면 채택 (좌표 하강)
사용: python3 tools/art/herorefine.py <직업> <프레임폴더> <갑옷색#> <무기겹> <무기색#> <원작...>  (환경: ROUNDS=4, GOAL=98)"""
import sys, json, os, subprocess, tempfile, re
A = os.path.dirname(os.path.abspath(__file__)); cls, D, arm, wl, wc, *refs = sys.argv[1:]
G = {'BRI': list(range(60, 201, 4)), 'SAT': list(range(40, 261, 5)), 'CON': [-4, -3, -2, -1.5, -1, -.5, .5, .75, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8],
     'GAM': [.6, .65, .7, .75, .8, .85, .9, .95, 1, 1.07, 1.15, 1.22, 1.3, 1.4, 1.5], 'NOI': [0, .1, .2, .3, .4, .5, .6, .75, .9, 1.1, 1.3, 1.6, 2],
     'BLR': [0, .2, .35, .5, .7, .9, 1.2], 'PCON': [-4, -3, -2, -1.5, -1, -.5, 0, .5, 1, 1.5, 2, 3], 'FNC': [0, 8, 10, 12, 16, 20, 24, 28, 32, 40, 48, 64], 'OLA': [0, .15, .3, .45, .6, .8, 1], 'USH': [0, .3, .6, 1, 1.4, 2, 2.8], 'NC': [12, 16, 20, 24, 28, 32, 36, 40, 48, 56, 64, 80, 96, 128, 256]}
gp = os.path.join(A, 'herograde.json'); g = json.load(open(gp)) if os.path.exists(gp) else {}
p = {'BRI': 94, 'SAT': 80, 'CON': 2.5, 'GAM': 1, 'NOI': 0, 'NC': 256, 'BLR': 0, 'USH': 1.4, 'OLA': .6, 'FNC': 0, 'PCON': 0, **g.get(cls, {})}
out = tempfile.mkdtemp(); cache = {}
def score(q):
    key = tuple(sorted(q.items()))
    if key in cache: return cache[key]
    env = {**os.environ, 'FAST': '1', 'OUT': out, **{k: str(v) for k, v in q.items()}}
    subprocess.run([os.path.join(A, 'packhero.sh'), D, cls], env=env, capture_output=True)
    r = subprocess.run(['python3', os.path.join(A, 'herosim.py'), cls, arm, wl, wc, *refs], env={**os.environ, 'SHEET_DIR': out}, capture_output=True, text=True).stdout
    cache[key] = (float(re.search(r'전체\s+([\d.]+)%', r).group(1)), r.strip()); return cache[key]
best, line = score(p); print('시작', line, flush=True)
import random; random.seed(int(os.environ.get('SEED', 1)))
for _ in range(int(os.environ.get('RAND', 0))):   # 무작위 탐색: 좌표 하강이 국소 최적에 갇히는 것 방지
    q = {k: random.choice(vs) for k, vs in G.items()}; s, l = score(q)
    if s > best: best, line, p = s, l, q; print('무작위', line, flush=True)
for rd in range(int(os.environ.get('ROUNDS', 4))):
    moved = False
    for k, vs in G.items():
        i = min(range(len(vs)), key=lambda j: abs(vs[j] - p[k]))
        for j in (i - 3, i - 2, i - 1, i + 1, i + 2, i + 3):
            if 0 <= j < len(vs):
                s, l = score({**p, k: vs[j]})
                if s > best: best, line, p, moved = s, l, {**p, k: vs[j]}, True
    print(f'{rd + 1}바퀴', line, flush=True)
    if best >= float(os.environ.get('GOAL', 98)) or not moved: break
if os.environ.get('SAVE') == '1':   # 승인 전 자동 저장 금지: SAVE=1 일 때만 herograde.json 에 기록
    g = json.load(open(gp)) if os.path.exists(gp) else {}; g[cls] = p; json.dump(g, open(gp, 'w'), ensure_ascii=False, indent=1)
print(' '.join(f'{k}={v}' for k, v in p.items())); print(line)

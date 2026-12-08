"""화풍 보정값 다듬기: grade.json 의 값에서 시작해, 실제 묶은 시트(packc.sh)의 stylesim 점수로 한 칸씩 이웃 값을 시험해 오르면 채택.
사용: python3 tools/art/stylerefine.py <몬스터> <원작.png> <프레임폴더> <칸> <배율> [바퀴=2]  → grade.json 갱신, 마지막 줄 점수"""
import sys, json, os, subprocess, tempfile, re
A = os.path.dirname(os.path.abspath(__file__)); K, O, D, C, SC = sys.argv[1:6]; N = int(sys.argv[6]) if len(sys.argv) > 6 else 2
G = {'BRI': list(range(40, 262, 5)), 'SAT': list(range(30, 202, 5)), 'CON': [.5, .75, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10], 'NOI': [0, .1, .2, .3, .4, .5, .6, .75, .9, 1.1, 1.3, 1.5, 1.8, 2.1, 2.5], 'NC': [8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40, 44, 48, 56, 64, 80], 'BLR': [0, .15, .3, .4, .5, .65, .8, 1, 1.2], 'GAM': [.5, .55, .6, .65, .7, .75, .8, .85, .9, .95, 1, 1.07, 1.15, 1.22, 1.3]}   # 95% 맞춤용 촘촘한 칸
gp = os.path.join(A, 'grade.json'); g = json.load(open(gp)); p = {'BRI': 100, 'SAT': 90, 'CON': 3, 'NOI': .6, 'NC': 32, 'BLR': 0, 'GAM': 1, **g.get(K, {})}
tmpd = tempfile.mkdtemp(); out = os.path.join(tmpd, 'skel.webp')
subprocess.run(['cp', os.path.join(os.path.dirname(A), '..', 'src/assets/skel.webp'), out])   # 키 기준(해골)을 같은 폴더에
out = os.path.join(tmpd, 't.webp')
def score(q):
    env = {**os.environ, 'GK': K, **{k: str(v) for k, v in q.items()}}
    if K == 'wraith': env['KEEPA'] = '1'
    subprocess.run([os.path.join(A, 'packc.sh'), D, out, C, SC], env=env, capture_output=True)
    r = subprocess.run(['python3', os.path.join(A, 'stylesim.py'), O, out, C, SC, K], capture_output=True, text=True).stdout
    return float(re.search(r'전체\s+([\d.]+)%', r).group(1)), r.strip()
best, line = score(p)
for _ in range(N):
    for k, vs in G.items():
        i = min(range(len(vs)), key=lambda j: abs(vs[j] - p[k]))
        for j in (i - 2, i - 1, i + 1, i + 2):
            if 0 <= j < len(vs):
                s, l = score({**p, k: vs[j]})
                if s > best: best, line, p = s, l, {**p, k: vs[j]}
    if best >= float(os.environ.get('GOAL', 95.5)): break
g = json.load(open(gp)); g[K] = p; json.dump(g, open(gp, 'w'), ensure_ascii=False, indent=1)
print(' '.join(f'{k}={v}' for k, v in p.items())); print(line)

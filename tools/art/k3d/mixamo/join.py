# 구운 동작 여러 개를 한 동작으로 잇는다(예: 활 당기기 + 놓기 = 쏘기 한 번).
# 사용: python3 -I tools/art/k3d/mixamo/join.py <동작 폴더> <새 이름> <raise> <contact> 이름[:시작칸[:끝칸]] ...
#   끝칸은 포함 안 함(파이썬 자르기). 이은 곳의 자세 차이는 posegap.py 로 확인. raise·contact 는 0~1 (게임 시간에 맞출 표시)
import base64, json, os, sys
import numpy as np
d, name, rz, ct = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
Q, P, fps, bones, srcs = [], [], None, None, []
for a in sys.argv[5:]:
    nm, *rg = a.split(':'); c = json.load(open(os.path.join(d, nm + '.json'))); n = c['n']
    q = np.frombuffer(base64.b64decode(c['q']), '<i2').reshape(n, len(c['bones']), 4); p = np.frombuffer(base64.b64decode(c['p']), '<f4').reshape(n, 3)
    s = slice(int(rg[0]) if rg and rg[0] else None, int(rg[1]) if len(rg) > 1 and rg[1] else None)
    if bones and (c['bones'] != bones or abs(c['fps'] - fps) > 1e-3): sys.exit(nm + ': 뼈 목록이나 fps 가 다름')
    bones, fps = c['bones'], c['fps']; Q.append(q[s]); P.append(p[s]); srcs.append(c['src'])
q, p = np.concatenate(Q), np.concatenate(P); n = len(q)
out = {'name': name, 'src': '+'.join(srcs), 'fps': fps, 'n': n, 'loop': False, 'bones': bones,
       'q': base64.b64encode(q.astype('<i2').tobytes()).decode(), 'p': base64.b64encode(p.astype('<f4').tobytes()).decode(), 'raise': rz, 'contact': ct}
json.dump(out, open(os.path.join(d, name + '.json'), 'w'), separators=(',', ':'))
ix = os.path.join(d, 'index.json'); old = json.load(open(ix)) if os.path.exists(ix) else {}
old[name] = {k: v for k, v in out.items() if k not in ('q', 'p', 'bones')}; json.dump(old, open(ix, 'w'), ensure_ascii=False, indent=1)
print(name, n, '칸', 'raise', rz, 'contact', ct)

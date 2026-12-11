# 동작 이음매 점검: A 끝 자세와 B 첫 자세가 얼마나 다른지(뼈마다 각도 평균·최대, 엉덩이 높이 차)
# 사용: python3 tools/art/k3d/posegap.py <동작 폴더> A:B[@끝|처음|가운데] ...  (기본 A 끝 → B 처음)
import sys, json, base64, numpy as np
d = sys.argv[1]
def load(n):
    j = json.load(open(f'{d}/{n}.json')); q = np.frombuffer(base64.b64decode(j['q']), np.int16).astype(float).reshape(j['n'], len(j['bones']), 4)
    q /= np.linalg.norm(q, axis=2, keepdims=True); p = np.frombuffer(base64.b64decode(j['p']), np.float32).reshape(j['n'], 3); return j['bones'], q, p
def pose(n, w):
    b, q, p = load(n); f = {'끝': -1, '처음': 0, '가운데': len(q) // 2}[w]; return b, q[f], p[f]
for a in sys.argv[2:]:
    x, y = a.split(':'); xa, xw = (x.split('@') + ['끝'])[:2]; ya, yw = (y.split('@') + ['처음'])[:2]
    b1, q1, p1 = pose(xa, xw); b2, q2, p2 = pose(ya, yw); m = {k: i for i, k in enumerate(b2)}
    ang = {k: np.degrees(2 * np.arccos(min(1, abs(np.dot(q1[i], q2[m[k]]))))) for i, k in enumerate(b1) if k in m}
    worst = sorted(ang.items(), key=lambda t: -t[1])[:3]
    print(f'{xa}@{xw} → {ya}@{yw}: 평균 {np.mean(list(ang.values())):5.1f}° 엉덩이높이차 {abs(p1[1]-p2[1]):.2f}  가장 큰 {", ".join(f"{k} {v:.0f}°" for k, v in worst)}')

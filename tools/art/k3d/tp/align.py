# 정면 정사영 albedo 그림 만들기 + 컨셉과 위치 맞추기(크기 s, 이동 tx, ty 격자 탐색, 정규화 상관)
import numpy as np, sys
from PIL import Image
S = '/tmp/claude-0/s/142288134917/scratchpad'
d = np.load(f'{S}/k3d2/tb.npz'); P, N, B = d['pos'], d['nrm'], d['base']
m = (np.abs(P).sum(-1) > 1e-6) & ~((P[..., 2] < -.336) & (np.abs(N[..., 2]) > .8))
G = 4  # 모델 그림 해상도: 1 단위 = R 픽셀
R = 900
x, z, y = P[..., 0][m], P[..., 2][m], P[..., 1][m]; col = B[..., :3][m]
x0, z1 = x.min(), z.max(); W, H = int((x.max() - x0) * R) + 2, int((z1 - z.min()) * R) + 2
u = ((x - x0) * R).astype(int); v = ((z1 - z) * R).astype(int)
zb = np.full((H, W), 9.); np.minimum.at(zb, (v, u), y)
vis = y <= zb[v, u] + .004
img = np.zeros((H, W, 3)); cnt = np.zeros((H, W)); np.add.at(img, (v[vis], u[vis]), col[vis]); np.add.at(cnt, (v[vis], u[vis]), 1)
ok = cnt > 0; img[ok] /= cnt[ok][:, None]
Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).save(f'{S}/tp/model_front.png')
np.savez(f'{S}/tp/front.npz', x0=x0, z1=z1, R=R, W=W, H=H)
print('model img', W, H)

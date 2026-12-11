# 컨셉 → 질감 투영: 전체 맞춤(s,tx,ty) + 광류(DIS)로 세부 맞춤 → 보이는 정면 텍셀에 컨셉 색 섞기
import numpy as np, cv2, sys, os
from PIL import Image
S = '/tmp/claude-0/s/142288134917/scratchpad'; T = f'{S}/tp'
s, tx, ty = [float(v) for v in os.environ.get('FIT', '1.37,-203,76').split(',')]
d = np.load(f'{S}/k3d2/tb.npz'); P, N, B = d['pos'], d['nrm'], d['base']
f = np.load(f'{T}/front.npz'); x0, z1, R, W, H = [f[k].item() for k in ('x0', 'z1', 'R', 'W', 'H')]
con = np.array(Image.open('/home/user/ac-clean/docs/exp/k3d/knight_concept.webp').convert('RGB')).astype(np.float32)
A = np.float32([[s, 0, tx], [0, s, ty]])
Cw = cv2.warpAffine(con, A, (W, H), flags=cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
M = np.array(Image.open(f'{T}/model_front.png').convert('RGB')).astype(np.float32)
mask = cv2.erode(((M.sum(-1) > 0) * 255).astype(np.uint8), np.ones((5, 5)))
mask = cv2.dilate(mask, np.ones((5, 5)))
Mf = M.copy(); bg = np.median(Cw[:40, :40].reshape(-1, 3), 0); Mf[mask == 0] = bg
Mf = cv2.inpaint(Mf.astype(np.uint8), ((M.sum(-1) == 0) & (mask > 0)).astype(np.uint8), 3, cv2.INPAINT_TELEA).astype(np.float32)
g1 = cv2.cvtColor(Mf.astype(np.uint8), cv2.COLOR_RGB2GRAY); g2 = cv2.cvtColor(Cw.astype(np.uint8), cv2.COLOR_RGB2GRAY)
dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); flow = dis.calc(g1, g2, None)
flow = cv2.GaussianBlur(flow, (0, 0), 6)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
Cf = cv2.remap(Cw, xx + flow[..., 0], yy + flow[..., 1], cv2.INTER_LINEAR)
Image.fromarray(np.concatenate([Mf, Cw, Cf], 1).astype(np.uint8)).save(f'{T}/flow.png')
# 텍셀별 색
m = (np.abs(P).sum(-1) > 1e-6) & ~((P[..., 2] < -.3) & (np.abs(N[..., 2]) > .7))
x, z, y = P[..., 0], P[..., 2], P[..., 1]
u = np.clip(((x - x0) * R).astype(int), 0, W - 1); v = np.clip(((z1 - z) * R).astype(int), 0, H - 1)
zb = np.full((H, W), 9.); np.minimum.at(zb, (v[m], u[m]), y[m])
vis = m & (y <= zb[v, u] + .004)
face = np.clip((-N[..., 1] - .1) / .4, 0, 1)
arm = (np.abs(x - .0075) > .072) & (z > -.06)   # 팔·어깨: 컨셉 체형이 날씬해 번짐 → 제외
wgt = face * vis * (x > -.19) * (x < .15) * ~arm * (mask[v, u] > 0)
wgt = cv2.GaussianBlur(wgt.astype(np.float32), (0, 0), 3) * vis   # 경계 부드럽게
new = Cf[v, u] / 255.
# 방패: 방패 자체 평면(PCA)에 투영해 바깥면 전체에 컨셉 방패(550..648 × 292..628)를 입힘
box = m & (x > .165) & (z > -.1) & (z < .17)
Q = P[box]; c0 = Q.mean(0); _, _, Vt = np.linalg.svd(Q - c0, full_matrices=False); e1, e2, nn = Vt[0], Vt[1], Vt[2]
if nn[1] > 0: nn = -nn   # 바깥(카메라 쪽 -Y)
if e1[2] < 0: e1 = -e1   # e1 = 위쪽
e2 = np.cross(nn, e1)
out_side = box & ((N @ nn) > -.05)
pa, pb = (P - c0) @ e1, (P - c0) @ e2
qa, qb = pa[out_side], pb[out_side]; a0, a1, b0, b1 = np.percentile(qa, .5), np.percentile(qa, 99.5), np.percentile(qb, .5), np.percentile(qb, 99.5)
cu = 550 + (pb - b0) / (b1 - b0) * 98; cv = 628 - (pa - a0) / (a1 - a0) * 336
if (cu[out_side][np.argmax(pb[out_side])] < 600) != (True): pass
shc = con[np.clip(cv.astype(int), 0, con.shape[0] - 1), np.clip(cu.astype(int), 0, con.shape[1] - 1)] / 255.
sw = out_side.astype(np.float32)
new = np.where(sw[..., None] > 0, shc, new); wgt = np.maximum(wgt, sw)
print('shield', nn, e1)
out = B.copy(); out[..., :3] = B[..., :3] * (1 - wgt[..., None]) + new * wgt[..., None]
# 방패에 남은 초록 얼룩(원래 질감 오류) → 흰 판 색
g = out[..., :3]; green = box & (g[..., 1] > g[..., 0] + .08) & (g[..., 1] > g[..., 2] + .05)
out[..., :3][green] = np.array([.86, .87, .88]); print('green fixed', int(green.sum()))
np.save(f'{T}/newtex.npy', out.astype(np.float32))
# 정면 확인 그림
img = np.zeros((H, W, 3)); cnt = np.zeros((H, W)); k = vis
np.add.at(img, (v[k], u[k]), out[..., :3][k]); np.add.at(cnt, (v[k], u[k]), 1); ok = cnt > 0; img[ok] /= cnt[ok][:, None]
Image.fromarray(np.concatenate([M, np.clip(img * 255, 0, 255)], 1).astype(np.uint8)).save(f'{T}/proj_front.png')
print('weighted texels', float((wgt > .5).mean()))

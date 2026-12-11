import numpy as np
from PIL import Image, ImageFilter
S = '/tmp/claude-0/s/142288134917/scratchpad'
M = np.array(Image.open(f'{S}/tp/model_front.png').convert('L')).astype(float)
C = np.array(Image.open('/home/user/ac-clean/docs/exp/k3d/knight_concept.webp').convert('L')).astype(float)
def grad(a): gy, gx = np.gradient(np.array(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))).astype(float)); return np.hypot(gx, gy)
Mg, Cg = grad(M), grad(C)
okm = np.array(Image.fromarray(((M > 0) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))) > 0
vy, vx = np.nonzero(okm); sel = np.random.default_rng(0).choice(len(vy), 6000, replace=False); vy, vx = vy[sel], vx[sel]
a = Mg[vy, vx]; a = (a - a.mean()) / a.std()
def score(s, tx, ty):
    cx, cy = (vx * s + tx).astype(int), (vy * s + ty).astype(int)
    k = (cx >= 0) & (cy >= 0) & (cx < C.shape[1]) & (cy < C.shape[0])
    if k.mean() < .85: return -1
    b = Cg[cy[k], cx[k]]; aa = a[k]; return float((aa * (b - b.mean()) / (b.std() + 1e-6)).mean())
best = (-1,)
for s in np.arange(1.2, 1.75, .025):
    for tx in range(-700, 300, 12):
        for ty in range(-100, 200, 12):
            r = score(s, tx, ty)
            if r > best[0]: best = (r, s, tx, ty)
r, s, tx, ty = best
for s2 in np.arange(s - .03, s + .031, .005):
    for tx2 in range(tx - 12, tx + 13, 2):
        for ty2 in range(ty - 12, ty + 13, 2):
            q = score(s2, tx2, ty2)
            if q > best[0]: best = (q, s2, tx2, ty2)
print('best', best)
np.save(f'{S}/tp/fit.npy', np.array(best[1:]))
r, s, tx, ty = best
H, W = M.shape; ys, xs = np.mgrid[0:H, 0:W]
cs = np.array(Image.open('/home/user/ac-clean/docs/exp/k3d/knight_concept.webp').convert('RGB'))
cx = np.clip((xs * s + tx).astype(int), 0, cs.shape[1] - 1); cy = np.clip((ys * s + ty).astype(int), 0, cs.shape[0] - 1)
warp = cs[cy, cx]; mm = np.array(Image.open(f'{S}/tp/model_front.png').convert('RGB'))
ov = (warp * .5 + mm * .5).astype(np.uint8); Image.fromarray(np.concatenate([mm, warp, ov], 1)).save(f'{S}/tp/fit.png')

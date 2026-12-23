# 3D 길·흙 바닥 그림(3D v131): 높이 그림(흙 알갱이·덩이·눌린 자국·갈라진 틈·박힌 자갈)을 만들고 빛과 그늘을 입힌 이어지는 그림.
# 회색 무늬만 담음(색은 지역 색). 평균 밝기는 예전 그림과 같게 맞춤.
# 저장소 뿌리에서: python3 tools/art/ground/soil3d.py sand|dirt 나갈파일 화질
import sys, numpy as np
from PIL import Image
from numpy.fft import fft2, ifft2, fftfreq
kind, out, q = sys.argv[1], sys.argv[2], int(sys.argv[3]); N = 1024; R = np.random.RandomState(11 if kind == 'sand' else 23)
fx, fy = np.meshgrid(fftfreq(N) * N, fftfreq(N) * N); fr = np.hypot(fx, fy); fr[0, 0] = 1
def noise(lo, hi, p, sx=1, sy=1):   # 이어지는 잡음: 주파수 lo~hi, 기울기 p
    f = np.hypot(fx * sx, fy * sy); f[0, 0] = 1; a = f ** -p * np.exp(-(f / hi) ** 4) * (1 - np.exp(-(f / lo) ** 4)); a[0, 0] = 0
    x = np.real(ifft2(fft2(R.randn(N, N)) * a)); return x / x.std()
def blur(a, s): return np.real(ifft2(fft2(a) * np.exp(-2 * (np.pi * s * fr / N) ** 2)))
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
Y, X = np.mgrid[0:N, 0:N].astype(float)
def cells(n, wob):   # 이어지는 갈라진 칸: 틈까지 거리(칸 크기 1), 칸마다 난수
    g = R.rand(n, n, 2); v = R.rand(n, n); u = (X + noise(3, 40, 1.4) * wob) / N * n; w = (Y + noise(3, 40, 1.4) * wob) / N * n; iu, iw = np.floor(u).astype(int), np.floor(w).astype(int); d1 = np.full((N, N), 9.); d2 = d1.copy(); idv = np.zeros((N, N))
    for a in range(-2, 3):
        for b in range(-2, 3):
            k, l = (iu + a) % n, (iw + b) % n; d = np.hypot(iu + a + .1 + .8 * g[l, k, 0] - u, iw + b + .1 + .8 * g[l, k, 1] - w); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idv = np.where(m, v[l, k], idv); d1 = np.where(m, d, d1)
    return d2 - d1, idv
def stones(H, T, n, r0, r1, sink, keep=None):   # 박힌 자갈: 각진 타원 돌. T = 돌 밝기
    for _ in range(n):
        r = r0 + (r1 - r0) * R.rand() ** 2.6; cx, cy = R.randint(N), R.randint(N)
        if keep is not None and R.rand() > keep[cy, cx]: continue
        k = int(r * 1.8) + 3; o = np.arange(-k, k + 1); a, el = R.rand() * 6.28, .55 + .4 * R.rand(); x, y = np.meshgrid(o, o); p, s = (x * np.cos(a) + y * np.sin(a)) / r, (-x * np.sin(a) + y * np.cos(a)) / (r * el); th = np.arctan2(s, p); e = 2.6 + 1.2 * R.rand()
        rad = (np.abs(p) ** e + np.abs(s) ** e) ** (1 / e) * (1 + .07 * np.sin(th * 3 + a * 5) + .05 * np.sin(th * 5 + a * 9)); dome = np.sqrt(np.clip(1 - rad ** 2.4, 0, 1)); m = sm(1.02, .93, rad); ii, jj = np.ix_((cy + o) % N, (cx + o) % N); h0 = np.median(H[ii, jj][m > .5]) if (m > .5).any() else H[cy, cx]
        top = h0 + r * (.62 * dome - sink) + p * r * .10 * (R.rand() - .5); w = m * (top > H[ii, jj]); H[ii, jj] = H[ii, jj] * (1 - w) + top * w; H[ii, jj] -= (1 - m) * np.exp(-((rad - 1.05) / .16) ** 2) * r * .10; t = .80 + .42 * R.rand(); T[ii, jj] = T[ii, jj] * (1 - w) + t * w
T = np.ones((N, N)); big = noise(1.5, 9, 1.3); clod = noise(20, 120, .9); grain = noise(110, 420, .2); loose = sm(-.2, 1.1, noise(3, 14, 1.2))
if kind == 'sand':   # 다져진 길: 얕게 눌린 자국, 마른 흙 알갱이, 자갈은 무리 지어
    press = noise(5, 26, 1.2); H = big * 2.6 + press * 1.9 + clod * (.35 + 1.05 * loose) + grain * (.30 + .42 * loose); dep = sm(.4, 2.2, noise(7, 20, .8)) * (.4 + .6 * loose); H -= dep * 3.0; stones(H, T, 2600, 1.6, 6, .16, .25 + .75 * loose); stones(H, T, 170, 6, 15, .22, .2 + .8 * loose); T *= 1 + .05 * big - .03 * dep; amp = 1.
else:   # 메마른 흙: 갈라진 판, 부스러진 덩이, 드문 돌
    c, iv = cells(9, 13); c2, _ = cells(24, 6); part = sm(-.35, .75, noise(2, 7, 1.2)); crack = sm(.062, .0, c) * part; fine = sm(.10, .0, c2) * sm(.2, 1.1, noise(3, 9, 1.2)) * .5; H = big * 2.2 + clod * (.55 + .9 * loose) + grain * (.34 + .30 * loose) + (iv - .5) * 3.0 * part + sm(0, .3, c) * 2.4 * part; H -= crack * 6.5 + fine * 3.2; stones(H, T, 1500, 1.6, 6, .16, .2 + .8 * loose); stones(H, T, 60, 7, 17, .24, loose); T *= (1 + .05 * big) * (1 - .34 * crack - .16 * fine); amp = 1.
gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 * amp; gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 * amp; nz = 1 / np.sqrt(1 + gx * gx * .5 + gy * gy * .5); lit = np.clip((gx * .52 + gy * .60) * .72 * nz + nz * .72, 0, 1.6); lit /= .72
ao = np.clip(1 + (H - blur(H, 5)) * .075, .45, 1.18) * np.clip(1 + (H - blur(H, 22)) * .028, .6, 1.15); a = T * (.30 + .70 * lit) * ao * (1 + .035 * noise(200, 500, 0))
old = (np.asarray(Image.open('src/assets/ground/%s.webp' % kind).convert('RGB'), float) / 255) ** 2.2; lo = blur(a, 90); a = a * (a.mean() / lo) ** .6; a = np.clip(a * old.mean() / a.mean(), 0, 1); im = Image.fromarray((a ** (1 / 2.2) * 255).astype('uint8')).convert('RGB'); im.save(out, quality=q, method=6)
import os; print(kind, os.path.getsize(out), a.mean(), old.mean())

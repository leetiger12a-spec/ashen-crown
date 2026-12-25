# 첫 화면 그림 켜(205): 하늘·왕관 일식·성·안개·제목 글씨를 모두 계산으로 그림(다른 그림을 베끼지 않음). 불러오기 화면(css)과 3D 무대(stage3d.ts)가 같이 씀
# 사용: python3 tools/art/title_layers.py <나갈 폴더> <Noto Serif KR 900 글꼴 파일(OFL, 구글 글꼴에서 받음)> [sky,sun,castle,fog,logo,party] [party 에 쓸 뒷모습 폴더]
# party(앞쪽 벼랑 위에 선 네 직업의 뒷모습)는 Screenshots 를 set=title mode=art 로 찍은 back_<직업>_0·1.webp(검은·흰 배경)가 든 폴더가 있어야 함
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
out, font = sys.argv[1:3]; want = (sys.argv[3] if len(sys.argv) > 3 else 'sky,sun,castle,fog,logo').split(',')
R = np.random.default_rng(7)
def up(a, w, h): return np.asarray(Image.fromarray(a.astype('float32')).resize((w, h), Image.BICUBIC))
def fbm(w, h, fx, fy, o=5, rng=R, wrap=False):
    s, k, t = np.zeros((h, w), 'float32'), 1., 0.
    for i in range(o):
        gx, gy = max(2, round(fx * 2 ** i)), max(2, round(fy * 2 ** i)); g = rng.random((gy + 3, gx + (0 if wrap else 3)))
        if wrap: g = np.concatenate([g, g[:, :3]], 1)
        cw, ch = w / gx, h / gy; big = up(g, round(cw * g.shape[1]), round(ch * g.shape[0])); x0, y0 = round(cw), round(ch); s += k * big[y0:y0 + h, x0:x0 + w] if big[y0:y0 + h, x0:x0 + w].shape == (h, w) else k * up(big[y0:, x0:], w, h); t += k; k *= .5
    return s / t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mixc(a, b, t): return np.asarray(a, 'float32') * (1 - t[..., None]) + np.asarray(b, 'float32') * t[..., None]
def save(a, n, size=None, q=80, aq=80):
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')); im = im.resize(size, Image.LANCZOS) if size else im; im.save(f'{out}/{n}.webp', quality=q, alpha_quality=aq, method=6); import os; print(n, im.size, os.path.getsize(f'{out}/{n}.webp') // 1024, 'KB')

if 'sky' in want:   # 하늘: 남보라 → 자두 → 잉걸빛 지평선. 구름은 해 쪽 가장자리가 물듦
    w, h = 1600, 900; Y, X = np.mgrid[0:h, 0:w].astype('float32'); u, v = X / w, Y / h; sx, sy = .5, .36
    d = np.hypot((u - sx) * w / h, v - sy)
    c = mixc((9, 8, 20), (34, 16, 40), ss(0, .45, v)); c = c * (1 - ss(.35, .8, v)[..., None]) + np.array([150, 52, 30], 'float32') * ss(.35, .8, v)[..., None]; c = mixc(c, (22, 9, 14), ss(.78, 1, v))
    c += np.array([150, 62, 40], 'float32') * np.exp(-(d / .3) ** 1.5)[..., None] * .75 + np.array([90, 26, 40], 'float32') * np.exp(-(d / .62) ** 2)[..., None] * .6
    n1 = fbm(w, h, 3.2, 7, 6); n2 = fbm(w, h, 5, 4, 5); wp = ((n2 - .5) * 190).astype(int); yy = np.clip(Y.astype(int) + wp // 2, 0, h - 1); xx = np.clip(X.astype(int) + wp, 0, w - 1); cl = n1[yy, xx]
    den = ss(.44, .68, cl + .1 * np.abs(v - .3)) * (1 - ss(.62, .8, v)) * (.35 + .65 * ss(.16, .5, d))   # 해 둘레는 트임
    e = 16; lx, ly = (sx - u) * w / h, sy - v; L = np.maximum(np.hypot(lx, ly), 1e-3); ix = np.clip(X + lx / L * e, 0, w - 1).astype(int); iy = np.clip(Y + ly / L * e, 0, h - 1).astype(int)
    rim = np.clip(den - den[iy, ix], 0, 1) * np.exp(-d / .42) * 2.4; c = c * (1 - .62 * den[..., None]) + np.array([24, 12, 26], 'float32') * (.42 * den[..., None]) + np.array([255, 140, 78], 'float32') * np.clip(rim, 0, 1)[..., None] * .85
    a = np.arctan2(v - sy, (u - sx) * w / h); ray = up(R.random((1, 90)), 2048, 1)[0]; ray = np.convolve(np.tile(ray, 3), np.ones(9) / 9, 'same')[2048:4096]; rr = ray[((a / (2 * np.pi) + .5) * 2047).astype(int)]; c += np.array([255, 140, 90], 'float32') * (ss(.5, .95, rr) * np.exp(-d / .33) * .16 * (1 - .6 * den))[..., None]   # 빛살
    st = (R.random((h, w)) > .99965) * (1 - ss(.0, .5, v)) * (1 - den) * ss(.3, .6, d); st = np.asarray(Image.fromarray((st * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))).astype('float32'); c += st[..., None] * 3.2
    c += (R.random((h, w, 1)) - .5) * 3; save(c, 'sky', (1280, 720), 74)

if 'sun' in want:   # 왕관 쓴 일식: 검은 해 둘레의 코로나가 위로 다섯 갈래 솟아 왕관이 됨
    n = 1200; Y, X = np.mgrid[0:n, 0:n].astype('float32'); x, y = (X - n / 2) / (n / 2), (Y - n * .6) / (n / 2); r0 = .4; r = np.hypot(x, y) / r0; a = np.arctan2(x, -y)
    g = up(R.random((1, 150)), 4096, 1)[0]; f = up(R.random((1, 46)), 4096, 1)[0]; ii = ((a / (2 * np.pi) + .5) * 4095).astype(int); g, f = g[ii], f[ii]; q = np.maximum(r - 1, 0)
    I = np.exp(-q / (.05 + .1 * f)) * .9 + np.exp(-q / (.22 + .34 * f * g)) * (.2 + .5 * ss(.35, .9, g)) + np.exp(-q / .55) * .2
    crown = np.zeros_like(I)
    for th, ln, w0 in ((0, 1.02, .125), (.52, .74, .1), (-.52, .74, .1), (.98, .56, .085), (-.98, .56, .085)):
        t = np.clip(q / ln, 0, 1); wd = w0 * (1 - t) ** 1.25 + .004; da = np.abs(np.angle(np.exp(1j * (a - th)))); m = np.exp(-(da * r / wd) ** 2 * 1.1) * (1 - t) ** .55 * (q < ln); core = np.exp(-(da * r / (wd * .32 + .002)) ** 2) * (1 - t) ** .4 * (q < ln)
        crown = np.maximum(crown, m * .72 + core * .5)
        px, py = np.sin(th) * (1 + ln * .9) * r0, -np.cos(th) * (1 + ln * .9) * r0; dd = np.hypot(x - px, y - py); crown += np.exp(-(dd / .016) ** 2) * .9 + np.exp(-dd / .035) * .35   # 뾰족 끝의 구슬 빛
    I = I + crown * ss(1, 1.03, r); I *= ss(.985, 1.0, r); I += np.exp(-((r - 1.008) / .012) ** 2) * 1.5; edge = 1 - ss(.86, 1., np.maximum(np.abs(x), np.abs((Y - n / 2) / (n / 2)))); I *= edge
    col = np.stack([np.full_like(I, 255), 120 + 125 * ss(.25, 1.25, I), 52 + 172 * ss(.6, 1.7, I)], -1); al = np.clip(I, 0, 1) ** .9
    disc = 1 - ss(.985, 1.0, r); sh = np.exp(-((r - 1) / .16) ** 2) * disc; dc = np.array([7, 5, 11], 'float32') + np.array([60, 20, 14], 'float32') * sh[..., None] * .7; A = np.maximum(al, disc); C = dc * disc[..., None] + col * (1 - disc[..., None]); save(np.dstack([C, A * 255]), 'sun', (540, 540), 72, 80)

if 'castle' in want:   # 성과 산: 큰 바위 벼랑 위의 뾰족탑 성. 탑마다 뒤에서 앞으로 겹쳐 그려(먼 탑은 안개빛, 앞 탑은 어둡게) 깊이가 보이고, 해 쪽 가장자리가 물듦. 아래는 안개로 사라짐
    S = 2; W0, H0 = 1600, 620; w, h = W0 * S, H0 * S; rg = np.random.default_rng(21); Y, X = np.mgrid[0:H0, 0:W0].astype('float32'); SX, SY = 800, 205
    dst = np.hypot(X - SX, Y - SY); sun = np.exp(-(dst / 330) ** 1.5); C = np.zeros((H0, W0, 3), 'float32'); A = np.zeros((H0, W0), 'float32'); WN = np.zeros((H0, W0), 'float32'); grain = fbm(W0, H0, 70, 40, 4, rg)
    def shade(top, bot, y0, y1): t = ss(y0, y1, Y)[..., None]; return np.array(top, 'float32') * (1 - t) + np.array(bot, 'float32') * t
    def lay(m, col, rk, cyl=None):
        global C, A
        sh = np.where(X < SX, np.roll(m, -2, 1), np.roll(m, 2, 1)); rim = np.clip(m - np.minimum(np.roll(m, 2, 0), sh), 0, 1) * m * (sun * rk); cc = col if cyl is None else col * cyl[..., None]; cc = cc + np.array([255, 164, 98], 'float32') * rim[..., None]; C = C * (1 - m[..., None]) + cc * m[..., None]; A = np.maximum(A, m)
    def paint(f, x0, x1, dep, cy=None):   # dep 0 맨 앞 ~ 1 맨 뒤
        global WN
        K = Image.new('L', (w, h), 0); V = Image.new('L', (w, h), 0); f(ImageDraw.Draw(K), ImageDraw.Draw(V)); m = np.asarray(K.resize((W0, H0), Image.LANCZOS)).astype('float32') / 255; v = np.asarray(V.resize((W0, H0), Image.LANCZOS)).astype('float32') / 255
        t = np.array([17, 9, 21], 'float32') * (1 - dep) + np.array([62, 24, 38], 'float32') * dep; bo = np.array([46, 19, 26], 'float32') * (1 - dep) + np.array([128, 48, 38], 'float32') * dep; cyl = None
        if cy: q = np.clip((X - cy[0]) / (cy[1] / 2), -1, 1); side = 1 if cy[0] < SX else -1; cyl = .82 + .34 * np.clip(q * side, 0, 1) ** 2 + .1 * (grain - .5) * 2 + (.16 * np.exp(-((q * side - .82) / .13) ** 2) * sun * 3)
        lay(m, shade(t, bo, 230, 500), 1.3 - .5 * dep, cyl if cyl is not None else .9 + .25 * (grain - .5)); WN = np.maximum(WN * (1 - m), v * m * (1 - .35 * dep))
    def tower(x, base, tw, th, rh, dep, flag=False, lit=.3):
        def f(dr, dw):
            X_, B_, T, HH, RH = (q * S for q in (x, base, tw, th, rh)); t = B_ - HH; dr.polygon([(X_ - T / 2 * 1.1, B_), (X_ - T / 2, t), (X_ + T / 2, t), (X_ + T / 2 * 1.1, B_)], fill=255); o = T * .14
            dr.polygon([(X_ - T / 2, t + T * .2), (X_ - T / 2 - o, t), (X_ - T / 2 - o, t - T * .14), (X_ + T / 2 + o, t - T * .14), (X_ + T / 2 + o, t), (X_ + T / 2, t + T * .2)], fill=255); nn = max(5, int(T / (5 * S))) | 1
            for i in range(0, nn, 2): cx = X_ - T / 2 - o + (T + 2 * o) * i / nn; dr.rectangle([cx, t - T * .27, cx + (T + 2 * o) / nn, t - T * .14], fill=255)
            b = t - T * .14; r = T * .46; ks = np.linspace(0, 1, 16); pr = lambda k: r * ((1 - k) ** 1.45 * .96 + .04 * (1 - k)); dr.polygon([(X_ - pr(k), b - RH * k) for k in ks] + [(X_ + pr(k), b - RH * k) for k in ks[::-1]], fill=255); dr.line([(X_, b - RH * .95), (X_, b - RH * 1.14)], fill=255, width=max(2, int(1.2 * S)))
            if tw > 30:
                for k in (-1, 1): dr.polygon([(X_ + k * T * .5 - 3.4 * S, b), (X_ + k * T * .5 - 3.4 * S, b - RH * .1), (X_ + k * T * .5, b - RH * .3), (X_ + k * T * .5 + 3.4 * S, b - RH * .1), (X_ + k * T * .5 + 3.4 * S, b)], fill=255)
            if flag: fy = b - RH * 1.13; dr.polygon([(X_, fy), (X_ + 15 * S, fy + 3 * S), (X_ + 10 * S, fy + 5 * S), (X_ + 16 * S, fy + 8.5 * S), (X_, fy + 8 * S)], fill=255)
            for yy in np.arange(t + T * .42, B_ - 40 * S, 27 * S):
                for xx in ([-.21, .21] if tw > 36 else [0]):
                    if rg.random() < lit: q = 1.35 * S; cx = X_ + xx * T; dw.rectangle([cx - q, yy, cx + q, yy + 6 * S], fill=255); dw.ellipse([cx - q, yy - q, cx + q, yy + q], fill=255)
        paint(f, 0, 0, dep, (x, tw))
    def wall(x0, x1, base, ht, dep):
        def f(dr, dw):
            dr.rectangle([x0 * S, (base - ht) * S, x1 * S, base * S], fill=255)
            for cx in np.arange(x0, x1, 9): dr.rectangle([cx * S, (base - ht - 5) * S, (cx + 5) * S, (base - ht) * S], fill=255)
            for cx in np.arange(x0 + 16, x1 - 10, 31):
                if rg.random() < .3: dw.rectangle([(cx - 1.3) * S, (base - ht * .6) * S, (cx + 1.3) * S, (base - ht * .6 + 6) * S], fill=235)
        paint(f, 0, 0, dep)
    def ridge(seed, base, amp, f, jag):
        q = np.random.default_rng(seed); e = fbm(W0, 8, f, 2, 7, q)[3]; e2 = 1 - np.abs(fbm(W0, 8, f * 2.2, 2, 7, q)[3] * 2 - 1); return base - amp * (e * .75 + e2 * .45) - jag * np.abs(np.arange(W0) - 800) / 800
    for seed, base, amp, f, jag, top, bot in ((3, 470, 150, 6, 70, (104, 40, 46), (160, 62, 40)), (9, 540, 200, 9, 100, (50, 20, 34), (128, 48, 36))):
        e = ridge(seed, base, amp, f, jag); m = np.clip(Y - e[None, :], 0, 1); cr = fbm(W0, H0, 34, 16, 6, np.random.default_rng(seed + 50)); lay(m, shade(top, bot, base - amp, base + 40) * (.7 + .6 * ss(.3, .7, np.roll(cr, 9, 0) - cr + .5) * np.exp(-(Y - e[None, :]) / 90) + .12)[..., None], .8)
    B = 474
    rp = fbm(W0, 8, 30, 2, 6, rg)[2]; dx = np.abs(np.arange(W0) - 804); e = B - 10 + np.clip(dx - 262, 0, 999) ** 1.12 * .95 + (rp - .5) * 58 * ss(200, 330, dx); m = np.clip(Y - e[None, :], 0, 1); cr = fbm(W0, H0, 46, 7, 5, rg); lay(m, shade((38, 16, 25), (104, 40, 32), 450, 600) * (.55 + .95 * cr[..., None]), 1.2)   # 벼랑
    for x, tw, th, rh, dp, fl in ((775, 20, 250, 74, .95, 0), (826, 20, 240, 70, .95, 0), (700, 22, 196, 62, .9, 0), (902, 22, 184, 60, .9, 0), (640, 18, 132, 48, .85, 0), (962, 18, 126, 48, .85, 0), (748, 34, 214, 100, .62, 0), (854, 36, 200, 96, .62, 1), (800, 62, 262, 138, .45, 1), (668, 28, 128, 72, .5, 0), (936, 28, 122, 70, .5, 1), (590, 20, 78, 46, .5, 0), (1018, 20, 74, 46, .5, 0)): tower(x, B, tw, th, rh, dp, bool(fl))
    wall(676, 926, B, 118, .42); wall(612, 990, B, 74, .3)
    for x, tw, th, rh, dp, fl in ((706, 42, 146, 86, .28, 1), (896, 40, 136, 84, .28, 0), (757, 30, 128, 66, .2, 0), (845, 30, 122, 64, .2, 0), (628, 36, 98, 66, .15, 0), (978, 36, 94, 66, .15, 1)): tower(x, B, tw, th, rh, dp, bool(fl))
    wall(548, 1060, B, 36, .08)
    for x, tw, th, rh, dp, fl in ((556, 28, 54, 44, 0, 1), (1052, 28, 52, 44, 0, 0), (772, 24, 62, 40, 0, 0), (830, 24, 62, 40, 0, 0)): tower(x, B, tw, th, rh, dp, bool(fl), .5)
    paint(lambda dr, dw: (dr.rectangle([782 * S, (B - 44) * S, 820 * S, B * S], fill=255), dw.rectangle([794 * S, (B - 22) * S, 808 * S, B * S], fill=230), dw.ellipse([794 * S, (B - 29) * S, 808 * S, (B - 15) * S], fill=230)), 0, 0, 0)
    gl = np.asarray(Image.fromarray((np.clip(WN, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(6))).astype('float32') / 255; C += np.array([255, 140, 54], 'float32') * (gl * 1.7)[..., None]; C = C * (1 - WN[..., None]) + np.array([255, 210, 132], 'float32') * WN[..., None]
    mist = ss(395, 560, Y) * (.35 + .5 * fbm(W0, H0, 7, 9, 4, rg)); C = C * (1 - mist[..., None]) + np.array([150, 58, 36], 'float32') * mist[..., None]
    e = ridge(17, 640, 130, 11, 60); m = np.clip(Y - e[None, :], 0, 1); lay(m, shade((26, 10, 18), (9, 5, 10), 520, 620), .5); save(np.dstack([C, A * 255]), 'castle', (1400, 542), 74, 70)

if 'fog' in want:
    w, h = 1024, 256; f = fbm(w, h, 5, 3, 5, np.random.default_rng(4), True); v = np.linspace(0, 1, h)[:, None]; a = ss(.42, .78, f) * ss(0, .4, v) * (1 - ss(.6, 1, v)); save(np.dstack([np.full((h, w, 3), (255, 206, 180), 'float32'), a * 200]), 'fog', (768, 192), 50, 50)

if 'logo' in want:   # 제목: 글자를 정으로 새긴 듯 가운데 등줄이 서게(거리만큼 솟음) 깎고, 위는 재 묻은 은빛, 아래는 잉걸빛
    F = ImageFont.truetype(font, 330); w, h = 1720, 560; m = Image.new('L', (w * 2, h * 2), 0); d = ImageDraw.Draw(m); F2 = ImageFont.truetype(font, 660); x = 130
    for ch, dx, dy, sc in (('잿', 0, 0, 1), ('빛', 0, 0, 1), (' ', -120, 0, 1), ('왕', 0, 0, 1), ('관', 0, 0, 1)):
        d.text((x + dx, 60 + dy), ch, font=F2, fill=255); x += d.textlength(ch, font=F2) * 1.02 + dx
    bb = m.getbbox(); g = m.crop((bb[0] - 90, bb[1] - 90, bb[2] + 90, bb[3] + 90)); w, h = g.width // 2 * 2, g.height // 2 * 2; g = g.crop((0, 0, w, h)); M = np.asarray(g).astype('float32') / 255
    dist = np.zeros_like(M); q = g
    for i in range(46): dist += np.asarray(q).astype('float32') / 255; q = q.filter(ImageFilter.MinFilter(3)) if i % 3 else Image.fromarray(np.minimum.reduce([np.roll(np.asarray(q), s, ax) for s, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1), (0, 0))]))
    H = np.asarray(Image.fromarray(dist).filter(ImageFilter.GaussianBlur(1.6))) if False else dist; H = up(H[::2, ::2], w // 2, h // 2); M2 = up(M[::2, ::2], w // 2, h // 2); w, h = w // 2, h // 2
    H = np.asarray(Image.fromarray((np.clip(H / 46, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.1))).astype('float32') / 255 * 23
    gy, gx = np.gradient(H); nz = 1 / np.sqrt(1 + (gx * 1.35) ** 2 + (gy * 1.35) ** 2); nx, ny = -gx * 1.35 * nz, -gy * 1.35 * nz; Y = np.linspace(0, 1, h)[:, None] * np.ones((1, w)); rg = np.random.default_rng(5); n = fbm(w, h, 22, 10, 5, rg); sc = fbm(w, h, 8, 90, 3, rg)
    l1 = np.clip(nx * -.45 + ny * -.75 + nz * .48, 0, 1); l2 = np.clip(nx * .35 + ny * .85 + nz * .1, 0, 1); spec = np.clip(nx * -.3 + ny * -.62 + nz * .72, 0, 1) ** 26
    y = (Y - .16) / .68; steel = mixc((250, 238, 214), (196, 168, 132), ss(.0, .62, y)); steel = mixc(steel, (150, 84, 40), ss(.5, 1.05, y)); c = steel * (.16 + 1.0 * l1)[..., None] * (.74 + .42 * n + .16 * (sc - .5))[..., None] + np.array([255, 116, 40], 'float32') * (l2 * (.22 + .85 * ss(.2, 1, y)))[..., None] + np.array([255, 246, 226], 'float32') * (spec * .85)[..., None]
    ol = np.clip(H / 1.6, 0, 1); c = c * ol[..., None] + np.array([255, 214, 150], 'float32') * ((1 - ol) * .8)[..., None]
    mi = Image.fromarray((np.clip(M2, 0, 1) * 255).astype('uint8')); dk = np.asarray(mi.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(3))).astype('float32') / 255; sh = np.roll(np.asarray(mi.filter(ImageFilter.GaussianBlur(10))).astype('float32') / 255, 9, 0); glow = np.asarray(mi.filter(ImageFilter.GaussianBlur(26))).astype('float32') / 255
    ba = np.clip(dk * .95 + sh * .55, 0, 1); bc = np.array([14, 6, 8], 'float32') * np.ones((h, w, 1)); ga = np.clip(glow * .75, 0, 1) * (1 - ba); A = ba + ga; bc = (bc * ba[..., None] + np.array([255, 104, 36], 'float32') * ga[..., None]) / np.maximum(A, 1e-3)[..., None]
    M2 = np.clip(M2, 0, 1); C = c * M2[..., None] + bc * (1 - M2[..., None]); A = np.maximum(A * .92, M2); save(np.dstack([C, A * 255]), 'logo', (round(w * 230 / h), 230), 72, 80)

if 'party' in want:   # 앞: 벼랑 끝에 서서 성을 바라보는 네 직업. 해를 등져 어둡고, 해 쪽 가장자리만 물듦. 얼굴이 안 보여 얼굴을 새로 만들어도 다시 찍을 일이 없음
    D = sys.argv[4]; W0, H0 = 1500, 560; o = np.zeros((H0, W0, 4), 'float32'); rg = np.random.default_rng(12); Y, X = np.mgrid[0:H0, 0:W0].astype('float32'); SUN = np.array([W0 / 2, -140.])
    def over(c, a): o[..., :3] = o[..., :3] * (1 - a[..., None]) + c * a[..., None]; o[..., 3] = a + o[..., 3] * (1 - a)
    def ledge(seed, base, top, bot):   # 가운데가 꺼진 바위 턱
        n = fbm(W0, 8, 22, 2, 6, np.random.default_rng(seed))[3]; d = np.abs(np.arange(W0) - W0 / 2) / (W0 / 2); e = base - 46 * ss(.12, .34, d) + 26 * ss(.72, 1., d) - (n - .5) * 34; g = fbm(W0, H0, 40, 22, 6, np.random.default_rng(seed + 1)); m = np.clip(Y - e[None, :], 0, 1); l = np.clip(np.roll(g, 5, 0) - g + .5, 0, 1); t = ss(0, 90, Y - e[None, :])[..., None]
        c = (np.array(top, 'float32') * (1 - t) + np.array(bot, 'float32') * t) * (.35 + 1.3 * ss(.38, .66, l))[..., None]; r = np.exp(-(Y - e[None, :]) / 3.2) * np.exp(-(d[None, :] / .62) ** 2) * m; c = c + np.array([255, 140, 74], 'float32') * (r * .85)[..., None]; over(c, m); return e
    e = ledge(5, 470, (66, 30, 32), (12, 7, 12))
    for k, x, hh, fl in (('mage', 232, 252, 1), ('knight', 372, 278, 0), ('lord', 1128, 294, 1), ('archer', 1272, 264, 0)):
        import os
        if not os.path.exists(f'{D}/back_{k}_0.webp'): continue
        B, Wt = (np.asarray(Image.open(f'{D}/back_{k}_{i}.webp').convert('RGB')).astype('float32') for i in (0, 1)); a = np.clip(1 - (Wt - B).mean(2) / 255, 0, 1); a[a < .04] = 0; c = np.clip(B / np.maximum(a, .02)[..., None], 0, 255); im = Image.fromarray(np.dstack([c, a * 255]).astype('uint8'), 'RGBA'); im = im.crop(im.getbbox()); im = im.resize((round(im.width * hh / im.height), hh), Image.LANCZOS); im = im.transpose(Image.FLIP_LEFT_RIGHT) if fl else im
        q = np.asarray(im).astype('float32'); al = q[..., 3] / 255; ft = np.where(al[int(hh * .95):].max(0) > .4)[0].mean(); X0, Y0 = round(x - ft), round(e[int(x)] - hh + 9); x1, x2 = max(0, X0), min(W0, X0 + im.width); q = q[:, x1 - X0:x2 - X0]; al = al[:, x1 - X0:x2 - X0]; yy = np.linspace(0, 1, hh)[:, None]
        lum = q[..., :3] @ np.array([.3, .5, .2], 'float32'); col = q[..., :3] * np.array([.88, .7, .72], 'float32') + np.array([10, 4, 8], 'float32'); col = col * (1 - .5 * yy[..., None]); s1 = 1 if x < W0 / 2 else -1; pad = np.pad(al, 6)
        def sh(dx, dy): return np.roll(np.roll(pad, dy, 0), dx, 1)[6:-6, 6:-6]
        rim = np.clip(al - sh(-3 * s1, 2), 0, 1) * .95 + np.clip(al - sh(-6 * s1, 3), 0, 1) * .35; tex = np.clip(lum - np.asarray(Image.fromarray(np.clip(lum, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(4))).astype('float32'), 0, 60) / 60; col = col + np.array([255, 150, 84], 'float32') * np.clip(rim * (1.1 - .5 * yy) + tex * .3 * (1 - yy), 0, 1)[..., None]
        sdw = np.exp(-(((X - x) / (hh * .2)) ** 2 + ((Y - e[int(x)] - 6) / 9) ** 2)) * o[..., 3] * .75; o[..., :3] *= (1 - sdw)[..., None]
        T = np.zeros_like(o); y1 = max(0, Y0); T[y1:Y0 + hh, x1:x2, :3] = col[y1 - Y0:]; T[y1:Y0 + hh, x1:x2, 3] = al[y1 - Y0:]; over(T[..., :3], T[..., 3])
    ledge(31, 540, (26, 12, 17), (5, 3, 7)); A = o[..., 3]; save(np.dstack([o[..., :3], A * 255]), 'party', None, 72, 78)

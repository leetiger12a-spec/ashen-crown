# 마법사 로브·엘프 경갑 가방 아이콘(2026-12-23): 게임 3D 모델의 옷(tools/art/robe/<mage|archer>.webp = 앞모습 렌더)에서 얼굴·손·화살통을 빼고,
# 갑옷마다 색 + 무늬 + 어깨·가슴·뒤 장식을 다르게 입힘. 배경색은 같은 갑옷의 판금 아이콘(tools/art/ai/<id>.webp)에서 가져와 한 벌로 보이게.
# 사용: python3 tools/art/icons_robe.py [시험 그림 폴더]  → src/assets/icons/{robe,lite}_<id>.webp + 바닥 그림 src/assets/loot/ (필요: pillow numpy)
import sys, os, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
H = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(H, '../../src/assets'); N = 1024
hx = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)); B = lambda im, r: im.filter(ImageFilter.GaussianBlur(r))
NOISE = np.asarray(Image.fromarray(np.uint8(np.random.default_rng(3).random((128, 128)) * 255)).resize((N, N), Image.BICUBIC), float) / 255 * .3 + .85
def polym(p, s=1): m = Image.new('L', (N, N)); ImageDraw.Draw(m).polygon(p, fill=255); return B(m, s) if s else m
def base(w):
    im = Image.open(f'{H}/robe/{w}.webp').convert('RGBA'); a = np.asarray(im.getchannel('A'), float) / 255
    if w == 'mage':
        for p in ([(285, 486), (356, 492), (356, 555), (285, 555)], [(662, 488), (710, 488), (710, 550), (672, 550), (656, 516)]): a *= 1 - np.asarray(polym(p, 0), float) / 255
        im.putalpha(Image.fromarray(np.uint8(a * 255))); hood = polym([(524, 111), (560, 128), (590, 165), (612, 200), (596, 207), (560, 212), (530, 234), (498, 226), (478, 234), (464, 212), (436, 205), (440, 180), (462, 140), (490, 118)], 3)   # 얼굴 → 빈 두건 안쪽
        im = Image.composite(Image.merge('RGBA', [Image.new('L', (N, N), v) for v in (16, 13, 20)] + [im.getchannel('A')]), im, hood)
    else:   # 오른쪽 절반(깨끗한 쪽)만 따서 좌우 대칭으로
        k = polym([(457, 198), (530, 197), (556, 206), (602, 209), (642, 225), (662, 258), (667, 297), (646, 308), (651, 340), (656, 352), (669, 395), (679, 399), (674, 440), (674, 480), (681, 522), (655, 527), (620, 522), (616, 470), (612, 432), (600, 420), (592, 395), (586, 350), (572, 326), (560, 300), (552, 308), (548, 345), (534, 392), (548, 420), (562, 442), (602, 520), (613, 558), (588, 553), (566, 536), (540, 492), (524, 467), (512, 482), (500, 550), (476, 582), (457, 582)], 1)
        neck = polym([(440, 196), (506, 196), (498, 222), (492, 236), (500, 247), (532, 250), (500, 261), (457, 266), (430, 266)], 2)
        im = Image.composite(Image.merge('RGBA', [Image.new('L', (N, N), v) for v in (18, 15, 14)] + [Image.new('L', (N, N), 255)]), im, neck); b = np.asarray(im.getchannel('A'), float) / 255 * np.asarray(k, float) / 255; im.putalpha(Image.fromarray(np.uint8(b * 255)))
        r = im.crop((457, 0, 757, N)); o = Image.new('RGBA', (N, N)); o.paste(r, (457, 0)); o.paste(r.transpose(Image.FLIP_LEFT_RIGHT), (157, 0)); im = o
    return im
def recolor(im, w, main, sec, trim):
    if w == 'mage': sec = '#%02x%02x%02x' % tuple(int(a * .72 + b * .28) for a, b in zip(hx(sec), hx(main)))   # 겉감(보라/초록) → main, 안감·흰 천 → sec, 금빛 테 → trim
    p = np.asarray(im, float) / 255; c = p[..., :3]; mx = c.max(-1); mn = c.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-3); r, g, b = c[..., 0], c[..., 1], c[..., 2]; L = c @ [.3, .59, .11]
    m = np.clip((np.minimum(r, b) - g) / np.maximum(mx, .04) * 3.5, 0, 1) if w == 'mage' else np.clip((g - np.maximum(r, b)) / np.maximum(mx, .04) * 7, 0, 1); m *= mx > .02
    if w == 'archer': L = np.where(m > .3, L * 2.1, L)
    else: L = np.where(m > .3, mx * 1.25, L)
    f = lambda col, l, hi: np.clip(np.array(hx(col)) / 255 * (l * hi)[..., None] + np.clip(l - .75, 0, 1)[..., None] * .5, 0, 1)
    wh = np.clip((.34 - sat) * 6, 0, 1) * np.clip((mx - .3) * 5, 0, 1) * (1 - m); gd = np.clip((sat - .14) * 6, 0, 1) * np.clip((r - b) * 7, 0, 1) * np.clip((mx - .22) * 5, 0, 1) * (1 - m) * (1 - wh)
    o = c * (1 - (m + wh + gd * .7).clip(0, 1))[..., None] + f(main, L, 2.3 if w == 'mage' else 1.7) * m[..., None] + f(sec, L, 1. if w == 'mage' else .8) * wh[..., None] + f(trim, L, 1.7) * (gd * .7)[..., None]
    q = np.dstack([np.clip(o, 0, 1), p[..., 3]]); return Image.fromarray(np.uint8(q * 255), 'RGBA'), Image.fromarray(np.uint8(np.clip(m, 0, 1) * p[..., 3] * 255))
class Art:
    def __init__(s): s.im = Image.new('RGBA', (N, N))
    def over(s, o): s.im = Image.alpha_composite(s.im, o)
    def glow(s, m, col, r, k=1.): o = Image.new('RGBA', (N, N), (*hx(col), 0)); o.putalpha(B(m, r).point(lambda v: min(255, int(v * k)))); s.over(o)
    def solid(s, p, c1, c2, line=7, glow=None, gr=26):   # 위 밝고 아래 어두운 조각 + 진한 테두리 + 왼쪽 위 밝은 모서리
        m = polym(p, 0)
        if glow: s.glow(m, glow, gr, 1.5)
        y0, y1 = min(q[1] for q in p), max(q[1] for q in p) + 1; t = np.clip((np.arange(N) - y0) / (y1 - y0), 0, 1)[:, None, None]; g = np.array(hx(c1)) * (1 - t) + np.array(hx(c2)) * t; g = np.broadcast_to(g, (N, N, 3))
        x0, x1 = max(0, int(min(q[0] for q in p)) - 40), min(N, int(max(q[0] for q in p)) + 40); y0, y1 = max(0, int(y0) - 40), min(N, int(y1) + 40)
        if x1 <= x0 or y1 <= y0: return
        mc = m.crop((x0, y0, x1, y1)); w = max(4, min(x1 - x0, y1 - y0) * .055); h = np.asarray(B(mc, w), float) / 255 + .5 * np.asarray(B(mc, w * 2.2), float) / 255   # 가장자리가 둥근 입체: 흐린 높이 → 왼쪽 위 빛
        gy, gx = np.gradient(h); n = np.sqrt((gx * w * 2.6) ** 2 + (gy * w * 2.6) ** 2 + 1); li = np.clip((gx * w * 2.6 * .5 + gy * w * 2.6 * .62 + .6) / n, 0, 1.4); sp = np.clip(li - .92, 0, 1) * 1.7; tx = NOISE[y0:y1, x0:x1]
        c = g[y0:y1, x0:x1] / 255 * (.34 + 1.0 * li)[..., None] * tx[..., None] + sp[..., None]; o = Image.new('RGBA', (N, N)); o.paste(Image.fromarray(np.uint8(np.dstack([np.clip(c, 0, 1) * 255, np.asarray(mc, float)])), 'RGBA'), (x0, y0))
        sh = Image.new('RGBA', (N, N), (0, 0, 0, 0)); sh.putalpha(B(m.transform((N, N), Image.AFFINE, (1, 0, -5, 0, 1, -8)), 7).point(lambda v: int(v * .55))); s.over(sh)
        d = ImageDraw.Draw(o); d.line([*p, p[0]], fill=(*[int(v * .3) for v in hx(c2)], 255), width=max(2, line // 2), joint='curve'); s.over(o)
    def line(s, p, col, w=10, glow=14): m = Image.new('L', (N, N)); d = ImageDraw.Draw(m); d.line(p, fill=255, width=w, joint='curve'); s.glow(m, col, glow, 1.7); s.glow(m, '#' + ''.join('%02x' % min(255, int(v * .45 + 150)) for v in hx(col)), 1.5)
    def ring(s, x, y, rx, ry, col, w=12, glow=18, a0=0, a1=360): s.line([(x + math.cos(math.radians(a)) * rx, y + math.sin(math.radians(a)) * ry) for a in range(a0, a1 + 1, 6)], col, w, glow)
    def gem(s, x, y, r, col, trim, sy=1.25): s.solid([(x + math.cos(t * math.pi / 8) * r * 1.35, y + math.sin(t * math.pi / 8) * r * 1.35 * sy) for t in range(16)], trim, '#%02x%02x%02x' % tuple(int(v * .5) for v in hx(trim)), 6); s.solid([(x + math.cos(t * math.pi / 4) * r, y + math.sin(t * math.pi / 4) * r * sy) for t in range(8)], '#%02x%02x%02x' % tuple(min(255, int(v * .6 + 110)) for v in hx(col)), col, 4, col, 16)
def T(p, x, y, s=1., rot=0., fl=1): c, n = math.cos(math.radians(rot)), math.sin(math.radians(rot)); return [(x + fl * s * (a * c - b * n), y + s * (a * n + b * c)) for a, b in p]
FLAME = [(0, -100), (22, -55), (45, -75), (42, -20), (30, 10), (0, 20), (-30, 10), (-42, -25), (-30, -62), (-14, -45)]
SPIKE = [(-22, 14), (-12, -45), (0, -110), (14, -45), (24, 14)]
CRYS = [(-20, 12), (-26, -40), (0, -112), (22, -48), (20, 12)]
LEAF = [(0, 8), (-30, -28), (-26, -68), (0, -112), (28, -66), (28, -26)]
FEATH = [(-10, 10), (-24, -40), (-20, -90), (2, -142), (18, -92), (20, -42), (10, 10)]
STAR = [(math.sin(k * math.pi / 5) * (60 if k % 2 == 0 else 24), -math.cos(k * math.pi / 5) * (60 if k % 2 == 0 else 24)) for k in range(10)]
STAR4 = [(math.sin(k * math.pi / 4) * (62 if k % 2 == 0 else 15), -math.cos(k * math.pi / 4) * (62 if k % 2 == 0 else 15)) for k in range(8)]
BOLT = [(14, -90), (-34, 6), (-4, 6), (-22, 84), (38, -18), (6, -18), (30, -90)]
CROWN = [(-60, 34), (-70, -34), (-34, -2), (0, -54), (34, -2), (70, -34), (60, 34)]
SUN = [(math.sin(k * math.pi / 12) * (66 if k % 2 == 0 else 38), -math.cos(k * math.pi / 12) * (66 if k % 2 == 0 else 38)) for k in range(24)]
CLOUD = [(math.cos(a * math.pi / 24) * 60 * (1 + .16 * abs(math.sin(a * math.pi / 6))), math.sin(a * math.pi / 24) * 34 * (1 + .28 * abs(math.sin(a * math.pi / 6)))) for a in range(48)]
GATE = [(-44, 56), (-44, -20), (-30, -48), (0, -62), (30, -48), (44, -20), (44, 56), (24, 56), (24, -14), (0, -36), (-24, -14), (-24, 56)]
# id: 겉감, 안감, 테, 빛, 가슴 문장, 어깨, 뒤, 무늬
TH = {
 'leather': ('#7a4a2a', '#c8b496', '#8a6a48', '#c89058', None, None, None, None), 'chain': ('#2f5fb0', '#dfe6f4', '#b8c4d8', '#6fb0ff', 'gem', None, None, 'mail'), 'plate': ('#6a34b0', '#f4f0e6', '#d8b050', '#d090ff', 'star4', 'round', None, None),
 'ashen': ('#2c2628', '#5a4c48', '#8a5a3a', '#ff7a20', 'flame', 'flame', None, 'crack'), 'tidep': ('#1f8f86', '#d8f4f0', '#8fd8d0', '#6ff0ff', 'wave', 'fin', None, 'wave'), 'obsp': ('#241e2a', '#3c3440', '#6a5a6a', '#ff3020', 'gem', 'spike', None, 'crack'),
 'rimep': ('#6fb4e8', '#f0f8ff', '#c8e4f8', '#bfe8ff', 'star4', 'crys', None, 'frost'), 'stormp': ('#4a5068', '#d0d4e0', '#c8b060', '#ffe040', 'bolt', 'bolt', None, 'bolt'), 'voidp': ('#4a2088', '#2c2240', '#8a68c0', '#c070ff', 'eye', 'spike', 'smoke', None),
 'starp': ('#22408f', '#dce8f8', '#b8c8f0', '#fff0b0', 'star', 'star', None, 'stars'), 'originp': ('#7a5238', '#cdb090', '#c89060', '#40f0d0', 'rune', 'stone', None, 'rune'), 'silentp': ('#56647a', '#9aa6b8', '#7a8698', '#a8c0d8', 'tower', 'layer', None, None),
 'flamep': ('#d8481a', '#ffd890', '#f0a040', '#ff8a20', 'flame', 'flame', 'fire', None), 'dawnp': ('#e8c890', '#fffaf0', '#f0c868', '#ffe8a8', 'sun', 'wing', None, None), 'sunp': ('#d89a20', '#fff0c0', '#ffd860', '#ffc040', 'sun', 'layer', 'rays', None),
 'haloa': ('#e8dcc0', '#ffffff', '#e8c870', '#ffeeb0', 'circle', 'round', 'halo', None), 'noeraa': ('#5aa4dc', '#ffffff', '#d8ecfa', '#d8f0ff', 'cloud', 'cloud', None, 'clouds'), 'isera': ('#6a5830', '#d8ccb0', '#c8a050', '#40e0c0', 'gate', 'stone', None, None),
 'kaira': ('#7c7a80', '#e8e4dc', '#d8b050', '#ffd860', 'crown', 'layer', None, None), 'veya': ('#5a4028', '#a8b080', '#8a6a40', '#50f060', 'gem', 'thorn', 'branch', 'vine'), 'orwa': ('#6aa040', '#f0f4d8', '#c8d880', '#ffc040', 'gem', 'leaf', None, 'vine'),
 'eila': ('#2f8a78', '#d8f4ec', '#90d8c0', '#a0ffe8', 'swirl', 'fin', 'wind', None), 'tesa': ('#3a4050', '#8c94a8', '#7a88a0', '#60c0ff', 'gem', 'cloud', 'storm', None), 'urvp': ('#4a4a50', '#a8a498', '#b0a060', '#50c8ff', 'gem3', 'bolt', None, 'bolt'), 'arvp': ('#e0b030', '#fff8e0', '#ffe080', '#a8e0ff', 'wingm', 'feath', 'wings', None),
 'hesa': ('#8c3c34', '#ffe0b8', '#e0a050', '#ffb050', 'flame', 'round', 'halo', None),
}
OWN = {('archer', 'chain'): ('#7fa89a', '#e4ece4', '#b8d0b8', '#90ffc0', 'gem', None, None, 'mail'), ('archer', 'plate'): ('#aeb8c8', '#f0f2f6', '#d8dce8', '#e0f0ff', 'star4', 'round', None, None)}   # 직업 이름에 맞춤: 요정 사슬옷·은빛 경갑
AT = {'mage': dict(sh=((398, 262), (680, 262)), ch=(520, 335), top=(524, 150), cx=524, cy=330, k=1.), 'archer': dict(sh=((290, 240), (624, 240)), ch=(457, 360), top=(457, 225), cx=457, cy=380, k=.92)}
def make(w, i):
    main, sec, trim, gl, emb, sho, back, pat = OWN.get((w, i), TH[i]); P = AT[w]; rnd = random.Random(i); k = P['k']; cx, cy = P['cx'], P['cy']; lo = '#%02x%02x%02x' % tuple(int(v * .5) for v in hx(trim)); gh = '#%02x%02x%02x' % tuple(min(255, int(v * .5 + 128)) for v in hx(gl)); gd = '#%02x%02x%02x' % tuple(int(v * .7) for v in hx(gl))
    bk, art = Art(), Art()
    if back == 'smoke': [bk.glow(polym(T(CLOUD, cx + rnd.uniform(-250, 250), cy + rnd.uniform(-200, 330), 2.2), 0), gl, 46, .5) for _ in range(12)]
    if back == 'fire':
        for f in (-1, 1): [bk.solid(T(FLAME, cx + f * (150 + j * 42), cy + 60 - j * 22 + (j % 2) * 40, 2. - j * .2, f * (10 + j * 9)), gh, gl, 6, gl) for j in range(4)]
    if back == 'rays': [bk.solid(T([(-14, 0), (0, -400), (14, 0)], cx, cy - 60, 1, a), '#fff0b0', gl, 4, gl, 12) for a in range(-110, 111, 20)]
    if back == 'halo': bk.ring(cx, P['top'][1] - 20, 190, 190, gl, 20, 26)
    if back == 'branch':
        for f in (-1, 1): [bk.solid(T([(-13, 0), (-8, -110), (-40, -170), (-4, -140), (6, -230), (14, -120), (46, -165), (12, -90), (13, 0)], cx + f * (130 + j * 70), cy - 60 + j * 60, 1., f * (14 + j * 24)), '#8a6440', '#4a3018', 6) for j in range(3)]
    if back == 'wind': [bk.ring(cx + f * 170, cy + y, 150, 60, gl, 12, 16, 200 if f < 0 else 160, 420 if f < 0 else 380) for f, y in ((-1, -140), (1, -40), (-1, 80), (1, 170))]
    if back == 'storm': [bk.solid(T(CLOUD, cx + x, cy + y, s), '#8a94a8', '#3a4252', 6) for x, y, s in ((-230, -120, 1.9), (230, -150, 2.), (-250, 90, 1.7), (250, 70, 1.8))]; [bk.solid(T(BOLT, cx + x, cy + y, 1.3), gh, gl, 4, gl) for x, y in ((-270, 200), (275, 190))]
    if back == 'wings':
        for f in (-1, 1): [bk.solid(T(FEATH, cx + f * (120 + j * 24), cy - 40 + j * 34, 2.2 - j * .2, f * (32 + j * 17)), '#ffffff', '#c8dcf0', 6, gl, 14) for j in range(6)]
    im, mm = recolor(BASE[w], w, main, sec, trim); q = Art()   # 무늬: 겉감 위에만
    if pat == 'crack':
        for _ in range(15):
            x, y = cx + rnd.uniform(-190, 190), cy + rnd.uniform(-150, 420); L = [(x, y)]
            for _ in range(5): x += rnd.uniform(-34, 34); y += rnd.uniform(14, 44); L.append((x, y))
            q.line(L, gl, 8, 12)
    if pat == 'wave': [q.line([(x, cy + y + math.sin(x / 22) * 12) for x in range(cx - 260, cx + 260, 8)], gl, 6, 5) for y in range(-140, 560, 60)]
    if pat == 'frost': [q.solid(T(STAR4, cx + rnd.uniform(-220, 220), cy + rnd.uniform(-130, 480), rnd.uniform(.4, .8), rnd.uniform(0, 45)), '#ffffff', gl, 2, gl, 8) for _ in range(34)]
    if pat == 'bolt': [q.solid(T(BOLT, cx + f * (120 + (j % 2) * 40), cy - 60 + j * 105, 1., f * 12, f), gh, gl, 3, gl, 14) for f in (-1, 1) for j in range(5)]
    if pat == 'stars': [q.solid(T(STAR4, cx + rnd.uniform(-240, 240), cy + rnd.uniform(-150, 560), rnd.uniform(.2, .55)), '#ffffff', gl, 1, gl, 8) for _ in range(60)]
    if pat == 'rune': [q.line(T(p, cx + f * 130, cy - 40 + j * 120, 1.1), gl, 8, 12) for f in (-1, 1) for j in range(4) for p in ([(-20, -30), (20, -10), (-20, 14), (20, 34)],)]
    if pat == 'clouds': [q.solid(T(CLOUD, cx + rnd.uniform(-220, 220), cy + rnd.uniform(-120, 520), rnd.uniform(.5, .9)), '#ffffff', '#cfe6f8', 2) for _ in range(22)]
    if pat == 'vine': [q.line([(cx + f * (125 + 26 * math.sin(y / 40)), cy + y) for y in range(-150, 560, 10)], '#8ad050' if i == 'orwa' else gl, 9, 8) for f in (-1, 1)]
    if pat == 'mail':
        for y in range(180, 960, 20): [q.ring(x + (y // 20 % 2) * 11, y, 9, 8, '#c8d8f0', 3, 1) for x in range(cx - 260, cx + 260, 22)]
    o = q.im; o.putalpha(Image.fromarray(np.uint8(np.asarray(o.getchannel('A'), float) * np.asarray(mm, float) / 255 * (.55 if pat in ('mail', 'wave') else .95)))); im = Image.alpha_composite(im, o)
    for f, (x, y) in zip((-1, 1), P['sh']):
        S = lambda p, dx, dy, s, r, a=trim, b=lo, g=None: art.solid(T(p, x + f * dx, y + dy, s * k, r, f), a, b, 6, g, 14)
        if sho == 'flame': [S(FLAME, dx, dy, s, r, gh, gl, gl) for dx, dy, s, r in ((40, 0, 1., 25), (-10, -10, 1.25, 5), (75, 30, .8, 45))]
        if sho == 'spike': [S(SPIKE, dx, dy, s, r, '#%02x%02x%02x' % tuple(min(255, v + 60) for v in hx(trim)), lo, gl) for dx, dy, s, r in ((60, 14, 1.1, 48), (10, -10, 1.35, 20), (-36, -14, .9, -2))]
        if sho == 'crys': [S(CRYS, dx, dy, s, r, '#ffffff', gl, gl) for dx, dy, s, r in ((66, 14, 1., 50), (20, -4, 1.4, 22), (-28, -8, 1.05, -4), (44, 24, .7, 80))]
        if sho == 'bolt': S(BOLT, 20, -50, 1.3, 18, gh, gl, gl)
        if sho == 'star': S(STAR, 14, -8, 1.05, 12, '#ffffff', gl, gl)
        if sho in ('round', 'layer', 'stone'):
            for j in range({'round': 1, 'layer': 3, 'stone': 2}[sho]): S([(math.cos(a * math.pi / 12) * 82, -math.sin(a * math.pi / 12) * (62 if sho != 'stone' else 50 + 14 * (a % 3))) for a in range(13)] + [(-70, 22), (70, 22)], 6 + j * 20, 8 + j * 34, 1.05 - j * .1, 18 + j * 8)
            if sho != 'layer': art.gem(x + f * 10, y - 8, 17, gl, trim, 1)
        if sho == 'fin': [S(FEATH, dx, dy, s, r, sec, main, gl) for dx, dy, s, r in ((62, 24, .9, 62), (34, 4, 1.05, 40), (0, -6, 1.1, 18))]
        if sho == 'cloud': [S(CLOUD, dx, dy, s, 0, '#ffffff' if i == 'noeraa' else '#98a2b6', '#b8d4ec' if i == 'noeraa' else '#4a5468') for dx, dy, s in ((44, 14, .9), (-8, 0, 1.15))]
        if sho == 'wing': [S(FEATH, dx, dy, s, r, '#ffffff', trim, gl) for dx, dy, s, r in ((70, 26, 1.1, 70), (44, 6, 1.35, 48), (10, -4, 1.45, 24))]
        if sho == 'thorn': [S(SPIKE, dx, dy, s, r, '#9a7448', '#4a3018') for dx, dy, s, r in ((70, 20, 1.2, 70), (30, -4, 1.6, 34), (-20, -10, 1.3, 4))]
        if sho == 'leaf': [S(LEAF, dx, dy, s, r, '#c8f070', '#4a9028') for dx, dy, s, r in ((60, 18, 1.05, 66), (24, -4, 1.25, 30), (-24, -8, 1., -6))]
        if sho == 'feath': [S(FEATH, dx, dy, s, r, '#fff4c0', trim, gl) for dx, dy, s, r in ((50, 14, 1., 52), (12, -4, 1.2, 24))]
    x, y = P['ch']; E = lambda p, s=1., r=0, a=gh, b=gl: art.solid(T(p, x, y, s * k, r), a, b, 5, gl, 16)
    {'gem': lambda: art.gem(x, y, 34, gl, trim), 'gem3': lambda: [art.gem(x + dx, y + dy, r, gl, trim) for dx, dy, r in ((-62, -10, 20), (62, -10, 20), (0, 14, 32))], 'star4': lambda: E(STAR4, 1.2), 'flame': lambda: E(FLAME, 1.05), 'bolt': lambda: E(BOLT, 1.05), 'star': lambda: E(STAR, 1.15), 'sun': lambda: E(SUN, 1.1), 'crown': lambda: E(CROWN, 1., 0, '#fff0a0', '#d89a20'), 'cloud': lambda: E(CLOUD, 1.05, 0, '#ffffff', '#b8dcf8'), 'gate': lambda: (E(GATE, 1., 0, trim, lo), art.gem(x, y + 14, 17, gl, trim)),
     'wave': lambda: [art.line([(x + a, y + dy + math.sin(a / 13) * 13) for a in range(-62, 63, 6)], gl, 12, 12) for dy in (-26, 6, 38)], 'eye': lambda: (E([(math.cos(a * math.pi / 8) * 68, math.sin(a * math.pi / 8) * 34) for a in range(16)], 1., 0, '#e8d0ff', gl), art.solid(T([(0, -30), (11, 0), (0, 30), (-11, 0)], x, y), '#20082c', '#20082c', 2)),
     'rune': lambda: [art.line(T(p, x, y, 1.25), gl, 11, 16) for p in ([(0, -46), (34, 0), (0, 46), (-34, 0), (0, -46)], [(0, -46), (0, 46)])], 'tower': lambda: E([(-34, 56), (-26, -20), (-40, -20), (-40, -56), (-18, -56), (-18, -40), (18, -40), (18, -56), (40, -56), (40, -20), (26, -20), (34, 56)], 1., 0, '#d8e0ec', '#7a8698'), 'circle': lambda: art.ring(x, y, 44, 44, gl, 14, 14),
     'swirl': lambda: art.line([(x + math.cos(a / 5) * a * 1.1, y + math.sin(a / 5) * a * 1.1) for a in range(4, 56)], gl, 12, 14), 'wingm': lambda: [art.solid(T(FEATH, x + f * 8, y + 20 + j * 8, .72 - j * .1, f * (28 + j * 28)), '#ffffff', gl, 4, gl, 10) for f in (-1, 1) for j in range(3)]}.get(emb, lambda: None)()
    return Image.alpha_composite(Image.alpha_composite(bk.im, im), art.im)
BASE = {w: base(w) for w in ('mage', 'archer')}
def pack(i, w):
    pre = {'mage': 'robe', 'archer': 'lite'}[w]; g = make(w, i); body = BASE[w].getchannel('A').getbbox(); a = g.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
    ai = np.asarray(Image.open(f'{H}/ai/{i}.webp').convert('RGB').resize((64, 64)), float); col = np.concatenate([ai[3:9, 3:9].reshape(-1, 3), ai[3:9, -9:-3].reshape(-1, 3)]).mean(0) * 1.35 + 8   # 같은 갑옷 판금 아이콘의 배경색
    x0, x1 = min(a[0], body[0]), max(a[2], body[2]); cx = (body[0] + body[2]) / 2; hh = 760 if w == 'mage' else max(x1 - x0, a[3] - a[1]) * 1.06; hh = 760 if w == 'mage' else min(max(hh, 500), 590); y0 = (a[1] + body[1]) / 2 - 26 if w == 'mage' else (body[1] + body[3]) / 2 - 30 - hh / 2; box = [int(v) for v in (cx - hh / 2, y0, cx + hh / 2, y0 + hh)]
    s = Image.new('RGBA', (box[2] - box[0], box[3] - box[1])); s.paste(g, (-box[0], -box[1])); s = s.resize((256, 256), Image.LANCZOS); yy, xx = np.mgrid[0:256, 0:256]; r = np.clip(np.hypot(xx - 128, yy - 128) / 181, 0, 1)[..., None]
    bg = Image.fromarray(np.uint8(np.clip(col * (1.7 - 1.1 * r), 0, 255))).convert('RGBA'); gl = Image.new('RGBA', (256, 256), (*hx(TH[i][3]), 0)); gl.putalpha(B(s.getchannel('A'), 10).point(lambda v: int(v * .3)))
    o = Image.alpha_composite(Image.alpha_composite(bg, gl), s).convert('RGB'); q = Image.new('RGB', (256, 256), (6, 5, 5)); q.paste(o.crop((8, 8, 248, 248)), (8, 8)); big = ImageEnhance.Contrast(q).enhance(1.08); us = ImageFilter.UnsharpMask(.6, 70, 0)
    c = g.crop(a); f = 60 / max(c.size); c = c.resize((max(1, round(c.width * f)), max(1, round(c.height * f))), Image.LANCZOS).filter(us); l = Image.new('RGBA', (64, 64)); l.paste(c, ((64 - c.width) // 2, (64 - c.height) // 2))
    if len(sys.argv) > 1: big.save(f'{sys.argv[1]}/{pre}_{i}.png'); l.save(f'{sys.argv[1]}/l_{pre}_{i}.png')
    else: big.resize((64, 64), Image.LANCZOS).filter(us).save(f'{A}/icons/{pre}_{i}.webp', quality=88, method=6); l.save(f'{A}/loot/{pre}_{i}.webp', quality=86, method=6, alpha_quality=90)
ONLY = [v for v in os.environ.get('ONLY', '').split(',') if v]   # ONLY=hesa: 새 갑옷만
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as e: [f.result() for f in [e.submit(pack, i, w) for w in BASE for i in TH if not ONLY or i in ONLY]]

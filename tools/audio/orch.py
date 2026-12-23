# 실제 악기 녹음(VSCO 2 CE · VCSL, CC0)으로 악보를 연주해 음원을 만드는 연주기(96-음악). 곡은 songs.py
# 쓰는 법: python3 tools/audio/orch.py <녹음 창고> <나올 폴더> [곡 이름]
import sys, os, re, glob, zlib, functools, numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import butter, sosfilt, fftconvolve
import soundfile as sf
from mix import save
SR = 44100; LIB = sys.argv[1] if len(sys.argv) > 1 else ''; OUT = sys.argv[2] if len(sys.argv) > 2 else ''; PAD = .6
NM = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
V, L = 'VSCO-2-CE/', 'VCSL/'; REC = L + 'Aerophones/Edge-blown Aerophones/Baroque '
# 폴더, 이름보다 실제가 높은 반음, 좌우 자리(-1~1), 크기, 울림, 끝맺는 시간, 저음 거름
INST = {
 'vln': (V + 'Strings/Violin Section/susVib', 12, -.45, 1, .5, .28, 180), 'vla': (V + 'Strings/Viola Section/susvib', 12, .1, .9, .5, .3, 110), 'vc': (V + 'Strings/Cello Section/susvib', 12, .4, 1, .45, .3, 55), 'cb': (V + 'Strings/Solo Contrabass/SusVib', 12, .3, .9, .4, .3, 32),
 'solo': (V + 'Strings/Solo Violin/Arco Vib', 0, -.12, .95, .55, .25, 170), 'trem': (V + 'Strings/Violin Section/Trem', 12, -.4, .8, .55, .3, 170),
 'vlnS': (V + 'Strings/Violin Section/Spic', 12, -.45, .8, .4, .1, 170), 'vlaS': (V + 'Strings/Viola Section/spic', 12, .1, .85, .4, .1, 110), 'vcS': (V + 'Strings/Cello Section/spic', 12, .4, 1, .38, .12, 55), 'pizz': (V + 'Strings/Cello Section/pizzT', 12, .35, .9, .4, .4, 55),
 'horn': (V + 'Brass/F Horn/sus', 12, -.3, 1, .7, .3, 80), 'tbn': (V + 'Brass/Tenor Trombone/sus', 12, .35, .9, .55, .25, 70), 'tpt': (V + 'Brass/Trumpet/sus', 12, .25, .8, .55, .2, 160),
 'fl': (V + 'Woodwinds/Flute/susvib', 12, -.15, .85, .55, .2, 220), 'ob': (V + 'Woodwinds/Oboe/Vib', 12, .12, .8, .5, .2, 200), 'cl': (V + 'Woodwinds/Clarinet/susLong', 12, .15, .9, .5, .22, 130), 'bsn': (V + 'Woodwinds/Bassoon/vib', 12, .22, .85, .45, .22, 60),
 'rec': (REC + 'Tenor Recorder/SusVib', 12, -.1, .9, .5, .16, 230), 'harp': (V + 'Strings/Harp', 0, -.55, .95, .45, 1.6, 50), 'bell': (L + 'Idiophones/Struck Idiophones/Tubular Bells 1', 12, .5, .8, .8, 3, 90), 'chime': (L + 'Idiophones/Struck Idiophones/Hand Chimes', 12, -.35, .7, .7, 2, 150)}
PLUCK = {'harp', 'bell', 'chime', 'pizz', 'vlnS', 'vlaS', 'vcS'}
PC = V + 'Percussion/'
PERC = {'bd': (V + 'Percussion/BDrumNewhit_v[56]_*', 0, 1.1, .5), 'bdq': (V + 'Percussion/BDrumNewhit_v3_*', 0, .8, .5), 'bdf': (V + 'Percussion/BDrumNewhit_v7_*', 0, 1.3, .55), 'fd': (L + 'Membranophones/Struck Membranophones/Frame Drum/HDrumL_Hit_v3*', -.2, .8, .4), 'fs': (L + 'Membranophones/Struck Membranophones/Frame Drum/HDrumS_Hit_v3*', .3, .6, .4), 'fm': (L + 'Membranophones/Struck Membranophones/Frame Drum/HDrumS_HitMuted_v2*', .3, .5, .35), 'dk': (L + 'Membranophones/Struck Membranophones/Darbuka/Darbuka_1_hit_vl2*', .2, .6, .35), 'dt': (L + 'Membranophones/Struck Membranophones/Darbuka/Darbuka_3_hit_vl1*', .25, .45, .35),
 'sn': (PC + 'Snare2-HitSN_v5*', .1, .4, .4), 'sg': (PC + 'Snare2-taps_v3*', .1, .22, .4), 'tb': (PC + 'Tamb1-Hit*', -.35, .3, .4), 'cy': (L + 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_mp1*', .3, .4, .5), 'cc': (L + 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_hit_f1*', .3, .55, .5), 'cr': (L + 'Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_cresc_2s*', .3, .5, .5), 'go': (L + 'Idiophones/Struck Idiophones/Gong 1/gong_mf*', .45, .7, .7), 'sl': (PC + 'Sleighbells*', -.3, .25, .4), 'an': (PC + 'Anvil_Hit1_v2*', .4, .35, .5)}
def midi(s): m = re.match(r'([A-G])([#b]?)(-?\d)$', s); return 12 * (int(m[3]) + 1) + NM[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]
@functools.lru_cache(None)
def table(i):
    t = []
    for f in sorted(glob.glob(f'{LIB}/{glob.escape(INST[i][0])}/*.wav')):
        b = os.path.basename(f); m = re.search(r'_([A-G]#?-?\d)(?=[_.])', b)
        if not m: continue
        v = re.search(r'_(?:v|vl)(\d)|_([pf]+)[_.]', b); k = (int(v[1]) if v and v[1] else {'pp': 1, 'p': 2, 'f': 3, 'ff': 4, 'fff': 5}.get(v[2], 2) if v else 2); t.append((midi(m[1]) + INST[i][1], k, f))
    if not t: raise SystemExit('표본 없음: ' + i)
    return t
@functools.lru_cache(300)
def smp(f):
    x, sr = sf.read(f, always_2d=True, frames=48000 * 9); x = x[:, :2] if x.shape[1] > 1 else np.repeat(x, 2, 1); m = np.abs(x).max(1); a = np.argmax(m > m.max() * .03); x = x[max(0, a - 40):]
    k = int(.3 * sr); q = np.cumsum((x[:sr * 4] ** 2).mean(1)); e = np.sqrt((q[k:] - q[:-k]).max() / k + 1e-12) if len(q) > k + 1 else np.sqrt((x ** 2).mean()); on = np.abs(x[:int(.6 * sr)]).max(1); h = np.argmax(on > .5 * on.max()) / sr
    return x / e, sr, min(.14, h)   # 크기를 맞춘 표본, 소리가 차오르는 시간(그만큼 일찍 켬)
@functools.lru_cache(None)
def tune(f, q):
    """표본이 제 음에서 몇 반음 틀어졌나: 배음 넷의 봉우리를 재서 센 것 위주로 평균"""
    x, sr = sf.read(f, always_2d=True, frames=48000 * 3); x = x.mean(1); a = np.argmax(np.abs(x) > .2 * np.abs(x).max()) + int(.12 * sr); y = x[a:a + int(1.4 * sr)]
    if len(y) < .15 * sr: return 0.
    N = 1 << 18; F = np.abs(np.fft.rfft(y * np.hanning(len(y)), N)); c = w = 0
    for h in range(1, 5):
        f0 = 440 * 2 ** ((q - 69) / 12) * h; lo, hi = int(f0 * 2 ** (-.6 / 12) * N / sr), int(f0 * 2 ** (.6 / 12) * N / sr)
        if hi >= len(F) - 2: break
        k = lo + np.argmax(F[lo:hi]); g = F[k]
        if lo < k < hi - 1: c += g * 12 * np.log2(k * sr / N / f0); w += g
    return float(np.clip(c / w, -.6, .6)) if w else 0.
class Mix:
    def __init__(s, sec): s.n = int(round(sec * SR)); s.dry = np.zeros((s.n, 2)); s.wet = np.zeros((s.n, 2))
    def add(s, x, t, pan, g, wet):
        a = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414; w = .35 * abs(pan); x = np.stack([x[:, 0] * (1 - w) + x[:, 1] * w, x[:, 1] * (1 - w) + x[:, 0] * w], 1) * a * g; i = int(round(t * SR)) % s.n; p = 0
        while p < len(x): k = min(len(x) - p, s.n - i); s.dry[i:i + k] += x[p:p + k]; s.wet[i:i + k] += x[p:p + k] * wet; p += k; i = 0   # 끝을 넘는 소리는 처음으로 이어져 곡이 끊김 없이 돈다
class Player:
    def __init__(s, name, sec): s.m = Mix(sec); s.r = np.random.default_rng(zlib.crc32(name.encode())); s.last = {}
    def note(s, i, p, t, d, v, g=1):
        """악기 i 로 음 p 를 t 초부터 d 초 동안 세기 v(0~1)로"""
        _, _, pan, lv, wet, rel, lo = INST[i]; T = table(i); near = min(abs(a - p) for a, _, _ in T); c = [x for x in T if abs(abs(x[0] - p) - near) < .1]; ks = sorted({x[1] for x in c}); k = ks[min(len(ks) - 1, int(v * len(ks)))]; c = [x for x in c if x[1] == k]
        j = s.last.get((i, p), -1) + 1; s.last[(i, p)] = j; q, _, f = c[j % len(c)]
        if abs(q - p) > 7: print(f'주의 {i} {p}: 가장 가까운 표본이 {p - q:+d} 반음')
        x, sr, up = smp(f); r = 2 ** ((p - q - (tune(f, q) if i != 'bell' else 0) + s.r.normal(0, .025)) / 12) * sr / SR; plk = i in PLUCK; tail = rel if plk else rel + .05; n = int((d + tail) * SR); n = min(n, int((len(x) - 2) / r)); w = np.arange(n) * r; k0 = w.astype(int); fr = (w - k0)[:, None]; y = x[k0] * (1 - fr) + x[k0 + 1] * fr
        u = np.arange(n) / SR; e = np.ones(n)
        if not plk:
            a = .012 if i in ('tpt', 'tbn', 'horn', 'ob', 'fl', 'rec') else .03; e = np.minimum(1, u / a); L_ = n / SR
            if d > 1.1: z = np.clip(u / d, 0, 1); e *= .8 + .24 * np.sin(np.pi * z ** .8)   # 긴 음은 부풀었다 가라앉음
            e *= np.clip((L_ - u) / min(tail, L_ * .6), 0, 1) ** 1.4
        else: e *= np.clip((n / SR - u) / min(rel, n / SR * .7), 0, 1) ** 1.2
        y = y * e[:, None]; hi = 1600 + 14000 * v ** 1.5 if not plk else 3000 + 14000 * v; y = sosfilt(butter(1, min(.95, hi / (SR / 2)), output='sos'), y, 0); y = sosfilt(butter(2, lo / (SR / 2), 'high', output='sos'), y, 0)
        s.m.add(y, t - (0 if plk else up * .8 / r * sr / SR) + s.r.normal(0, .007), pan, lv * g * (.32 + .75 * v) * .1 * s.r.uniform(.94, 1.06), wet)
    def hit(s, k, t, v=1, g=1):
        gl, pan, lv, wet = PERC[k]; F = sorted(glob.glob(f'{LIB}/{gl}')); j = s.last.get(k, -1) + 1; s.last[k] = j
        if not F: raise SystemExit('타악 없음: ' + k)
        x, sr, _ = smp(F[j % len(F)]); r = sr / SR * s.r.uniform(.985, 1.015); n = min(int(len(x) / r) - 2, 5 * SR); w = np.arange(n) * r; y = x[w.astype(int)] / 3; y[-2000:] *= np.linspace(1, 0, 2000)[:, None]; s.m.add(sosfilt(butter(2, 40 / (SR / 2), 'high', output='sos'), y, 0), t + s.r.normal(0, .004), pan, lv * g * v * .32 * s.r.uniform(.92, 1.08), wet)
    def timp(s, p, t, v, g=1):
        p = 36 + (p - 36) % 12; p = p if p >= 38 else p + 12; q, i = min(((abs(p - a), i) for i, a in TIMP.items())); F = sorted(glob.glob(f'{LIB}/{L}Membranophones/Struck Membranophones/Timpani 1/Hit/Timpani{i}_Hit_v{4 if v > .7 else 3 if v > .4 else 2}_*')); j = s.last.get('T', -1) + 1; s.last['T'] = j; x, sr, _ = smp(F[j % len(F)]); r = 2 ** ((p - TIMP[i]) / 12) * sr / SR; n = min(int(len(x) / r) - 2, 3 * SR); w = np.arange(n) * r; y = x[w.astype(int)] / 2.4 * np.linspace(1, 0, n)[:, None] ** .7; s.m.add(y, t, 0, .5 * g * v, .55)
TIMP = {1: 41.5, 2: 46.8, 3: 49.5, 4: 52.5, 5: 54.5}   # 표본의 으뜸 진동을 재서 정함(둘째 진동이 5도 위에서 더 세게 들려 헷갈리기 쉬움)
CH = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'sus': (0, 5, 7), 'dim': (0, 3, 6), 'add9': (0, 4, 7, 14), 'maj7': (0, 4, 7, 11)}
def chord(s):
    a, _, b = s.partition('/'); m = re.match(r'([A-G][#b]?)(.*)$', a); r = NM[m[1][0]] + m[1].count('#') - m[1].count('b'); bs = NM[b[0]] + b.count('#') - b.count('b') if b else r; return [(r + x) % 12 for x in CH[m[2]]], bs % 12, r % 12
def voices(ch, prev, ct):
    """화음을 몇 성부로 앉힘: 앞 화음에서 가장 적게 움직이고 자리(ct)를 벗어나지 않게"""
    best = None; opt = [[p for p in range(c - 6, c + 7) if p % 12 in ch] for c in ct]
    def go(i, cur):
        nonlocal best
        if i == len(ct):
            miss = len(set(ch[:3]) - {p % 12 for p in cur}); v = miss * 9 + sum(abs(p - c) * .25 for p, c in zip(cur, ct)) + (sum(abs(a - b) for a, b in zip(cur, prev)) if prev else 0)
            if best is None or v < best[0]: best = (v, cur)
            return
        for p in opt[i]:
            if not cur or p > cur[-1]: go(i + 1, cur + [p])
    go(0, []); return best[1]
def parse(txt):
    """'E5:3 D5:1 -:2' → (박, 길이, 음)"""
    b, o = 0., []
    for w in txt.replace('|', ' ').split(): n, l = w.split(':'); l = float(l); o.append((b, l, None if n == '-' else midi(n))); b += l
    return o, b
def render(name, song, war):
    bpm, mt = song['bpm'], song['meter']; bars = [(c, sec) for sec in song['form'] for c in sec['ch'].replace('|', ' ').split()]; nb = len(bars); spb = 60 / bpm; sec = nb * mt * spb; P = Player(name + str(war), sec); T = lambda b: b * spb; prev = None; bar = 0; low = lambda pc, base: base + (pc - base) % 12
    for q in song['form']:
        cs = q['ch'].replace('|', ' ').split(); b0 = bar * mt; lay = q['war'] if war and 'war' in q else song['war'] if war else q['L']; dyn = q.get('v', 1)
        CS = []   # (박, 길이, 화음) — 한 마디에 둘이면 C+G 로 적음
        for i, c in enumerate(cs): p = c.split('+'); [CS.append((b0 + i * mt + k * mt / len(p), mt / len(p), *chord(x))) for k, x in enumerate(p)]
        for l in lay:
            k = l[0]
            if k in ('mel', 'harm'):
                inst, txt, g = l[1], l[2], l[3]; sh = l[4] if len(l) > 4 else 0; N, tot = parse(txt); rp = tot / mt
                if abs(tot - len(cs) * mt) > .01: raise SystemExit(f"{name} {inst}: 가락 {tot}박, 화음 {len(cs) * mt}박")
                ps = [n for _, _, n in N if n]; lo, hi = min(ps), max(ps)
                for j, (b, ln, n) in enumerate(N):
                    if n is None: continue
                    if k == 'harm': c = [x for x in CS if x[0] <= b0 + b + .01][-1]; n = max((p for p in range(n - 10, n - 2) if p % 12 in c[2]), default=None);
                    if n is None: continue
                    arch = .52 + .2 * (n - lo) / max(1, hi - lo) + .12 * np.sin(np.pi * ((b % (4 * mt)) / (4 * mt))) + (.05 if b % mt == 0 else 0); nx = j + 1 < len(N) and N[j + 1][2] is not None; P.note(inst, n + sh, T(b0 + b), T(ln) + (.05 if nx else -.08), min(1, arch * dyn), g)
            elif k == 'pad':
                g = l[1]; ct = l[2] if len(l) > 2 else (52, 59, 64, 69); ins = l[3] if len(l) > 3 else ('vc', 'vla', 'vla', 'vln')
                for b, ln, ch, bs, r in CS: prev = voices(ch, prev if prev and len(prev) == len(ct) else None, ct); [P.note(i, p, T(b), T(ln) + .1, .42 * dyn, g) for i, p in zip(ins, prev)]
            elif k == 'trem': [P.note('trem', p, T(b), T(ln) + .05, .5 * dyn, l[1]) for b, ln, ch, bs, r in CS for p in voices(ch, None, (69, 74))]
            elif k == 'horns': [P.note('horn', p, T(b), T(ln) + .05, .5 * dyn, l[1]) for b, ln, ch, bs, r in CS for p in voices(ch, None, (53, 58, 62))]
            elif k == 'brass': [P.note(i, p, T(b), T(ln) * .92, .75 * dyn, l[1]) for b, ln, ch, bs, r in CS for i, p in zip(('tbn', 'tbn', 'horn', 'horn'), [low(r, 40)] + voices(ch, None, (50, 55, 60)))]
            elif k == 'bass':
                md = l[2] if len(l) > 2 else 'long'
                for b, ln, ch, bs, r in CS:
                    c = low(bs, 40)
                    if md == 'long': P.note('cb', c - 12 if c - 12 >= 28 else c, T(b), T(ln), .5 * dyn, l[1]); P.note('vc', c, T(b), T(ln), .42 * dyn, l[1] * .8)
                    elif md == 'pizz': P.note('pizz', c, T(b), 1, .6 * dyn, l[1]); ln >= mt and mt == 4 and P.note('pizz', low(ch[2], 43), T(b + 2), .8, .45 * dyn, l[1] * .8)
                    elif md == 'waltz': P.note('pizz', c, T(b), 1, .62 * dyn, l[1]); [P.note('pizz', p, T(b + x), .5, .36 * dyn, l[1] * .55) for x in (1, 2) if x < ln for p in voices(ch, None, (55, 60))]
            elif k == 'harp':
                pt = l[2]; st = l[3] if len(l) > 3 else .5; top = l[4] if len(l) > 4 else 48
                for b, ln, ch, bs, r in CS:
                    stk = [low(bs, 41)] + sorted(p for p in range(top, top + 32) if p % 12 in ch)
                    for j in range(int(ln / st)):
                        x = pt[j % len(pt)]
                        if x is not None: P.note('harp', stk[x], T(b + j * st), 1.2, (.55 if j == 0 else .38 + .1 * (j % 2 == 0)) * dyn, l[1])
            elif k == 'spic':
                inst, pt, st, base = l[2], l[3], l[4], l[5]
                for b, ln, ch, bs, r in CS:
                    stk = [low(bs, base)] + sorted(p for p in range(low(bs, base) + 1, base + 26) if p % 12 in ch)
                    for j in range(int(round(ln / st))):
                        x = pt[int(round((b - b0) / st) + j) % len(pt)]
                        if x is not None: P.note(inst, stk[x], T(b + j * st), .12, (.78 if j % round(1 / st) == 0 else .5) * dyn, l[1])
            elif k == 'bell': [P.note('bell', low(CS[j][4], 60), T(CS[j][0]), 2.5, .5 * dyn, l[1]) for j in range(0, len(CS), l[2])]
            elif k == 'chime': [P.note('chime', p, T(b + x), 1.5, .5 * dyn, l[1]) for b, ln, ch, bs, r in CS for x, p in zip((0, 1, 2), voices(ch, None, (72, 76, 81)))]
            elif k == 'perc':
                kit, pat = l[1], l[2].replace(' ', ''); st = mt / (len(pat) / (l[4] if len(l) > 4 else 1))   # 숫자는 세기(1~9), . 은 쉼
                for j in range(int(round(len(cs) * mt / st))):
                    c = pat[j % len(pat)]
                    if c != '.': P.hit(kit, T(b0 + j * st), int(c) / 9 * dyn, l[3])
            elif k == 'timp':
                pat = l[1].replace(' ', ''); st = mt / (len(pat) / (l[3] if len(l) > 3 else 1))
                for j in range(int(round(len(cs) * mt / st))):
                    c = pat[j % len(pat)]; b = b0 + j * st
                    if c != '.': x = [y for y in CS if y[0] <= b + .01][-1]; P.timp(x[4] if c in '13579' else x[2][2], T(b), int(c) / 9 * dyn, l[2])
        bar += len(cs)
    return master(P.m, song.get('hall', 2.3), war), sec
def hall(sec):
    """연주회장 울림: 처음 되돌아오는 소리 몇 개 + 높은 소리부터 사라지는 긴 꼬리"""
    r = np.random.default_rng(5); n = int(sec * 1.3 * SR); t = np.arange(n) / SR; h = np.zeros((n, 2))
    for lo, hi, k in ((60, 300, 1.1), (300, 1200, 1), (1200, 3500, .72), (3500, 9000, .42)): z = sosfilt(butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), r.normal(0, 1, (n, 2)), 0); h += z / z.std() * 10 ** (-3 * t / (sec * k))[:, None] * (.8 if k > 1 else 1)
    h *= np.minimum(1, t / .025)[:, None]
    for d, g in ((.017, 5), (.023, 4), (.031, 4), (.043, 3), (.057, 3)): h[int(d * SR), 0] += g; h[int(d * 1.13 * SR), 1] += g
    return h / np.sqrt((h ** 2).sum())
def master(m, sec, war):
    h = hall(sec); w = fftconvolve(m.wet, h, axes=0); tail = w[m.n:]; w = w[:m.n].copy()
    while len(tail): k = min(len(tail), m.n); w[:k] += tail[:k]; tail = tail[k:]
    x = m.dry + w * 1.5; x = sosfilt(butter(2, 34 / (SR / 2), 'high', output='sos'), np.concatenate([x[-SR:], x]), 0)[SR:]
    k = int(3 * SR); e = np.sqrt((x ** 2).mean(1).mean()); x = x / e * 10 ** ((-24 if war else -20) / 20); q = .55; b = np.abs(x) > q; x[b] = np.sign(x[b]) * (q + (.95 - q) * np.tanh((np.abs(x[b]) - q) / (.95 - q))); return x
def one(a):
    from songs import SONGS
    n, war = a; x, sec = render(n, SONGS[n], war); p = int(PAD * SR); y = np.concatenate([x[-p:], x, x[:p]])
    if war: y = y.mean(1)
    save(y.reshape(-1), f"{OUT}/{n}{'_war' if war else ''}.mp3", 56 if war else 96, 1 if war else 2, 32000); return n, war, round(sec, 4)
if __name__ == '__main__':
    from songs import SONGS
    only = sys.argv[3:] or list(SONGS); J = [(n, w) for n in only for w in (0, 1) if not w or 'war' in SONGS[n]]
    with ProcessPoolExecutor(4) as p: r = list(p.map(one, J))
    print(' '.join(f'{n}{"*" if w else ""}={s}' for n, w, s in r))

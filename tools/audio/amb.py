# 지역 소리(95-소리): 실제 자연 녹음을 20초 안팎으로 잘라 끝과 처음이 이어지게 만든다. python3 tools/audio/amb.py <창고> <나올 폴더>
import sys, subprocess, random, numpy as np
from concurrent.futures import ProcessPoolExecutor
from mix import SR, filt, load, rate, save
LIB, OUT = sys.argv[1], sys.argv[2]
O = lambda n: f'{LIB}/Meta-open-sound/corpora/oculus-audio-pack/ogg/{n}.ogg'
_F = f'{LIB}/free-sfx-library/sounds/'
def st(f):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(b, '<f4').astype(float).reshape(-1, 2)
def bed(f, a, d, db=0, lo=60, hi=0, x=3):
    """a 초부터 d 초를 잘라 x 초 겹쳐 이음매를 없앤다. 크기는 평균 세기로 맞춤"""
    y = st(f); y = np.concatenate([y] * (2 + int((a + d + x) * SR / len(y)))); y = y[int(a * SR):][:int(d * SR) + int(x * SR)]; y = np.stack([filt(y[:, c], lo, hi) for c in (0, 1)], 1); n, k = int(d * SR), int(x * SR); w = np.sin(np.linspace(0, np.pi / 2, k))[:, None]
    z = y[:n].copy(); z[:k] = y[:k] * w + y[n:n + k] * w[::-1]; return z / (np.sqrt((z ** 2).mean()) + 1e-9) * 10 ** (db / 20)
def dot(z, f, at, db, pan=0, r=1, hi=0, lo=0):
    """한 번 나는 소리를 얹음(끝을 넘으면 처음으로 이어짐)"""
    x = filt(rate(load(f), r), lo, hi) * 10 ** (db / 20); i = (int(at * SR) + np.arange(len(x))) % len(z); np.add.at(z[:, 0], i, x * np.sqrt((1 - pan) / 2)); np.add.at(z[:, 1], i, x * np.sqrt((1 + pan) / 2)); return z
def W(): return bed(O('WINDVege_LightWindTreesBirds_LOOP_01'), 8, 22) + bed(f'{_F}redeclipse-ambience/eerie_wind.ogg', 4, 22, -9, 90, 1600)
def f(): return bed(O('AMBForst_Forest_LOOP_01'), 5, 24) + bed(O('WINDVege_WindTreesBirdsFlies_LOOP_01'), 20, 24, -5)
def t(): return bed(O('AMBFarm_FarmGeneric_LOOP_01'), 12, 26, -1) + bed(O('AMBForst_Forest_LOOP_01'), 30, 26, -7)
def w(): return bed(O('WATRLap_WaterLapping_LOOP_01'), 6, 20) + bed(O('AMBLake_LakeShore_LOOP_01'), 10, 20, -4)
def n(): return bed(O('AMBForst_Night_LOOP_01'), 3, 24)
def R(): return bed(O('RAINVege_ForestRain_LOOP_01'), 5, 16)
def S(): return bed(O('WINDVege_LightWindTreesBirds_LOOP_01'), 40, 26, 0, 280, 2200) + bed(f'{_F}redeclipse-ambience/eerie_wind.ogg', 2, 26, -9, 280, 1600)
def F():   # 불: 마른 잎·덤불 녹음을 겹친 타닥거림(영화 음향의 오랜 방법) + 약한 바람 + 장작 터지는 소리
    v = lambda i, a: bed(O(f'VEGELeaf_MovementThroughBushes_OS_0{i}'), a, 18, -3, 500, 0, .4); z = v(2, .2) + v(3, .5) + bed(O('WINDVege_LightWindTreesBirds_LOOP_01'), 30, 18, -8, 150, 700); q = random.Random(7); m = f'{_F}lavender-cc0-sounds/'
    C = [f'{m}75-cc0-breaking-falling-hit-sfx/bfh1_{k}.ogg' for k in ('hit_08', 'hit_09', 'hit_05', 'wood_breaking_01', 'wood_breaking_02', 'rock_hit_01')]
    for i in range(110): z = dot(z, q.choice(C), q.random() * 18, q.uniform(2, 17), q.uniform(-.7, .7), q.uniform(1.4, 2.6), 0, 900)
    return z
def c():
    z = bed(O('AMBHome_RoomTone_LOOP_01'), 6, 24, 0, 60, 500); q = random.Random(3)
    y = st(f'{_F}redeclipse-ambience/water_drops.ogg'); y = y / np.abs(y).max() * 5; k = int(24 * SR); e = np.zeros((k, 2)); e[:min(k, len(y))] = y[:k]; e = e + .5 * np.roll(e[:, ::-1], int(12.4 * SR), 0) + .22 * np.roll(e, int(.31 * SR), 0) + .1 * np.roll(e[:, ::-1], int(.66 * SR), 0); return z * .2 + e * .8
A = {'W': (W, -26), 'f': (f, -26), 't': (t, -26), 'w': (w, -26), 'n': (n, -28), 'R': (R, -24), 'S': (S, -26), 'F': (F, -25), 'c': (c, -29)}
NM = {'W': 'wind', 'f': 'forest', 't': 'town', 'w': 'water', 'n': 'night', 'R': 'rain', 'S': 'snow', 'F': 'fire', 'c': 'cave'}
def one(k):
    g, lv = A[k]; z = g(); z = z / np.sqrt((z ** 2).mean()) * 10 ** (lv / 20); q = 10 ** ((lv + 10) / 20); h = np.abs(z) > q; z[h] = np.sign(z[h]) * q * (1 + .7 * np.tanh((np.abs(z[h]) / q - 1) / .7)); p = int(.6 * SR); z = np.concatenate([z[-p:], z, z[:p]]); save(z.reshape(-1), f'{OUT}/{NM[k]}.mp3', 80, 2); return NM[k], round(len(z) / SR, 1)
if __name__ == '__main__':
    with ProcessPoolExecutor(3) as p: print(list(p.map(one, A)))

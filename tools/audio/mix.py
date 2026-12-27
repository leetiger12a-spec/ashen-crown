# 게임 소리 제작 도구(95-소리): 실제 녹음 여러 겹을 잘라 겹치고 다듬어 mp3 로 만든다. 전자음 합성은 쓰지 않는다.
# 쓰는 법: python3 tools/audio/sfx.py <녹음 창고 폴더> <나올 폴더>   (창고 받는 법은 docs/design/127-real-sound.md)
import os, subprocess, functools, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100
@functools.lru_cache(400)
def load(f):
    if not os.path.exists(f): raise SystemExit('녹음 없음: ' + f)
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(b, '<f4').astype(float); p = np.abs(x).max() + 1e-9; on = np.where(np.abs(x) > p * .03)[0]
    return x[max(0, on[0] - 90):on[-1] + 1] / p
def rate(x, r):
    """빠르기와 높이를 함께 바꿈(테이프처럼): 1보다 작으면 낮고 크게 느껴짐"""
    if r == 1: return x
    n = int(len(x) / r)
    if r > 1: x = sosfilt(butter(6, min(.99, .95 / r), output='sos'), x)
    return np.interp(np.arange(n) * r, np.arange(len(x)), x)
def filt(x, lo=0, hi=0):
    if lo: x = sosfilt(butter(2, lo / (SR / 2), 'high', output='sos'), x)
    if hi: x = sosfilt(butter(2, hi / (SR / 2), 'low', output='sos'), x)
    return x
def cut(x, a=0, d=0, fi=.002, fo=.05):
    x = x[int(a * SR):int((a + d) * SR) if d else None].copy(); i, o = max(1, int(fi * SR)), min(len(x), max(1, int(fo * SR)))
    x[:i] *= np.linspace(0, 1, i)[:len(x)]; x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x
def sink(x, gl, n=1.0):
    """힘이 빠짐: 높이가 갈수록 gl 배까지 처지고(그만큼 길어짐), 끝으로 갈수록 어두워지고 작아짐"""
    r = np.linspace(1, gl, 200); t = np.cumsum(np.interp(np.linspace(0, 1, int(len(x) / r.mean())), np.linspace(0, 1, 200), r)); y = np.interp(t * (len(x) - 1) / t[-1], np.arange(len(x)), x)
    k = np.linspace(0, 1, len(y)); F = np.abs(np.fft.rfft(y)) ** 2; c = max(700, min(4000, .8 * (F * np.fft.rfftfreq(len(y), 1 / SR)).sum() / F.sum())); return (y * (1 - k) + filt(y, hi=c) * 1.4 * k) * (1 - .4 * k)
def lay(f, db=0, r=1, at=0, a=0, d=0, lo=0, hi=0, fi=.002, fo=.06, dr=0, gl=0):
    """겹 하나. db 크기, r 빠르기, at 나오는 때, a·d 자를 자리, lo·hi 낮은/높은 소리 걸러냄, dr 거친 눌림, gl 힘 빠짐"""
    x = cut(load(f), a, d, fi, fo); x = filt(rate(x, r), lo, hi); x = sink(x, gl) if gl else x; x = x / (np.abs(x).max() + 1e-9)
    if dr: x = np.tanh(x * dr) / np.tanh(dr)
    return np.concatenate([np.zeros(int(at * SR)), x * 10 ** (db / 20)])
def mix(L):
    n = max(map(len, L)); y = np.zeros(n)
    for x in L: y[:len(x)] += x
    return y
def loud(x):
    """귀에 들리는 크기: 가장 큰 50ms 구간의 세기(낮은 울림은 덜 침)"""
    y = filt(x, 180); k = int(.05 * SR); p = np.convolve(y ** 2, np.ones(k) / k, 'same'); return 10 * np.log10(p.max() + 1e-12)
def fin(x, lv=-14, mx=0, tail=.03):
    """크기 맞추고, 튀는 끝은 부드럽게 눌러 깨지지 않게"""
    if mx: x = cut(x, 0, mx, .001, min(.25, mx * .4))
    x = filt(x, 35); x = x * 10 ** ((lv - loud(x)) / 20); t = .7; h = np.abs(x) > t; x[h] = np.sign(x[h]) * (t + (1 - t) * np.tanh((np.abs(x[h]) - t) / (1 - t)))
    e = np.where(np.abs(x) > .0015)[0]; return cut(x[:e[-1] + 1], 0, 0, .0015, tail) * .97
def save(x, f, br=72, ch=1, sr=32000):
    os.makedirs(os.path.dirname(f), exist_ok=True); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-ar', str(sr), '-b:a', f'{br}k', '-map_metadata', '-1', f], input=x.astype('<f4').tobytes(), check=True)

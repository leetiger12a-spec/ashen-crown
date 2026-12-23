// 소리 바탕(94-소리): 오디오 그래프, 음·소음·현 뜯기·울림. 실시간(AudioContext)과 검사용(OfflineAudioContext)에서 같이 씀
export type ToneO = { f: number; f2?: number; d: number; type?: OscillatorType; g?: number; at?: number; t?: number; out?: AudioNode; det?: number };
export type NoiseO = { d: number; g?: number; ft?: BiquadFilterType; f: number; f2?: number; q?: number; t?: number; at?: number; out?: AudioNode };
/** 오디오 자리: bus 지금 효과음이 나갈 곳(위치 소리면 방향·거리 단), rev 울림 입구 */
export const X = {} as { ac: BaseAudioContext; master: GainNode; sfx: GainNode; bgm: GainNode; amb: GainNode; rev: GainNode; bgmRev: GainNode; bus: AudioNode; noise: AudioBuffer; conv: ConvolverNode; wet: GainNode; room: string; lite: boolean };
export const now = () => X.ac.currentTime;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const mf = (m: number) => 440 * 2 ** ((m - 69) / 12);

export function boot(ac: BaseAudioContext) {
  const G = (v: number, to: AudioNode) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  X.ac = ac; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .003; lim.release.value = .18; lim.connect(ac.destination);
  X.master = G(.9, lim); X.sfx = G(1, X.master); X.bgm = G(1, X.master); X.amb = G(1, X.master);
  X.wet = G(0, X.master); X.conv = ac.createConvolver(); X.conv.connect(X.wet); X.rev = G(1, X.conv); X.bgmRev = G(1, X.conv);
  X.bus = X.sfx; X.room = '';
  const L = ac.sampleRate * 2; X.noise = ac.createBuffer(1, L, ac.sampleRate); const ch = X.noise.getChannelData(0); for (let i = 0; i < L; i++) ch[i] = Math.random() * 2 - 1;
  strings.clear();
}
/** 울림통 바꾸기: 잔향을 내렸다가 새 울림으로 올림. 처음엔 바로 */
export function room([len, wet, bright]: [number, number, number]) {
  const id = len + '/' + wet; if (id === X.room) return; const first = !X.room, ac = X.ac; X.room = id;
  const sr = ac.sampleRate, n = Math.floor(sr * len), b = ac.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, k = (.08 + .8 * bright) * (1 - t) ** 1.5 + .03; lp += ((Math.random() * 2 - 1) - lp) * k; d[i] = lp * (1 - t) ** 2.6 * Math.min(1, i / (sr * .012)) / Math.sqrt(k); }
    for (let e = 0; e < 7; e++) { const i = Math.floor(sr * (.011 + e * .013 * (1 + .3 * Math.random()) * Math.min(1.6, len))); if (i < n) d[i] += (c ? -1 : 1) * (.9 - e * .1) * (e % 2 ? -1 : 1); } }
  if (first) { X.conv.buffer = b; X.wet.gain.value = wet; return; }
  const t = now(); X.wet.gain.cancelScheduledValues(t); X.wet.gain.setTargetAtTime(0, t, .15);
  setTimeout(() => { if (X.ac !== ac || X.room !== id) return; X.conv.buffer = b; X.wet.gain.setTargetAtTime(wet, now(), .3); }, 700);
}
/** 필터·음높이 자취를 표본마다가 아니라 128표본마다 계산(휴대폰 부담 줄임, 귀로는 같음) */
export const kr = (p: AudioParam) => { try { p.automationRate = 'k-rate'; } catch { /* 옛 브라우저 */ } return p; };
/** 세기 곡선(처음 값도 0: 안 그러면 시작 순간 한 표본이 새어 틱 소리가 남): at 초에 최대, d 초에 사라짐 */
export function env(g: GainNode, t0: number, at: number, d: number, pk: number) { g.gain.value = 0; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(pk, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + Math.max(d, at + .01)); }
export function tone(o: ToneO) {
  const { ac } = X, t0 = now() + (o.t || 0), os = ac.createOscillator(), g = ac.createGain();
  os.type = o.type || 'sine'; if (o.f < 200 || o.d > .3) kr(os.frequency); os.frequency.setValueAtTime(o.f, t0); if (o.det) os.detune.value = o.det;
  if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.d);
  env(g, t0, o.at ?? .005, o.d, o.g ?? .3); os.connect(g); g.connect(o.out || X.bus); os.start(t0); os.stop(t0 + o.d + .05);
}
export function noise(o: NoiseO) {
  const { ac } = X, t0 = now() + (o.t || 0), s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = X.noise; s.loop = true; fl.type = o.ft || 'bandpass'; fl.Q.value = o.q ?? 1; kr(fl.frequency);
  fl.frequency.setValueAtTime(o.f, t0); if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.d);
  env(g, t0, o.at ?? .005, o.d, o.g ?? .3); s.connect(fl); fl.connect(g); g.connect(o.out || X.bus); s.start(t0, Math.random() * 1.5); s.stop(t0 + o.d + .05);
}
/** 잔 알갱이 n 개(자갈·불티·뼈마디): 고르지 않은 때에 짧은 소음 */
export function grains(n: number, d: number, g: number, f0: number, f1: number, q = 5, t = 0, out?: AudioNode) { for (let i = 0; i < n; i++) noise({ d: rnd(.012, .04), g: g * rnd(.4, 1), f: rnd(f0, f1), q, t: t + d * Math.random() ** 1.3, at: .002, out }); }
/** 유리·종 울림: 어긋난 배음 넷 */
export function bell(f: number, d: number, g: number, t = 0, out?: AudioNode) { [[1, 1, 1], [2.76, .5, .6], [5.4, .28, .35], [8.93, .14, .2]].forEach(([k, a, l]) => { if (f * k < 15000) tone({ f: f * k * rnd(.997, 1.003), d: d * l, g: g * a, at: .002, t, out }); }); }

// 뜯는 현(하프·류트): 줄 떨림을 미리 계산한 짧은 소리, 세 반음마다 하나씩 두고 빠르기로 음을 맞춤
const strings = new Map<string, { b: AudioBuffer; f: number }>();
export function pluck(midi: number, t: number, g: number, out: AudioNode, dark = 0) {
  const { ac } = X, base = Math.round(midi / 3) * 3, id = base + '/' + dark; let s = strings.get(id);
  if (!s) { const sr = 24000, N = Math.max(8, Math.round(sr / mf(base) - .5)), n = Math.floor(sr * 2.4), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0); let lp = 0; for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * (dark ? .3 : .62); d[i] = lp; }
    let m = 0; for (let i = 0; i < N; i++) m += d[i] / N; for (let i = 0; i < N; i++) d[i] -= m; const damp = Math.min(.9985, .9992 - .0012 * mf(base) / 800); for (let i = N + 1; i < n; i++) d[i] = (d[i - N] * .5 + d[i - N - 1] * .5) * damp; let pk = 0; for (let i = 0; i < n; i++) { if (i > n - 2400) d[i] *= (n - i) / 2400; pk = Math.max(pk, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 48) / pk;
    s = { b, f: sr / (N + .5) }; strings.set(id, s); }
  const so = ac.createBufferSource(), a = ac.createGain(); so.buffer = s.b; so.playbackRate.value = mf(midi) / s.f; a.gain.value = g; so.connect(a); a.connect(out); so.start(Math.max(0, t));
}

// 녹음 소리
export const bufs: Record<string, AudioBuffer[]> = {};
export const lead = new WeakMap<AudioBuffer, number>();   // 녹음 앞 무음(초): 재생 때 건너뛰어 맞는 순간 바로 소리
/** 첫 소리 시작점: 최대 크기의 8% 넘는 첫 표본 2ms 앞 */
export function leadOf(d: Float32Array, rate: number): number { let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); const th = pk * .08; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > th) return Math.max(0, i / rate - .002); return 0; }
/** 녹음 재생. 없으면 false → 합성으로 대신 */
export function smp(g: string, gain = .8, rate = 1, t = 0): boolean {
  const l = bufs[g]; if (!l?.length) return false; const { ac } = X;
  const s = ac.createBufferSource(), gn = ac.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)];
  s.playbackRate.value = rate * (1 + (Math.random() - .5) * .14); gn.gain.value = gain; s.connect(gn); gn.connect(X.bus); s.start(now() + t, lead.get(s.buffer) || 0); return true;
}
/** 위치 있는 소리의 자리: 가로 거리만큼 좌우로, 멀수록 작고 어둡고 더 울리게. dx 화면 오른쪽(칸), d 거리(칸) */
export function place(dx: number, d: number, wet = .5, level = 1): AudioNode {
  const { ac } = X, k = 1 / (1 + (Math.max(0, d - 1.5) / 5) ** 1.6), g = ac.createGain(), lp = ac.createBiquadFilter(), p = ac.createStereoPanner(), r = ac.createGain();
  lp.type = 'lowpass'; lp.frequency.value = Math.max(1400, 18000 * k * k); p.pan.value = Math.max(-.8, Math.min(.8, dx / 8)); g.gain.value = k * level; r.gain.value = wet * Math.sqrt(k);
  g.connect(lp); lp.connect(p); p.connect(X.sfx); lp.connect(r); r.connect(X.rev); return g;
}

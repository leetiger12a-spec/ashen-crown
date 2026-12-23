// 소리 바탕(94-소리·96-음악): 오디오 그래프, 녹음 재생, 울림, 위치. 전자음 합성은 없음. 실시간과 검사용(OfflineAudioContext)에서 같이 씀
/** 오디오 자리: bus 지금 효과음이 나갈 곳(위치 소리면 방향·거리 단), rev 울림 입구 */
export const X = {} as { ac: BaseAudioContext; master: GainNode; sfx: GainNode; bgm: GainNode; duck: GainNode; amb: GainNode; rev: GainNode; bus: AudioNode; conv: ConvolverNode; wet: GainNode; room: string; lite: boolean };
export const now = () => X.ac.currentTime;

export function boot(ac: BaseAudioContext) {
  const G = (v: number, to: AudioNode) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  X.ac = ac; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .003; lim.release.value = .18; lim.connect(ac.destination);
  X.master = G(.9, lim); X.sfx = G(1, X.master); X.duck = G(1, X.master); X.bgm = G(1, X.duck); X.amb = G(1, X.master);
  X.wet = G(0, X.master); X.conv = ac.createConvolver(); X.conv.connect(X.wet); X.rev = G(1, X.conv);
  X.bus = X.sfx; X.room = '';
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
// 녹음 소리
export const bufs: Record<string, AudioBuffer[]> = {};
/** 아직 안 받은 묶음을 찾을 때 부름(sound.ts 가 받아 오게 이음) */
export const want = { get: (_g: string) => { /* sound.ts 에서 채움 */ } };
const lastOf: Record<string, number> = {};
/** 녹음 재생: 같은 묶음에서 바로 전 것은 피해 고르고, vary 만큼 높이를 흔들어 되풀이 느낌을 없앰. 아직 못 받았으면 받아 오게 하고 이번은 조용히 */
export function smp(g: string, gain = 1, rate = 1, t = 0, vary = .1): boolean {
  const l = bufs[g]; if (!l?.length) { want.get(g); return false; } const { ac } = X; let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === lastOf[g]) i = (i + 1) % l.length; lastOf[g] = i;
  const s = ac.createBufferSource(), gn = ac.createGain(); s.buffer = l[i]; s.playbackRate.value = rate * (1 + (Math.random() - .5) * vary); gn.gain.value = gain * (vary ? .88 + Math.random() * .24 : 1); s.connect(gn); gn.connect(X.bus); s.start(now() + t); return true;
}
/** 위치 있는 소리의 자리: 가로 거리만큼 좌우로, 멀수록 작고 어둡고 더 울리게. dx 화면 오른쪽(칸), d 거리(칸) */
export function place(dx: number, d: number, wet = .5, level = 1): AudioNode {
  const { ac } = X, k = 1 / (1 + (Math.max(0, d - 1.5) / 5) ** 1.6), g = ac.createGain(), lp = ac.createBiquadFilter(), p = ac.createStereoPanner(), r = ac.createGain();
  lp.type = 'lowpass'; lp.frequency.value = Math.max(1400, 18000 * k * k); p.pan.value = Math.max(-.8, Math.min(.8, dx / 8)); g.gain.value = k * level; r.gain.value = wet * Math.sqrt(k);
  g.connect(lp); lp.connect(p); p.connect(X.sfx); lp.connect(r); r.connect(X.rev); return g;
}

// 배경음 틀기(96-음악): 구역의 곡을 받아 끊김 없이 돌리고, 구역이 바뀌면 서서히 넘어감. 싸울 때는 같은 박자로 녹음한 북·현을 겹침
import { X, now } from './synth';
import { HAS_WAR, LEN, trackOf, type Track } from './mood';
const URLS = import.meta.glob('../assets/music/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** 파일 앞뒤에 곡이 0.6초씩 더 들어 있어, 다음 판을 1.2초 겹쳐 틀면 이음매가 들리지 않음(orch.py PAD) */
const PAD = .6;
const bufs = new Map<string, Promise<AudioBuffer | null>>();
/** 받아서 풀기. 휴대폰은 낮은 표본율로 풀어 메모리를 아낌. 최근 곡 넷(보스 포함)만 갖고 있음 */
function get(f: string) {
  let p = bufs.get(f); if (p) { bufs.delete(f); bufs.set(f, p); return p; }
  const sr = X.lite ? 24000 : 32000, u = URLS[`../assets/music/${f}.mp3`];
  p = (u ? fetch(u).then(r => r.arrayBuffer()).then(a => new OfflineAudioContext(1, 1, sr).decodeAudioData(a)) : Promise.resolve(null)).catch(() => { setTimeout(() => bufs.delete(f), 20000); return null; }); bufs.set(f, p);
  while (bufs.size > (X.lite ? 4 : 6)) bufs.delete(bufs.keys().next().value!); return p;
}
type Play = { t: Track; r: number; bus: GainNode; war: GainNode; b?: AudioBuffer; w?: AudioBuffer; next: number; begun: boolean; on: AudioBufferSourceNode[] };
let play: Play | null = null, ac: BaseAudioContext | null = null, area = 0, boss = false, battle = false;
export function setZone(z: number) { area = z; }
/** 11 보스전 곡 켜기/끄기 */
export function setBoss(on: boolean) { boss = on; }
export function setBattle(on: boolean) { battle = on; }
export const music = () => ({ track: trackOf(area, boss)[0], boss, area, playing: !!play?.begun });
export function stop() { if (play) fade(play, .3); play = null; }
function fade(p: Play, s: number) { const t = now(); p.bus.gain.cancelScheduledValues(t); p.bus.gain.setTargetAtTime(0, t, s / 3); for (const n of p.on) try { n.stop(t + s * 2.5); } catch { /* 이미 끝남 */ } setTimeout(() => p.bus.disconnect(), s * 3000 + 500); }
function begin(t: Track, r: number) {
  const g = X.ac.createGain(), w = X.ac.createGain(); g.gain.value = 0; w.gain.value = 0; g.connect(X.bgm); w.connect(g);
  const p: Play = { t, r, bus: g, war: w, next: 0, begun: false, on: [] }, prev = play; play = p;
  Promise.all([get(t), HAS_WAR(t) ? get(t + '_war') : null]).then(([b, wb]) => {   // 다 받을 때까지 앞 곡을 계속 틀다가 넘어감
    if (prev) fade(prev, t === 'boss' ? .8 : 2.6); if (play !== p || !b) return; p.b = b; p.w = wb || undefined; });
}
/** 한 판 예약: 본곡과 전투 겹을 같은 순간에 시작 */
function lay(p: Play, at: number) {
  const L = LEN[p.t] / p.r, x = PAD * 2 / p.r;
  for (const [b, out] of [[p.b, p.bus], [p.w, p.war]] as const) { if (!b) continue; const s = X.ac.createBufferSource(), e = X.ac.createGain(); s.buffer = b; s.playbackRate.value = p.r; e.gain.value = 0; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(1, at + x); e.gain.setValueAtTime(1, at + L); e.gain.linearRampToValueAtTime(0, at + L + x); s.connect(e); e.connect(out); s.start(at); s.stop(at + L + x + .05); p.on = [...p.on.slice(-3), s]; }
  p.next = at + L;
}
/** 0.12초마다 불림: 곡이 바뀌었는지 보고, 다음 판을 미리 예약 */
export function tick() {
  if (ac !== X.ac) { ac = X.ac; play = null; bufs.clear(); } const [t, r] = trackOf(area, boss), n = now();
  if (!play || play.t !== t || play.r !== r) begin(t, r);
  const p = play!; if (!p.b) return;
  if (!p.begun) { p.begun = true; p.bus.gain.setValueAtTime(0, n); p.bus.gain.linearRampToValueAtTime(1, n + (t === 'boss' ? .4 : 2)); lay(p, n + .06); }
  else if (p.next < n + 1.5) lay(p, Math.max(n + .02, p.next));
  const w = battle && area > 0 ? 1 : 0; p.war.gain.setTargetAtTime(w, n, w ? .5 : 1.8);
}

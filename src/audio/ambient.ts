// 지역 배경 소리(95-소리): 실제 자연 녹음(바람·숲·마을·물가·불·동굴·밤벌레·비·눈바람)을 이어 틀고, 구역이 바뀌면 서서히 넘어간다
import { ambOf } from './amb';
import { weatherNow } from '../data/weather';
import { X, now } from './synth';
import { ear } from './sfx';
const URLS = import.meta.glob('../assets/amb/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const FILE: Record<string, string> = { W: 'wind', f: 'forest', t: 'town', w: 'water', F: 'fire', c: 'cave', n: 'night', R: 'rain', S: 'snow' };
type Bed = { g: GainNode; v: number; b?: AudioBuffer; next: number; on: AudioBufferSourceNode[] };
let beds: Record<string, Bed> = {}, ac: BaseAudioContext | null = null;
const PAD = .6;   // 파일 앞뒤에 이음 여유 0.6초: 다음 판을 그만큼 겹쳐 틀어 끊김이 없음
/** 지금 구역·날씨·밤에서 깔릴 소리와 크기 */
export function want(z: number, wx: string, night: number): Record<string, number> {
  const k = ambOf(z), o: Record<string, number> = { [k]: 1 }; if (wx === 'rain') { o.R = 1; o[k] = .45; } else if (wx === 'snow') { o.S = 1; o[k] = .4; }
  if (night > .02 && 'Wft'.includes(k) && wx !== 'snow') { o.n = night * (wx === 'rain' ? .3 : .9); o[k] *= 1 - night * (k === 'W' ? .3 : .75); } return o;
}
function bed(k: string): Bed {
  if (beds[k]) return beds[k]; const g = X.ac.createGain(); g.gain.value = 0; g.connect(X.amb); const o: Bed = beds[k] = { g, v: 0, next: 0, on: [] }, my = X.ac;
  fetch(URLS[`../assets/amb/${FILE[k]}.mp3`]).then(r => r.arrayBuffer()).then(a => my.decodeAudioData(a)).then(b => { o.b = b; }).catch(() => { /* 없으면 조용히 */ }); return o;
}
export function ambTick(night = 0, quiet = false) {
  if (ac !== X.ac) { ac = X.ac; beds = {}; } const t = now(), w = quiet ? {} : want(ear.z, weatherNow(ear.z), night) as Record<string, number>;
  for (const k of Object.keys(w)) bed(k);
  for (const [k, o] of Object.entries(beds)) {
    const v = o.b ? w[k] || 0 : 0; if (Math.abs(v - o.v) > .02) { o.v = v; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(v, t, 1.1); if (v) o.next = Math.max(o.next, t + .05); else { o.next = 0; for (const s of o.on) s.stop(t + 7); o.on = []; } }
    if (!o.b || !o.v || o.next > t + 1) continue;
    const s = X.ac.createBufferSource(), e = X.ac.createGain(), L = o.b.duration, at = Math.max(t, o.next), from = o.on.length ? 0 : Math.random() * (L - 6), end = at + L - from; s.buffer = o.b;
    e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(1, at + PAD * 2); e.gain.setValueAtTime(1, end - PAD * 2); e.gain.linearRampToValueAtTime(0, end); s.connect(e); e.connect(o.g); s.start(at, from); s.stop(end); o.on = [...o.on.slice(-1), s]; o.next = end - PAD * 2;
  }
}

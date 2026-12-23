// 배경음 연주(94-소리): mood.ts 악보를 현악·합창·피리·하프·북으로 연주. 지역이 바뀌면 서서히 갈아탐, 전투 중에는 북과 빠른 현이 겹침
import { X, kr, mf, noise, now, pluck, rnd, tone } from './synth';
import { compose, MOODS, MOOD_BOSS, moodOf, pitch, styleOf, type Song } from './mood';
type N = AudioNode;
/** 현악 합주: 톱니파 셋을 조금씩 어긋나게, 천천히 부풀었다 잦아듦 */
function strings(f: number, t: number, d: number, g: number, cut: number, out: N, slow = .35) {
  const { ac } = X, lp = ac.createBiquadFilter(), a = ac.createGain(), at = Math.min(d * slow, 1.4); lp.type = 'lowpass'; kr(lp.frequency); lp.Q.value = .4; lp.frequency.setValueAtTime(cut * .55, t); lp.frequency.linearRampToValueAtTime(cut, t + at); lp.frequency.linearRampToValueAtTime(cut * .6, t + d * 1.12);
  a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + at); a.gain.linearRampToValueAtTime(g * .75, t + d * .85); a.gain.linearRampToValueAtTime(0, t + d * 1.15);
  for (const c of X.lite ? [-8, 7] : [-9, 2, 8]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c + rnd(-2, 2); o.connect(lp); o.start(t); o.stop(t + d * 1.17); } lp.connect(a); a.connect(out);
}
/** 노래하는 악기: 피리 flute · 첼로 cello · 뿔피리 horn · 합창 choir. 길게 끌 때 떨림이 늦게 들어옴 */
export function sing(w: 'flute' | 'cello' | 'horn' | 'choir', f: number, t: number, d: number, g: number, out: N) {
  const { ac } = X, a = ac.createGain(), vb = ac.createOscillator(), vg = ac.createGain(), at = { flute: .07, cello: .1, horn: .06, choir: .22 }[w], end = t + d + .25;
  a.gain.value = 0; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + Math.min(at, d * .5)); a.gain.linearRampToValueAtTime(g * .78, t + d * .8); a.gain.linearRampToValueAtTime(0, end); a.connect(out);
  vb.frequency.value = w === 'choir' ? 4.8 : 5.4; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * (w === 'horn' ? .002 : .006), t + Math.min(d, .55)); vb.connect(vg); vb.start(t); vb.stop(end);
  const os = (ty: OscillatorType, k: number, amp: number, to: N, det = 0) => { const o = ac.createOscillator(), og = ac.createGain(); o.type = ty; kr(o.frequency); o.frequency.value = f * k; o.detune.value = det; og.gain.value = amp; vg.connect(o.frequency); o.connect(og); og.connect(to); o.start(t); o.stop(end); };
  const fl = (ty: BiquadFilterType, fr: number, q: number, amp = 1) => { const b = ac.createBiquadFilter(), bg = ac.createGain(); b.type = ty; b.frequency.value = fr; b.Q.value = q; bg.gain.value = amp; b.connect(bg); bg.connect(a); return b; };
  if (w === 'flute') { const o = fl('lowpass', Math.min(9000, f * 5), .3); os('sine', 1, .8, o); os('sine', 2, .22, o); os('triangle', 1, .22, o); os('sine', 3, .07, o); noise({ d: d * .9 + .1, g: g * .16, f: f * 2.1, q: 2.5, at: .04, t: t - now(), out }); }
  else if (w === 'cello') { const o = fl('lowpass', Math.min(3600, f * 6 + 300), .6), p = fl('peaking', 420, 1.2, .5); p.gain.value = 6; os('sawtooth', 1, .36, o, -4); os('sawtooth', 1, .3, o, 5); os('sawtooth', 1, .16, p); }
  else if (w === 'horn') { const o = fl('lowpass', f * 2.6 + 200, .7); os('sawtooth', 1, .5, o, -3); os('sawtooth', 1, .4, o, 4); os('sine', 1, .4, o); }
  else { const v = [fl('bandpass', 640, 4, 1.4), fl('bandpass', 1120, 6, .9), fl('bandpass', 2650, 8, .4)]; const mix = ac.createGain(); for (const b of v) mix.connect(b); for (const c of [-11, 10]) os('sawtooth', 1, .46, mix, c); }
}
/** 큰북·가죽북·딱총 소리 */
const drum = (k: 'taiko' | 'tom' | 'rim' | 'shake', t: number, g: number, out: N) => { const at = t - now();
  if (k === 'taiko') { tone({ f: 108, f2: 46, d: .55, g, at: .003, t: at, out }); noise({ d: .09, g: g * .5, ft: 'lowpass', f: 900, f2: 200, t: at, out }); tone({ f: 62, f2: 40, d: .9, g: g * .5, at: .01, t: at, out }); }
  else if (k === 'tom') { tone({ f: 172, f2: 92, d: .26, g, at: .003, t: at, out }); noise({ d: .05, g: g * .4, f: 700, q: 1, t: at, out }); }
  else if (k === 'rim') noise({ d: .05, g, f: 1900, q: 3, t: at, out }); else noise({ d: .07, g, ft: 'highpass', f: 6500, at: .02, t: at, out }); };
const songs = new Map<number, Song>(); const songOf = (z: number) => { let s = songs.get(z); if (!s) songs.set(z, s = compose(z)); return s; };
let zone = 0, area = 0, boss = false, battle = false;
/** 지금 연주하는 판: 나가는 곳(bus), 전투 겹(war), 다음 박 */
let play: { z: number; bus: GainNode; war: GainNode; lead: GainNode; t: number; beat: number; i: number } | null = null;
export function setZone(z: number) { area = z; zone = moodOf(area, boss); }
/** 11 보스전 곡 켜기/끄기 */
export function setBoss(on: boolean) { boss = on; zone = moodOf(area, boss); }
export const music = () => ({ zone, boss, area });
export function setBattle(on: boolean) { battle = on; }
export function stop() { play = null; }
function begin(z: number, t: number, fade: number) {
  const { ac } = X, bus = ac.createGain(), war = ac.createGain(), rv = ac.createGain(), lead = ac.createGain(), dl = ac.createDelay(1), fb = ac.createGain(), dg = ac.createGain(), md = MOODS[z];
  if (play) { const o = play.bus; o.gain.cancelScheduledValues(now()); o.gain.setTargetAtTime(0, now(), fade / 3); setTimeout(() => o.disconnect(), 9000); }
  bus.gain.setValueAtTime(play ? 0 : 1, t); if (play) bus.gain.linearRampToValueAtTime(1, t + fade); bus.connect(X.bgm); rv.gain.value = 1.1; bus.connect(rv); rv.connect(X.bgmRev);
  war.gain.value = z === MOOD_BOSS ? .62 : 0; war.connect(bus); lead.connect(bus); dl.delayTime.value = Math.min(.95, 60 / md.bpm * .75); fb.gain.value = .28; dg.gain.value = .22; lead.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(dg); dg.connect(bus);
  play = { z, bus, war, lead, t, beat: 0, i: 0 };
}
/** 앞으로 ahead 초 안에 울릴 음을 예약 */
export function tick(ahead = .5) {
  if (!play || play.z !== zone) begin(zone, now() + (play ? .5 : .08), zone === MOOD_BOSS ? .6 : 2.2);
  const p = play!, md = MOODS[p.z], s = songOf(p.z), st = styleOf(md), spb = 60 / md.bpm, total = s.bars * 4, war = p.z === MOOD_BOSS || (battle && area > 0);
  p.war.gain.setTargetAtTime(war ? (p.z === MOOD_BOSS ? .62 : .8) : 0, now(), war ? .4 : 1.6);
  if (p.t < now()) { p.t = now() + .05; }
  const at = (b: number) => p.t + (b - p.beat) * spb + rnd(0, .012);
  while (p.t < now() + ahead) {
    while (p.i < s.notes.length && s.notes[p.i].b < p.beat + 1) { const n = s.notes[p.i++], t = at(n.b), d = n.l * spb, B = Math.floor(n.b / 4) >= 20 && Math.floor(n.b / 4) < 28;
      if (n.w === 'pad') { strings(mf(pitch(md, n.n, 1)), t, d, .021 * n.v, Math.min(3200, md.pad * 1.25), p.bus); if (st === 'holy' && n.n > 6 && B) sing('choir', mf(pitch(md, n.n, 1)), t, d, .016, p.bus); }
      else if (n.w === 'bass') { const f = mf(pitch(md, n.n, md.root >= 50 ? -1 : 0)); sing('cello', f, t, d * .95, .07 * n.v, p.bus); tone({ f: f / (f > 90 ? 2 : 1), d: d * 1.05, g: .07 * n.v, at: .06, t: t - now(), out: p.bus }); }
      else if (n.w === 'harp') pluck(pitch(md, n.n, st === 'dark' ? 1 : md.root >= 50 ? 1 : 2) - (st === 'holy' ? 0 : 0), t, .085 * n.v, p.bus, st === 'dark' ? 1 : 0);
      else { const up = md.root >= 50 ? 1 : 2, w = st === 'warm' ? (B ? 'cello' : 'flute') : st === 'sad' ? (B ? 'flute' : 'cello') : st === 'dark' ? (B ? 'choir' : 'horn') : st === 'war' ? (B ? 'cello' : 'horn') : (B ? 'flute' : 'choir'), oct = up - (w === 'cello' || w === 'horn' ? 1 : 0) + (st === 'holy' && w === 'flute' ? 0 : 0); const g = { flute: .06, cello: .062, horn: .062, choir: .05 }[w] * n.v; sing(n.w === 'low' ? (w === 'flute' ? 'cello' : w) : w, mf(pitch(md, n.n, n.w === 'low' && w === 'flute' ? oct - 1 : oct)), t, d * .96, n.w === 'low' ? g * .8 : g, p.lead); } }
    const b4 = p.beat % 4, bar = Math.floor(p.beat / 4), t = p.t, deg = s.prog[bar % s.bars], e = p.bus;
    if (st === 'war') { if (b4 === 0) drum('taiko', t, .3, e); if (b4 === 2) { drum('tom', t, .16, e); drum('tom', t + spb * .5, .1, e); } if (b4 === 3 && bar % 2) for (let i = 0; i < 3; i++) drum('tom', t + spb * i / 3, .09 + i * .03, e); }
    else if (md.drum === 1) { if (b4 === 0) drum('taiko', t, st === 'dark' ? .2 : .13, e); if (b4 === 2 && bar % 4 === 3) drum('taiko', t + spb * .5, .09, e); if (st !== 'dark' && bar % s.bars >= 12 && b4 % 2) drum('shake', t, .03, e); }
    if (war) { const w = p.war; drum('taiko', t, b4 === 0 ? .3 : b4 === 2 ? .22 : .1, w); drum('tom', t + spb * .5, .1, w); if (b4 === 3) { drum('tom', t + spb * .25, .08, w); drum('tom', t + spb * .75, .12, w); } drum('rim', t + spb * (b4 % 2 ? 0 : .5), .05, w);
      const n8 = X.lite || md.bpm > 90 ? 2 : 4; for (let i = 0; i < n8; i++) { const f = mf(pitch(md, deg + [0, 0, 4, 0, 2, 0, 4, 7][(b4 * n8 + i) % 8], 1)); strings(f, t + spb * i / n8, .12, .045 * (i ? .75 : 1), 1500, w, .12); }
      if (p.z === MOOD_BOSS && b4 === 0 && bar % 2 === 0) sing('choir', mf(pitch(md, deg, 2)), t, spb * 7, .055, w); }
    p.t += spb; p.beat++; if (p.beat >= total) { p.beat = 0; p.i = 0; }
  }
}

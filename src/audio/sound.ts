// 소리: 외부 파일 없이 Web Audio로 효과음과 배경음을 합성한다
const KEY = 'ashen-crown-audio';
export const vol = { bgm: .45, sfx: .8 };
try { Object.assign(vol, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 기본값 */ }

let ac: AudioContext | null = null, master!: GainNode, sfxG!: GainNode, bgmG!: GainNode, noiseBuf!: AudioBuffer, echo!: GainNode;

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = .9; master.connect(comp);
    sfxG = ac.createGain(); sfxG.connect(master);
    bgmG = ac.createGain(); bgmG.connect(master);
    // 배경음 선율용 메아리
    const d = ac.createDelay(1); d.delayTime.value = .33; const fb = ac.createGain(); fb.gain.value = .32; const lp = ac.createBiquadFilter(); lp.frequency.value = 2200;
    echo = ac.createGain(); echo.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(bgmG);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    applyVol(); startBgm();
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
}
export function setVol(k: 'bgm' | 'sfx', v: number) { vol[k] = v; applyVol(); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch { /* 무시 */ } }
function applyVol() { if (!ac) return; sfxG.gain.value = vol.sfx; bgmG.gain.value = vol.bgm * .55; }
export function pause(on: boolean) { if (!ac) return; if (on) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); }

/* ---------- 기본 소리 ---------- */
interface ToneO { f: number; f2?: number; d: number; type?: OscillatorType; g?: number; at?: number; t?: number; out?: AudioNode; det?: number }
function tone(o: ToneO) {
  if (!ac) return; const t0 = ac.currentTime + (o.t || 0), os = ac.createOscillator(), g = ac.createGain();
  os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t0); if (o.det) os.detune.value = o.det;
  if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t0 + o.d);
  const at = o.at ?? .005, pk = o.g ?? .3;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(pk, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + o.d);
  os.connect(g); g.connect(o.out || sfxG); os.start(t0); os.stop(t0 + o.d + .05);
}
interface NoiseO { d: number; g?: number; ft?: BiquadFilterType; f: number; f2?: number; q?: number; t?: number; at?: number; out?: AudioNode }
function noise(o: NoiseO) {
  if (!ac) return; const t0 = ac.currentTime + (o.t || 0), s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; fl.type = o.ft || 'bandpass'; fl.Q.value = o.q ?? 1;
  fl.frequency.setValueAtTime(o.f, t0); if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t0 + o.d);
  const at = o.at ?? .005; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(o.g ?? .3, t0 + at); g.gain.exponentialRampToValueAtTime(.0001, t0 + o.d);
  s.connect(fl); fl.connect(g); g.connect(o.out || sfxG); s.start(t0, Math.random() * .5); s.stop(t0 + o.d + .05);
}
const arp = (fs: number[], step: number, o: Partial<ToneO> = {}) => fs.forEach((f, i) => tone({ d: .35, type: 'triangle', g: .18, ...o, f, t: (o.t || 0) + i * step }));

/* ---------- 효과음 ---------- */
const last: Record<string, number> = {};
export function sfx(k: string, v = 0) {
  if (!ac || ac.state !== 'running' || vol.sfx <= 0) return;
  const now = ac.currentTime; if (now - (last[k] || 0) < .045) return; last[k] = now;
  const r = (a: number) => 1 + (Math.random() - .5) * a;     // 매번 조금씩 다르게
  switch (k) {
    case 'swing': noise({ d: .14, g: .22, f: 900 * r(.3), f2: 3200, q: 1.4, at: .03 }); break;
    case 'hit': tone({ f: 150 * r(.2), f2: 55, d: .12, g: .45 }); noise({ d: .05, g: .25, ft: 'highpass', f: 2500 }); break;
    case 'crit': tone({ f: 170, f2: 50, d: .16, g: .5 }); noise({ d: .09, g: .3, ft: 'highpass', f: 1800 }); tone({ f: 1760, d: .25, type: 'triangle', g: .12, t: .02 }); break;
    case 'slash': noise({ d: .2, g: .3, f: 1500, f2: 5000, q: 2, at: .02 }); tone({ f: 1320, f2: 990, d: .22, type: 'square', g: .05 }); tone({ f: 120, f2: 50, d: .15, g: .4, t: .1 }); break;
    case 'cast': noise({ d: .35, g: .22, f: 400, f2: 2400, q: 3, at: .1 }); tone({ f: 260, f2: 880, d: .3, type: 'sawtooth', g: .05, at: .05 }); break;
    case 'boom': noise({ d: .6, g: .5, ft: 'lowpass', f: 1600, f2: 120 }); tone({ f: 95, f2: 38, d: .45, g: .5 }); break;
    case 'spin': noise({ d: .5, g: .3, f: 500, f2: 3000, q: 2.5, at: .15 }); noise({ d: .35, g: .2, f: 3000, f2: 700, q: 2.5, t: .18 }); tone({ f: 110, f2: 45, d: .2, g: .4, t: .1 }); break;
    case 'heal': arp([784, 988, 1175, 1568], .07, { type: 'sine', g: .16, d: .6 }); noise({ d: .6, g: .05, ft: 'highpass', f: 6000, at: .2 }); break;
    case 'lvl': arp([523, 659, 784, 1047], .1, { g: .2, d: .5 }); arp([262, 330, 392, 523], .1, { type: 'square', g: .04, d: .5 }); tone({ f: 1047, d: 1.2, type: 'triangle', g: .15, t: .4 }); break;
    case 'quest': arp([1175, 1568, 1976], .09, { type: 'sine', g: .18, d: .9 }); tone({ f: 392, d: .9, type: 'triangle', g: .1, t: .05 }); break;
    case 'die': tone({ f: 340 * r(.3), f2: 70, d: .3, type: 'triangle', g: .22 }); noise({ d: .25, g: .12, ft: 'lowpass', f: 900, f2: 200 }); break;
    case 'coin': tone({ f: 1568, d: .08, type: 'square', g: .05 }); tone({ f: 2093, d: .22, type: 'square', g: .05, t: .06 }); break;
    case 'pick': tone({ f: 880, f2: 1320, d: .1, type: 'triangle', g: .15 }); break;
    case 'gear': arp([880, 1109, 1319, 1760, 2217].slice(0, 2 + v), .06, { type: 'triangle', g: .12 + v * .03, d: .4 + v * .15 }); if (v >= 3) noise({ d: 1, g: .06, ft: 'highpass', f: 7000, at: .3 }); break;
    case 'potion': for (let i = 0; i < 3; i++) tone({ f: 300 + i * 160 + Math.random() * 80, f2: 700 + i * 200, d: .07, g: .12, t: i * .06 }); break;
    case 'enchantOk': arp([523, 784, 1047, 1568, 2093], .05, { type: 'sine', g: .14, d: .7 }); noise({ d: .8, g: .08, ft: 'highpass', f: 5000, at: .3 }); break;
    case 'enchantNo': noise({ d: .9, g: .45, ft: 'lowpass', f: 3000, f2: 80 }); tone({ f: 220, f2: 55, d: .8, type: 'sawtooth', g: .1 }); break;
    case 'warp': tone({ f: 220, f2: 1400, d: .6, type: 'sine', g: .18, at: .2 }); noise({ d: .6, g: .08, f: 800, f2: 6000, q: 4, at: .3 }); break;
    case 'hurt': tone({ f: 110 * r(.2), f2: 45, d: .14, g: .4 }); noise({ d: .08, g: .2, ft: 'lowpass', f: 900 }); break;
    case 'death': [392, 330, 262, 196].forEach((f, i) => tone({ f, d: .5, type: 'triangle', g: .18, t: i * .22 })); break;
    case 'breath': noise({ d: 1.1, g: .35, ft: 'lowpass', f: 400, f2: 1800, at: .25 }); tone({ f: 70, f2: 110, d: 1, type: 'sawtooth', g: .07, at: .3 }); break;
    case 'bow': noise({ d: .09, g: .18, f: 2400, f2: 900, q: 3 }); tone({ f: 220 * r(.1), f2: 160, d: .12, type: 'triangle', g: .14 }); break;
    case 'zap': tone({ f: 660 * r(.2), f2: 1320, d: .18, type: 'square', g: .05 }); noise({ d: .15, g: .1, f: 3000, f2: 1200, q: 4 }); break;
    case 'rain': for (let i = 0; i < 6; i++) noise({ d: .08, g: .1, f: 3000 - i * 200, f2: 900, q: 3, t: .05 + i * .05 }); break;
    case 'meteor': noise({ d: .6, g: .25, f: 300, f2: 2000, q: 1, at: .4 }); break;
    case 'ui': tone({ f: 1100, d: .05, type: 'triangle', g: .08 }); break;
  }
}

/* ---------- 배경음: 지역마다 다른 화성·빠르기로 즉석 연주 ---------- */
const SC = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 3, 5, 7, 8, 10] };
interface Mood { root: number; sc: number[]; prog: number[]; bpm: number; mel: number; lead: OscillatorType; drum: 0 | 1 | 2; pad: number }
const MOODS: Mood[] = [
  { root: 48, sc: SC.maj, prog: [0, 4, 5, 3], bpm: 80, mel: .45, lead: 'triangle', drum: 0, pad: 1100 },   // 마을: 따뜻한 장조
  { root: 55, sc: SC.maj, prog: [0, 3, 0, 4], bpm: 92, mel: .5, lead: 'triangle', drum: 0, pad: 1400 },    // 바람 언덕: 밝게
  { root: 45, sc: SC.min, prog: [0, 5, 2, 6], bpm: 74, mel: .3, lead: 'sine', drum: 0, pad: 800 },         // 검은 숲: 단조, 드문 선율
  { root: 50, sc: SC.min, prog: [0, 3, 0, 4], bpm: 62, mel: .22, lead: 'sine', drum: 1, pad: 600 },        // 성채: 어둡고 느리게
  { root: 40, sc: SC.phr, prog: [0, 1, 0, 6], bpm: 100, mel: .35, lead: 'sawtooth', drum: 2, pad: 700 },   // 잿불 협곡: 긴장감, 북
  { root: 38, sc: SC.phr, prog: [0, 5, 1, 0], bpm: 56, mel: .18, lead: 'sine', drum: 1, pad: 500 },        // 지하 성채: 느리고 음산하게
];
const mf = (m: number) => 440 * 2 ** ((m - 69) / 12);
let zone = 0, battle = 0, nextT = 0, beat = 0, timer = 0;
export function setZone(z: number) { zone = Math.max(0, Math.min(5, z)); }
export function setBattle(on: boolean) { battle = on ? 1 : 0; }

function note(md: Mood, deg: number, oct: number) { const n = md.sc.length; const o = Math.floor(deg / n); return md.root + oct * 12 + o * 12 + md.sc[((deg % n) + n) % n]; }
function pad(md: Mood, deg: number, t: number, d: number) {
  if (!ac) return;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = md.pad; lp.connect(bgmG);
  for (const k of [0, 2, 4]) for (const det of [-7, 7]) {
    const os = ac.createOscillator(), g = ac.createGain(); os.type = 'sawtooth'; os.frequency.value = mf(note(md, deg + k, 1)); os.detune.value = det;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + d * .3); g.gain.linearRampToValueAtTime(.016, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d * 1.05);
    os.connect(g); g.connect(lp); os.start(t); os.stop(t + d * 1.1);
  }
}
function schedule() {
  if (!ac || ac.state !== 'running' || vol.bgm <= 0) { if (ac) nextT = ac.currentTime + .1; return; }
  const md = MOODS[zone], spb = 60 / (md.bpm * (battle && zone ? 1.12 : 1));
  if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
  while (nextT < ac.currentTime + .5) {
    const t = nextT, bar = Math.floor(beat / 4) % md.prog.length, b4 = beat % 4, deg = md.prog[bar];
    const at = t - ac.currentTime;
    if (b4 === 0) pad(md, deg, t, spb * 4);
    if (b4 === 0 || b4 === 2) tone({ f: mf(note(md, deg, -1)), d: spb * 1.8, type: 'triangle', g: .12, at: .02, t: at, out: bgmG });
    for (const half of [0, .5]) {
      if (Math.random() < md.mel * (half ? .6 : 1)) {
        const dg = deg + [0, 2, 4, 7, 1, 3, 5][Math.floor(Math.random() * (Math.random() < .7 ? 4 : 7))];
        tone({ f: mf(note(md, dg, 2)), d: spb * (half ? .5 : 1.1), type: md.lead, g: md.lead === 'sawtooth' ? .025 : .07, at: .015, t: at + half * spb, out: echo });
        tone({ f: mf(note(md, dg, 2)), d: spb * (half ? .5 : 1.1), type: md.lead, g: md.lead === 'sawtooth' ? .02 : .05, at: .015, t: at + half * spb, out: bgmG });
      }
    }
    if (md.drum === 2 || (battle && zone >= 2)) {   // 북: 협곡 또는 전투 중
      if (b4 === 0 || b4 === 2) tone({ f: 130, f2: 40, d: .3, g: .35, t: at, out: bgmG });
      noise({ d: .06, g: .05, ft: 'highpass', f: 7000, t: at + spb * .5, out: bgmG });
      if (b4 === 3) noise({ d: .15, g: .1, f: 1800, q: .8, t: at, out: bgmG });
    } else if (md.drum === 1 && b4 === 0) tone({ f: 90, f2: 50, d: .7, g: .25, t: at, out: bgmG });
    nextT += spb; beat++;
  }
}
function startBgm() { if (timer) return; timer = window.setInterval(schedule, 120); }

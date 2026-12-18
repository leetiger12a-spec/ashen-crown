// 소리: CC0 녹음(타격·발소리·동전 등, docs/credits.md)을 먼저 쓰고, 없거나 못 불러오면 Web Audio 합성으로 대신한다. 배경음·몬스터 목소리는 합성
import { ambOf } from './amb';
import { weatherNow } from '../data/weather';
const KEY = 'ashen-crown-audio';
export const vol = { bgm: .45, sfx: .8, amb: .6 };   // 80 amb: 지역 배경 효과음
try { Object.assign(vol, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* 기본값 */ }

let ac: AudioContext | null = null, master!: GainNode, sfxG!: GainNode, bgmG!: GainNode, noiseBuf!: AudioBuffer, echo!: GainNode, ambG!: GainNode;

export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = .9; master.connect(comp);
    sfxG = ac.createGain(); sfxG.connect(master);
    bgmG = ac.createGain(); bgmG.connect(master);
    ambG = ac.createGain(); ambG.connect(master);
    // 배경음 선율용 메아리
    const d = ac.createDelay(1); d.delayTime.value = .33; const fb = ac.createGain(); fb.gain.value = .32; const lp = ac.createBiquadFilter(); lp.frequency.value = 2200;
    echo = ac.createGain(); echo.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(bgmG);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    applyVol(); startBgm(); loadSamples();
  }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
}
export function setVol(k: 'bgm' | 'sfx' | 'amb', v: number) { vol[k] = v; applyVol(); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch { /* 무시 */ } }
function applyVol() { if (!ac) return; sfxG.gain.value = vol.sfx; bgmG.gain.value = vol.bgm * .55; ambG.gain.value = vol.amb; }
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

/* ---------- 녹음 소리: 파일 이름 끝 숫자를 뺀 것이 묶음 (hit_f0, hit_f1 → hit_f) ---------- */
const URLS = import.meta.glob('../assets/sfx/*.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const bufs: Record<string, AudioBuffer[]> = {};
const lead = new WeakMap<AudioBuffer, number>();   // 녹음 앞 무음(초): 재생 때 건너뛰어 맞는 순간 바로 소리
/** 첫 소리 시작점: 최대 크기의 8% 넘는 첫 표본 2ms 앞 */
export function leadOf(d: Float32Array, rate: number): number { let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); const th = pk * .08; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > th) return Math.max(0, i / rate - .002); return 0; }
function loadSamples() {
  for (const [p, u] of Object.entries(URLS)) {
    const g = p.split('/').pop()!.replace(/\d*\.mp3$/, '');
    fetch(u).then(r => r.arrayBuffer()).then(a => ac!.decodeAudioData(a)).then(b => { lead.set(b, leadOf(b.getChannelData(0), b.sampleRate)); (bufs[g] ||= []).push(b); }).catch(() => { /* 합성으로 대신 */ });
  }
}
/** 불러온 녹음 묶음 수 (테스트용) */
export const loaded = () => Object.keys(bufs).length;
/** 녹음 재생. 없으면 false → 합성으로 대신 */
function smp(g: string, gain = .8, rate = 1, t = 0): boolean {
  const l = bufs[g]; if (!ac || !l?.length) return false;
  const s = ac.createBufferSource(), gn = ac.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)];
  s.playbackRate.value = rate * (1 + (Math.random() - .5) * .14); gn.gain.value = gain; s.connect(gn); gn.connect(sfxG); s.start(ac.currentTime + t, lead.get(s.buffer) || 0); return true;
}
/** 몬스터 재질: f 살, b 뼈, s 돌, m 갑옷, j 물렁 */
const MAT: Record<string, string> = { skel: 'b', lich: 'b', golem: 's', dknight: 'm', drown: 'm', jelly: 'j', wraith: 'j', leech: 'j' };
/** 몬스터 목소리 [기본 음높이 Hz, 거칠기 0~1, 길이 s] — 합성 */
const VOICE: Record<string, [number, number, number]> = {
  jelly: [300, 0, .18], rat: [1400, .2, .12], wolf: [180, .8, .35], gob: [420, .5, .22], skel: [0, 0, 0], wraith: [240, .1, .6], imp: [620, .6, .25],
  ghoul: [150, .9, .4], dknight: [110, .7, .35], lich: [90, .6, .8], wyrm: [70, 1, 1], leech: [200, .3, .3], golem: [55, 1, .45], drown: [120, .6, .45], priest: [330, .2, .5], queen: [160, .5, 1],
  scale: [260, .6, .25], obsid: [80, .9, .35], pilgr: [130, .7, .4], pyre: [380, .3, .45], ignar: [60, 1, 1.1],
  frwolf: [200, .7, .35], frost: [280, .1, .6], yeti: [60, 1, .5], rimek: [100, .7, .35], witch: [360, .2, .5], halv: [80, .6, .9],
  stgob: [240, .6, .35], spark: [520, .1, .5], stgol: [50, 1, .55], crownk: [110, .7, .4], herald: [300, .3, .5], aurel: [70, .7, .95],
  vhound: [170, .7, .4], vwraith: [240, .1, .65], vgiant: [45, 1, .6], vknight: [95, .7, .45], oracle: [330, .3, .55], nyx: [55, .6, 1],
  glskel: [420, .5, .35], crystal: [600, .2, .4], mirage: [260, .3, .5], starkn: [120, .7, .45], astro: [380, .3, .55], elion: [90, .5, .95],
  ashwg: [520, .4, .3], cinder: [300, .3, .45], husk: [80, .8, .5], crowng: [130, .7, .45], seer: [360, .3, .55], orden: [70, .6, 1],
  ashhd: [480, .4, .3], saltw: [280, .3, .45], reefg: [75, .8, .5], silkn: [125, .7, .45], keeper: [340, .3, .55], velas: [65, .6, 1],
  skyhk: [560, .4, .3], emberw: [320, .3, .45], skygol: [70, .8, .5], flamek: [120, .7, .45], pyrem: [380, .3, .55], ashara: [60, .6, 1], embrg: [600, .35, .3], dawnw: [340, .3, .45], ashtr: [60, .8, .55], dawnk: [130, .7, .45], choir: [420, .3, .55], riel: [70, .6, 1], lightb: [640, .35, .3], sunw: [360, .3, .45], brgol: [60, .8, .55], dawng: [140, .7, .45], sunpr: [440, .3, .55], solen: [80, .6, 1], halow: [680, .35, .3], mistw: [380, .3, .45], crgol: [55, .8, .55], halok: [150, .7, .45], halopr: [460, .3, .55], seraph: [90, .6, 1], cloudw: [700, .35, .3], ringw: [400, .3, .45], clgol: [52, .8, .55], apexk: [160, .7, .45], weaver: [480, .3, .55], noera: [100, .6, 1],
  isleh: [580, .4, .3], driftw: [330, .3, .45], islgol: [68, .8, .5], gatek: [118, .7, .45], farsr: [400, .3, .55], iseren: [58, .6, 1], ashcr: [620, .4, .3], crownw: [300, .3, .45], ashgnt: [62, .8, .5], kaigd: [112, .7, .45], ashsg: [380, .3, .55], kairen: [52, .6, 1], sprtw: [640, .4, .3], rootw: [290, .3, .45], mossg: [60, .8, .5], rootk: [108, .7, .45], seedp: [360, .3, .55], veyra: [50, .6, 1], leafw: [660, .4, .3], thornw: [280, .3, .45], barkg: [58, .8, .5], seedk: [104, .7, .45], leafpr: [370, .3, .55], orwin: [48, .6, 1], windw: [700, .4, .3], galew: [300, .3, .45], cliffg: [55, .8, .5], windk: [110, .7, .45], windpr: [392, .3, .55], eil: [44, .6, 1], stormw: [640, .4, .3], squallw: [310, .3, .45], canyg: [64, .8, .5], gustk: [114, .7, .45], gustpr: [372, .3, .55], tesra: [50, .6, 1], sparkw: [660, .4, .3], thunsh: [300, .3, .45], passg: [60, .8, .5], thunk: [110, .7, .45], thunpr: [384, .3, .55], urva: [46, .6, 1], skyw: [680, .4, .3], clrsh: [310, .3, .45], meadg: [58, .8, .5], skyk: [112, .7, .45], skypr: [396, .3, .55], arven: [44, .6, 1]
};
function voice(mk: string, die: boolean) {
  const v = VOICE[mk]; if (!ac || !v || !v[0]) { if (mk === 'skel' || mk === 'lich') for (let i = 0; i < (die ? 4 : 1); i++) smp('hit_b', .35, 1.3, i * .07); return; }
  const [f, rough, d0] = v, d = d0 * (die ? 1.6 : 1), f0 = f * (1 + (Math.random() - .5) * .15);
  // 성대: 톱니파, 입 모양: 띠 필터 두 개, 거칠기: 저역 소음
  const t0 = ac.currentTime, os = ac.createOscillator(), g = ac.createGain(), b1 = ac.createBiquadFilter(), b2 = ac.createBiquadFilter();
  os.type = 'sawtooth'; os.frequency.setValueAtTime(f0 * (die ? 1.1 : .9), t0); os.frequency.linearRampToValueAtTime(f0 * (die ? .55 : 1.15), t0 + d * .5); os.frequency.exponentialRampToValueAtTime(f0 * (die ? .4 : .8), t0 + d);
  b1.type = b2.type = 'bandpass'; b1.Q.value = 6; b2.Q.value = 8; b1.frequency.value = Math.min(4000, f0 * 3.2 + 300); b2.frequency.value = Math.min(6000, f0 * 7 + 900);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.32, t0 + .03); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  os.connect(b1); os.connect(b2); b1.connect(g); b2.connect(g); g.connect(sfxG); os.start(t0); os.stop(t0 + d + .05);
  if (rough > 0) noise({ d, g: .18 * rough, ft: 'lowpass', f: f0 * 4 + 200, f2: f0 * 2 + 100, at: .03 });
}

/* ---------- 효과음 ---------- */
const last: Record<string, number> = {};
/** k 소리 종류, v 등급·지면 등 숫자, mk 몬스터 종류 */
export function sfx(k: string, v = 0, mk = '') {
  if (!ac || ac.state !== 'running' || vol.sfx <= 0) return;
  const now = ac.currentTime; const lk = k + mk; if (now - (last[lk] || 0) < (k === 'step' ? .2 : .045)) return; last[lk] = now;
  const r = (a: number) => 1 + (Math.random() - .5) * a;     // 매번 조금씩 다르게
  switch (k) {
    case 'swing': { const f = 700 * r(.3); noise({ d: .16, g: .24, f, f2: f * 4, q: 1.6, at: .04 }); noise({ d: .1, g: .1, ft: 'highpass', f: 5000, t: .05 }); tone({ f: 90 * r(.2), f2: 55, d: .1, g: .12, t: .03 }); break; }   // 67 칼 휘두름: 바람 가르는 소리 두 겹 + 낮은 무게감
    case 'hit': if (smp('hit_' + (MAT[mk] || 'f'), .9)) { if (MAT[mk] === 'm') tone({ f: 2200 * r(.2), d: .12, type: 'triangle', g: .04 }); break; }
      tone({ f: 150 * r(.2), f2: 55, d: .12, g: .45 }); noise({ d: .05, g: .25, ft: 'highpass', f: 2500 }); break;
    case 'crit': if (smp('hit_c', 1) && smp('hit_' + (MAT[mk] || 'f'), .6, .85)) { tone({ f: 1760, d: .25, type: 'triangle', g: .1, t: .02 }); break; }
      tone({ f: 170, f2: 50, d: .16, g: .5 }); noise({ d: .09, g: .3, ft: 'highpass', f: 1800 }); tone({ f: 1760, d: .25, type: 'triangle', g: .12, t: .02 }); break;
    case 'slash': smp('slash', .7); noise({ d: .2, g: .3, f: 1500, f2: 5000, q: 2, at: .02 }); tone({ f: 1320, f2: 990, d: .22, type: 'square', g: .05 }); tone({ f: 120, f2: 50, d: .15, g: .4, t: .1 }); break;
    case 'cast': noise({ d: .4, g: .28, ft: 'lowpass', f: 500, f2: 2600, at: .08 }); noise({ d: .3, g: .12, f: 1800, f2: 600, q: 2, t: .1 }); tone({ f: 120, f2: 60, d: .3, g: .25, t: .05 }); for (let i = 0; i < 4; i++) noise({ d: .03, g: .08, ft: 'highpass', f: 4000, t: .08 + Math.random() * .25 }); break;   // 67 불덩이: 불길 솟는 소리 + 낮은 울림 + 타닥
    case 'boom': noise({ d: .6, g: .5, ft: 'lowpass', f: 1600, f2: 120 }); tone({ f: 95, f2: 38, d: .45, g: .5 }); break;
    case 'spin': noise({ d: .5, g: .3, f: 500, f2: 3000, q: 2.5, at: .15 }); noise({ d: .35, g: .2, f: 3000, f2: 700, q: 2.5, t: .18 }); tone({ f: 110, f2: 45, d: .2, g: .4, t: .1 }); break;
    case 'heal': arp([784, 988, 1175, 1568], .07, { type: 'sine', g: .16, d: .6 }); noise({ d: .6, g: .05, ft: 'highpass', f: 6000, at: .2 }); break;
    case 'lvl': arp([523, 659, 784, 1047], .1, { g: .2, d: .5 }); arp([262, 330, 392, 523], .1, { type: 'square', g: .04, d: .5 }); tone({ f: 1047, d: 1.2, type: 'triangle', g: .15, t: .4 }); break;
    case 'quest': arp([1175, 1568, 1976], .09, { type: 'sine', g: .18, d: .9 }); tone({ f: 392, d: .9, type: 'triangle', g: .1, t: .05 }); break;
    case 'die': if (mk) { smp('die_' + (MAT[mk] || 'f'), .9); voice(mk, true); if (MAT[mk] === 's') tone({ f: 70, f2: 35, d: .5, g: .45 }); break; }
      tone({ f: 340 * r(.3), f2: 70, d: .3, type: 'triangle', g: .22 }); noise({ d: .25, g: .12, ft: 'lowpass', f: 900, f2: 200 }); break;
    case 'coin': if (smp('coin', .7)) break;
      tone({ f: 1568, d: .08, type: 'square', g: .05 }); tone({ f: 2093, d: .22, type: 'square', g: .05, t: .06 }); break;
    case 'pick': if (smp('pick', .8)) break;
      tone({ f: 880, f2: 1320, d: .1, type: 'triangle', g: .15 }); break;
    case 'gear': smp('gear', .7); arp([880, 1109, 1319, 1760, 2217].slice(0, 2 + v), .06, { type: 'triangle', g: .12 + v * .03, d: .4 + v * .15 }); if (v >= 3) noise({ d: 1, g: .06, ft: 'highpass', f: 7000, at: .3 }); break;
    case 'potion': for (let i = 0; i < 3; i++) tone({ f: 300 + i * 160 + Math.random() * 80, f2: 700 + i * 200, d: .07, g: .12, t: i * .06 }); break;
    case 'enchantOk': arp([523, 784, 1047, 1568, 2093], .05, { type: 'sine', g: .14, d: .7 }); noise({ d: .8, g: .08, ft: 'highpass', f: 5000, at: .3 }); break;
    case 'enchantNo': noise({ d: .9, g: .45, ft: 'lowpass', f: 3000, f2: 80 }); tone({ f: 220, f2: 55, d: .8, type: 'sawtooth', g: .1 }); break;
    case 'warp': tone({ f: 220, f2: 1400, d: .6, type: 'sine', g: .18, at: .2 }); noise({ d: .6, g: .08, f: 800, f2: 6000, q: 4, at: .3 }); break;
    case 'hurt': if (smp('hurt', .55, .9)) { tone({ f: 110 * r(.2), f2: 45, d: .1, g: .25 }); break; }
      tone({ f: 110 * r(.2), f2: 45, d: .14, g: .4 }); noise({ d: .08, g: .2, ft: 'lowpass', f: 900 }); break;
    case 'death': [392, 330, 262, 196].forEach((f, i) => tone({ f, d: .5, type: 'triangle', g: .18, t: i * .22 })); break;
    case 'breath': noise({ d: 1.1, g: .35, ft: 'lowpass', f: 400, f2: 1800, at: .25 }); tone({ f: 70, f2: 110, d: 1, type: 'sawtooth', g: .07, at: .3 }); break;
    case 'bow': { const f = 200 * r(.1); tone({ f, f2: f * .8, d: .16, type: 'triangle', g: .2, at: .002 }); tone({ f: f * 2.01, f2: f * 1.6, d: .1, type: 'sine', g: .08, at: .002 }); noise({ d: .05, g: .14, ft: 'highpass', f: 3000 }); noise({ d: .2, g: .12, f: 3200, f2: 900, q: 4, at: .03, t: .03 }); break; }   // 67 활: 시위 퉁김(기음+배음) + 화살 날아가는 바람 소리
    case 'zap': { const f = 520 * r(.15); tone({ f, f2: f * 2, d: .28, type: 'sine', g: .1, at: .02 }); tone({ f: f * 1.5, f2: f * 3, d: .24, type: 'sine', g: .06, at: .02, det: 12 }); noise({ d: .3, g: .08, ft: 'highpass', f: 6000, at: .05 }); for (let i = 0; i < 3; i++) noise({ d: .025, g: .07, f: 2500 + Math.random() * 2000, q: 6, t: .04 + i * .06 }); break; }   // 67 마력 탄: 솟는 두 음 + 반짝이는 고음 + 작은 지직
    case 'rain': for (let i = 0; i < 6; i++) noise({ d: .08, g: .1, f: 3000 - i * 200, f2: 900, q: 3, t: .05 + i * .05 }); break;
    case 'meteor': tone({ f: 1400, f2: 300, d: .55, type: 'sine', g: .06, at: .1 }); noise({ d: .55, g: .22, f: 300, f2: 2000, q: 1, at: .4 }); noise({ d: .7, g: .45, ft: 'lowpass', f: 1400, f2: 100, t: .55 }); tone({ f: 80, f2: 32, d: .5, g: .5, t: .55 }); break;   // 67 유성: 떨어지는 휘파람 → 0.55초 뒤 땅 울리는 폭발(그림과 같은 때)
    case 'ui': tone({ f: 1100, d: .05, type: 'triangle', g: .08 }); break;
    case 'step': smp(v ? 'step_s' : 'step_g', .22); break;                   // v 1: 돌바닥
    case 'matk': voice(mk, false); break;                                     // 몬스터 공격 기합
    case 'open': if (!smp('open', .5)) tone({ f: 700, f2: 900, d: .08, type: 'triangle', g: .07 }); break;
    case 'close': if (!smp('close', .5)) tone({ f: 800, f2: 600, d: .08, type: 'triangle', g: .07 }); break;
    case 'talk': if (!smp('talk', .5)) tone({ f: 600, d: .06, type: 'triangle', g: .06 }); break;
    case 'portal': smp('portal', .6); tone({ f: 180, f2: 900, d: .8, g: .15, at: .3 }); noise({ d: .9, g: .1, f: 500, f2: 4000, q: 3, at: .4 }); break;
    case 'win': arp([392, 494, 587, 784], .12, { type: 'triangle', g: .14, d: .9 }); tone({ f: 196, d: 1.6, type: 'sawtooth', g: .05, at: .05, t: .36 }); break;   // 11 토벌 짧은 곡
    case 'roar': voice(mk || 'wyrm', false); voice(mk || 'wyrm', false); noise({ d: 1.2, g: .25, ft: 'lowpass', f: 300, f2: 120, at: .1 }); tone({ f: 55, f2: 40, d: 1.1, type: 'sawtooth', g: .12, at: .1 }); break;
    case 'summon': tone({ f: 110, f2: 330, d: 1, type: 'sawtooth', g: .07, at: .4 }); noise({ d: 1, g: .14, f: 200, f2: 1600, q: 5, at: .5 }); arp([233, 277, 330], .15, { type: 'sine', g: .1, d: .8, t: .2 }); break;
    case 'splash': noise({ d: .5, g: .35, ft: 'lowpass', f: 2500, f2: 300 }); for (let i = 0; i < 4; i++) tone({ f: 500 + Math.random() * 700, f2: 1400, d: .06, g: .06, t: .05 + i * .06 }); break;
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
  { root: 43, sc: SC.min, prog: [0, 6, 5, 4], bpm: 66, mel: .28, lead: 'sine', drum: 0, pad: 900 },        // 가라앉은 왕도: 물에 잠긴 쓸쓸함
  { root: 41, sc: SC.phr, prog: [0, 1, 5, 0], bpm: 60, mel: .2, lead: 'triangle', drum: 1, pad: 650 },     // 왕궁: 장엄하고 차갑게
  { root: 38, sc: SC.min, prog: [0, 1, 5, 4], bpm: 118, mel: .4, lead: 'sawtooth', drum: 2, pad: 900 },    // 8 보스전 (11): 빠른 북, 낮은 단조
  { root: 40, sc: SC.phr, prog: [0, 1, 6, 0], bpm: 104, mel: .3, lead: 'sawtooth', drum: 2, pad: 750 },    // 9 잿불 전장 (11): 긴장된 프리지안
  { root: 37, sc: SC.phr, prog: [0, 6, 1, 0], bpm: 84, mel: .26, lead: 'sawtooth', drum: 1, pad: 600 },    // 10 잿불의 근원 (12): 낮고 뜨거운 맥박
  { root: 45, sc: SC.min, prog: [0, 5, 3, 4], bpm: 60, mel: .22, lead: 'triangle', drum: 0, pad: 1100 },   // 11 잿눈 설원 (16): 차갑고 넓게
  { root: 42, sc: SC.phr, prog: [0, 1, 4, 0], bpm: 96, mel: .3, lead: 'sawtooth', drum: 2, pad: 800 },   // 12 폭풍 절벽·왕좌 (17): 몰아치는 북, 마지막 장
  { root: 36, sc: SC.phr, prog: [0, 6, 1, 5], bpm: 58, mel: .2, lead: 'sine', drum: 1, pad: 500 },   // 13 공허 해안·성소 (20): 낮고 텅 빈 울림
  { root: 50, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 72, mel: .3, lead: 'triangle', drum: 1, pad: 1300 },   // 14 유리 사막·별빛 신전 (21): 밝고 아득하게
  { root: 45, sc: SC.min, prog: [0, 3, 5, 4], bpm: 66, mel: .35, lead: 'sawtooth', drum: 1, pad: 900 },   // 15 잿하늘 고원·근원의 제단 (23): 무겁고 장엄하게
  { root: 43, sc: SC.min, prog: [0, 5, 3, 6], bpm: 60, mel: .3, lead: 'triangle', drum: 1, pad: 1100 },   // 16 재빛 해협·침묵의 탑 (35): 고요하고 차갑게
  { root: 47, sc: SC.min, prog: [0, 4, 5, 3], bpm: 72, mel: .4, lead: 'sawtooth', drum: 1, pad: 1000 },   // 17 부서진 하늘길·첫 불의 옥좌 (36): 높고 뜨겁게
  { root: 50, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 66, mel: .35, lead: 'triangle', drum: 1, pad: 1400 },   // 18 불씨의 정원·새벽의 대성당 (47): 밝고 장엄하게
  { root: 52, sc: SC.maj, prog: [0, 3, 4, 0], bpm: 70, mel: .4, lead: 'triangle', drum: 1, pad: 1600 },   // 19 빛바랜 성벽 길·여명의 왕좌 (48): 밝고 웅장하게
  { root: 50, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 64, mel: .35, lead: 'sine', drum: 0, pad: 2000 },   // 20 빛고리 고원·고리의 성소 (58): 고요하고 넓게
  { root: 52, sc: SC.min, prog: [0, 5, 3, 4], bpm: 60, mel: .3, lead: 'sine', drum: 0, pad: 2200 },   // 21 운해의 계단·고리의 정점 (60): 높고 아득하게
  { root: 53, sc: SC.maj, prog: [0, 4, 5, 3], bpm: 62, mel: .32, lead: 'sine', drum: 0, pad: 2400 },   // 22 떠도는 하늘섬·먼 땅의 관문 (74): 트이고 낯설게
  { root: 50, sc: SC.min, prog: [0, 5, 3, 4], bpm: 58, mel: .3, lead: 'sine', drum: 0, pad: 2000 },   // 23 잿빛 왕관의 들·첫 왕관의 무덤 (76): 쓸쓸하고 무겁게
  { root: 53, sc: SC.maj, prog: [0, 3, 4, 5], bpm: 60, mel: .32, lead: 'triangle', drum: 0, pad: 1900 },   // 24 잿풀 골짜기·첫 뿌리의 굴 (82): 조용히 새로 돋게
  { root: 55, sc: SC.maj, prog: [0, 4, 5, 3], bpm: 62, mel: .34, lead: 'triangle', drum: 0, pad: 2000 },   // 25 첫 잎의 숲·첫 씨앗의 제단 (90): 맑게 끝맺기
  { root: 57, sc: SC.maj, prog: [0, 5, 3, 4], bpm: 66, mel: .36, lead: 'sine', drum: 0, pad: 2300 },   // 26 바람 잎 고원·첫 바람의 탑 (98): 바람 타고 새로 떠나기
  { root: 55, sc: SC.min, prog: [0, 3, 5, 4], bpm: 72, mel: .4, lead: 'triangle', drum: 1, pad: 2100 },   // 27 구름 바람 협곡·첫 폭풍의 둥지 (107): 몰려오는 먹구름
  { root: 52, sc: SC.min, prog: [0, 5, 4, 3], bpm: 76, mel: .42, lead: 'sawtooth', drum: 1, pad: 2200 },   // 28 번개 구름 고개·첫 천둥의 제단 (115): 천둥이 울리는 고개
  { root: 57, sc: SC.maj, prog: [0, 3, 4, 0], bpm: 70, mel: .38, lead: 'triangle', drum: 0, pad: 3000 },   // 29 맑은 하늘 들판·첫 하늘의 왕좌 (122): 비 갠 하늘
];
/** 구역 → 분위기 번호 (11: 구역 8 전장은 9번 곡, 보스전 중에는 8번 곡) */
export const MOOD_BOSS = 8;
export const moodOf = (z: number, boss = false) => boss ? MOOD_BOSS : z === 8 ? 9 : z >= 47 ? 29 : z >= 45 ? 28 : z >= 43 ? 27 : z >= 41 ? 26 : z >= 39 ? 25 : z >= 37 ? 24 : z >= 35 ? 23 : z >= 33 ? 22 : z >= 31 ? 21 : z >= 29 ? 20 : z >= 27 ? 19 : z >= 25 ? 18 : z >= 23 ? 17 : z >= 21 ? 16 : z >= 19 ? 15 : z >= 17 ? 14 : z >= 15 ? 13 : z >= 13 ? 12 : z >= 11 ? 11 : z >= 9 ? 10 : Math.max(0, Math.min(7, z));
const mf = (m: number) => 440 * 2 ** ((m - 69) / 12);
let zone = 0, battle = 0, nextT = 0, beat = 0, timer = 0, area = 0, boss = false;
export function setZone(z: number) { area = z; zone = moodOf(area, boss); }
/** 11 보스전 곡 켜기/끄기 */
export function setBoss(on: boolean) { boss = on; zone = moodOf(area, boss); }
export const music = () => ({ zone, boss });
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
/* ---------- 80 지역 배경 효과음: 코드 합성(녹음 없음). 구역마다 바람·숲·물·불·동굴·마을 중 하나 ---------- */
let ambT = 0;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
function gust(g: number, lo: number, hi: number) { const up = Math.random() < .5; noise({ d: rnd(2.5, 4), g: rnd(g * .6, g), ft: 'lowpass', f: up ? lo : hi, f2: up ? hi : lo, q: .7, at: rnd(.9, 1.5), out: ambG }); }
function chirp(t: number) { const f = rnd(2400, 4200), n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone({ f, f2: f * rnd(.75, 1.3), d: .07, type: 'sine', g: .03, at: .01, t: t + i * .1, out: ambG }); }
function ambTick() {
  if (!ac || ac.state !== 'running' || vol.amb <= 0 || boss) { if (ac) ambT = ac.currentTime + .1; return; }
  if (ambT < ac.currentTime) ambT = ac.currentTime + .05;
  const k = ambOf(area);
  while (ambT < ac.currentTime + .5) {
    const t = ambT - ac.currentTime, p = Math.random();
    if (k === 'W') { if (p < .11) gust(.09, 260, 900); }
    else if (k === 'f') { if (p < .05) gust(.04, 300, 800); else if (p < .1) chirp(t); }
    else if (k === 't') { if (p < .03) gust(.03, 300, 700); else if (p < .07) chirp(t); }
    else if (k === 'w') { if (p < .22) noise({ d: rnd(.6, 1.3), g: .045, f: rnd(400, 900), f2: rnd(300, 700), q: 2, at: .3, t, out: ambG }); else if (p < .27) tone({ f: rnd(500, 800), f2: rnd(1000, 1500), d: .05, type: 'sine', g: .025, t, out: ambG }); }
    else if (k === 'F') { for (let i = 0; i < 3; i++) if (Math.random() < .17) noise({ d: rnd(.015, .04), g: rnd(.03, .07), ft: 'highpass', f: rnd(2500, 5000), t: t + Math.random() * .25, out: ambG }); if (p < .07) noise({ d: rnd(1.8, 3), g: .07, ft: 'lowpass', f: 220, f2: 140, at: .8, t, out: ambG }); }
    else if (k === 'c') { if (p < .045) { const f = rnd(1400, 2300); tone({ f, f2: f * .6, d: .12, type: 'sine', g: .04, t, out: ambG }); tone({ f, f2: f * .6, d: .12, type: 'sine', g: .015, t: t + .28, out: ambG }); } else if (p < .1) noise({ d: rnd(2.5, 3.5), g: .05, ft: 'lowpass', f: 160, f2: 120, at: 1.2, t, out: ambG }); }
    const wx = weatherNow(area);   // 89 날씨 소리: 비는 쏴 하는 잔소리, 눈은 낮은 바람
    if (wx === 'rain') noise({ d: rnd(.45, .7), g: .035, ft: 'bandpass', f: rnd(2800, 4200), f2: rnd(2200, 3200), q: .6, at: .15, t, out: ambG });
    else if (wx === 'snow' && p > .93) gust(.05, 200, 520);
    ambT += .25;
  }
}
function schedule() {
  ambTick();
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

// 효과음 표(94-소리): 종류마다 여러 겹 합성 + CC0 녹음. 맞는 소리는 몬스터 재질과 무기(칼·화살·마법)로, 위치가 있으면 방향·거리로 갈림
import { X, bell, grains, mf, noise, now, place, pluck, smp, tone } from './synth';
import { voice } from './voice';
import { sing } from './music';
import { groundOf, matOf } from './kind';
/** 듣는 자리(주인공)와 지금 구역 */
export const ear = { x: 0, y: 0, z: 0 };
const arp = (fs: number[], step: number, o: Partial<Parameters<typeof tone>[0]> = {}) => fs.forEach((f, i) => tone({ d: .35, type: 'triangle', g: .18, ...o, f, t: (o.t || 0) + i * step }));
const harp = (ms: number[], step: number, g = .3, t = .02) => ms.forEach((m, i) => pluck(m, now() + t + i * step, g, X.bus));
const horn = (ms: number[], t: number, d: number, g = .07) => ms.forEach(m => sing('horn', mf(m), now() + t, d, g, X.bus));
/** 울림으로 보내는 양: 없는 것은 .35 */
const WET: Record<string, number> = { ui: 0, open: .05, close: .05, coin: .1, pick: .1, potion: .15, step: .18, swing: .15, talk: .1, hurt: .2, hit: .3, crit: .4, boom: .9, meteor: .9, roar: 1, summon: .9, portal: .8, lvl: .7, quest: .6, win: .8, death: .9, heal: .6, enchantOk: .6, enchantNo: .6, warp: .6, matk: .5, die: .55 };
/** 여러 악기·목소리를 겹쳐 커진 소리를 다른 소리와 맞춤 */
const LEVEL: Record<string, number> = { roar: .5, win: .55, lvl: .7, death: .62, enchantNo: .75, die: .85, matk: .8 };
/** 몬스터 목소리 [기본 음높이 Hz, 거칠기 0~1, 길이 s] */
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
const last: Record<string, number> = {};
/** k 소리 종류, v 등급·지면 등 숫자, mk 몬스터 종류 */
export function play(k: string, v = 0, mk = '', p?: { x: number; y: number } | null) {
  const t = now(), lk = k + mk; if (last[lk] !== undefined && t - last[lk] < (k === 'step' ? .2 : k === 'matk' ? .25 : .045) && t >= last[lk]) return; last[lk] = t;
  const dx = p ? p.x - ear.x : 0, dy = p ? p.y - ear.y : 0, d = Math.hypot(dx, dy); if (d > 22) return;
  X.bus = place((dx - dy) * .707, d, WET[k] ?? .35, LEVEL[k]); try { cue(k, v, mk); } finally { X.bus = X.sfx; }
}
/** 무기가 닿는 소리: w 0 칼 · 1 화살 · 2 마법 */
function impact(mk: string, w: number, hard: number) {
  const m = matOf(mk), r = (a: number) => 1 + (Math.random() - .5) * a, cut = w === 0;
  if (m === 'f') { if (!smp('hit_f', .85 * hard)) { tone({ f: 150 * r(.2), f2: 55, d: .12, g: .4 }); noise({ d: .05, g: .22, ft: 'highpass', f: 2500 }); } }
  else if (m === 'm') { if (!smp('hit_m', .85 * hard)) noise({ d: .1, g: .3, f: 2600, q: 5 }); bell(1250 * r(.3), .3, .035 * hard); }
  else if (m === 'b') { if (!smp('hit_b', .9 * hard)) noise({ d: .06, g: .3, f: 1900, q: 6 }); grains(4, .12, .16 * hard, 1500, 3300, 9, .02); }
  else if (m === 's') { if (!smp('hit_s', .9 * hard, .85)) noise({ d: .12, g: .4, ft: 'lowpass', f: 900 }); tone({ f: 92 * r(.2), f2: 46, d: .16, g: .3 * hard }); grains(6, .22, .2 * hard, 600, 2400, 4, .03); }
  else if (m === 'j') { if (!smp('hit_j', .9 * hard)) noise({ d: .14, g: .3, ft: 'lowpass', f: 1100, f2: 260 }); }
  else if (m === 'w') { tone({ f: 210 * r(.2), f2: 120, d: .09, type: 'triangle', g: .42 * hard, at: .002 }); noise({ d: .06, g: .34 * hard, f: 780, q: 2.5, at: .002 }); grains(5, .14, .22 * hard, 1200, 3000, 7, .015); noise({ d: .3, g: .05, ft: 'highpass', f: 4500, at: .05, t: .04 }); }
  else if (m === 'g') { smp('hit_s', .4 * hard, 1.5); bell(1650 * r(.35), .5, .07 * hard); grains(5, .16, .12 * hard, 4200, 8200, 12, .01); }
  else { smp('hit_j', .3 * hard, 1.5); noise({ d: .22, g: .24 * hard, f: 1300, f2: 480, q: 1.2, at: .015 }); bell(980 * r(.3), .35, .025 * hard, .01); }
  if (cut) noise({ d: .06, g: .13 * hard, ft: 'highpass', f: 4200, at: .002 });
  else if (w === 1) { tone({ f: 260 * r(.1), f2: 150, d: .07, type: 'triangle', g: .2 * hard, at: .001 }); tone({ f: 128, d: .16, g: .1, t: .01 }); }
  else { noise({ d: .28, g: .24 * hard, ft: 'lowpass', f: 2600, f2: 260, at: .004 }); bell(1400 * r(.4), .35, .03 * hard); }
}
function cue(k: string, v: number, mk: string) {
  const r = (a: number) => 1 + (Math.random() - .5) * a;     // 매번 조금씩 다르게
  switch (k) {
    case 'swing': { const f = 700 * r(.3); noise({ d: .16, g: .24, f, f2: f * 4, q: 1.6, at: .04 }); noise({ d: .1, g: .1, ft: 'highpass', f: 5000, t: .05 }); tone({ f: 90 * r(.2), f2: 55, d: .1, g: .12, t: .03 }); break; }   // 67 칼 휘두름: 바람 가르는 소리 두 겹 + 낮은 무게감
    case 'hit': impact(mk, v, 1); break;
    case 'crit': impact(mk, v, 1.15); smp('hit_c', .8); tone({ f: 105, f2: 42, d: .24, g: .42 }); bell(1480 * r(.1), .5, .05, .015); break;
    case 'slash': smp('slash', .7); noise({ d: .2, g: .3, f: 1500, f2: 5000, q: 2, at: .02 }); tone({ f: 1320, f2: 990, d: .22, type: 'square', g: .05 }); tone({ f: 120, f2: 50, d: .15, g: .4, t: .1 }); break;
    case 'cast': noise({ d: .4, g: .28, ft: 'lowpass', f: 500, f2: 2600, at: .08 }); noise({ d: .3, g: .12, f: 1800, f2: 600, q: 2, t: .1 }); tone({ f: 120, f2: 60, d: .3, g: .25, t: .05 }); for (let i = 0; i < 4; i++) noise({ d: .03, g: .08, ft: 'highpass', f: 4000, t: .08 + Math.random() * .25 }); break;   // 67 불덩이: 불길 솟는 소리 + 낮은 울림 + 타닥
    case 'boom': noise({ d: .05, g: .4, ft: 'highpass', f: 1800, at: .002 }); noise({ d: 1, g: .5, ft: 'lowpass', f: 1700, f2: 110 }); tone({ f: 98, f2: 34, d: .7, g: .55 }); grains(14, .8, .16, 500, 2600, 4, .12); break;
    case 'spin': noise({ d: .5, g: .3, f: 500, f2: 3000, q: 2.5, at: .15 }); noise({ d: .35, g: .2, f: 3000, f2: 700, q: 2.5, t: .18 }); tone({ f: 110, f2: 45, d: .2, g: .4, t: .1 }); break;
    case 'heal': harp([79, 83, 86, 91, 95], .07, .22); arp([784, 1175, 1568], .1, { type: 'sine', g: .09, d: .9, at: .05 }); noise({ d: .9, g: .04, ft: 'highpass', f: 6000, at: .3 }); break;
    case 'lvl': harp([60, 64, 67, 72, 76, 79, 84], .06, .3); horn([60, 67], .06, .5, .09); horn([64, 72], .5, 1.2, .1); sing('choir', mf(72), now() + .5, 1.4, .07, X.bus); tone({ f: 65, f2: 48, d: .7, g: .35, t: .5 }); noise({ d: 1.4, g: .06, ft: 'highpass', f: 6500, at: .5 }); break;   // 하프가 훑어 오르고 뿔피리·합창이 받음
    case 'quest': harp([74, 79, 83, 86], .09, .3); horn([67, 74], .3, .8, .07); break;
    case 'die': { const m = matOf(mk); if (!mk) { tone({ f: 340 * r(.3), f2: 70, d: .3, type: 'triangle', g: .22 }); noise({ d: .25, g: .12, ft: 'lowpass', f: 900, f2: 200 }); break; }
      if (m === 's' || m === 'w') smp('die_s', m === 's' ? .9 : .5, m === 's' ? .85 : 1.2); else if (m === 'g') { smp('die_s', .5, 1.5); for (let i = 0; i < 6; i++) bell(1200 + Math.random() * 2600, .5, .035, i * .05); } else if (m !== 'e') smp('die_' + m, .85);
      voice(mk, VOICE[mk], true); if (m === 's' || m === 'w') tone({ f: 70, f2: 35, d: .5, g: .4, t: .1 }); break; }
    case 'coin': if (smp('coin', .7)) break;
      tone({ f: 1568, d: .08, type: 'square', g: .05 }); tone({ f: 2093, d: .22, type: 'square', g: .05, t: .06 }); break;
    case 'pick': if (smp('pick', .8)) break;
      tone({ f: 880, f2: 1320, d: .1, type: 'triangle', g: .15 }); break;
    case 'gear': smp('gear', .7); harp([76, 81, 85, 88, 93].slice(0, 2 + v), .07, .2 + v * .03); if (v >= 2) bell(1760, .9, .03 + v * .012, .12); if (v >= 3) { noise({ d: 1.2, g: .05, ft: 'highpass', f: 7000, at: .3 }); horn([69, 76], .35, .9, .06); } break;
    case 'potion': tone({ f: 1500, f2: 900, d: .04, type: 'triangle', g: .1 }); for (let i = 0; i < 4; i++) { const f = 240 * r(.3) + i * 45; tone({ f, f2: f * 1.9, d: .09, g: .2, t: .07 + i * .1 }); noise({ d: .07, g: .07, ft: 'lowpass', f: 900, t: .07 + i * .1 }); } break;   // 마개 뽑고 꿀꺽꿀꺽
    case 'enchantOk': smp('hit_m', .5, 1.1); bell(1320, 1.2, .09, .03); harp([72, 79, 84, 88, 91, 96], .05, .24, .1); horn([72, 79], .4, 1, .06); noise({ d: 1, g: .06, ft: 'highpass', f: 5000, at: .3 }); break;
    case 'enchantNo': smp('die_s', .6, 1.3); for (let i = 0; i < 7; i++) bell(700 + Math.random() * 2200, .45, .05, i * .045); noise({ d: 1, g: .32, ft: 'lowpass', f: 2600, f2: 90 }); [57, 56].forEach((m, i) => sing('cello', mf(m), now() + .25 + i * .4, .6, .12, X.bus)); break;   // 깨지는 쇳조각 + 가라앉는 두 음
    case 'warp': tone({ f: 220, f2: 1400, d: .6, type: 'sine', g: .18, at: .2 }); noise({ d: .6, g: .08, f: 800, f2: 6000, q: 4, at: .3 }); break;
    case 'hurt': smp('hurt', .55, .9); tone({ f: 120 * r(.2), f2: 48, d: .13, g: .34 }); noise({ d: .08, g: .16, ft: 'lowpass', f: 1100 }); break;
    case 'death': [69, 65, 62, 57].forEach((m, i) => sing('cello', mf(m), now() + i * .5, i === 3 ? 2 : .55, .13, X.bus)); sing('choir', mf(50), now() + .9, 2.4, .08, X.bus); tone({ f: 70, f2: 34, d: 1.3, g: .45 }); break;
    case 'breath': noise({ d: 1.1, g: .35, ft: 'lowpass', f: 400, f2: 1800, at: .25 }); tone({ f: 70, f2: 110, d: 1, type: 'sawtooth', g: .07, at: .3 }); break;
    case 'bow': { const f = 200 * r(.1); tone({ f, f2: f * .8, d: .16, type: 'triangle', g: .2, at: .002 }); tone({ f: f * 2.01, f2: f * 1.6, d: .1, type: 'sine', g: .08, at: .002 }); noise({ d: .05, g: .14, ft: 'highpass', f: 3000 }); noise({ d: .2, g: .12, f: 3200, f2: 900, q: 4, at: .03, t: .03 }); break; }   // 67 활: 시위 퉁김(기음+배음) + 화살 날아가는 바람 소리
    case 'zap': { const f = 520 * r(.15); tone({ f, f2: f * 2, d: .28, type: 'sine', g: .1, at: .02 }); tone({ f: f * 1.5, f2: f * 3, d: .24, type: 'sine', g: .06, at: .02, det: 12 }); noise({ d: .3, g: .08, ft: 'highpass', f: 6000, at: .05 }); for (let i = 0; i < 3; i++) noise({ d: .025, g: .07, f: 2500 + Math.random() * 2000, q: 6, t: .04 + i * .06 }); break; }   // 67 마력 탄: 솟는 두 음 + 반짝이는 고음 + 작은 지직
    case 'rain': for (let i = 0; i < 9; i++) { const t = .03 + i * .045 + Math.random() * .03; noise({ d: .16, g: .16, f: 3400 * r(.3), f2: 1100, q: 3, at: .05, t }); tone({ f: 190 * r(.4), f2: 95, d: .08, type: 'triangle', g: .16, at: .002, t: t + .16 }); grains(2, .05, .14, 900, 2600, 5, t + .16); } break;   // 화살비: 가르는 소리와 꽂히는 소리
    case 'meteor': tone({ f: 1400, f2: 300, d: .55, type: 'sine', g: .06, at: .1 }); noise({ d: .55, g: .22, f: 300, f2: 2000, q: 1, at: .4 }); noise({ d: .7, g: .45, ft: 'lowpass', f: 1400, f2: 100, t: .55 }); tone({ f: 80, f2: 32, d: .5, g: .5, t: .55 }); break;   // 67 유성: 떨어지는 휘파람 → 0.55초 뒤 땅 울리는 폭발(그림과 같은 때)
    case 'ui': tone({ f: 1100, d: .05, type: 'triangle', g: .08 }); break;
    case 'step': { const g = groundOf(ear.z, !!v); if (g === 'stone') smp('step_s', .24); else { smp('step_g', g === 'grass' ? .22 : .1); if (g === 'snow') { noise({ d: .11, g: .1, f: 1500 * r(.3), q: .9, at: .02 }); grains(7, .1, .07, 2200, 5200, 6, .01); } else if (g === 'ash') noise({ d: .13, g: .085, f: 2400 * r(.3), f2: 1300, q: .8, at: .025 }); else if (g === 'wet') { noise({ d: .16, g: .1, f: 1100 * r(.3), f2: 420, q: 1.1, at: .012 }); const f = 420 * r(.5); tone({ f, f2: f * 2, d: .06, g: .035, t: .04 }); } } break; }
    case 'matk': voice(mk, VOICE[mk], false); break;
    case 'open': if (!smp('open', .5)) tone({ f: 700, f2: 900, d: .08, type: 'triangle', g: .07 }); break;
    case 'close': if (!smp('close', .5)) tone({ f: 800, f2: 600, d: .08, type: 'triangle', g: .07 }); break;
    case 'talk': if (!smp('talk', .5)) tone({ f: 600, d: .06, type: 'triangle', g: .06 }); break;
    case 'portal': smp('portal', .6); tone({ f: 180, f2: 900, d: .8, g: .15, at: .3 }); noise({ d: .9, g: .1, f: 500, f2: 4000, q: 3, at: .4 }); break;
    case 'win': horn([55, 62, 67], .02, .32, .08); horn([55, 62, 67], .4, .18, .07); horn([60, 67, 72, 76], .62, 1.7, .08); sing('choir', mf(72), now() + .62, 1.9, .08, X.bus); harp([60, 64, 67, 72, 76, 79, 84], .06, .24, .62); for (const [t, g] of [[0, .4], [.4, .3], [.62, .5]]) tone({ f: 100, f2: 42, d: .6, g, t }); break;   // 11 토벌 짧은 곡: 뿔피리 셋·합창·큰북
    case 'roar': voice(mk || 'wyrm', VOICE[mk || 'wyrm'], false); voice('wyrm', [62, 1, 1.1], false); noise({ d: 1.6, g: .14, ft: 'lowpass', f: 260, f2: 110, at: .15 }); break;
    case 'summon': tone({ f: 110, f2: 330, d: 1, type: 'sawtooth', g: .07, at: .4 }); noise({ d: 1, g: .14, f: 200, f2: 1600, q: 5, at: .5 }); arp([233, 277, 330], .15, { type: 'sine', g: .1, d: .8, t: .2 }); break;
    case 'splash': noise({ d: .5, g: .35, ft: 'lowpass', f: 2500, f2: 300 }); for (let i = 0; i < 4; i++) tone({ f: 500 + Math.random() * 700, f2: 1400, d: .06, g: .06, t: .05 + i * .06 }); break;
  }
}


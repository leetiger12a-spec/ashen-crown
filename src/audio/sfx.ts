// 효과음 표(95-소리): 모두 실제 녹음(src/assets/sfx, 만드는 법 tools/audio/sfx.py). 전자음은 쓰지 않음
// 맞는 소리는 몬스터 재질과 무기로, 목소리는 갈래와 몸집으로, 위치가 있으면 방향·거리로 갈림
import { X, now, place, smp } from './synth';
import { dieOf, elemOf, famOf, formSnd, groundOf, matOf, type Fam } from './kind';
import { arriveOf, SWAP_K, type Arrive } from '../data/arrive'; import { MD } from '../data/defs'; import { AURA, BOSS_BEAT } from '../data/aura';
/** 듣는 자리(주인공)와 지금 구역·직업 */
export const ear = { x: 0, y: 0, z: 0, cls: 'knight' };
/** 울림으로 보내는 양: 없는 것은 .35 */
const WET: Record<string, number> = { ui: 0, open: .03, close: .03, coin: .08, pick: .08, gear: .2, potion: .1, step: .15, swing: .15, talk: .1, hurt: .2, hit: .3, crit: .4, boom: .8, meteor: .8, roar: .9, bossin: .8, bossout: .9, bhit: .6, summon: .6, portal: .5, lvl: .1, quest: .5, win: .1, death: .1, heal: .5, enchantOk: .5, enchantNo: .5, warp: .5, form: .5, matk: .45, die: .5 };
/** 종류끼리 크기 맞춤(파일은 tools/audio/mix.py fin 에서 이미 맞춰 둠) */
const LEVEL: Record<string, number> = { hit: .75, crit: .85, hurt: .5, matk: .7, die: .75, roar: .85, bossin: .9, bossout: .9, bhit: .75, summon: .8, splash: .8, warp: .8, form: .8, portal: .8 };
/** 몬스터 몸집: 기본 음높이(Hz). 낮을수록 큰 몸이라 녹음을 천천히 튼다 */
const SIZE: Record<string, number> = { jelly: 300, rat: 1400, wolf: 180, gob: 420, wraith: 240, imp: 620, ghoul: 150, dknight: 110, lich: 90, wyrm: 70, leech: 200, golem: 55, drown: 120, priest: 330, queen: 160, scale: 260, obsid: 80, pilgr: 130, pyre: 380, ignar: 60, frwolf: 200, frost: 280, yeti: 60, rimek: 100, witch: 360, halv: 80, stgob: 240, spark: 520, stgol: 50, crownk: 110, herald: 300, aurel: 70, vhound: 170, vwraith: 240, vgiant: 45, vknight: 95, oracle: 330, nyx: 55, glskel: 420, crystal: 600, mirage: 260, starkn: 120, astro: 380, elion: 90, ashwg: 520, cinder: 300, husk: 80, crowng: 130, seer: 360, orden: 70, ashhd: 480, saltw: 280, reefg: 75, silkn: 125, keeper: 340, velas: 65, skyhk: 560, emberw: 320, skygol: 70, flamek: 120, pyrem: 380, ashara: 60, embrg: 600, dawnw: 340, ashtr: 60, dawnk: 130, choir: 420, riel: 70, lightb: 640, sunw: 360, brgol: 60, dawng: 140, sunpr: 440, solen: 80, halow: 680, mistw: 380, crgol: 55, halok: 150, halopr: 460, seraph: 90, cloudw: 700, ringw: 400, clgol: 52, apexk: 160, weaver: 480, noera: 100, isleh: 580, driftw: 330, islgol: 68, gatek: 118, farsr: 400, iseren: 58, ashcr: 620, crownw: 300, ashgnt: 62, kaigd: 112, ashsg: 380, kairen: 52, sprtw: 640, rootw: 290, mossg: 60, rootk: 108, seedp: 360, veyra: 50, leafw: 660, thornw: 280, barkg: 58, seedk: 104, leafpr: 370, orwin: 48, windw: 700, galew: 300, cliffg: 55, windk: 110, windpr: 392, eil: 44, stormw: 640, squallw: 310, canyg: 64, gustk: 114, gustpr: 372, tesra: 50, sparkw: 660, thunsh: 300, passg: 60, thunk: 110, thunpr: 384, urva: 46, skyw: 680, clrsh: 310, meadg: 58, skyk: 112, skypr: 396, arven: 44, duskf: 1500, lanmo: 700, reedg: 56, lantk: 114, lantp: 400, hesrin: 42, eclman: 210, eclmon: 48, zarveth: 40, prispi: 540, prijel: 360, bazelas: 42, stecen: 104, steobs: 430, ordion: 46, chrscb: 260, chrgls: 230, chrcol: 44, chronov: 38, drkrap: 340, drkvip: 210, drktth: 60, mordrx: 34 };
const REF: Partial<Record<Fam, number>> = { stone: 58, wood: 60, dragon: 62, wail: 90, whisper: 90, knight: 112, gurgle: 120, ghoul: 160, growl: 185, moan: 260, hiss: 220, slime: 300, spirit: 340, chant: 380, grunt: 330, bat: 580, bird: 590, screech: 590 };
/** 목소리 빠르기: 같은 갈래 안에서 큰 몸은 낮게, 작은 몸은 높게(0.84~1.18배). 보스는 한 단계 더 낮게 */
export function sizeOf(mk: string): number { const f = SIZE[mk], r = REF[famOf(mk)], k = f && r ? Math.min(1.18, Math.max(.84, (f / r) ** .3)) : 1; return k * ((MD as Record<string, { boss?: boolean }>)[mk]?.boss ? .9 : 1); }
const HUMAN = new Set<Fam>(['wail', 'whisper', 'chant', 'knight']);
/** 주인공 목소리: 녹음 두 사람을 직업마다 다른 높이로 */
const HERO: Record<string, [string, number]> = { knight: ['m', .94], archer: ['m', 1.1], mage: ['l', 1.06], lord: ['l', .95], knight_f: ['m', 1.12], lord_f: ['l', 1.08] };
const last: Record<string, number> = {};
/** k 소리 종류, v 등급·지면 등 숫자, mk 몬스터 종류 */
/** 방금 낸 소리 이름 40개(테스트용) */
export const recent: string[] = [];
export function play(k: string, v = 0, mk = '', p?: { x: number; y: number } | null) {
  const t = now(), lk = k + mk; if (last[lk] !== undefined && t - last[lk] < (k === 'step' ? .2 : k === 'matk' ? .25 : .045) && t >= last[lk]) return; last[lk] = t;
  const dx = p ? p.x - ear.x : 0, dy = p ? p.y - ear.y : 0, d = Math.hypot(dx, dy); if (d > 22) return; recent.push(k); if (recent.length > 40) recent.shift();
  X.bus = place((dx - dy) * .707, d, WET[k] ?? .35, LEVEL[k]); try { cue(k, v, mk); } finally { X.bus = X.sfx; }
}
const GRADE = ['gear', 'gearb', 'gearc', 'geard'];
/** 무기가 닿는 소리: w 0 칼 · 1 화살 · 2 마법. 몸 재질 소리 위에 화살 꽂힘·불길을 겹침 */
function impact(mk: string, w: number, g: number) { smp('hit_' + matOf(mk), (w ? .62 : .9) * g); if (w === 1) smp('hit_a', .95 * g); else if (w === 2) smp('hit_x', .95 * g); }
/** 주인공 기합·신음 */
function hero(k: 'ouch' | 'fall' | 'eff', g: number, p = 1) { const h = HERO[ear.cls] || HERO.knight; if (Math.random() < p) smp(`${k}_${h[0]}`, g, h[1], 0, .05); }
/** 224 속성을 얹음 */
function elem(mk: string, g: number, at: number) { const e = elemOf(mk); if (e) smp('bh_' + e, g, 1.1, at); }
/** 237 사람 모습 변신의 차례 [소리, 크기, 높이, 초, 흔듦]. 그림(render3d/arrive3d)의 모임 → 번쩍임 → 내려섬과 같은 때. 새 녹음 없이 있는 것을 겹침 */
export function arriveCues(A: Arrive, swap = false, voice = 'v_knight'): [string, number, number, number, number][] {
  const D = A.in * (swap ? SWAP_K : 1), L = D + A.fall * (swap ? .8 : 1), T = A.tier, k = swap ? .75 : 1, o: [string, number, number, number, number][] = [];
  if (A.kin === 'plate') {   // 판이 하나씩 잠기는 쇳소리가 올라가다 → 쿵 → 기합. 높은 단계는 금빛 울림
    const n = 3 + Math.ceil(T / 2); for (let i = 0; i < n; i++) o.push(['hit_m', (.2 + .22 * i / n) * k, .8 + .34 * i / n, D * (.25 + .75 * i / (n - 1)), .06]);
    o.push(['equip', .7 * k, .92, Math.max(0, D - .5), .03], ['bfall', (.42 + .06 * T) * k, 1.2 - .07 * T, L, .02], ['hit_m', .62 * k, .62, L, .03], [voice, .7 * k, .94 - .02 * T, L + .16, .05]); if (T >= 3) o.push(['geard', .5 * k, .84, L - .1, 0]); if (T >= 4) o.push(['b_rock', .34 * k, .8, L, .02], ['b_holy', .22 * k, .9, L + .04, 0]);
  } else if (A.kin === 'leaf') {   // 바람이 감기고 → 시위가 한 번 떨림 → 숲의 기척
    o.push(['sk_swift', .75 * k, .95, 0, .04], ['b_wind', (.16 + .04 * T) * k, 1.25 - .05 * T, 0, .03], ['bow', .6 * k, .8, L - .02, .04], ['step_g', .7 * k, .8, L, .05], [voice, .7 * k, 1, L + .1, .05]); if (T >= 3) o.push(['geard', .4 * k, 1.12, L - .1, 0]); if (T >= 4) o.push(['b_star', .28 * k, 1.05, L, 0]);
  } else {   // 문양이 층층이 켜지며 → 주문 → 내려앉는 울림
    const n = 2 + Math.min(3, T); for (let i = 0; i < n; i++) o.push(['sk_focus', .28 * k, .85 + .12 * i, D * .7 * i / n, 0]); o.push(['cast', .75 * k, .82, D - .1, .03], [voice, .75 * k, .92, D - .05, .04], ['sk_aegis', .7 * k, .95, L - .3, 0]); if (T >= 3) o.push(['geard', .45 * k, .94, L - .15, 0]); if (T >= 4) o.push(['b_star', .34 * k, .84, L, 0]);
  }
  return o.map(([g, a, r, t, w]) => [g, a, r, Math.max(0, t), w]);
}
/** 변신 소리에 쓰는 묶음(처음 변신할 때 조용하지 않게 미리 받음) */
export const formGroups = (mk: string) => { const A = arriveOf(mk); return A ? [...new Set(arriveCues(A, false, 'v_' + formSnd(mk)[1]).map(c => c[0]))] : ['hit_' + formSnd(mk)[0], 'v_' + formSnd(mk)[1]]; };
const arrive = (A: Arrive, mk: string, swap: boolean) => { for (const [g, a, r, t, w] of arriveCues(A, swap, 'v_' + formSnd(mk)[1])) smp(g, a, r, t, w); };
function cue(k: string, v: number, mk: string) {
  switch (k) {
    case 'hit': impact(mk, v, 1); break;
    case 'crit': impact(mk, v, 1); smp('hit_c', .85); break;
    // 241 변신 전용 스킬: v 는 닿기까지(초)
    case 'fs_stomp': smp('v_knight', .7, .85); smp('b_rock', .9, .85, v); smp('bfall', .8, .8, v); break; case 'fs_dragon': smp('v_dragon', .8, 1); smp('b_fire', .95, .85, v); smp('boom', .8, .8, v); break;
    case 'fs_tempest': smp('sk_swift', .9, .8); smp('b_wind', .95, 1, v * .5); break; case 'fs_valkyrie': smp('sk_aegis', .8, 1); smp('b_holy', .95, 1, v); smp('rain', .6, 1.2, v * .4); break;
    case 'fs_harvest': smp('v_wail', .5, .8); smp('b_void', .9, 1.1, v); break; case 'fs_cosmic': smp('bgather', .8, 1.1); smp('b_star', .95, .9, v); smp('b_void', .5, .9, v); break;
    case 'fs_judgment': smp('sk_awe', .7, 1); smp('b_storm', .95, 1, v * .6); break; case 'fs_phoenix': smp('v_bird', .7, .7); smp('b_fire', .9, 1.1, v); smp('b_holy', .5, 1.1, v); break;
    // 286 낚시: 줄 날아가는 소리, 풍덩, 입질, 챔, 놓침, 낚음
    case 'fs_cast': smp('sk_swift', .45, 1.5); smp('slash', .3, 1.6, .38); break; case 'fs_plop': smp('splash', .35, 1.5); break; case 'fs_bite': smp('splash', .55, 1.3); smp('hit_m', .35, 2.4, .05); break; case 'fs_hook': smp('bow', .5, 1.2); smp('splash', .6, 1, .06); break; case 'fs_miss': smp('splash', .4, .8); break; case 'fs_land': smp('splash', .9, .9); smp('coin', .7, 1, .25); break;
    // 284 사진 찍는 소리: 짧은 쇳소리 둘
    case 'photo': smp('hit_m', .3, 2.1); smp('hit_m', .22, 1.7, .09); break;
    // 255 동료의 공격
    case 'pt_drake': smp('b_fire', .4, 1.35); break; case 'pt_owl': smp('zap', .4, 1.4); break; case 'pt_tort': smp('sk_bash', .4, .85); break;
    // 252 Lv 200·400·600 스킬: 있는 소리를 겹쳐 만듦
    case 'sk_shbreak': smp('sk_bash', .9, .9, .3); smp('b_rock', .7, 1.2, .36); break; case 'sk_bstorm': smp('sk_swift', .8, .8); smp('b_wind', .8, 1.1, .1); smp('slash', .6, .9, .25); break; case 'sk_lionheart': smp('v_growl', .95, .75); smp('b_holy', .8, .85, .12); smp('boom', .5, .8, .15); break;
    case 'sk_split': smp('bow', .8, .85); for (let i = 0; i < 3; i++) smp('bow', .4, 1.3 + i * .12, .06 + i * .05); break; case 'sk_hawk': smp('v_bird', .85, 1.1); smp('b_wind', .8, 1.2, .1); break; case 'sk_starpierce': smp('sk_focus', .4, 1.2); smp('bow', .9, .7, .14); smp('b_star', .9, 1.15, .18); break;
    case 'sk_cage': smp('b_ice', .95, 1, .2); smp('sk_nova', .6, .85); break; case 'sk_gravity': smp('bgather', .8, .8); smp('b_void', .95, .9, .2); break; case 'sk_skyfall': for (let i = 0; i < 3; i++) { smp('b_fire', .6, .8 + i * .06, .45 + i * .4); smp('boom', .75, .72 + i * .05, .5 + i * .4); } break;
    case 'sk_crchain': smp('sk_awe', .6, 1.1); smp('slash', .5, .6, .08); smp('b_rock', .5, 1.4, .2); break; case 'sk_legion': smp('v_knight', .7, .95); smp('b_holy', .8, 1.05, .1); smp('sk_rally', .6, .95); break; case 'sk_reckon': smp('b_storm', .7, .9, .1); smp('sk_execute', .8, .85, .28); smp('boom', .9, .7, .36); break;
    // 238 무기 특기: 기본 공격 소리 위에 작게 얹음
    case 'tr_combo': smp('hit_s', .4, 1.35, .08); smp('hit_s', .4, 1.5, .17); break; case 'tr_keen': smp('sk_focus', .3, 1.3); break; case 'tr_parry': smp('sk_block', .7, 1.15); smp('slash', .45, 1.15, .1); break; case 'tr_sweep': smp('slash', .5, .72); break;
    case 'tr_volley': smp('bow', .5, 1.2, .08); smp('bow', .45, 1.3, .17); break; case 'tr_calm': smp('sk_swift', .3, 1.2); break; case 'tr_pierce': smp('hit_a', .5, .8, .03); break; case 'tr_echo': smp('zap', .45, .8, .2); break; case 'tr_blast': smp('zap', .55, .7); break; case 'tr_flow': break;
    case 'slash': case 'spin': hero('eff', .7, .5); smp(k); break;
    case 'gear': smp(GRADE[Math.min(3, Math.max(0, v))], 1, 1, 0, .02); break;
    case 'heal': case 'lvl': case 'win': case 'quest': case 'enchantOk': smp(k, 1, 1, 0, 0); break;   // 악기 소리는 음이 흔들리지 않게 제 높이로
    case 'form': if (v === 1) smp('warp', .5, 1.3); else if (mk && arriveOf(mk)) arrive(arriveOf(mk)!, mk, v === 2); else { smp('warp', .7, .8); if (mk) { const [m, f] = formSnd(mk); smp('hit_' + m, .5, 1, .19); smp('v_' + f, .85, sizeOf(mk), .22); } } break;   // 199 변신: 낮게 감기는 소리 → 몸이 바뀌는 순간 새 몸의 재질·목소리. 풀림은 짧고 높게
    case 'death': hero('fall', 1); smp('death', .9, 1, .5, 0); break;
    case 'hurt': smp('hurt', .9); hero('ouch', .8, .4); break;
    case 'die': { const m = matOf(mk); smp('die_' + (mk ? m : 'f'), .95, m === 's' ? sizeOf(mk) : 1, mk ? .75 : 0); if (mk) { smp('x_' + dieOf(mk), 1, sizeOf(mk)); elem(mk, .5, .8); } break; }
    case 'matk': if (mk) { smp('v_' + famOf(mk), 1, sizeOf(mk)); elem(mk, .28, .05); } break;
    case 'roar': { const f = famOf(mk || 'wyrm'); if (HUMAN.has(f)) smp('roarh', 1, 1, 0, .04); else smp('roar', 1, 1, 0, .06); smp('v_' + f, .8, sizeOf(mk || 'wyrm') * .94, .06); break; }
    // 보스(3D v139): 기운이 모여 포효에서 터짐 · 무너지며 터짐 · 공격이 터짐(v 1 은 큰 강타). 그림의 때와 같음
    case 'bossin': smp('bgather', 1, 1, 0, .03); smp('b_' + (AURA[mk] ?? 'void'), 1, 1, BOSS_BEAT.peak - .03, .04); break;
    case 'bossout': smp('bfall', 1, 1, BOSS_BEAT.fall - .05, .03); smp('b_' + (AURA[mk] ?? 'void'), .95, .88, BOSS_BEAT.fall, .04); break;
    case 'bhit': if (v) smp('b_' + (AURA[mk] ?? 'void'), .85, 1.06); else smp('bh_' + (AURA[mk] ?? 'void'), .8, 1, 0, .16); break;
    case 'hoof': { const n = { stone: 'step_s', snow: 'step_w', ash: 'step_d', wet: 'step_p', grass: 'step_g' }[groundOf(ear.z, !!v)]; smp(n, 1, .72); smp(n, .7, .86, .07); break; }   // 248 말굽: 두 박자
    case 'mount': smp('x_neigh', .55, 1); smp('step_g', 1, .7, .1); smp('gearc', .6, .8, .08); break; case 'unmount': smp('step_d', 1, .75); smp('gearc', .4, 1.1); break;
    case 'step': { const g = groundOf(ear.z, !!v); smp({ stone: 'step_s', snow: 'step_w', ash: 'step_d', wet: 'step_p', grass: 'step_g' }[g], .9); break; }
    default: smp(k);
  }
}
/** 가까이 있거나 때린 몬스터의 소리 묶음 이름(미리 받아 두기) */
export const groupsOf = (mk: string) => { const f = famOf(mk), m = matOf(mk), e = elemOf(mk); return ['hit_' + m, 'die_' + m, 'v_' + f, 'x_' + dieOf(mk), ...(e ? ['bh_' + e] : []), ...(AURA[mk] ? ['bgather', 'bfall', 'b_' + AURA[mk], 'bh_' + AURA[mk]] : [])]; };

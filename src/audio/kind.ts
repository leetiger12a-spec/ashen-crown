// 소리 갈래표(94-소리): 몬스터 → 맞는 소리 재질·목소리 갈래, 구역 → 발밑·울림. 순수 표라 테스트에서 그대로 불러 씀
import { MD } from '../data/defs.ts';
import { ambOf } from './amb.ts'; import type { Aura } from '../data/aura.ts';
/** 맞는 소리 재질: f 살 · b 뼈 · s 돌 · m 갑옷 · j 물렁 · w 나무 · g 수정 · e 바람 같은 몸 */
export type Mat = 'f' | 'b' | 's' | 'm' | 'j' | 'w' | 'g' | 'e';
/** 목소리 갈래 */
export type Fam = 'slime' | 'squeak' | 'growl' | 'grunt' | 'rattle' | 'moan' | 'screech' | 'knight' | 'whisper' | 'dragon' | 'hiss' | 'stone' | 'gurgle' | 'chant' | 'wail' | 'wood' | 'bird' | 'spirit' | 'bat' | 'ghoul' | 'bug' | 'fox' | 'neigh';
const set = (s: string) => new Set(s.split(' '));
export const WOOD = set('ashtr barkg islgol'), BIRD = set('skyhk isleh ashcr'), BAT = set('ashwg lightb'), GHOST = set('pilgr mirage'), CRYSTAL = set('glskel crystal spark crgol'), SPIRIT = set('spark halow cloudw sprtw leafw windw stormw sparkw skyw lanmo');
const SHM: Record<string, Mat> = { skel: 'b', lich: 'b', golem: 's', dknight: 'm', drown: 'm', jelly: 'j', leech: 'j', wraith: 'e' };
const SHF: Record<string, Fam> = { rat: 'squeak', wolf: 'growl', gob: 'grunt', skel: 'rattle', wraith: 'moan', imp: 'screech', ghoul: 'ghoul', dknight: 'knight', lich: 'whisper', wyrm: 'dragon', leech: 'hiss', golem: 'stone', drown: 'gurgle', priest: 'chant', queen: 'wail', jelly: 'slime' };
/** 208 고레벨 사냥터: 몸이 새 것이라 [재질, 목소리]를 따로 적음 */
const HI_SND: Record<string, [Mat, Fam]> = { eclman: ['s', 'bug'], eclmon: ['s', 'stone'], zarveth: ['s', 'stone'], prispi: ['g', 'bug'], prijel: ['g', 'spirit'], bazelas: ['g', 'dragon'], stecen: ['m', 'neigh'], steobs: ['m', 'spirit'], ordion: ['m', 'whisper'], chrscb: ['m', 'bug'], chrgls: ['g', 'moan'], chrcol: ['m', 'stone'], chronov: ['m', 'chant'], drkrap: ['b', 'screech'], drkvip: ['b', 'hiss'], drktth: ['b', 'knight'], mordrx: ['b', 'dragon'],
  /* 258 */ gmimic: ['w', 'grunt'],
  /* 236 레전드(예전 변신 몸, 201 의 표) */ lg_wolf: ['f', 'growl'], lg_guard: ['f', 'hiss'], lg_giant: ['g', 'grunt'], lg_star: ['m', 'spirit'], lg_flame: ['s', 'dragon'], lg_halo: ['g', 'spirit'], lg_isle: ['s', 'stone'], lg_root: ['w', 'wood'], lg_seed: ['w', 'spirit'], lg_wind: ['f', 'bird'], lg_storm: ['f', 'gurgle'], lg_thunder: ['m', 'grunt'], lg_sky: ['e', 'spirit'], lg_dusk: ['f', 'growl'], lg_count: ['f', 'screech'], lg_valk: ['g', 'spirit'], lg_reap: ['b', 'moan'], lg_shog: ['m', 'grunt'], lg_sovr: ['s', 'dragon'], lg_phnx: ['e', 'bird'], lg_cosm: ['m', 'chant'],
  /* 224 */ obsid: ['s', 'bug'], duskf: ['f', 'fox'], velas: ['f', 'whisper'], riel: ['f', 'whisper'], seraph: ['f', 'whisper'] };
const shape = (k: string) => (MD as Record<string, { sh?: string }>)[k]?.sh || k;
export const matOf = (k: string): Mat => HI_SND[k]?.[0] ?? (CRYSTAL.has(k) ? 'g' : WOOD.has(k) ? 'w' : SPIRIT.has(k) || GHOST.has(k) ? 'e' : k === 'obsid' ? 's' : SHM[shape(k)] || 'f');
export const famOf = (k: string): Fam => HI_SND[k]?.[1] ?? (WOOD.has(k) ? 'wood' : BAT.has(k) ? 'bat' : BIRD.has(k) ? 'bird' : SPIRIT.has(k) ? 'spirit' : GHOST.has(k) ? 'moan' : k === 'obsid' ? 'hiss' : SHF[shape(k)] || 'grunt');
/** 쓰러질 때만 다른 것: 해골이 아니라 옷 입은 산 왕(lich3d 의 가면 셋)은 뼈 대신 옷과 지팡이가 무너짐 */
const DIE_SND: Record<string, Fam> = { velas: 'chant', riel: 'chant', seraph: 'chant' };
export const dieOf = (k: string): Fam => DIE_SND[k] ?? famOf(k);
/** 224 속성: 덤빌 때는 옅게, 쓰러질 때는 또렷하게 얹는 소리(bh_*). 이름·사는 곳·몸빛을 따름. 여기 없으면 맨몸 소리, 보스는 제 기운(AURA)이 따로 있음 */
const EL: Partial<Record<Aura, string>> = {
  fire: 'imp pilgr pyre flamek pyrem embrg ashtr cinder emberw lantk lantp lanmo', ice: 'frwolf frost yeti rimek witch crystal',
  storm: 'stgob spark stgol sparkw thunsh passg thunk thunpr', void: 'dknight vhound vwraith vgiant vknight oracle eclman eclmon crownw',
  star: 'starkn astro ringw weaver apexk farsr prispi prijel stecen steobs', water: 'leech drown priest ashhd saltw reefg squallw', rock: 'obsid crowng seer husk ashgnt gatek cliffg canyg chrscb chrgls chrcol',
  holy: 'dawnw dawnk choir lightb sunw dawng sunpr halow crgol halok halopr', root: 'golem sprtw rootw mossg rootk seedp leafw thornw barkg seedk leafpr reedg',
  wind: 'mirage skyhk skygol cloudw clgol mistw isleh driftw islgol windw galew windk windpr stormw gustk gustpr skyw clrsh meadg skyk skypr' };
const ELEM: Record<string, Aura> = {}; for (const [a, l] of Object.entries(EL)) for (const k of l.split(' ')) ELEM[k] = a as Aura;
export const elemOf = (k: string): Aura | undefined => ELEM[k];
/** 201 변신한 몸의 소리 [재질, 목소리]. 변신 몸은 몬스터와 생김새가 달라 따로 적음(열쇠는 FORMS 의 mon). 없으면 몬스터 소리 */
export const FORM_SND: Record<string, [Mat, Fam]> = { dknight: ['m', 'knight'], yeti: ['m', 'knight'], islgol: ['m', 'knight'], lantk: ['m', 'knight'], meadg: ['m', 'knight'], thunk: ['m', 'knight'], reedg: ['m', 'knight'], skyk: ['m', 'knight'], skypr: ['m', 'knight'], flamek: ['f', 'knight'], wolf: ['f', 'spirit'], rootk: ['f', 'spirit'], starkn: ['m', 'spirit'], windk: ['m', 'spirit'], duskf: ['m', 'spirit'], clrsh: ['m', 'spirit'], seedk: ['f', 'chant'], halow: ['f', 'chant'], gustk: ['f', 'chant'], lantp: ['f', 'chant'], thunsh: ['f', 'chant'] };   // 235 사람 몸: 갑옷은 쇠, 옷은 천. 기사·군주는 기사 목소리, 엘프는 숲의 기척, 마법사는 주문
export const formSnd = (mon: string): [Mat, Fam] => FORM_SND[mon] ?? [matOf(mon), famOf(mon)];
/** 울림: 들판·마을·숲·큰 방 [길이 초, 되울림 크기, 밝기 0~1] */
export const ROOM: Record<string, [number, number, number]> = { W: [.9, .1, .5], F: [1.1, .13, .35], w: [1.5, .2, .6], t: [.8, .13, .6], f: [1.2, .16, .4], c: [2.8, .34, .45] };
export const roomOf = (z: number) => ROOM[ambOf(z)];
/** 발밑: 눈·재·물가·돌·풀. 던전과 마을은 돌 */
export type Ground = 'snow' | 'ash' | 'wet' | 'stone' | 'grass';
const SNOW = new Set([11]), ASH = new Set([4, 8, 9, 13, 15, 17, 35]), WET = new Set([6, 7, 21]);
export const groundOf = (z: number, stone: boolean): Ground => SNOW.has(z) ? 'snow' : WET.has(z) ? 'wet' : stone || ambOf(z) === 'c' ? 'stone' : ASH.has(z) ? 'ash' : 'grass';

// 소리 갈래표(94-소리): 몬스터 → 맞는 소리 재질·목소리 갈래, 구역 → 발밑·울림. 순수 표라 테스트에서 그대로 불러 씀
import { MD } from '../data/defs.ts';
import { ambOf } from './amb.ts';
/** 맞는 소리 재질: f 살 · b 뼈 · s 돌 · m 갑옷 · j 물렁 · w 나무 · g 수정 · e 바람 같은 몸 */
export type Mat = 'f' | 'b' | 's' | 'm' | 'j' | 'w' | 'g' | 'e';
/** 목소리 갈래 */
export type Fam = 'slime' | 'squeak' | 'growl' | 'grunt' | 'rattle' | 'moan' | 'screech' | 'knight' | 'whisper' | 'dragon' | 'hiss' | 'stone' | 'gurgle' | 'chant' | 'wail' | 'wood' | 'bird' | 'spirit' | 'bat' | 'ghoul';
const set = (s: string) => new Set(s.split(' '));
export const WOOD = set('ashtr barkg islgol'), BIRD = set('skyhk isleh ashcr'), BAT = set('ashwg lightb'), GHOST = set('pilgr mirage'), CRYSTAL = set('glskel crystal spark crgol'), SPIRIT = set('spark halow cloudw sprtw leafw windw stormw sparkw skyw lanmo');
const SHM: Record<string, Mat> = { skel: 'b', lich: 'b', golem: 's', dknight: 'm', drown: 'm', jelly: 'j', leech: 'j', wraith: 'e' };
const SHF: Record<string, Fam> = { rat: 'squeak', wolf: 'growl', gob: 'grunt', skel: 'rattle', wraith: 'moan', imp: 'screech', ghoul: 'ghoul', dknight: 'knight', lich: 'whisper', wyrm: 'dragon', leech: 'hiss', golem: 'stone', drown: 'gurgle', priest: 'chant', queen: 'wail', jelly: 'slime' };
/** 208 고레벨 사냥터: 몸이 새 것이라 [재질, 목소리]를 따로 적음 */
const HI_SND: Record<string, [Mat, Fam]> = { eclman: ['s', 'hiss'], eclmon: ['s', 'stone'], zarveth: ['s', 'whisper'], prispi: ['g', 'hiss'], prijel: ['g', 'spirit'], bazelas: ['g', 'dragon'], stecen: ['m', 'knight'], steobs: ['m', 'spirit'], ordion: ['m', 'chant'] };
const shape = (k: string) => (MD as Record<string, { sh?: string }>)[k]?.sh || k;
export const matOf = (k: string): Mat => HI_SND[k]?.[0] ?? (CRYSTAL.has(k) ? 'g' : WOOD.has(k) ? 'w' : SPIRIT.has(k) || GHOST.has(k) ? 'e' : k === 'obsid' ? 's' : SHM[shape(k)] || 'f');
export const famOf = (k: string): Fam => HI_SND[k]?.[1] ?? (WOOD.has(k) ? 'wood' : BAT.has(k) ? 'bat' : BIRD.has(k) ? 'bird' : SPIRIT.has(k) ? 'spirit' : GHOST.has(k) ? 'moan' : k === 'obsid' ? 'hiss' : SHF[shape(k)] || 'grunt');
/** 223 쓰러질 때만 목소리 갈래와 다른 것: 반은 말인 센타우르는 말 울음, 뼈·재가 된 황제는 왕들의 무너짐 */
const DIE_SND: Record<string, Fam | 'neigh'> = { stecen: 'neigh', ordion: 'whisper' };
export const dieOf = (k: string): Fam | 'neigh' => DIE_SND[k] ?? famOf(k);
/** 201 변신한 몸의 소리 [재질, 목소리]. 변신 몸은 몬스터와 생김새가 달라 따로 적음(열쇠는 FORMS 의 mon). 없으면 몬스터 소리 */
export const FORM_SND: Record<string, [Mat, Fam]> = { wolf: ['f', 'growl'], dknight: ['f', 'hiss'], yeti: ['g', 'grunt'], starkn: ['m', 'spirit'], flamek: ['s', 'dragon'], halow: ['g', 'spirit'], islgol: ['s', 'stone'], rootk: ['w', 'wood'], seedk: ['w', 'spirit'], windk: ['f', 'bird'], gustk: ['f', 'gurgle'], thunk: ['m', 'grunt'], skyk: ['e', 'spirit'], duskf: ['f', 'growl'], reedg: ['f', 'screech'], clrsh: ['g', 'spirit'], lantp: ['b', 'moan'], lantk: ['m', 'grunt'], meadg: ['s', 'dragon'], skypr: ['e', 'bird'], thunsh: ['m', 'chant'] };
export const formSnd = (mon: string): [Mat, Fam] => FORM_SND[mon] ?? [matOf(mon), famOf(mon)];
/** 울림: 들판·마을·숲·큰 방 [길이 초, 되울림 크기, 밝기 0~1] */
export const ROOM: Record<string, [number, number, number]> = { W: [.9, .1, .5], F: [1.1, .13, .35], w: [1.5, .2, .6], t: [.8, .13, .6], f: [1.2, .16, .4], c: [2.8, .34, .45] };
export const roomOf = (z: number) => ROOM[ambOf(z)];
/** 발밑: 눈·재·물가·돌·풀. 던전과 마을은 돌 */
export type Ground = 'snow' | 'ash' | 'wet' | 'stone' | 'grass';
const SNOW = new Set([11]), ASH = new Set([4, 8, 9, 13, 15, 17, 35]), WET = new Set([6, 7, 21]);
export const groundOf = (z: number, stone: boolean): Ground => SNOW.has(z) ? 'snow' : WET.has(z) ? 'wet' : stone || ambOf(z) === 'c' ? 'stone' : ASH.has(z) ? 'ash' : 'grass';

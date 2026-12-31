// 게임 규칙과 상태: 플레이어, 몬스터, 전투, 스킬, 아이템(등급), 자동 사냥, 저장
import { OPB } from '../pair/on';
import { josa } from '../data/josa'; import { isSex, type Sex } from '../data/looks';
import { IT, MD, DROP, COUNTS, CPOT, type MonDef } from '../data/defs';
import { CAST_T, ATK, WALK_T, MON_ATK_T } from '../render/dir';   // pixi 없는 순수 계산 파일
import { burstOf } from '../render3d/enchtier';   // three 없는 단계표(194 강화 연출의 색)
import { fixQuest, type QuestAt } from '../data/questfix.ts';
import { QUESTS, SK, type SkillDef, GRADE, COLS, CLS, achTier, bossWepName, bossArmName, WEP_IDS, ARM_IDS, rollGrade, type ClsId, type ProjKind } from '../data/content';
import { wepTempo, drawK, SHOT_LEAD, armMove, wepLook, canShape, shapeName, shotKind, SHAPES, type Shape, type ShotOf } from '../data/heft';
import { TRAIT, traitOf, type TraitId } from '../data/trait';
import { DEPTH, HZGO, FXSK, need, POT, BOSS, HUNT, ENCHANT_PRICE, ENCH, starRoll, dollBonus, formOf, formsFor, FORM, SALV, BAL_VER, needOf, MOVE, HASTE, SLOW, CHASE, MAX_E, MSHIELD, GUARD, BLOCK, HI_SK, ENGRAVE, ENGRAVE2, END2, END3, END4, END5, END6, END7, END8, ACC, REFILL } from '../data/balance';
import { arenaTick, arenaKill, AR } from './arena';
import { earlyK } from '../data/nove.ts';
import type { NoveSave } from './nove.ts';
import { SOUL, newSoul, fixSoul } from '../data/soul';
import { soulBoss } from './soul';
import { MODS } from '../data/trial';
import { fixRush, newRush } from '../data/rush';
import { wrongEnds } from '../data/ends';
import { RIDE, fixSteed, newSteed } from '../data/steed';
import { steedTick } from './steed';
import { fixDuel, newDuel } from '../data/duel';
import { HI, hiOpen, hiSet, isHi } from '../data/high';
import { HI_SAY, hiSpecial, hiWake } from './high';
import { isLegend, legendCount, legendKill, legendRise, legendSpecial, legendTick } from './legend';
import { fixLegend, newLegend } from '../data/legend';
import { MIMIC, mimicHit, mimicKill, mimicTick, roamCount, roamHold, roamTick, starXp } from './roam';
import { closetSeen, closetSync, dressAs, fixLook } from './closet'; import { newLook } from '../data/look'; import { fixFish, newFish } from '../data/fish'; import { fishTick } from './fish'; import { fixSide, type SideSave } from '../data/side'; import { fixRoam, newRoam } from '../data/roam'; import { fixFest, newFest } from '../data/fest'; import { festKill, festTick } from './fest'; import { fixSeason, newSeason } from '../data/season';
import { BR, branched, brTier, fixBranch, type BrRec } from '../data/branch';
import { formSkills, type FormSkill } from '../data/formskill';
import { fdBonus, fixFormDex, newFormDex } from '../data/formdex';
import { depthTick, depthKill, depthSpecial, depthRise, depthSync, inDepth, trapWait } from './depths';
import { DEPTHS, peril } from '../world/depths';
import { petTick, petJoin, petOn, petGuard } from './pet';
import { fixPet, newPet } from '../data/pets.ts';
import { band, foeOf, foeTick, hurtMerc, splash, catchShot, type BU } from './band';
import { newBand, fixBand } from '../data/band';
import { newVargos, fixVargos, type VAct } from '../data/vargos';
import { vargosTick, vargosEnd } from './vargos';
import { newSiege, fixSiege, type SFx } from '../data/siege';
import { SS, siegeMon, siegeKill, siegeGoal, siegeFoe, siegeIn, stubs } from './siege';
import { SIEGE_ZONE } from '../world/siege';
import { TOMB_ZONE } from '../world/tomb';
import { newTomb, fixTomb } from '../data/tomb';
import { inTomb, tombTick, tombKill, stoneKill, tombSpecial, tombWait, tombGoal } from './tomb';
import { TC, W, findPath, solidAt, zoneOf, spawnPos, spawnNear, blocked, portals, worldOf, routeOf, DUNGEON_BOSS, SUNKEN_BOSS, IGNAR_BOSS, HALV_BOSS, AUREL_BOSS, NYX_BOSS, ELION_BOSS, ORDEN_BOSS, VELAS_BOSS, ASHARA_BOSS, RIEL_BOSS, SOLEN_BOSS, SERAPH_BOSS, NOERA_BOSS, ISEREN_BOSS, KAIREN_BOSS, VEYRA_BOSS, ORWIN_BOSS, EIL_BOSS, TESRA_BOSS, URVA_BOSS, ARVEN_BOSS, HESRIN_BOSS, HI_SPOT, type Portal } from '../world/map';

import { encodeSave, decodeSave } from './savecode';
import { coMon, famMon } from './fam';
import { SH, deadWait, lose, palMon, remTick, sharedKill } from './share';
import { newRec, type Bag } from '../net/trade.ts';
import { calcStats, colBonusOf, setBonusOf, setCounts, gearValue, speedOf, SLOTS, type Gear, type Bufs } from '../data/stats';
export type { Gear };
export interface Mon {
  key: string; d: MonDef; x: number; y: number; sx: number; sy: number; hp: number; mhp: number; dead: boolean;
  st: 'idle' | 'chase' | 'home'; cd: number; wt: number; tx: number | null; ty: number | null; f: number;
  /** 218 함께 사냥: 다른 폰이 움직임(남은 초)·받은 자리·노리는 가족·모아 둔 피해 비율·때린 가족·내가 때린 때·마지막에 보낸 값·경험치를 나눌 사람 수 */ rem?: number; gx?: number; gy?: number; mt?: number; /** 254 함께 도전에서 두 폰이 같이 쓰는 번호와, 노리는 가족을 다시 고르기까지 */ co?: number; mtT?: number; q?: number; by?: Set<number>; mine?: number; sn?: string; xn?: number; /** 219 가족 레이드 보스 */ fam?: boolean;
  /** 238 제자리로 돌아가는 길·막혀 있던 초·가장 가까웠던 거리 */ rt?: { x: number; y: number }[]; hw?: number; hb?: number;
  hit: number; die: number; resp: number; br: number; /** 186 기절·약화·표식 남은 초, 나눠 들어가는 피해 */ stun?: number; weak?: number; mk?: number; dot?: { v: number; n: number; t: number; c: string }; atkA: number; anim: number; id: number; slow: number; sp?: number; sum?: number; sl?: number; rage?: boolean; /** 287 둘째 모습: 1 바뀌는 중(피해 없음) · 2 바뀜, 그 뒤 쓴 공격 수 */ ph2?: number; s2?: number; roar?: number; rd?: boolean; tmp?: boolean; inst?: boolean; /** 지하던전 겉모습(층:몸, * 열쇠지기) */ look?: string; keyer?: boolean; /** 179 노리는 용병과 남은 시간 */ foe?: BU; foeT?: number;   // inst: 도전 전장 몬스터(퇴장 시 제거)
}
export interface Loot { x: number; y: number; id?: string; g?: number; gold?: number; t: number; uid: number }
export type Fx =
  | { k: 'num'; x: number; y: number; s: string; c: string; big?: boolean }
  | { k: 'lvl'; x: number; y: number; c?: string; id?: string } | { k: 'boom'; x: number; y: number; mk?: string; c?: string; r?: number } | { k: 'hit'; x: number; y: number; c: string; mk?: string; big?: boolean }
  | { k: 'burst'; x: number; y: number; v: 'puff' | 'icicle' | 'gush' | 'blades'; r: number } | { k: 'enchant'; x: number; y: number; ok: boolean; /** 194 결과(없으면 직업 각인), 강화 뒤 단계(증발은 잃은 단계), 전 단계 */ r?: 'ok' | 'down' | 'gone'; slot?: 'wep' | 'arm'; id?: string; e?: number; from?: number } | { k: 'soul'; x: number; y: number; v: 'r' | 'b' | 'g'; how: 'grow' | 'fail' | 'set' | 'hit' } | { k: 'siege'; v: SFx; x: number; y: number; tx?: number; ty?: number } | { k: 'vargos'; v: VAct | 'roar' | 'egg' | 'end'; x: number; y: number; dir: number } | { k: 'merc'; x: number; y: number; tx: number; ty: number; v: string; how: 'atk' | 'sk'; r?: number } | { k: 'die'; x: number; y: number; c: string; mk?: string; /** 보스 기운 열쇠(지하던전 층 보스는 몸과 다름) */ ak?: string } | { k: 'warp'; x: number; y: number } | { k: 'form'; x: number; y: number; /** 199 변신·바꾸기·풀림 */ how: 'in' | 'swap' | 'out'; mon: string } | { k: 'crumble'; x: number; y: number; fall?: boolean } | { k: 'kindle' | 'gate' | 'chest'; x: number; y: number }
  | { k: 'slash'; x: number; y: number; dir: number; c?: string; id?: string } | { k: 'spin'; x: number; y: number; c?: string; r?: number; id?: string } | { k: 'heal'; x: number; y: number; c?: string } | { k: 'quest'; x: number; y: number }
  | { k: 'area'; x: number; y: number; r: number; st: 'rain' | 'meteor' } | { k: 'warn'; x: number; y: number; r: number; t: number; c: string; mk?: string } | { k: 'flash' } | { k: 'zap'; x: number; y: number; c: string; mk?: string; r?: number }
  /** 스킬 고유 효과(3D 만 그림): x·y 주인공이 있던 자리, tx·ty 대상 또는 옮겨 간 자리 */
  | { k: 'field'; id: string; x: number; y: number; r: number } | { k: 'ail'; w: 'stun' | 'weak' | 'mark' | 'dot'; x: number; y: number; c: string; h: number }
  | { k: 'skill'; id: string; x: number; y: number; tx: number; ty: number; r?: number }
  /** 241 변신 전용 스킬: t 초 뒤 닿음 */
  | { k: 'ride'; x: number; y: number; on: boolean; c: string }   // 248 타고 내림
  | { k: 'starfall'; x: number; y: number; t: number }   // 258 별이 떨어짐
  | { k: 'pet'; id: string; x: number; y: number; tx: number; ty: number }   // 255 새 동료의 공격(불·룬·박치기)
  | { k: 'trial'; x: number; y: number; fx: number; fy: number }   // 246 스파크: 나에게서 적에게로 뻗는 번개
  | { k: 'fskill'; id: string; x: number; y: number; r: number; t: number }
  /** 238 무기 특기: x·y 주인공, tx·ty 맞은 적, r 닿는 거리 */
  | { k: 'trait'; id: TraitId; x: number; y: number; tx: number; ty: number; r: number };
export interface Proj { x: number; y: number; z: number; m?: Mon; vx?: number; vy?: number; t: number; a?: number; enemy?: boolean; pk?: ProjKind; mul?: number; slow?: number; c?: string; /** 기본 공격의 무기 빠르기 배율(한 발 피해·크기) */ k?: number; /** 238 특기로 더 나간 화살 */ ex?: boolean; /** 번개 사슬: 3D 는 구슬 대신 번개로 그림 */ chain?: boolean; /** 186 맞을 때 거는 효과 */ sk?: SkillDef }
// 자동 진행 목표(퀘스트가 정함)
export type Plan = { k: 'kill'; key: string } | { k: 'talk' } | { k: 'zone'; z: number };

export const START = { x: TC.x + 2.5, y: TC.y + .5 };
export const NPC = { x: TC.x - 2.5, y: TC.y - 1.5 };
export const P = {
  cls: 'knight' as ClsId, /** 231 고른 남녀 모습(보이는 것만). '' 이면 그 직업의 처음 모습 */ sex: '' as Sex | '',
  x: START.x, y: START.y, lv: 1, xp: 0, hp: 100, mp: 30, gold: 60,
  wep: { id: 'dagger', e: 0, g: 0 } as Gear | null, arm: null as Gear | null, ring: null as Gear | null, neck: null as Gear | null,
  inv: { red: 5, blue: 2, ret: 1 } as Record<string, number>, gear: [] as Gear[], boss: 0,
  col: [] as string[],                                     // 컬렉션 등록 "컬렉션번호:요구번호"
  q: { i: 0, c: 0, v: 2 } as QuestAt,                                       // 메인 퀘스트 진행
  daily: { date: '', prog: {} as Record<string, number>, got: {} as Record<string, boolean> },
  att: { day: 0, date: '' }, ts: 0, rest: 0, kills: 0,   // rest: 아직 받지 않은 휴식 시간(분, 191)
  opt: { hp: .5, ret: true, lowFx: false, haste: false, refill: true, /** 221 자동 사냥 때 방장 따라가기 */ fol: true, /** 222 투구를 벗은 모습(기사·군주, 보이는 것만) */ bare: false, /** 242 아우라: 2 켜기 · 1 약하게 · 0 끄기 */ aura: 2 },                           // 자동 물약 기준(체력 비율), 물약이 떨어지면 귀환
  ach: [] as string[], bossK: {} as Record<string, number>, maxE: 0, bestG: 0, dun: false,
  tower: { best: 0, top: '', rec: 0 } as { best: number; top: string; rec: number; top2?: string; rec2?: number; /** 244 210층 */ top3?: string; rec3?: number },   // 104 top: 150층 첫 도달 날짜, rec: 150층 최고 기록(초) · 200 top2·rec2: 정상(180층). 예전 저장본에는 없음
  rift: { date: '', n: 0 }, pet: newPet(),
  hard: { date: '', done: {} as Record<string, boolean>, clr: {} as Record<string, boolean> },
  raid: { wk: '', done: false, n: 0, tok: 0, pick: '', fam: '' }, beacon: { key: '', n: 0 }, dusk: { date: '', used: 0, tot: 0 }, doll: { lv: {} as Record<string, number>, cur: '' }, form: '',   // 69 황혼 사냥터: 오늘 쓴 초   // 68 봉화 보스: 보상 받은 시각 키·누적 격파   // 39 주간 레이드: 주 번호·이번 주 보상 받음·누적 격파   // 18 보스 하드 모드: 오늘 받은 보스·처음 돌파한 보스
  zs: [] as number[],   // 184 가 본 구역: 사냥터 탭의 바로 이동은 가 본 곳만
  hz: 0,   // 26 사냥터 안내: 고른 사냥터(구역 번호, 0 없음) — 퀘스트 자동이 아닐 때 그곳으로 가서 사냥
  end2: 0,   // 25 2부 엔딩: 0 아직 · 1 오르덴 처치(엔딩 창 대기) · 2 엔딩 봄
  end4: 0,   // 48 3부 2막 엔딩: 0 아직 · 1 솔렌 처치(엔딩 창 대기) · 2 엔딩 봄
  end7: 0,   // 90 5부 엔딩: 0 아직 · 1 오르윈 처치(엔딩 창 대기) · 2 엔딩 봄
  depth: { best: 0, at: -1, lit: [] as number[], open: 0, sec: 0, box: 0, day: '', el: 0, bs: 0, bk: 0 },   // 175 지하던전: 가 본 층·돌아올 횃대·불붙인 횃대·연 문·찾은 숨은 방·연 상자(층마다 한 비트)·오늘 열쇠지기 보상
  fdx: newFormDex(),   // 240 변신 도감
  duel: newDuel(),   // 249 가족 대전: 이기고 진 수, 오늘 보상 받은 수
  steed: newSteed(),   // 248 스티드
  rush: newRush(),   // 247 챔피언 건틀릿
  trial: { wk: '', wb: 0, top: 0, at: 1 },   // 246 크루서블: 주 번호, 이번 주 최고, 역대 최고, 다음에 들어갈 단계
  season: newSeason(),   // 260 시즌 타워: 달, 이달 최고 층과 걸린 초, 역대 최고, 지난달들
  skb: {} as BrRec,   // 259 스킬 갈래: 고른 것과 두 갈래의 숙련
  nv: null as NoveSave | null,   // 289 첫걸음: 새로 시작한 캐릭터만. 옛 저장은 null 그대로
  side: {} as SideSave,   // 288 마을 사람 이야기
  fish: newFish(),   // 286 낚시: 종마다 마리·크기, 오늘 수, 다 모은 물가
  look: newLook(),   // 282 옷장: 고른 모습과 가졌던 장비
  fest: newFest(),   // 281 계절 축제: 이번 축제·조각·선물·교환·동료 모자
  roam: newRoam(),   // 258 들판에서 만나는 일: 잡은 수·차례·횟수
  lgd: newLegend(),   // 236 레전드: 격파 수·기척·받은 단계
  tomb: newTomb(),   // 182 지하묘지: 봉인석·상인
  siege: newSiege(),   // 181 공성전: 차지한 주·승수·세금 상자
  vargos: newVargos(),   // 180 잠든 산 바르고스: 주간 보상·격파 수·최고 기록(초)
  trd: newRec(),   // 217 가족 교환: 맡긴 물건과 끝난 교환 기록(가방과 한 번에 저장되어야 함)
  band: newBand(),   // 179 용병단: 등급·동행·인장·깃발
  soul: newSoul(),   // 178 스피릿 스톤: 깃든 돌·단계·이어진 실패
  end9: 0,   // 253 7부 엔딩: 0 아직 · 1 마지막 퀘스트를 마침(엔딩 창 대기) · 2 엔딩 봄
  end8: 0,   // 122 6부 엔딩: 0 아직 · 1 아르벤 처치(엔딩 창 대기) · 2 엔딩 봄
  end6: 0,   // 76 4부 2막 엔딩: 0 아직 · 1 카이렌 처치(엔딩 창 대기) · 2 엔딩 봄
  end5: 0,   // 60 4부 1막 엔딩: 0 아직 · 1 노에라 처치(엔딩 창 대기) · 2 엔딩 봄
  end3: 0,   // 36 3부 1차 엔딩: 0 아직 · 1 아샤라 처치(엔딩 창 대기) · 2 엔딩 봄
  dust: 0,   // 30 애쉬 더스트(장비 분해 재료)
  skOff: [] as string[],   // 185 자동 사냥이 쓰지 않을 스킬
  bar: [] as string[],   // 55 스킬 단축 6칸(스킬 id). 비었거나 직업과 안 맞으면 기본 배치(bar())
  dex: {} as Record<string, number>, dexG: {} as Record<string, number>, dexC: {} as Record<string, number>,   // 29 몬스터 도감: 종별 처치 수·받은 단계
  elog: [] as { n: string; f: number; r: 'ok' | 'down' | 'gone'; b: boolean }[],   // 27 강화 기록(최근 것이 앞)
  bounty: { date: '', list: [] as { k: string; c: number; p: number; got: boolean }[], boss: {} as Record<string, boolean>, n: 0 },   // 16 토벌 의뢰·보스 현상금(오늘), n = 해결한 의뢰 누계   // 04 첨탑 최고 층·균열 오늘 입장 수, 05 동료 단계(0 = 미합류)·켜짐
  // 실행 중 상태(저장 안 함)
  dir: 0, path: [] as { x: number; y: number }[], tgt: null as Mon | null, cd: 0, swing: 0, swT: .35, dead: 0, bufs: {} as Bufs, slowT: 0,
  walk: 0, hitT: 0, castT: 0, castId: '', skN: 0, cT: 0, rp: 0, zone: -1, npc: false, mv: false, auto: false, qAuto: false, potCd: 0, bpCd: 0, chT: 0, autoT: 0, bv: BAL_VER,
  scd: {} as Record<string, number>, queued: '' as string, kite: 0, kiteCd: 0,
};
const SAVE_KEYS = ['nv', 'side', 'fish', 'look', 'fest', 'season', 'skb', 'roam', 'duel', 'steed', 'rush', 'trial', 'fdx', 'lgd', 'trd', 'bv', 'bar', 'skOff', 'bufs', 'opt', 'ach', 'bossK', 'maxE', 'bestG', 'dun', 'tower', 'rift', 'pet', 'bounty', 'hard', 'raid', 'beacon', 'dusk', 'doll', 'form', 'zs', 'hz', 'end2', 'end3', 'end4', 'end5', 'end6', 'end7', 'end8', 'end9', 'depth', 'soul', 'band', 'vargos', 'siege', 'tomb', 'elog', 'dex', 'dexG', 'dexC', 'dust', 'cls', 'sex', 'lv', 'xp', 'hp', 'mp', 'gold', 'wep', 'arm', 'ring', 'neck', 'inv', 'gear', 'boss', 'col', 'q', 'daily', 'att', 'ts', 'rest', 'kills', 'x', 'y'] as const;

export const colBonus = () => colBonusOf(P.col);
export const setBonus = () => setBonusOf(P);
export const setCount = () => setCounts(P);
const stats = () => { const s = calcStats(P.lv, P.cls, P, P.col), b = achTier(P.ach.length), d = dollBonus(P.doll.cur, P.doll.lv[P.doll.cur] || 0); let ba = b.t ? b.atk : 0, bd = b.t ? b.def : 0, bh = b.t ? b.hp : 0; const f = curForm(), x = fdBonus(P.fdx); ba += x.atk; bd += x.def; bh += x.hp; return { ...s, atk: s.atk * (1 + ba) * (1 + d.atk) * (f?.atk ?? 1), def: s.def * (1 + bd) * (1 + d.def) * (f?.def ?? 1), hp: Math.round(Math.round(s.hp * (1 + bh)) * (1 + d.hp) * (f?.hp ?? 1)) }; };   // 42 업적 단계 보너스, 72 마법인형, 73 변신
/** 73 지금 변신한 모습(없으면 undefined) */
export const curForm = () => (P.bufs.form || 0) > 0 ? myForm() : undefined;
let fKey = '', fList: ReturnType<typeof formsFor> = [];
/** 227 내 직업의 모습들(레벨에 맞는 배율로). free 는 촬영·시험용: 직업과 상관없이 어느 모습이든 */
export const formList = () => { const k = P.cls + P.lv; if (k !== fKey) { fKey = k; fList = formsFor(P.cls, P.lv); } return fList; }, formFree = { on: false };
/** 고른 모습. 다른 직업의 모습(예전 저장)이거나 아직 못 쓰면 내 직업에서 쓸 수 있는 가장 높은 모습 */
const myForm = () => formFree.on ? formOf(P.form) : formList().find(f => f.id === P.form && P.lv >= f.lv) ?? formList().filter(f => P.lv >= f.lv).at(-1);
export const cls = () => CLS[P.cls] || CLS.knight;
/** 259 내 스킬(고른 갈래를 입힌 것). 고르거나 단계가 오르거나 불러올 때만 다시 만듦 */
let brVer = 0, brKey = ''; let brL: SkillDef[] = [], brRef: unknown;
export function mySkills(): SkillDef[] { const k = P.cls + brVer; if (k !== brKey || brRef !== P.skb) { brKey = k; brRef = P.skb; brL = SK.filter(s => s.cls === P.cls).map(s => branched(s, P.skb[s.id])); } return brL; }
/** 갈래 고르기(0 이면 원래대로). 언제든 공짜로 바꿀 수 있고, 숙련은 갈래마다 따로 남음 */
export function setBranch(id: string, b: 0 | 1 | 2): boolean { const s = SK.find(x => x.id === id && x.cls === P.cls); if (!s || P.lv < Math.max(BR.lv, s.lv)) return false; const r = P.skb[id] ??= [0, 0, 0]; r[0] = r[0] === b ? 0 : b; brVer++; hooks.sfx('ui'); save(); hooks.dirty(); return true; }
/** 쓸 때마다 고른 갈래의 숙련이 오름 */
function brGain(sk: SkillDef) { const r = P.skb[sk.id], b = r?.[0]; if (!b) return; const t = brTier(r[b]); r[b] = Math.round((r[b] + (sk.base ?? sk).cd) * 10) / 10; if (brTier(r[b]) > t) { brVer++; hooks.msg(`${sk.n} 갈래 숙련 ${brTier(r[b]) + 1}단계!`, '#ffd27a'); hooks.sfx('quest'); fx.push({ k: 'lvl', x: P.x, y: P.y, c: sk.col }); hooks.dirty(); } }
/** 55 스킬 단축 칸 수와 지금 배치(기본: Lv 1~10 스킬 4개 + Lv 30 + Lv 90) */
export const BAR_N = 6;
export function bar(): string[] {
  const my = mySkills(), ok = (id: string) => my.some(s => s.id === id);
  if (P.bar.length === BAR_N && P.bar.every(ok)) return P.bar;
  return [...my.slice(0, 4), my.find(s => s.lv === 30), my.find(s => s.lv === 90)].filter((s): s is typeof my[number] => !!s).map(s => s.id).slice(0, BAR_N);
}
/** 187 추천 배치: 배운 스킬에서 하나 치는 기술 2 · 여럿 치는 기술 2 · 살아남는 기술 1 · 강화나 표식 1. 모자라면 센 것으로, 그래도 모자라면 배울 순서로 채움 */
export function bestBar(): string[] {
  const L = mySkills().filter(s => P.lv >= s.lv), hit = (s: SkillDef) => (s.mul + (s.dot?.[0] ?? 0)) * (s.kind === 'field' ? s.dur! : s.hits ?? 1) / Math.sqrt(s.cd), out: string[] = [];
  const one = L.filter(s => ['melee', 'dash', 'proj'].includes(s.kind)).sort((a, b) => hit(b) - hit(a)), many = L.filter(s => ['aoe', 'area', 'multi', 'field', 'line'].includes(s.kind)).sort((a, b) => hit(b) - hit(a));
  const live = L.filter(s => s.kind === 'heal' || ['blk', 'ral', 'grd', 'msh'].includes(s.buf ?? '')).sort((a, b) => +(b.kind === 'heal') - +(a.kind === 'heal') || b.mul - a.mul), up = L.filter(s => !live.includes(s) && ['buff', 'mark', 'blink'].includes(s.kind) && s.buf !== 'h1').sort((a, b) => b.lv - a.lv);
  for (const s of [...one.slice(0, 2), ...many.slice(0, 2), ...live.slice(0, 1), ...up.slice(0, 1), ...[...one, ...many].sort((a, b) => hit(b) - hit(a)), ...mySkills()]) if (out.length < BAR_N && !out.includes(s.id)) out.push(s.id);
  return out;
}
/** i 번 칸에 스킬 지정(이미 다른 칸에 있으면 두 칸을 맞바꿈) */
export function setBar(i: number, id: string) {
  if (i < 0 || i >= BAR_N || !mySkills().some(s => s.id === id)) return;
  const b = [...bar()]; const j = b.indexOf(id); if (j >= 0) b[j] = b[i]; b[i] = id; P.bar = b;
}
export const maxHp = () => stats().hp, maxMp = () => Math.round((24 + P.lv * 6) * cls().mp);
export { need };
IT.sw.price = ENCHANT_PRICE.sw; IT.sa.price = ENCHANT_PRICE.sa;
const CRY = SK.find(s => s.id === 'cry')!.mul;
export const engraved = () => !!P.wep?.c;   // 24 직업 각인
const EG = () => (P.wep?.c || 0) >= 2 ? ENGRAVE2 : ENGRAVE;   // 38 각인 2단계면 2단계 값
export const atk = () => ((P.bufs.cry || 0) > 0 ? stats().atk * (1 + CRY) : stats().atk) * (P.cls === 'lord' && engraved() ? 1 + EG().lord.atk : 1) * MODS.atk;   // MODS 246 크루서블 · 군주 지휘의 함성·왕권 각인
/** 지금 속도 배율(14): 이동·공격·시전 */
/** 14c 장비 1단 가속(질풍 반지·물결 목걸이) */
export const gearHaste = () => SLOTS.some(k => P[k] && IT[P[k]!.id].haste);
/** 지금 걸음 빠르기(칸/초) */ export const speedOfMe = () => MOVE.base * spd().mv * armMv() * RIDE.k;
export const spd = () => { const s1 = speedOf(P.bufs, gearHaste(), P.slowT), s0 = (P.bufs.fcs || 0) > 0 ? { ...s1, as: s1.as * 1.15 } : s1, s = P.cls === 'archer' && engraved() ? { ...s0, mv: s0.mv * EG().elf.mv, as: s0.as * EG().elf.as } : s0, f = curForm(); const g = 1 + soulLv('g') * SOUL.g.as; return f || g > 1 ? { mv: s.mv * (f?.mv ?? 1), as: s.as * (f?.as ?? 1) * g, cs: s.cs * (f?.as ?? 1) } : s; };   // 73 변신 속도
/** 갑옷 무게로 정한 이동 배율(15 설계서 3-3). 가속·둔화(spd().mv)와 곱한다 */
export const armMv = () => armMove(P.arm?.id, P.cls);
/** 기본 공격 주기 배율: 단검·짧은 활 빠르게, 대검·긴 활·큰 지팡이 느리게, 한 번 피해에도 같은 배율을 곱해 초당 피해는 그대로(15 설계서 3-2) */
export const wepK = () => wepTempo(wepLook(P.wep), cls().proj);
export const def = () => stats().def;
// 무기 이름을 직업에 맞게(단검 → 단궁/지팡이)
const BOSS_WEP = Object.keys(IT).filter(k => IT[k].k === 'wep' && !WEP_IDS.includes(k)).map(k => [k, IT[k].n] as const);   // 원래 이름(직업을 바꾸면 되돌림)
const BOSS_ARM = Object.keys(IT).filter(k => IT[k].k === 'arm' && !ARM_IDS.includes(k)).map(k => [k, IT[k].n] as const);
export function applyClass() { for (const [k, n] of BOSS_WEP) IT[k].n = shapeName(bossWepName(n, P.cls), k, cls().proj); for (const [k, n] of BOSS_ARM) IT[k].n = bossArmName(n, P.cls); WEP_IDS.forEach((id, i) => { IT[id].n = cls().wep[i]; }); ARM_IDS.forEach((id, i) => { IT[id].n = cls().arm[i]; }); }
/** 231 모습만 바꿈(능력치 그대로) */
export function setSex(s: Sex) { P.sex = s; save(); hooks.dirty(); }
export function setClass(c: ClsId, sex: Sex | '' = '') { P.cls = c; P.sex = sex; applyClass(); P.hp = maxHp(); P.mp = maxMp(); save(); hooks.dirty(); }
export const power = () => Math.round(atk() * 12 + def() * 18 + maxHp() * .8 + P.lv * 20);
/** 216 다른 직업의 장비 이름(가족 방: 이름은 직업마다 다름) */
export const gnOf = (c: ClsId, x: { id: string; e: number; s?: string } | null) => {
  if (!x) return '없음'; const b = BOSS_WEP.find(q => q[0] === x.id), a = BOSS_ARM.find(q => q[0] === x.id), w = WEP_IDS.indexOf(x.id as never), r = ARM_IDS.indexOf(x.id as never);
  return `${x.e ? '+' + x.e + ' ' : ''}${b ? shapeName(bossWepName(b[1], c), wepLook(x)!, CLS[c].proj) : a ? bossArmName(a[1], c) : w >= 0 ? CLS[c].wep[w] : r >= 0 ? CLS[c].arm[r] : IT[x.id].n}`;
};
export const gn = (x: Gear | null) => x ? x.s && cls().proj ? gnOf(P.cls, x) : `${x.e ? '+' + x.e + ' ' : ''}${IT[x.id].n}` : '없음';
export const gcol = (x: Gear | null) => x ? GRADE[x.g || 0].c : '#a99fae';
export const sellVal = (x: Gear) => Math.floor(IT[x.id].price * .4 * GRADE[x.g || 0].p * (1 + x.e * .5));
export const skillReady = (id: string) => (P.scd[id] || 0) <= 0;
export const skillOpen = (id: string) => P.lv >= SK.find(s => s.id === id)!.lv;
const reach = (m: Mon) => cls().range || .75 + m.d.sz / 40;

export const mons: Mon[] = [], loots: Loot[] = [], fx: Fx[] = [], proj: Proj[] = [];
// 보스 장판: t 초 뒤 반경 r 안이면 피해
export const hazards: { x: number; y: number; r: number; t: number; a: number; c: string; /** 어느 보스의 공격(그림용) */ mk?: string; /** 밀어냄: 이 자리에서 d 만큼 */ kb?: { x: number; y: number; d: number } }[] = [];
export const feel = { stop: 0 };   // 타격 정지(초)
export const hooks = {
  msg: (_t: string, _c?: string) => { }, zone: (_z: number) => { }, shop: () => { }, dirty: () => { },
  event: (_k: string, _key?: string) => { }, sfx: (_k: string, _v?: number, _mk?: string, _at?: { x: number; y: number }) => { }, plan: (): Plan | null => null, fell: () => { }, short: (_lv: number) => { },
  /** 258 떠돌이 페들러의 창 */ roam: () => { }, /** 281 축제 창 */ fest: () => { },
  /** 253 이야기 한 토막 */ tale: (_s: [string, string][]) => { },
};
export const input = { kx: 0, ky: 0, hold: null as { x: number; y: number } | null, holdT: 0 };
let uid = 1; export const nextUid = () => uid++;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** 방어를 뺀 뒤 피해에 배율(무기 빠르기 보정) */
const scaleHit = (r: { v: number; cr: boolean }, k: number) => k === 1 ? r : { v: Math.max(1, Math.round(r.v * k)), cr: r.cr };
/** 235 대검의 남는 힘: 쓰러뜨리고 남은 피해를 다음 한 번에 보탬(한 방이 커서 약한 몬스터에게 버려지던 몫). 6초 안에 이어서 칠 때만, 한 방의 절반까지 */
let spare = 0, spareT = -9;
const heavy = (m: Mon, r: { v: number; cr: boolean }, k: number) => { if (k <= 1) { spare = 0; return r; } if (clock - spareT > 6) spare = 0; const v = r.v + Math.min(spare, Math.round(r.v / 2)); spare = v > m.hp ? v - m.hp : 0; spareT = clock; return { v, cr: r.cr }; };
export const roll = (a: number, d: number, cp = .1, cm = 1.6) => { let v = a * (.85 + Math.random() * .3) - d; const cr = Math.random() < cp; if (cr) v *= cm; return { v: Math.max(1, Math.round(v)), cr }; };
/** 178 무기에 깃든 스피릿 스톤 단계(그 빛깔이 아니면 0) */
export const soulLv = (k: 'r' | 'b' | 'g') => P.wep && P.soul.on === k ? P.soul.lv[k] : 0;
/** 주인공이 때릴 때: 엠버 스피릿 스톤이 치명을 올림 */
const proll = (a: number, d: number, cp = 0) => { const l = soulLv('r'); return roll(a, d, .1 + cp + l * SOUL.r.cr, 1.6 + l * SOUL.r.dmg); };
export const dirOf = (dx: number, dy: number) => { const sx = dx - dy, sy = (dx + dy) * .5; return (Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) + 8) % 8; };

/** 208 고레벨 사냥터: 열두 자리 가운데 다른 몬스터와 가장 먼 곳(한자리에 일곱씩 몰려 둘러싸이던 문제) */
function apart(m: Mon) {
  const L = mons.filter(o => o !== m && o.d.z === m.d.z && !o.inst && !o.tmp && !o.d.boss); let best = spawnPos(m.d.z), bq = -1;
  for (let i = 0; i < 12; i++) { const p = i ? spawnPos(m.d.z) : best, q = Math.min(9, ...L.map(o => Math.hypot(o.sx - p.x, o.sy - p.y))); if (q > bq) { bq = q; best = p; } } return best;
}
export function place(m: Mon, near: { x: number; y: number } | null = null) {
  const p = near ? near : m.d.boss ? (HI_SPOT[m.key] ? { ...HI_SPOT[m.key] } : m.key === 'lich' ? { ...DUNGEON_BOSS } : m.key === 'queen' ? { ...SUNKEN_BOSS } : m.key === 'ignar' ? { ...IGNAR_BOSS } : m.key === 'halv' ? { ...HALV_BOSS } : m.key === 'aurel' ? { ...AUREL_BOSS } : m.key === 'nyx' ? { ...NYX_BOSS } : m.key === 'elion' ? { ...ELION_BOSS } : m.key === 'solen' ? { ...SOLEN_BOSS } : m.key === 'seraph' ? { ...SERAPH_BOSS } : m.key === 'noera' ? { ...NOERA_BOSS } : m.key === 'iseren' ? { ...ISEREN_BOSS } : m.key === 'kairen' ? { ...KAIREN_BOSS } : m.key === 'hesrin' ? { ...HESRIN_BOSS } : m.key === 'arven' ? { ...ARVEN_BOSS } : m.key === 'urva' ? { ...URVA_BOSS } : m.key === 'tesra' ? { ...TESRA_BOSS } : m.key === 'eil' ? { ...EIL_BOSS } : m.key === 'orwin' ? { ...ORWIN_BOSS } : m.key === 'veyra' ? { ...VEYRA_BOSS } : m.key === 'riel' ? { ...RIEL_BOSS } : m.key === 'ashara' ? { ...ASHARA_BOSS } : m.key === 'velas' ? { ...VELAS_BOSS } : m.key === 'orden' ? { ...ORDEN_BOSS } : { x: 73.5, y: 73.5 }) : m.d.hi !== undefined ? apart(m) : spawnPos(m.d.z);
  Object.assign(m, { roar: 0, rd: false, ph2: 0, s2: 0, slow: 0, xn: undefined, stun: 0, weak: 0, mk: 0, dot: undefined, x: p.x, y: p.y, sx: p.x, sy: p.y, hp: m.d.hp * (BOSS.hpMul[m.key] || 1), mhp: m.d.hp * (BOSS.hpMul[m.key] || 1), dead: false, st: 'idle', cd: 0, wt: Math.random() * 2, tx: null, ty: null, f: 1, hit: 0, die: 0, br: 3, atkA: 0, anim: Math.random() * 10 });
}
/** 208 고레벨 몬스터를 내 레벨에 맞춤. 살아 있는 것은 남은 체력 비율을 지킴 */
export function hiSync() { if (hiSet(P.lv)) for (const m of mons) if (m.d.hi !== undefined && !m.inst && !m.tmp && !m.dead) { const q = m.hp / m.mhp; m.mhp = m.d.hp * (BOSS.hpMul[m.key] || 1); m.hp = m.mhp * q; } }
for (const k in COUNTS) for (let i = 0; i < COUNTS[k]; i++) { const m = { key: k, d: MD[k], id: uid++ } as Mon; place(m); mons.push(m); }
/** 도전 전장 몬스터: 죽은 inst 를 다시 쓰고, 없으면 새로 만든다 */
export function addInst(key: string, d: MonDef, x: number, y: number, elite = false) {
  let m = mons.find(o => o.inst && o.dead && o.die > 1);
  if (!m) { m = { key, id: uid++, inst: true } as Mon; mons.push(m); }
  Object.assign(m, { xn: undefined, key, d, ph2: 0, s2: 0, slow: 0, stun: 0, weak: 0, mk: 0, dot: undefined, x, y, sx: x, sy: y, hp: d.hp, mhp: d.hp, dead: false, look: undefined, keyer: false, st: 'chase', cd: .6, wt: 0, tx: null, ty: null, f: 1, hit: 0, die: 0, br: 3, atkA: 0, anim: Math.random() * 10, rage: elite, resp: 1e9 });
  return m;
}
export function clearInst() { for (const m of mons) if (m.inst && !m.dead) { m.dead = true; m.die = 9; m.resp = 1e9; } if (P.tgt?.inst) P.tgt = null; }

export function setPath(wx: number, wy: number) {
  const f = (a?: Uint8Array, lv?: number) => findPath(Math.floor(P.x), Math.floor(P.y), Math.floor(wx), Math.floor(wy), a, lv);
  const p = inDepth() || inTomb() ? f(peril, 1) || f(peril, 2) || f() : SS.on ? f(stubs(), 1) || f() : f();   // 지하던전: 함정을 돌아가고, 길이 그뿐이면 가시 → 무너지는 바닥 순으로 지남
  if (!p) return false;
  if (SS.on && stubs()[Math.floor(wy) * W + Math.floor(wx)]) { while (p.length && stubs()[Math.floor(p[p.length - 1].y) * W + Math.floor(p[p.length - 1].x)]) p.pop(); P.path = p; return true; }   // 181 탑 자리는 바로 앞까지만
  if (p.length) p[p.length - 1] = { x: wx, y: wy }; else p.push({ x: wx, y: wy });
  P.path = p; return true;
}
function step(dx: number, dy: number) {
  const r = .25;
  if (!solidAt(P.x + dx + Math.sign(dx) * r, P.y)) P.x += dx;
  if (!solidAt(P.x, P.y + dy + Math.sign(dy) * r)) P.y += dy;
}
export function gainXp(v: number) {
  P.xp += v;
  while (P.xp >= need(P.lv)) {
    P.xp -= need(P.lv); P.lv++; P.hp = maxHp(); P.mp = maxMp();
    hooks.msg(`레벨 업! Lv ${P.lv} 달성`, '#4fd1a5'); fx.push({ k: 'lvl', x: P.x, y: P.y }); fx.push({ k: 'num', x: P.x, y: P.y, s: 'LEVEL UP', c: '#7fffd0', big: true });
    const sk = mySkills().find(s => s.lv === P.lv); if (sk) hooks.msg(`새 스킬 습득: ${sk.n}`, '#ffd27a');
    hooks.event('level'); petJoin(); save();
  }
}
/** 05 동료 공격: 타격 정지·밀림 없이 피해만 */
export function hitPet(m: Mon, v: number) {
  if (m.dead) return;
  lose(m, v); m.hit = .1; if (m.st !== 'chase') m.st = 'chase'; P.cT = 6;
  fx.push({ k: 'num', x: m.x, y: m.y, s: String(v), c: '#ffb070' });
  if (m.hp <= 0) kill(m);
}
/* ---------- 186 새 스킬 효과 ---------- */
/** 보스에게 절반만 들어가는 스킬: Lv 30 이상과 186 새 스킬 모두 */
const hiSk = (s: SkillDef) => { const sk = s.base ?? s; return sk.lv >= HI_SK.lv || !!(sk.stun || sk.dot || sk.weak || sk.exec); };   // 259 갈래로 붙은 효과는 보스 배율을 낮추지 않음
/** 스킬이 거는 효과(맞은 뒤). 보스는 기절 대신 둔화 */
function afflict(m: Mon, sk: SkillDef) {
  if (sk.drain) { const v = Math.round(maxMp() * sk.drain); P.mp = Math.min(maxMp(), P.mp + v); fx.push({ k: 'num', x: P.x, y: P.y, s: '+' + v, c: '#8ab8ff' }); }
  if (m.dead) return; const was = m.stun || 0;
  if (sk.stun) { if (m.d.boss || m.look?.startsWith('sg:')) m.slow = Math.max(m.slow, sk.stun); else { m.stun = Math.max(was, sk.stun); m.cd = Math.max(m.cd, .3); ail(m, 'stun', sk.col); } }
  if (sk.weak) { m.weak = sk.weak; ail(m, 'weak', sk.col); }
  if (sk.mark) { m.mk = sk.mark; ail(m, 'mark', sk.col); }
  if (sk.dot && !(sk.base && !sk.base.dot && m.dot && m.dot.v * m.dot.n > atk() * sk.dot[0])) { m.dot = { v: atk() * sk.dot[0] / sk.dot[1] * (m.d.boss && hiSk(sk) ? HI_SK.boss : 1), n: sk.dot[1], t: 1, c: sk.col }; ail(m, 'dot', sk.col); }
}
const ail = (m: Mon, w: 'stun' | 'weak' | 'mark' | 'dot', c: string) => fx.push({ k: 'ail', w, x: m.x, y: m.y, c, h: Math.min(3.2, .9 + m.d.sz / 40) });
/** 걸린 효과가 흐름. 기절이면 true */
function ailTick(m: Mon, dt: number): boolean {
  m.weak = Math.max(0, (m.weak || 0) - dt); m.mk = Math.max(0, (m.mk || 0) - dt); m.stun = Math.max(0, (m.stun || 0) - dt);
  const o = m.dot; if (o && (o.t -= dt) <= 0) { o.t += 1; if (--o.n <= 0) m.dot = undefined; hitDot(m, o.v, o.c); }
  return m.stun > 0;
}
/** 287 모습이 바뀌는 동안은 피해가 안 들어감 */
let shrugT = -9; const shrug = (m: Mon) => { if (clock - shrugT < .5) return; shrugT = clock; fx.push({ k: 'num', x: m.x, y: m.y, s: '막힘', c: '#c8c0d8' }); };
/** 멈춤·밀림 없는 피해(출혈·독·장판·반격) */
function hitDot(m: Mon, v: number, c: string) {
  if (m.dead || m.ph2 === 1) return; v = Math.max(1, Math.round((v - m.d.def * .3) * (m.d.boss ? P.cls === 'mage' ? BOSS.mageRes : 1 : P.cls === 'archer' || P.cls === 'mage' ? HUNT.rangedHunt : 1) * markMul(m)));
  const end = lose(m, v); wake(m); P.cT = 6; fx.push({ k: 'num', x: m.x, y: m.y, s: String(v), c }); ail(m, 'dot', c); if (end) kill(m);
}
/** 맞거나 표식이 찍히면 쫓기 시작(보스는 포효) */
function wake(m: Mon) { if (m.st !== 'chase') { m.st = 'chase'; if (m.d.boss) bossRoar(m); } }
const markMul = (m: Mon) => (m.mk || 0) > 0 ? 1 + (m.d.boss ? FXSK.markB : FXSK.mark) : 1;
/** 적이 때리는 힘(약화 반영) */
export const matk = (m: Mon) => m.d.atk * ((m.weak || 0) > 0 ? 1 - FXSK.weak : 1);
/** 땅에 남는 장판(불의 장막·왕의 영토) */
export const fields: { x: number; y: number; r: number; t: number; n: number; sk: SkillDef; tg?: Mon | null }[] = [];
/** 252 적을 (x,y) 쪽으로 d 칸까지 끎(보스와 벽은 안 됨) */
function pullTo(m: Mon, x: number, y: number, d: number) { if (m.d.boss || m.look?.startsWith('sg:')) return; const L = Math.hypot(x - m.x, y - m.y), go = Math.min(d, L - .7); for (let s = .2; s <= go + 1e-6; s += .2) { const nx = m.x + (x - m.x) / Math.max(.01, Math.hypot(x - m.x, y - m.y)) * .2, ny = m.y + (y - m.y) / Math.max(.01, Math.hypot(x - m.x, y - m.y)) * .2; if (solidAt(nx, ny)) break; m.x = nx; m.y = ny; } }
function fieldTick(dt: number) {
  for (let i = fields.length - 1; i >= 0; i--) { const f = fields[i];
    if (f.sk.follow) { if (P.dead) { fields.splice(i, 1); continue; } f.x = P.x; f.y = P.y; }
    if (f.sk.chase) { if (!f.tg || f.tg.dead) f.tg = P.tgt && !P.tgt.dead ? P.tgt : nearestMon(7); const g = f.tg, L = g ? Math.hypot(g.x - f.x, g.y - f.y) : 0; if (g && L < 12) { const k = Math.min(1, dt * 5 / Math.max(.01, L)); f.x += (g.x - f.x) * k; f.y += (g.y - f.y) * k; } }
    if ((f.t -= dt) > 0) continue; f.t += f.sk.tick ?? 1; f.n--; if (f.sk.regen && !P.dead) P.hp = Math.min(maxHp(), P.hp + maxHp() * f.sk.regen); fx.push({ k: 'field', id: f.sk.id, x: f.x, y: f.y, r: f.r });
    for (const m of mons) if (!m.dead && Math.hypot(m.x - f.x, m.y - f.y) < f.r + m.d.sz / 80) { if (f.sk.pull) pullTo(m, f.x, f.y, f.sk.pull); hitDot(m, atk() * f.sk.mul * (m.d.boss ? HI_SK.boss : 1), f.sk.col); } if (f.n <= 0) fields.splice(i, 1); }
}
let ctrAt = 0;
/** 반격 태세: 맞으면 가장 가까운 적에게 되갚음 */
function counter() {
  if (!((P.bufs.ctr || 0) > 0) || clock < ctrAt) return; const m = nearestMon(2.6, x => x.st === 'chase'); if (!m) return; ctrAt = clock + FXSK.ctrGap;
  fx.push({ k: 'slash', x: m.x, y: m.y, dir: dirOf(m.x - P.x, m.y - P.y), c: '#d8e4ff', id: 'ctr' }); hitDot(m, atk() * .7 * (m.d.boss ? HI_SK.boss : 1), '#d8e4ff');
}
/** k: 기본 공격의 무기 빠르기 배율. 밀림·타격 멈춤·영혼석 마나도 k 를 곱해, 빠른 무기가 여러 번 때려도 1초에 얻는 것은 같음 */
function hitMon(m: Mon, r: { v: number; cr: boolean }, mel = false, k0 = 1) {
  if (m.dead) return; if (m.ph2 === 1) { shrug(m); return; }
  if ((m.mk || 0) > 0) r = { ...r, v: Math.round(r.v * markMul(m)) };
  if (m.d.boss && P.cls === 'mage') r = { ...r, v: Math.max(1, Math.round(r.v * BOSS.mageRes)) };   // 19 보스 마법 저항
  else if (!m.d.boss && (P.cls === 'archer' || P.cls === 'mage')) r = { ...r, v: Math.max(1, Math.round(r.v * HUNT.rangedHunt)) };   // 62 원거리 사냥 조정
  lose(m, r.v); m.hit = .14; wake(m); P.cT = 6;
  if (!m.d.boss) {   // 뒤로 살짝 밀림
    const dx = m.x - P.x, dy = m.y - P.y, l = Math.hypot(dx, dy) || 1, k = (r.cr ? .3 : .14) * k0, nx = m.x + dx / l * k, ny = m.y + dy / l * k;
    if (!blocked(Math.floor(nx), Math.floor(ny)) && zoneOf(nx, ny) > 0) { m.x = nx; m.y = ny; }
  }
  feel.stop = Math.max(feel.stop, Math.min(.18, (mel ? (r.cr ? .12 : .07) : r.cr ? .075 : .035) * k0));   // 근접 내려치기는 더 길게 박힘   // 타격 정지: 일반타도 짧게 멈춰 '박히는' 느낌
  if (r.cr) fx.push({ k: 'flash' });
  { const s = P.wep ? P.soul.on : '', b = soulLv('b'); if (s === 'r' && r.cr || s === 'g' && mel && Math.random() < .25) fx.push({ k: 'soul', x: m.x, y: m.y, v: s, how: 'hit' }); if (b && Math.random() < SOUL.b.p * k0) { P.mp = Math.min(maxMp(), P.mp + maxMp() * (SOUL.b.mp[0] + SOUL.b.mp[1] * b)); fx.push({ k: 'soul', x: P.x, y: P.y, v: 'b', how: 'hit' }); } }
  fx.push({ k: 'num', x: m.x, y: m.y, s: (r.cr ? '치명 ' : '') + r.v, c: r.cr ? '#ffd24a' : '#ffffff', big: r.cr });
  fx.push({ k: 'hit', x: m.x, y: m.y, c: r.cr ? '#ffd24a' : '#ffe9c0', mk: m.key, big: mel });
  if (m.hp <= 0) kill(m);
}
/** 238 무기 특기의 셈: 몇 번째 공격, 이어 치는 적과 횟수, 쏜 자리 */
const tr = { n: 0, m: null as Mon | null, c: 0, x: 0, y: 0, at: 0 };
export const trait = (): TraitId => traitOf(wepLook(P.wep), cls().proj);
const trFx = (id: TraitId, m: Mon, r = 0) => fx.push({ k: 'trait', id, x: P.x, y: P.y, tx: m.x, ty: m.y, r });
/** 기본 공격 한 번이 닿음(칼은 내려친 순간, 화살·마력탄은 맞은 순간). 특기는 여기서만 */
function strike(m: Mon, k: number, mel: boolean) {
  const id = trait(), T = TRAIT[id], A = atk(); let mul = 1, cp = 0; tr.n++;
  if (id === 'keen') { if (tr.m !== m) { tr.m = m; tr.c = 0; } cp = T.step! * tr.c; if (tr.c < T.max! && ++tr.c === T.max) trFx(id, m); }
  if (id === 'calm') { if (Math.hypot(P.x - tr.x, P.y - tr.y) > .3) { tr.x = P.x; tr.y = P.y; tr.c = 0; } mul += T.step! * tr.c; if (tr.c < T.max! && ++tr.c === T.max) trFx(id, m); }
  if (T.solo) {
    const dx = m.x - P.x, dy = m.y - P.y, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, o = id === 'sweep' ? P : m;
    const L = mons.filter(q => { if (q === m || q.dead) return false; const x = q.x - o.x, y = q.y - o.y, d = Math.hypot(x, y); if (d > T.r! + q.d.sz / 80) return false; const f = x * ux + y * uy; return id === 'blast' || (id === 'sweep' ? f > d * .1 : f > 0 && Math.abs(x * uy - y * ux) < .75); }).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)).slice(0, T.more);
    if (L.length) { trFx(id, m, T.r); for (const q of L) hitMon(q, scaleHit(proll(A, q.d.def), k * T.mul!), mel, k * T.mul!); } else mul += T.solo;
  }
  const def = m.d.def; hitMon(m, heavy(m, scaleHit(proll(A, def, cp), k * mul), k), mel, k);
  if (id === 'flow') for (const s in P.scd) if (P.scd[s] > 0) P.scd[s] = Math.max(0, P.scd[s] - T.step! * k);
  if (T.every && tr.n % T.every === 0 && !m.dead) {
    trFx(id, m); const e = k * T.mul!;
    for (let i = 0; i < (T.more ?? 1); i++) later(id === 'echo' ? .24 : .09 * (i + 1), () => { if (m.dead) return; if (id === 'volley') { shoot(m, 'arrow', 1, 0, undefined, e); proj[proj.length - 1].ex = true; } else hitMon(m, scaleHit(proll(A, m.d.def), e), mel, e); });
  }
}
/** 장검: 가까이서 맞을 때 가끔 쳐내 덜 맞고 되벰 */
function parry(r: { v: number; cr: boolean }) {
  if (trait() !== 'parry') return r; const T = TRAIT.parry; if (clock < tr.at || Math.random() >= T.p!) return r; tr.at = clock + .8;
  const m = P.tgt && !P.tgt.dead && dist(P, P.tgt) < T.r! + P.tgt.d.sz / 40 ? P.tgt : nearestMon(T.r!, x => x.st === 'chase'); if (!m) return r;
  trFx('parry', m); later(.12, () => { if (!m.dead && !P.dead) { const k = T.mul! * wepK(); hitMon(m, scaleHit(proll(atk(), m.d.def), k), true, k); } }); return { ...r, v: Math.max(1, Math.round(r.v * (1 - T.cut!))) };
}
/** 41 사냥 기록판: 이번 접속(또는 초기화 뒤) 처치 경험치·주운 골드·처치 수·장비(등급별). 저장 안 함 */
export const HL = { t: 0, xp: 0, gold: 0, kills: 0, gear: [0, 0, 0, 0, 0, 0] as number[] };
export function hlReset() { Object.assign(HL, { t: 0, xp: 0, gold: 0, kills: 0, gear: [0, 0, 0, 0, 0, 0] }); }
/** 기운(그림·소리)을 고르는 열쇠 */
export const auraKey = (m: Mon) => m.look === 'sg:lord' ? 'sgl' : m.look === 'tb:torven' ? 'tbo' : m.d.boss && m.look ? DEPTH.boss[+m.look.split(':')[0]]?.mk ?? m.key : m.key;
/** 바닥에 알리고 t 초 뒤 터지는 공격 */
export function hazard(m: Mon, x: number, y: number, r: number, t: number, mul: number) { const c = m.d.col, mk = auraKey(m); hazards.push({ x, y, r, t, a: matk(m) * mul, c, mk }); fx.push({ k: 'warn', x, y, r, t, c, mk }); }
/** 221 이 몬스터에서 내가 받을 경험치: 함께 잡은 사람 수로 나눔 */
export const xpOf = (m: Mon) => Math.max(1, Math.round(m.d.xp / (m.xn || 1) * OPB.x * (P.nv ? earlyK(P.lv) : 1)));
function kill(m: Mon) {
  if (isLegend(m.key) && legendRise(m)) return;   // 236 피닉스는 한 번 되살아남
  if (!sharedKill(m)) return;   // 218 함께 사냥: 가족이 혼자 잡은 몬스터
  const xp = Math.round(xpOf(m) * (m.inst || m.tmp ? 1 : starXp())); HL.xp += xp; HL.kills++;
  m.dead = true; m.die = 0; m.resp = m.tmp || m.inst ? 1e9 : m.d.boss ? 120 : 12; feel.stop = Math.max(feel.stop, .04); if (P.tgt === m) P.tgt = null; gainXp(xp); P.kills++; if (!m.d.boss && !m.tmp && !m.inst && zoneOf(m.x, m.y) > 0 && m.d.lv >= P.lv - 6) anchor = { x: m.x, y: m.y };   // 적정 레벨 몬스터를 잡은 곳만 거점
  fx.push({ k: 'die', x: m.x, y: m.y, c: m.d.col, mk: m.key, ak: auraKey(m) });
  const wy = m.look === 'sg:ward' ? 1.5 : 0, sc = () => ({ x: m.x + (Math.random() - .5) * .9, y: m.y + wy + (Math.random() - .5) * .9 });   // 탑 전리품은 밑동 앞에
  if (m.d.gd[1] > 0) loots.push({ ...sc(), gold: m.d.gd[0] + Math.floor(Math.random() * (m.d.gd[1] - m.d.gd[0] + 1)), t: 0, uid: uid++ });
  if (!m.tmp && !m.inst) for (const [d, p] of DROP[m.key]) if (Math.random() < p) { const id = d === 'cpot' ? CPOT[P.cls] : d; loots.push({ ...sc(), id, g: IT[id].k === 'use' ? 0 : rollGrade(m.d.gb ?? (m.d.boss ? 2 : 0)), t: 0, uid: uid++ }); }
  stoneKill(m); if (m.look?.startsWith('tb:')) { tombKill(m); return; }   // 182 지하묘지
  if (isLegend(m.key)) { legendKill(m, (id, g) => loots.push({ ...sc(), id: id === 'cpot' ? CPOT[P.cls] : id, g: g ? rollGrade(g) : 0, t: 0, uid: uid++ })); hooks.event('kill'); return; }   // 236 레전드: 도감·엔딩·의뢰와 따로
  if (m.key === MIMIC) { mimicKill(m, (id, g) => loots.push({ ...sc(), id, g: g ? rollGrade(g) : 0, t: 0, uid: uid++ })); hooks.event('kill'); return; }   // 258
  if (m.fam) { for (const o of mons) if (o.tmp && !o.dead) { o.dead = true; o.die = 0; o.resp = 1e9; } arenaKill(); return; }   // 219 가족 레이드: 이야기·도감·처치 수에 세지 않음
  if (m.look?.startsWith('sg:')) { siegeKill(m); return; }   // 181 공성전: 몸만 빌림
  if (m.look === 'vargos') vargosEnd(m);
  if (m.look === 'vargos' || m.look === 'vpup') return;   // 180 바르고스와 새끼: 몸만 빌림
  if (m.d.boss && m.look) { depthKill(m); return; }   // 지하던전 층 보스: 몸만 빌리므로 도감·엔딩·의뢰에 세지 않음
  if (SUMMON[m.key]) for (const o of mons) if (o.tmp && !o.dead) { o.dead = true; o.die = 0; o.resp = 1e9; }
  legendCount(m); roamCount(m); festKill(m);
  if (!m.tmp && !m.inst) P.dex[m.key] = (P.dex[m.key] || 0) + 1;   // 29 도감(소환수·도전 전장 제외)
  if (m.d.boss && !m.inst && !m.tmp) for (let i = soulBoss(m.key); i > 0; i--) loots.push({ ...sc(), id: 'sshard', g: 0, t: 0, uid: uid++ });   // 178 스피릿 샤드
  if (m.d.boss && m.inst) { const own = AR.mode !== 'rush' && AR.mode !== 'trial' && AR.mode !== 'season'; if (own) { P.boss++; P.bossK[m.key] = (P.bossK[m.key] || 0) + 1; } arenaKill(); depthKill(m); hooks.event('kill', own ? '@' + m.key : undefined); return; }   // 247 전장의 보스는 몸만 빌림: 엔딩·메인 퀘스트에 세지 않음(@: 현상금만). 건틀릿·크루서블은 처치 수·현상금에도 세지 않음
  if (m.d.boss) { P.boss++; P.bossK[m.key] = (P.bossK[m.key] || 0) + 1; hooks.msg(HI_SAY[m.key] ? HI_SAY[m.key] : m.key === 'lich' ? '애쉬 킹 모르반이 재가 되어 흩어졌다! 지하에 빛이 스민다.' : m.key === 'queen' ? '타이드 퀸 세르벨이 물거품으로 사라졌다! 왕궁의 물이 잔잔해진다.' : m.key === 'ignar' ? '엠버 로드 이그나르가 꺼졌다! 심연의 불길이 잦아든다.' : m.key === 'halv' ? '프로스트 킹 할바른의 왕관이 깨졌다! 왕릉의 얼음이 녹기 시작한다.' : m.key === 'aurel' ? '크라운 로드 아우렐이 무너졌다! 잿빛 왕관이 마침내 주인을 찾는다.' : m.key === 'nyx' ? '보이드 드래곤 녹스가 별빛 속으로 흩어졌다! 해안에 새벽이 밝아 온다.' : m.key === 'elion' ? '스타 엠프레스 엘리온이 빛으로 돌아갔다! 신전의 별자리가 다시 돈다.' : m.key === 'orden' ? '오리진 킹 오르덴이 재로 무너졌다! 잿빛 왕관의 저주가 마침내 풀린다.' : m.key === 'solen' ? '선라이즈 로드 솔렌이 무릎을 꿇었다! 왕좌 너머로 진짜 아침이 밝아 온다.' : m.key === 'seraph' ? '헤일로 가디언 세라핀이 고리 속으로 사라졌다! 성소의 빛이 잠잠해진다.' : m.key === 'noera' ? '링 메이커 노에라의 실이 끊어졌다! 구름바다 위로 고리들이 천천히 흩어진다.' : m.key === 'iseren' ? '게이트 키퍼 이세른이 무릎을 꿇었다! 관문 너머로 처음 보는 바람이 불어온다.' : m.key === 'kairen' ? '퍼스트 킹 카이렌이 재로 흩어졌다! 무덤 위 잿빛 왕관이 마침내 빛을 잃는다.' : m.key === 'hesrin' ? '선셋 랜턴 헤스린이 마지막 등불을 내려놓았다! 갈대밭 너머로 첫 별이 돋는다. (7부 1막 끝)' : m.key === 'arven' ? '헤븐 브레스 아르벤이 마지막 바람과 함께 하늘로 흩어졌다! 왕좌 위로 끝없이 맑은 하늘이 열린다.' : m.key === 'urva' ? '썬더 보이스 우르바가 마지막 천둥과 함께 잠잠해졌다! 고개 너머로 비 갠 하늘이 펼쳐진다. (6부 3막 끝)' : m.key === 'tesra' ? '사이클론 아이 테스라가 먹구름과 함께 걷혔다! 협곡 너머로 맑은 하늘이 열린다. (6부 2막 끝)' : m.key === 'eil' ? '윈드 윙 에일이 바람 속으로 흩어졌다! 탑 꼭대기 너머로 새 바람이 분다. (6부 1막 끝)' : m.key === 'orwin' ? '시드 킹 오르윈이 씨앗 속으로 잠들었다! 제단 위로 첫 잎이 하늘을 향해 펼쳐진다.' : m.key === 'veyra' ? '루트 마더 베이라가 땅속 깊이 잠들었다! 골짜기의 풀이 바람에 고개를 든다.' : m.key === 'riel' ? '오로라 세인트 리엘이 빛 속으로 흩어졌다! 대성당의 종이 처음으로 울린다.' : m.key === 'ashara' ? '퍼스트 플레임 아샤라가 잦아들었다! 하늘길 끝에서 오래된 불씨가 조용히 숨을 쉰다.' : m.key === 'velas' ? '사일런트 로드 벨라스가 쓰러졌다! 탑 꼭대기의 꺼진 등불에 다시 불이 붙는다.' : '엠버 와이번 카르각이 쓰러졌다! 협곡에 고요가 찾아온다.', '#ffb070'); fx.push({ k: 'num', x: m.x, y: m.y, s: '보스 처치', c: '#ffb070', big: true }); }
  if (m.key === 'orden' && !P.end2) { P.end2 = 1; P.gold += END2.gold; P.inv.bsw = (P.inv.bsw || 0) + END2.bsw; P.inv.bsa = (P.inv.bsa || 0) + END2.bsa; hooks.msg('2부 「왕관 너머」를 마쳤다!', '#ffd27a'); }   // 25 2부 엔딩
  if (m.key === 'ashara' && !P.end3) { P.end3 = 1; P.gold += END3.gold; P.inv.bsw = (P.inv.bsw || 0) + END3.bsw; P.inv.bsa = (P.inv.bsa || 0) + END3.bsa; hooks.msg('3부 1막 「침묵의 바다」를 마쳤다!', '#ffb070'); }   // 36 3부 1차 엔딩 보상(한 번)
  if (m.key === 'solen' && !P.end4) { P.end4 = 1; P.gold += END4.gold; P.inv.bsw = (P.inv.bsw || 0) + END4.bsw; P.inv.bsa = (P.inv.bsa || 0) + END4.bsa; hooks.msg('3부 2막 「선라이즈 쓰론」을 마쳤다!', '#ffd060'); }   // 48 3부 2막 엔딩 보상(한 번)
  if (m.key === 'noera' && !P.end5) { P.end5 = 1; P.gold += END5.gold; P.inv.bsw = (P.inv.bsw || 0) + END5.bsw; P.inv.bsa = (P.inv.bsa || 0) + END5.bsa; hooks.msg('4부 1막 「빛고리」를 마쳤다!', '#e0f0ff'); }
  if (m.key === 'kairen' && !P.end6) { P.end6 = 1; P.gold += END6.gold; P.inv.bsw = (P.inv.bsw || 0) + END6.bsw; P.inv.bsa = (P.inv.bsa || 0) + END6.bsa; hooks.msg('4부 「먼 땅」을 마쳤다!', '#e8dcc0'); }   // 76 4부 2막 엔딩 보상(한 번)   // 60 4부 1막 엔딩 보상(한 번)
  if (m.key === 'orwin' && !P.end7) { P.end7 = 1; P.gold += END7.gold; P.inv.bsw = (P.inv.bsw || 0) + END7.bsw; P.inv.bsa = (P.inv.bsa || 0) + END7.bsa; hooks.msg('5부 「뿌리」를 마쳤다!', '#d8f0c8'); }   // 90 5부 엔딩 보상(한 번)
  if (m.key === 'arven' && !P.end8) { P.end8 = 1; P.gold += END8.gold; P.inv.bsw = (P.inv.bsw || 0) + END8.bsw; P.inv.bsa = (P.inv.bsa || 0) + END8.bsa; hooks.msg('6부 「바람」을 마쳤다!', '#e0eef8'); }   // 122 6부 엔딩 보상(한 번)
  if (m.inst) { arenaKill(); depthKill(m); }
  hooks.event('kill', m.key);
}
const MOB_RNG_CD = 2.4;
export const dmgStat: Record<string, number> = {};   // 시뮬레이션용: 피해 출처별 누적(보스 평타·소환수 평타·일반 몹·장판·투사체)
function hurtP(r: { v: number; cr: boolean }, src = 'mob') {
  dmgStat[src] = (dmgStat[src] || 0) + r.v;
  if (P.dead) return;
  if ((P.bufs.blink || 0) > 0) return;   // 순간 이동 직후 무적
  if (src !== 'haz' && src !== 'proj') counter();
  if (/^(mob|boss|minion)/.test(src)) r = parry(r);
  if (P.cls === 'knight' && engraved() && Math.random() < EG().block.p) { r = { ...r, v: Math.max(1, Math.round(r.v * EG().block.cut)) }; fx.push({ k: 'num', x: P.x, y: P.y - .3, s: '막기', c: '#ffe08a' }); }   // 막기 각인
  if ((P.bufs.grd || 0) > 0) r = { ...r, v: Math.max(1, Math.round(r.v * (1 - GUARD))) };   // 기사·군주 수호
  if (MODS.hurt < 1) r = { ...r, v: Math.max(1, Math.round(r.v * MODS.hurt)) };   // 260 시즌 타워 가드 카드
  if (petGuard() < 1) r = { ...r, v: Math.max(1, Math.round(r.v * petGuard())) };   // 255 아이언 토터스
  if ((P.bufs.blk || 0) > 0) r = { ...r, v: Math.max(1, Math.round(r.v * (1 - BLOCK))) };   // 56 기사 방패 막기
  if ((P.bufs.msh || 0) > 0) { const c = Math.min(Math.round(r.v * MSHIELD), Math.floor(P.mp)); P.mp -= c; r = { ...r, v: r.v - c }; }   // 마나 보호막
  hooks.sfx('hurt'); P.hp -= r.v; P.hitT = .15; P.cT = 6; fx.push({ k: 'num', x: P.x, y: P.y, s: '-' + r.v, c: '#ff6b6b', big: r.cr });
  if (P.hp <= 0) {
    if (P.auto) { const k = P.tgt && !P.tgt.dead ? P.tgt : nearestMon(3, m => m.st === 'chase'); if (k && !k.d.boss) fearMon(k); }   // 123 자동 사냥: 나를 쓰러뜨린 종류는 잠시 고르지 않음
    P.hp = 0; P.dead = 4; P.path = []; P.tgt = null; hooks.sfx('death');
    const l = Math.floor(need(P.lv) * .05); const x0 = P.xp; P.xp = Math.max(0, P.xp - l); P.dead = deadWait(x0 - P.xp);
    hooks.msg(`쓰러졌다… 경험치 ${l} 손실. ${P.dead > 5 ? '가족이 곁에 오면 일어난다.' : `${depthRise() ? '마지막 횃대' : '마을'}에서 다시 일어난다.`}`, '#ff8080');
  }
}
/* 218 함께 사냥(share.ts)이 쓰는 것 */
export const clockNow = () => clock, killMon = (m: Mon) => { if (!m.dead) kill(m); }, hurtMe = (r: { v: number; cr: boolean }, by: 'mob' | 'boss' = 'mob') => hurtP(r, by), stepTo = (m: Mon, x: number, y: number, dt: number) => mvToward(m, x, y, m.d.spd * CHASE.k * dt * (m.slow > 0 ? .45 : 1)), mobRngCd = MOB_RNG_CD;
/** 시험용: 정한 만큼 때리기 */
/** 246 스킬이 아닌 덤 한 방(크루서블의 번개): 내 공격 k 배 */
export const zap = (m: Mon, k: number) => { if (!m.dead) hitMon(m, scaleHit(proll(atk(), m.d.def), k)); };
export const testHit = (m: Mon, v: number) => hitMon(m, { v, cr: false });
/** 지하던전 함정 피해 */
export const trapHurt = (v: number) => hurtP({ v: Math.max(1, v), cr: false }, 'trap');
/** 몬스터 자리에 아이템 떨구기 */
export const dropAt = (m: { x: number; y: number }, id: string) => { let x = m.x + (Math.random() - .5) * .9, y = m.y + (Math.random() - .5) * .9; if (solidAt(x, y)) { x = m.x; y = m.y; } loots.push({ x, y, id, g: 0, t: 0, uid: uid++ }); };
export function toTown() { fx.push({ k: 'warp', x: P.x, y: P.y }); P.x = START.x; P.y = START.y; P.path = []; P.tgt = null; fx.push({ k: 'warp', x: P.x, y: P.y }); }
export function addGear(id: string, g: number): Gear {
  const x: Gear = { id, e: 0, g }, of = cls().proj as ShotOf | undefined; if (of && canShape(id)) { const s = SHAPES[Math.floor(Math.random() * 3)]; if (shotKind(`${id}~${s}`, of) !== shotKind(id, of)) x.s = s; }   // 239 활·지팡이는 세 모양이 고르게 나옴
  P.gear.push(x); closetSeen(id); P.bestG = Math.max(P.bestG, g); return x;
}
/** 239 낀 활·지팡이의 모양을 바꿈(능력치·강화·각인은 그대로) */
export const SHAPE_DUST = 30;
export function reshape(s: Shape): boolean {
  const no = (t: string) => { hooks.msg(t, '#a99fae'); return false; }, w = P.wep, of = cls().proj as ShotOf | undefined; if (!w || !of || !canShape(w.id)) return no('모양을 바꿀 수 없는 무기다.');
  const k = `${w.id}~${s}`; if (shotKind(k, of) === shotKind(wepLook(w), of)) return false; if (P.dust < SHAPE_DUST) return no(`애쉬 더스트가 부족하다 (${SHAPE_DUST}).`);
  P.dust -= SHAPE_DUST; if (shotKind(k, of) === shotKind(w.id, of)) delete w.s; else w.s = s;
  fx.push({ k: 'enchant', x: P.x, y: P.y, ok: true }); hooks.sfx('gear'); hooks.msg(`${gn(w)} 완성!`, '#ffd27a'); hooks.dirty(); save(); return true;
}

export function useItem(id: string) {
  if (P.dead) return;
  if (AR.mode === 'duel') { if (!P.auto) hooks.msg('대전에서는 물건을 쓸 수 없다.', '#a99fae'); return; }
  if (!(P.inv[id] > 0)) { hooks.msg(`${IT[id].n}이(가) 없다.`, '#a99fae'); return; }
  if ((id === 'red' && P.potCd > 0) || (id === 'blue' && P.bpCd > 0)) return;
  if (id === 'red') { if (P.hp >= maxHp()) return; P.potCd = POT.redCd; const v = Math.round(maxHp() * POT.redPct * MODS.pot); P.hp = Math.min(maxHp(), P.hp + v); fx.push({ k: 'num', x: P.x, y: P.y, s: '+' + v, c: '#7ee08a' }); hooks.event('pot'); hooks.sfx('potion'); }
  else if (id === 'blue') { if (P.mp >= maxMp()) return; P.bpCd = POT.blueCd; P.mp = Math.min(maxMp(), P.mp + POT.blueMp); hooks.event('pot'); hooks.sfx('potion'); }
  else if (IT[id].buf) {   // 14b 가속 물약: 1단끼리는 긴 쪽 하나, 직업 물약은 자기 직업만
    const it = IT[id], b = it.buf!;
    if (it.cls && it.cls !== P.cls) { hooks.msg(`${it.n}은(는) ${CLS[it.cls as ClsId].n} 전용이다.`, '#a99fae'); return; }
    if (b === 'h1' && gearHaste()) { hooks.msg('장비로 이미 가속 중이다.', '#a99fae'); return; }
    if ((P.bufs[b] || 0) >= it.dur!) return;
    P.bufs[b] = it.dur!; fx.push({ k: 'num', x: P.x, y: P.y, s: b === 'h1' ? '가속' : b === 'h2c' ? '시전 ↑' : '공속 ↑', c: it.col, big: true }); hooks.event('pot'); hooks.sfx('potion');
  }
  else if (id === 'poly') { transform(myForm()?.id || ''); return; }
  else if (id === 'sshard') { hooks.msg('가방 창의 스피릿 스톤 탭에서 스피릿 스톤을 빚거나 키운다.', '#b890ff'); return; }
  else if (id === 'dkey' || id === 'ocoin' || id === 'vscale' || DEPTH.relic.includes(id)) { hooks.msg(IT[id].desc!, '#a99fae'); return; }   // 175 지하던전 물건: 가지고만 있음
  else if (id === 'tpt') { hooks.msg('도전 탭의 엠버 타워에서 층을 고른다.', '#a99fae'); return; }
  else if (id === 'ret') { toTown(); hooks.msg('리턴 스크롤의 빛이 몸을 감싼다.', '#d8c8a0'); }
  else if (id === 'sw' || id === 'sa' || id === 'bsw' || id === 'bsa' || id === 'gsw' || id === 'gsa') {
    const bl = id[0] === 'b' || id[0] === 'g', star = id[0] === 'g', slot = id.endsWith('w') ? 'wep' : 'arm', safe = slot === 'wep' ? ENCH.safeW : ENCH.safeA, it = P[slot];
    if (!it) { hooks.msg(`장착한 ${slot === 'wep' ? '무기' : '갑옷'}가 없다.`, '#a99fae'); return; }
    if (it.e >= MAX_E) { hooks.msg(`+${MAX_E} 가 최대 강화다.`, '#a99fae'); return; }
    const nm = IT[it.id].n; hooks.event('enchant');
    const out = (r: 'ok' | 'down' | 'gone') => { fx.push({ k: 'enchant', x: P.x, y: P.y, ok: r === 'ok', r, slot, id: it.id, e: it.e, from }); };   // 194 단계마다 다른 연출
    const from = it.e, log = (r: 'ok' | 'down' | 'gone') => { P.elog.unshift({ n: IT[it.id].n, f: from, r, b: bl }); P.elog.length = Math.min(P.elog.length, ENCH.log); };   // 27 강화 기록
    if (it.e < safe || Math.random() < ENCH.p) { it.e = Math.min(MAX_E, it.e + (star ? starRoll() : 1)); log('ok'); P.maxE = Math.max(P.maxE, it.e); const b = burstOf(it.e, slot, it.id), c = '#' + b.a.toString(16).padStart(6, '0'); hooks.msg(`${nm}이(가) ${b.n}을 낸다 → +${it.e}`, c); out('ok'); fx.push({ k: 'num', x: P.x, y: P.y, s: `+${it.e} 성공`, c, big: true }); }
    else if (bl) { it.e = Math.max(0, it.e - 1); log('down'); hooks.msg(`${nm} 강화 실패 → +${it.e} (증발은 막음)`, '#ffcf7a'); out('down'); fx.push({ k: 'num', x: P.x, y: P.y, s: '−1', c: '#ffcf7a', big: true }); }
    else { log('gone'); hooks.msg(`+${it.e} ${nm}이(가) 강렬하게 빛나더니 증발했다.`, '#ff8080'); out('gone'); P[slot] = null; fx.push({ k: 'num', x: P.x, y: P.y, s: '증발', c: '#ff8080', big: true }); }
  }
  P.inv[id]--; hooks.dirty(); save();
}

/* ---------- 스킬 ---------- */
function nearestMon(r: number, filter?: (m: Mon) => boolean) {
  let best: Mon | null = null, bd = r;
  const w = worldOf(P.y);
  for (const m of mons) { if (m.dead || zoneOf(m.x, m.y) === 0 || worldOf(m.y) !== w || (filter && !filter(m))) continue; const d = dist(P, m); if (d < bd) { bd = d; best = m; } }
  return best;
}
// 투사체 발사(기본 공격·스킬 공용)
function shoot(m: Mon, pk: ProjKind, mul: number, slow = 0, c?: string, k?: number) { proj.push({ x: P.x, y: P.y, z: pk === 'arrow' ? 34 : 40, m, t: 0, pk, mul, slow, c, k }); hooks.sfx(pk === 'arrow' ? 'bow' : pk === 'fire' ? 'cast' : 'zap'); }
const nearPortal = (x: number, y: number, r = 1.6) => portals.some(p => Math.hypot(p.x - x, p.y - y) < r);
const inR = (m: Mon, r: number) => mons.filter(x => !x.dead && zoneOf(x.x, x.y) > 0 && dist(m, x) < r);
// quiet: 자동 시전일 때 실패 메시지 생략
export function useSkill(id: string, quiet = false): boolean {
  if (P.dead) return false;
  const sk = mySkills().find(s => s.id === id); if (!sk) return false;
  const no = (t: string) => { if (!quiet) hooks.msg(t, '#a99fae'); return false; };
  if (P.lv < sk.lv) return no(`${sk.n}은(는) Lv ${sk.lv}부터 쓸 수 있다.`);
  if (!skillReady(id)) return false;
  if (P.mp < sk.mp) return no('마나가 부족하다.');
  const x0 = P.x, y0 = P.y; let lx = 0, ly = 0, m = P.tgt && !P.tgt.dead ? P.tgt : null;
  const range = Math.max(6, cls().range + 2.5), bm = (x: Mon) => x.d.boss && hiSk(sk) ? HI_SK.boss : 1;   // 고레벨 스킬은 보스에게 절반(22)
  if (sk.kind === 'buff') { const bk = sk.buf ?? sk.id; P.bufs[bk] = Math.max(P.bufs[bk] || 0, sk.dur! + (sk.id === 'cry' && engraved() ? EG().lord.cry : 0)); fx.push({ k: 'lvl', x: P.x, y: P.y, c: sk.col, id }); fx.push({ k: 'num', x: P.x, y: P.y, s: sk.buf === 'ctr' ? '반격' : sk.buf === 'fcs' ? '집중' : sk.buf === 'ral' ? '가호' : sk.buf === 'msh' ? '보호막' : sk.buf === 'grd' ? '수호' : sk.buf === 'blk' ? '막기' : sk.buf ? '가속' : '공격 ↑', c: ['ctr', 'fcs', 'ral', 'msh'].includes(sk.buf ?? '') || sk.buf === 'grd' || sk.buf === 'blk' ? sk.col : '#ff8a6a', big: true }); }
  else if (sk.kind === 'blink') {   // 순간 이동·바람 피하기: 가장 가까운 적 반대쪽으로 길이 트인 만큼(최대 4칸) + 잠시 무적
    const e = nearestMon(6); let ux = 0, uy = 1;
    if (e) { const d = Math.max(.01, dist(P, e)); ux = (P.x - e.x) / d; uy = (P.y - e.y) / d; }
    let go = 0, bx = ux, by = uy;   // 뒤가 막혔으면 옆으로 틀어 가장 멀리 트인 쪽
    for (const a of [0, .6, -.6, 1.2, -1.2, 1.6, -1.6]) {
      const c = Math.cos(a), sn = Math.sin(a), vx = ux * c - uy * sn, vy = ux * sn + uy * c;
      let g = 0; for (let s = .25; s <= 4; s += .25) { const qx = P.x + vx * s, qy = P.y + vy * s; if (solidAt(qx, qy) || nearPortal(qx, qy)) break; g = s; }   // 포털 위로는 넘지 않음(넘으면 다른 지역으로 빨려 감)
      if (g > go) { go = g; bx = vx; by = vy; } if (go >= 4) break;
    }
    fx.push({ k: 'warp', x: P.x, y: P.y }); P.x += bx * go; P.y += by * go; P.path = []; P.bufs.blink = sk.dur!; fx.push({ k: 'warp', x: P.x, y: P.y }); hooks.sfx('warp');
  }
  else if (sk.kind === 'heal') { const v = Math.round(maxHp() * sk.mul); P.hp = Math.min(maxHp(), P.hp + v); fx.push({ k: 'heal', x: P.x, y: P.y, c: sk.col }); fx.push({ k: 'num', x: P.x, y: P.y, s: '+' + v, c: '#7fffb0' }); }
  else if (sk.kind === 'aoe') {
    const near = inR(P as unknown as Mon, sk.r!);
    if (!near.length) return no('주변에 적이 없다.');
    P.swing = .35; P.swT = .35; fx.push({ k: 'spin', x: P.x, y: P.y, c: sk.col, r: sk.r, id }); if (sk.also) P.bufs[sk.also[0]] = Math.max(P.bufs[sk.also[0]] || 0, sk.also[1]);
    near.forEach((x, i) => later(.08 + i * .03, () => { if (sk.pull) pullTo(x, P.x, P.y, sk.pull); hitMon(x, proll(atk() * sk.mul * bm(x), x.d.def)); afflict(x, sk); if (id === 'taunt') { x.foe = undefined; x.foeT = sk.weak!; } }));
  } else if (sk.own) {   // 왕의 영토·252 블레이드 스톰·골든 리전: 선 자리
    if (!inR(P as unknown as Mon, sk.r!).length) return no('주변에 적이 없다.');
    P.swing = .35; P.swT = .35; fields.push({ x: P.x, y: P.y, r: sk.r!, t: .3, n: sk.dur!, sk });
  } else if (sk.kind === 'line') {   // 252 대상 쪽으로 곧은 줄
    if (!m) { m = nearestMon(range); if (m) P.tgt = m; } if (!m) return no('대상이 없다.'); if (dist(P, m) > sk.len!) return no('대상이 너무 멀다.');
    P.swing = .4; P.swT = .4; P.dir = dirOf(m.x - P.x, m.y - P.y); const d = Math.max(.01, dist(P, m)), ux = (m.x - P.x) / d, uy = (m.y - P.y) / d, ox = P.x, oy = P.y; lx = ox + ux * sk.len!; ly = oy + uy * sk.len!;
    later(.24, () => { for (const x of mons) { if (x.dead || zoneOf(x.x, x.y) <= 0) continue; const vx = x.x - ox, vy = x.y - oy, al = vx * ux + vy * uy; if (al > -.3 && al < sk.len! + .4 && Math.abs(vx * uy - vy * ux) < sk.r! + x.d.sz / 80) hitMon(x, proll(atk() * sk.mul * bm(x), x.d.def * .6)); } });
  } else if (sk.kind === 'multi') {
    const list = mons.filter(x => !x.dead && zoneOf(x.x, x.y) > 0 && dist(P, x) < range).sort((a, b) => dist(P, a) - dist(P, b)).slice(0, sk.cnt);
    if (!list.length) return no('대상이 없다.');
    P.swing = .3; P.swT = .35; if (!P.tgt || P.tgt.dead) P.tgt = list[0]; P.dir = dirOf(list[0].x - P.x, list[0].y - P.y);
    let lk = { x: P.x, y: P.y }; list.forEach((x, i) => later(i * .09, () => { if (x.dead) return; shoot(x, sk.pk!, sk.mul * bm(x), 0, sk.col); if (id === 'chain') { proj[proj.length - 1].chain = true; fx.push({ k: 'skill', id, x: lk.x, y: lk.y, tx: x.x, ty: x.y }); lk = { x: x.x, y: x.y }; } }));
  } else {
    if (!m) { m = nearestMon(range); if (m) P.tgt = m; }
    if (!m) return no('대상이 없다.');
    if (sk.kind === 'melee' || sk.kind === 'dash') {
      if (sk.kind === 'dash' && dist(P, m) > reach(m) + .5) {   // 돌진 베기: 5.5칸 안이고 길이 트였으면 대상 앞으로 뛰어듦(아니면 걸어가서 벰)
        const d = dist(P, m), go = d - reach(m) * .8, ux = (m.x - P.x) / d, uy = (m.y - P.y) / d;
        let ok = d <= 5.5;
        for (let s = .25; ok && s <= go; s += .25) if (solidAt(P.x + ux * s, P.y + uy * s)) ok = false;
        if (ok) { fx.push({ k: 'warp', x: P.x, y: P.y }); P.x += ux * go; P.y += uy * go; P.path = []; feel.stop = Math.max(feel.stop, .05); }
      }
      if (dist(P, m) > reach(m) + .5) { P.queued = id; return false; }
      const as = spd().as; P.swing = P.swT = ATK.T / as; P.cd = cls().cd / as; P.dir = dirOf(m.x - P.x, m.y - P.y);
      const t = m; later((ATK.HIT - .07) / as, () => hooks.sfx('swing'));
      later(ATK.HIT / as, () => { if (sk.kind === 'melee') fx.push({ k: 'skill', id, x: P.x, y: P.y, tx: t.x, ty: t.y }); fx.push({ k: 'slash', x: t.x, y: t.y, dir: P.dir, c: sk.col, id }); const ex = sk.exec && t.hp < t.mhp * sk.exec ? t.d.boss ? FXSK.execB : FXSK.exec : 1; hitMon(t, proll(atk() * sk.mul * ex * bm(t), t.d.def), true); afflict(t, sk); if (sk.spl) for (const o of mons) if (o !== t && !o.dead && Math.hypot(o.x - t.x, o.y - t.y) < sk.spl[0] + o.d.sz / 80) { hitMon(o, proll(atk() * sk.mul * sk.spl[1] * bm(o), o.d.def)); afflict(o, sk); } });
    } else {
      if (dist(P, m) > range) return no('대상이 너무 멀다.');
      P.swing = .3; P.swT = .35; P.dir = dirOf(m.x - P.x, m.y - P.y);
      if (sk.kind === 'proj') { shoot(m, sk.pk!, sk.mul * bm(m), sk.slow, sk.col); if (sk.dot || sk.drain || sk.stun || sk.weak) proj[proj.length - 1].sk = sk; }
      else if (sk.kind === 'mark') { afflict(m, sk); wake(m); P.cT = 6; }
      else if (sk.kind === 'field') { fields.push({ x: m.x, y: m.y, r: sk.r!, t: .45, n: sk.dur!, sk }); }
      else {   // area: 대상 주변에 잠시 뒤 피해
        const cx = m.x, cy = m.y, st = id === 'meteor' || id === 'storm' || id === 'skyfall' ? 'meteor' : 'rain', bare = id === 'trap' || id === 'cage' || id === 'skyfall';   // 별똥 화살비는 화살비
        if (!bare) { fx.push({ k: 'area', x: cx, y: cy, r: sk.r!, st }); hooks.sfx(st); }
        for (let h = 0; h < (sk.hits ?? 1); h++) later((st === 'meteor' ? .55 : .35) / spd().cs + h * .4, () => { mons.filter(x => !x.dead && Math.hypot(x.x - cx, x.y - cy) < sk.r!).forEach(x => { hitMon(x, proll(atk() * sk.mul * bm(x), x.d.def * .6)); afflict(x, sk); }); if (st === 'meteor' && !bare) fx.push({ k: 'boom', x: cx, y: cy }); });
      }
    }
  }
  if (sk.kind !== 'melee' && id !== 'chain') { const q = ['dash', 'proj', 'area', 'mark', 'field'].includes(sk.kind) && !sk.own ? m ?? P : P; fx.push({ k: 'skill', id, x: x0, y: y0, tx: lx || q.x, ty: ly || q.y, r: sk.r }); }   // 스킬마다의 고유 효과(근접은 닿는 순간, 번개 사슬은 대상마다)
  if (sk.cast) P.castT = CAST_T; P.castId = id; P.skN++;   // 실제로 나갔을 때만 시전 동작(대상이 없어 취소되면 안 함, 12-23)
  P.mp -= sk.mp; P.scd[id] = sk.cd * ((P.bufs.h2c || 0) > 0 ? HASTE.cdM : 1) * (P.cls === 'mage' && engraved() ? EG().mage.cdM : 1); P.queued = ''; hooks.event('skill'); brGain(sk); return true;
}
/** 241 변신 전용 스킬: 변신 중이고 레벨이 되면 배운 것들(센 것부터). 단추는 하나 */
export const formSk = (): FormSkill[] => (P.bufs.form || 0) > 0 && !P.dead ? formSkills(P.cls, P.lv) : [];
/** 지금 나갈 것: 준비된 것 가운데 센 것, 없으면 먼저 돌아올 것 */
export const formSkNext = (): FormSkill | undefined => { const L = formSk(); return L.find(s => skillReady(s.id)) ?? [...L].sort((a, b) => P.scd[a.id] - P.scd[b.id])[0]; };
export function useFormSkill(quiet = false): boolean {
  const s = formSkNext(), no = (t: string) => { if (!quiet) hooks.msg(t, '#a99fae'); return false; }; if (!s || !skillReady(s.id)) return false; if (P.mp < s.mp) return no('마나가 부족하다.');
  const m = P.tgt && !P.tgt.dead ? P.tgt : nearestMon(Math.max(6, cls().range + 2.5)); if (!m || dist(P, m) > (s.at === 'me' ? s.r + m.d.sz / 80 : Math.max(6, cls().range + 2.5))) return no(s.at === 'me' ? '주변에 적이 없다.' : '대상이 없다.');
  P.tgt ??= m; P.dir = dirOf(m.x - P.x, m.y - P.y); P.swing = P.swT = .4; const cx = s.at === 'me' ? P.x : m.x, cy = s.at === 'me' ? P.y : m.y; fx.push({ k: 'fskill', id: s.id, x: cx, y: cy, r: s.r, t: s.lead });
  later(s.lead, () => { for (const x of mons.filter(q => !q.dead && zoneOf(q.x, q.y) > 0 && Math.hypot(q.x - cx, q.y - cy) < s.r + q.d.sz / 80)) { hitMon(x, proll(atk() * s.mul * (x.d.boss ? HI_SK.boss : 1), x.d.def * .6)); if (s.stun && !x.dead) { if (x.d.boss) x.slow = s.stun; else x.stun = s.stun; } } if (s.heal && !P.dead) { const v = Math.round(maxHp() * s.heal); P.hp = Math.min(maxHp(), P.hp + v); fx.push({ k: 'num', x: P.x, y: P.y, s: '+' + v, c: '#7fffb0' }); } });
  P.mp -= s.mp; P.scd[s.id] = s.cd; hooks.event('skill'); return true;
}
// 자동 시전: 회복(체력 50% 미만) → 범위기(적 2마리 이상) → 나머지 공격기(마나 여유 있을 때)
function autoSkills() {
  if (!P.cT || P.cT <= 0) return;
  const list = mySkills().filter(s => P.lv >= s.lv && !P.skOff.includes(s.id) && skillReady(s.id) && P.mp >= s.mp);
  if (P.hp < maxHp() * .5) for (const h of list.filter(s => s.kind === 'heal' || (s.buf === 'blk' && !((P.bufs.blk || 0) > 0)))) if (useSkill(h.id, true)) return;   // 56 기사는 방패 막기   // 회복 기술이 둘이면(마법사 서약·재생) 쓸 수 있는 쪽
  const m = P.tgt && !P.tgt.dead ? P.tgt : null; if (!m) return;
  { const f = formSkNext(); if (f && !P.skOff.includes('form') && skillReady(f.id) && P.mp >= f.mp && (m.d.boss ? m.hp > atk() * 3 : inR(f.at === 'me' ? P as unknown as Mon : m, f.r).length > 1) && useFormSkill(true)) return; }   // 241 보스이거나 둘 이상일 때
  const many = inR(m, 2.6).length;
  for (const s of list) {
    if (s.dot && m.dot || s.stun && !m.d.boss && (m.stun || 0) > 0 || s.mark && ((m.mk || 0) > 0 || !m.d.boss && m.hp < atk() * 3) || s.weak && (m.weak || 0) > 0) continue;   // 이미 걸렸거나 금방 쓰러질 적
    if (s.dot && !m.d.boss && m.hp < atk() * s.mul) continue;
    if (s.exec && s.lv < 200 && m.hp >= m.mhp * s.exec) continue;
    if (s.drain && P.mp > maxMp() * .8) continue;
    if (s.buf === 'ral' && P.hp >= maxHp() * .7) continue;
    if (s.buf === 'ctr' && !m.d.boss && many < 2) continue;
    if (s.kind === 'field' && !m.d.boss && (s.own ? inR(P as unknown as Mon, s.r!).length : many) < 2) continue;
    if (s.own && dist(P, m) > s.r!) continue; if (s.kind === 'field' && fields.some(f => f.sk.id === s.id)) continue;
    if (s.kind === 'blink' && !(P.hp < maxHp() * .4 && inR(P as unknown as Mon, 1.6).length > 0)) continue;
    if (s.id === 'mshield' && P.mp < maxMp() * .5) continue;
    if (s.buf === 'blk' && P.hp >= maxHp() * .7) continue;   // 56 방패 막기: 체력 70% 미만일 때
    if (s.kind === 'heal' || (s.kind === 'buff' && ((P.bufs[s.buf ?? s.id] || 0) > 0 || (s.buf === 'h1' && gearHaste())))) continue;
    const big = m.d.boss && s.lv >= 200;   // 252 큰 기술은 보스 하나에게도 씀
    if (s.kind === 'aoe' && (big ? dist(P, m) > s.r! : inR(P as unknown as Mon, s.r!).length < 2)) continue;
    if (s.kind === 'area' && !big && inR(m, s.r!).length < 2) continue;
    if (s.kind === 'multi' && !big && inR(P as unknown as Mon, 7).length < 2) continue;
    if (s.kind === 'line' && (dist(P, m) > s.len! || !big && inR(P as unknown as Mon, s.len!).length < 2)) continue;
    if (s.kind === 'melee' && dist(P, m) > reach(m) + .5) continue;
    if (s.kind !== 'melee' && dist(P, m) > Math.max(6, cls().range + 2.5)) continue;
    if (s.mp >= 12 && P.mp < s.mp + 10 && s.kind !== 'aoe' && s.kind !== 'area') continue;   // 큰 기술용 마나 남기기
    if (useSkill(s.id, true)) return;
  }
}
// 공격 버튼: 현재 대상 또는 가장 가까운 몬스터
export function attackNearest() {
  if (P.dead) return;
  if (P.tgt && !P.tgt.dead) return;
  const m = nearestMon(Math.max(9, cls().range + 4), x => !(x.d.boss && P.lv < x.d.lv - 4) || x === P.tgt);
  if (m) clickMon(m); else hooks.msg('주변에 몬스터가 없다.', '#a99fae');
}

export function buy(id: string) {
  const it = IT[id];
  if (P.gold < it.price) { hooks.msg('골드가 부족하다.', '#a99fae'); return; }
  P.gold -= it.price;
  if (it.k === 'use') P.inv[id] = (P.inv[id] || 0) + 1; else addGear(id, 0);
  hooks.msg(`${it.n} 구입 (-${it.price} 골드)`, '#e8c15a'); hooks.dirty(); save();
}
/* ---------- 30 장비 분해·제작 ---------- */
export const dustOf = (x: Gear) => Math.max(1, Math.floor(IT[x.id].price / SALV.per * GRADE[x.g || 0].p));
export function salvage(i: number) {
  const x = P.gear[i]; if (!x) return;
  const d = dustOf(x); P.dust += d; P.gear.splice(i, 1); hooks.msg(`${gn(x)} 분해 (+애쉬 더스트 ${d})`, '#c8b8a8'); hooks.dirty(); save();
}
/** 일반·고급 보관 장비 중 각인·강화 안 한 것을 한 번에 분해 */
export function salvageLow(): number {
  let d = 0, n = 0; P.gear = P.gear.filter(x => { if ((x.g || 0) <= 1 && !x.c && !x.e) { d += dustOf(x); n++; return false; } return true; });
  if (n) { P.dust += d; hooks.msg(`${n}개 분해 (+애쉬 더스트 ${d})`, '#c8b8a8'); hooks.dirty(); save(); }
  return n;
}
/** 52 장신구 강화(착용한 반지·목걸이) */
export function accEnchant(k: 'ring' | 'neck'): boolean {
  const x = P[k]; if (!x) return false; const e = x.e || 0;
  if (e >= ACC.max) { hooks.msg('이미 최대 강화(+5)', '#a99fae'); return false; }
  if (P.dust < ACC.dust[e] || P.gold < ACC.gold[e]) { hooks.msg(`애쉬 더스트 ${ACC.dust[e].toLocaleString()} · ${ACC.gold[e].toLocaleString()} 골드가 필요하다.`, '#a99fae'); return false; }
  P.dust -= ACC.dust[e]; P.gold -= ACC.gold[e];
  if (Math.random() < ACC.p[e]) { x.e = e + 1; hooks.msg(`${gn(x)} 강화 성공!`, '#7fd0ff'); hooks.sfx('gear', 2); }
  else hooks.msg(`${IT[x.id].n} +${e + 1} 강화 실패 (장신구는 그대로)`, '#ffcf7a');
  hooks.dirty(); save(); return true;
}
export function craft(id: string): boolean {
  const c = SALV.craft[id]; if (!c) return false;
  if (P.dust < c.dust || P.gold < c.gold) { hooks.msg(`애쉬 더스트 ${c.dust.toLocaleString()} · ${c.gold.toLocaleString()} 골드가 필요하다.`, '#a99fae'); return false; }
  P.dust -= c.dust; P.gold -= c.gold; P.inv[id] = (P.inv[id] || 0) + 1; hooks.msg(`${IT[id].n} 제작!`, '#ffd27a'); hooks.sfx('gear'); hooks.dirty(); save(); return true;
}
export function sell(i: number) {
  const x = P.gear[i]; if (!x) return;
  P.gold += sellVal(x); P.gear.splice(i, 1); hooks.msg(`${gn(x)} 판매 (+${sellVal(x)} 골드)`, '#e8c15a'); hooks.dirty(); save();
}
/** 27 강화 창: 주문서 하나를 쓰면 어떻게 되는지 */
/** 73 쓸 수 있는 가장 높은 모습 */
export const bestForm = () => formList().filter(f => P.lv >= f.lv).at(-1)?.id || '';
/** 240 변신해 본 모습을 도감에(내 직업의 모습만) */
const fdMark = (id: string) => { if (!P.fdx.s.includes(id) && formList().some(f => f.id === id && f.lv <= P.lv)) P.fdx.s.push(id); };
/** 73 변신: 주문서 1장, FORM.time초. 변신 중 다른 모습을 고르면 남은 시간 그대로 모습만 바꿈 */
export function transform(id: string): boolean {
  const f = formFree.on ? formOf(id) : formList().find(x => x.id === id); if (!f) { hooks.msg(formOf(id) ? '내 직업의 모습이 아니다.' : 'Lv 15부터 변신할 수 있다.', '#a99fae'); return false; }
  if (P.lv < f.lv) { hooks.msg(`${josa(f.n, '은')} Lv ${f.lv}부터.`, '#a99fae'); return false; }
  if ((P.bufs.form || 0) > 0) { fdMark(id); if (curForm()?.id !== id) fx.push({ k: 'form', x: P.x, y: P.y, how: 'swap', mon: f.mon }); P.form = id; hooks.msg(`${josa(f.n, '으로')} 바꿨다.`, '#e0a0ff'); hooks.dirty(); save(); return true; }
  if (!((P.inv.poly || 0) > 0)) { hooks.msg('트랜스폼 스크롤이 없다.', '#a99fae'); return false; }
  P.inv.poly--; fdMark(id); P.form = id; P.bufs.form = FORM.time; P.hp = Math.min(P.hp, maxHp());
  hooks.msg(`${josa(f.n, '으로')} 변신했다! (${FORM.time / 60}분)`, '#e0a0ff'); fx.push({ k: 'form', x: P.x, y: P.y, how: 'in', mon: f.mon }); hooks.dirty(); save(); return true;
}
/** 199 풀릴 때의 그림(직접 풀기·시간이 다 됨) */
const formEnd = () => { fx.push({ k: 'form', x: P.x, y: P.y, how: 'out', mon: myForm()?.mon ?? '' }); };
/** 73 변신 풀기(남은 시간 버림) */
export function untransform() { if (!((P.bufs.form || 0) > 0)) return; formEnd(); delete P.bufs.form; P.hp = Math.min(P.hp, maxHp()); hooks.msg('원래 모습으로 돌아왔다.', '#e0a0ff'); hooks.dirty(); save(); }
export function enchInfo(id: string): { slot: 'wep' | 'arm'; e: number; p: number; fail: string } | null {
  if (!['sw', 'sa', 'bsw', 'bsa', 'gsw', 'gsa'].includes(id)) return null;
  const slot = id.endsWith('w') ? 'wep' : 'arm', it = P[slot]; if (!it) return { slot, e: -1, p: 0, fail: '' };
  const safe = it.e < (slot === 'wep' ? ENCH.safeW : ENCH.safeA);
  return { slot, e: it.e, p: it.e >= MAX_E ? 0 : safe ? 1 : ENCH.p, fail: safe ? '' : id[0] === 'b' || id[0] === 'g' ? '−1' : '증발' };
}
export function engrave(): boolean {   // 24 직업 각인: 지금 무기에 직업 옵션
  const no = (t: string) => { hooks.msg(t, '#a99fae'); return false; };
  if (!P.wep) return no('무기가 없다.'); if (P.wep.c) return no('이미 각인한 무기다.');
  if (P.gold < ENGRAVE.gold) return no(`골드가 부족하다 (${ENGRAVE.gold.toLocaleString()}).`);
  if ((P.inv.sw || 0) < ENGRAVE.sw) return no(`웨폰 스크롤 ${ENGRAVE.sw}장이 필요하다.`);
  P.gold -= ENGRAVE.gold; P.inv.sw -= ENGRAVE.sw; P.wep.c = 1;
  fx.push({ k: 'enchant', x: P.x, y: P.y, ok: true }); hooks.sfx('gear'); hooks.msg('무기에 직업 각인을 새겼다!', '#ffd27a'); hooks.dirty(); save(); return true;
}
export function engrave2(): boolean {   // 38 각인 2단계
  const no = (t: string) => { hooks.msg(t, '#a99fae'); return false; };
  if (!P.wep) return no('무기가 없다.'); if (!P.wep.c) return no('먼저 직업 각인을 새겨야 한다.'); if (P.wep.c >= 2) return no('이미 2단계 각인이다.');
  if (P.lv < ENGRAVE2.lv) return no(`Lv ${ENGRAVE2.lv}부터 할 수 있다.`);
  if (P.wep.e < ENGRAVE2.minE) return no(`+${ENGRAVE2.minE} 이상 무기만 할 수 있다.`);
  if (P.gold < ENGRAVE2.gold) return no(`골드가 부족하다 (${ENGRAVE2.gold.toLocaleString()}).`);
  if ((P.inv.bsw || 0) < ENGRAVE2.bsw) return no(`블레스드 웨폰 스크롤 ${ENGRAVE2.bsw}장이 필요하다.`);
  P.gold -= ENGRAVE2.gold; P.inv.bsw -= ENGRAVE2.bsw; P.wep.c = 2;
  fx.push({ k: 'enchant', x: P.x, y: P.y, ok: true }); hooks.sfx('gear'); hooks.msg('각인이 깊어졌다! (2단계)', '#ffd27a'); hooks.dirty(); save(); return true;
}
/* ---------- 217 가족 교환 ---------- */
/** 이 장비가 처음 나오는 몬스터 레벨 − 6(사냥터 입장과 같은 폭). 받은 장비에만 붙임: 스스로 얻은 것은 제한 없음 */
export function gearLv(id: string): number {
  const at = (i: string) => Math.min(...Object.entries(DROP).filter(([, l]) => l.some(d => d[0] === i)).map(([k]) => MD[k]?.lv ?? 999)); let v = at(id);
  if (v > 900) v = Math.max(1, ...Object.keys(IT).filter(i => IT[i].k !== 'use' && IT[i].price <= IT[id].price).map(at).filter(n => n < 900)); return Math.max(1, v - 6);
}
/** 도전 입장·교환 증표는 못 넘김(하루·한 주 제한을 돌아가게 됨) */
const NOTR = ['dkey', 'ocoin', 'vscale', 'sshard'];
export const tradable = (id: string, k: 'gear' | 'item') => Object.hasOwn(IT, id) && (k === 'gear' ? IT[id].k !== 'use' : IT[id].k === 'use' && !NOTR.includes(id) && !/^r(coin|medal|cuff|spore|sigil|slag|crown)$/.test(id));
export const tradeBag: Bag = {
  rec: () => P.trd, can: canSaveNow, save: () => { save(); hooks.dirty(); }, tradable,
  has: o => o.gear.every(x => P.gear.includes(x)) && [...o.items].every(([id, n]) => (P.inv[id] || 0) >= n) && P.gold >= o.gold,
  take: o => { P.gear = P.gear.filter(x => !o.gear.includes(x)); for (const [id, n] of o.items) P.inv[id] -= n; P.gold -= o.gold; },
  give: (o, got) => { for (const x of o.gear) P.gear.push(got ? { ...x, t: Math.max(x.t || 0, gearLv(x.id)) } : { ...x }); for (const [id, n] of o.items) P.inv[id] = (P.inv[id] || 0) + n; P.gold += o.gold; },
};
function canSaveNow() { return canSave(); }
export const tooLow = (x: Gear) => !!x.t && P.lv < x.t;
export function equip(i: number) {
  const x = P.gear[i]; if (!x) return; if (tooLow(x)) { hooks.msg(`가족에게 받은 장비: Lv ${x.t}부터 착용`, '#ff8a7a'); return; }
  const k = IT[x.id].k; if (k === 'use') return;
  const slot = k;
  P.gear.splice(i, 1); const old = P[slot]; if (old) P.gear.push(old); P[slot] = x;
  hooks.msg(`${GRADE[x.g].n} ${gn(x)} 장착`, GRADE[x.g].c); hooks.dirty(); save();
}
// 강화 포함 실효 능력치
const gval = gearValue;
export function equipBest() {
  let n = 0;
  for (const slot of SLOTS) {
    let bi = -1, bv = P[slot] ? gval(P[slot]!) : -1;
    P.gear.forEach((x, i) => { if (IT[x.id].k === slot && gval(x) > bv && !tooLow(x)) { bv = gval(x); bi = i; } });
    if (bi >= 0) { equip(bi); n++; }
  }
  if (!n) hooks.msg('이미 가장 좋은 장비를 착용하고 있다.', '#a99fae');
}
// 컬렉션에 아직 필요한 장비인지
export const colNeed = (x: Gear) => x.e === 0 && COLS.some((c, ci) => c.req.some(([id, g], j) => id === x.id && g === x.g && !P.col.includes(`${ci}:${j}`)));
export function sellBulk(maxG: number) {
  let n = 0, gold = 0;
  for (let i = P.gear.length - 1; i >= 0; i--) { const x = P.gear[i]; if (x.g <= maxG && x.e === 0 && !colNeed(x)) { gold += sellVal(x); P.gear.splice(i, 1); n++; } }
  P.gold += gold; hooks.msg(n ? `장비 ${n}개 일괄 판매 (+${gold.toLocaleString()} 골드) · 컬렉션에 필요한 장비는 남겼다` : '판매할 장비가 없다.', n ? '#e8c15a' : '#a99fae'); hooks.dirty(); save();
}
export function clickMon(m: Mon) { P.tgt = m; P.rp = 0; P.chT = 0; P.npc = false; }
let chBest = Infinity, chTgt: Mon | null = null;   // 쫓는 길이 가장 짧았던 칸 수: 줄어드는 동안은 포기하지 않음
// 자동 사냥이 닿지 못한 몬스터는 잠시 대상에서 뺀다 (몬스터 id → 다시 노릴 수 있는 시각)
const skipMon = new Map<number, number>(); let clock = 0;
/** 자동 사냥 거점: 마지막으로 잡은 몬스터 위치(또는 자동 사냥을 켠 위치). 주변에 몬스터가 없으면 이리로 돌아온다 */
let anchor: { x: number; y: number } | null = null;
// 123 쓰러뜨린 몬스터 종류(key → 그때 내 레벨·다시 노릴 시각). 레벨이 오르거나 5분이 지나면 다시 고른다
// (2026-12-18: Lv 1 자동 사냥이 죽고 살아나서 같은 늑대를 또 쫓다 죽기를 10번 되풀이하던 문제. 퀘스트 대상은 빼지 않음)
const fearK = new Map<string, { lv: number; t: number }>();
function fearMon(m: Mon) { if (inDepth() || inTomb()) return;   // 220 던전은 스스로 고른 층: 피할 종류만 남아 빙빙 돌기만 하던 문제
  fearK.set(m.key, { lv: P.lv, t: clock + 300 }); }
const feared = (m: Mon) => { if (inDepth() || inTomb()) return false; const f = fearK.get(m.key); return !!f && P.lv <= f.lv && clock < f.t && !(m.d.hi !== undefined && m.st === 'chase'); };   // 208 사냥터에 두 종류뿐이라, 달려드는 것까지 피하면 맞기만 함
/** 208 고레벨 몬스터는 내 레벨에 맞춰지므로 레벨 차를 보지 않음(도전판은 늘 +7~+10 이라 자동으로 안 치던 문제) */
const tooHigh = (m: Mon) => m.d.hi === undefined && !!m.d.boss && P.lv < m.d.lv - 4 && !m.fam && !(m.st === 'chase' && inDepth());   // 220 던전 보스가 달려들면 맞섬(피하기만 하며 돌던 문제). 먼저 찾아가지는 않음
const huntable = (m: Mon) => !tooHigh(m) && (m.d.hi !== undefined || !!m.fam || m.d.lv <= P.lv + (inDepth() ? 14 /* 183 지하던전은 층마다 +2: 4층부터 맞기만 하고 싸우지 않던 문제 */ : 4)) && !((skipMon.get(m.id) || 0) > clock) && !feared(m);
/** 후보 중 실제로 걸어갈 칸 수가 가장 짧은 몬스터. 직선으로 가까워도 벽·물 너머라 maxSteps 넘게 돌아가야 하면 잠시 뺀다
 *  (2026-12-12: 직선거리로 고른 벽 너머 몬스터를 6초 쫓다 포기하고 거점으로 돌아가길 되풀이해 1분 넘게 못 잡던 문제) */
function reachMon(cand: Mon[], maxSteps = Infinity): Mon | null {
  let best: Mon | null = null, bn = Infinity;
  for (const m of cand.slice(0, 6)) {
    if (dist(P, m) / 1.42 >= bn) break;   // 대각선 한 칸 ≤ 1.42: 이보다 가까운 길은 더 없음
    const p = findPath(Math.floor(P.x), Math.floor(P.y), Math.floor(m.x), Math.floor(m.y));
    if (!p) { skipMon.set(m.id, clock + 8); continue; }
    if (p.length > maxSteps) continue;   // 183 돌아가야 닿는 가까운 적까지 빼 버려 방 끝으로 걸어가던 문제: 넓게 찾을 때 다시 고름
    if (p.length < bn) { bn = p.length; best = m; }
  }
  return best;
}
const monsIn = (r: number, f: (m: Mon) => boolean) => { const w = worldOf(P.y); return mons.filter(m => !m.dead && zoneOf(m.x, m.y) > 0 && worldOf(m.y) === w && dist(P, m) < r && f(m)).sort((a, b) => dist(P, a) - dist(P, b)); };
/** 주변에 사냥감이 없을 때: 거점으로 복귀 → 가까운 사냥감 쪽으로 이동. 이동을 시작했으면 true */
/** 넉백 등으로 벽 칸에 들어가 길찾기가 막히면 가장 가까운 빈칸으로 옮긴다 */
function unstick(force = false) {
  if (!force && !solidAt(P.x, P.y)) return;
  // 옮길 칸은 사냥터 중심(없으면 마을)까지 길이 이어진 칸이어야 함 (막힌 구석으로 옮기지 않음)
  const z = zoneOf(P.x, P.y), goal = ZONE_POINT[z] || START;
  for (let rr = force ? 0 : 1; rr <= 8; rr++) for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== rr) continue;
    const x = Math.floor(P.x) + dx + .5, y = Math.floor(P.y) + dy + .5;
    if (solidAt(x, y) || worldOf(y) !== worldOf(P.y) || !findPath(Math.floor(x), Math.floor(y), Math.floor(goal.x), Math.floor(goal.y))) continue;
    if (rr > 0) { P.x = x; P.y = y; } P.path = []; return;
  }
}
let idleN = 0;   // 자동 사냥이 할 일을 못 찾은 연속 횟수
// pz: 퀘스트가 정한 사냥터(그 밖의 거점·몬스터로는 가지 않음. 경계 너머 거점과 사냥터를 오가던 왕복)
function seekHunt(pz = 0): boolean {
  if (anchor && (worldOf(anchor.y) !== worldOf(P.y) || (pz && zoneOf(anchor.x, anchor.y) !== pz))) anchor = null;
  if (anchor && dist(P, anchor) > 6 && setPath(anchor.x, anchor.y)) return true;
  anchor = null;   // 거점 근처에 잡을 것이 없으면 거점을 버리고 넓게 찾음(빈 거점으로 되돌아가길 반복하던 문제)
  // 적정 레벨(내 레벨 -6 이상)을 먼저, 없으면 아무 사냥감이나. 같은 조건이면 실제 걸어갈 길이 짧은 순
  const fit = monsIn(60, m => huntable(m) && (!pz || zoneOf(m.x, m.y) === pz)), lvOk = fit.filter(m => m.d.lv >= P.lv - 6);
  const m = reachMon(lvOk) || reachMon(fit.filter(x => !lvOk.includes(x)));
  return !!m && setPath(m.x, m.y);
}
/* ---------- 210 누른 자리 근처에서만 사냥 ---------- */
/** 자동 사냥 자리: 단추를 누른 곳(손으로 옮기면 옮긴 곳). 잡을 때마다 옮겨 가지 않음(한 마리씩 따라가다 맵 끝까지 흘러가던 문제) */
let camp: { x: number; y: number } | null = null;
let manual = false;   // 지금 가는 길을 손으로 정했는지
let ride: Portal | null = null;   // 자동으로 타러 가는 포털. 자동 사냥 중에는 이것(또는 손으로 간 것)만 탐: 지나가다 밟은 포털로 다른 지역에 가던 문제
let hzIn = false;     // 정한 사냥터에 한 번이라도 들어갔는지
const CAMP_R = [12, 18, 26], freeHunt = () => !AR.mode && !inDepth() && !inTomb() && !SS.on;
/** 들판을 돌아다니는 중(도전 전장·던전 밖) */ export const wander = () => freeHunt();
/** 그 레벨에서 나오는 장비 하나(가장 가까운 보스의 전리품에서) */
export function levelGear(lv: number): string { const k = lv >= HI.open ? 'zarveth' : Object.keys(MD).filter(k => MD[k].boss && MD[k].hi === undefined).sort((a, b) => Math.abs(MD[a].lv - lv) - Math.abs(MD[b].lv - lv))[0], L = [...new Set(DROP[k].map(d => d[0]))].filter(id => IT[id] && IT[id].k !== 'use'); return L[Math.floor(Math.random() * L.length)] || ''; }
const here = () => { if (zoneOf(P.x, P.y) > 0) camp = { x: P.x, y: P.y }; };
/** 손으로 정한 길의 끝을 새 사냥 자리로 */
function steer() { manual = true; const e = P.path.at(-1); if (P.auto && freeHunt() && e && zoneOf(e.x, e.y) > 0) { camp = { x: e.x, y: e.y }; offHz(e); } }
/** 정한 사냥터에 왔다가 손으로 나가면 그 사냥터를 풂: 자꾸 되돌아가던 문제 */
function offHz(p: { x: number; y: number }) { const z = zoneOf(p.x, p.y); if (P.hz && hzIn && z > 0 && z !== P.hz) { P.hz = 0; hooks.msg('사냥터를 벗어나 이 근처에서 사냥한다.', '#4fd1a5'); hooks.dirty(); } }
/** 자동으로 정한 길의 끝을 사냥 자리로(마을에서 나갈 때) */
function steerTo() { const e = P.path.at(-1); if (e) camp = { x: e.x, y: e.y }; }
/** 자리 c 에서 가까운 고리부터 사냥감을 찾고, 고리 안에 없으면 자리에서 가장 가까운 것 하나(잡으면 다시 자리 쪽으로). 할 일을 정했으면 true */
function campHunt(c: { x: number; y: number }, pz = 0): boolean {
  const far = (m: Mon) => dist(c, m), all = monsIn(200, m => huntable(m) && (!pz || zoneOf(m.x, m.y) === pz)); let m: Mon | null = null;
  for (const R of CAMP_R) if (m = reachMon(all.filter(o => far(o) < R), R * 1.3 + dist(P, c))) break;   // 벽·물 너머라 멀리 돌아가야 하는 것은 뒤로(가까워 보여도 40칸 밖을 지나가던 문제)
  if (!m && c === camp && mons.some(o => o.dead && nearCamp(o) && huntable(o) && (!pz || o.d.z === pz))) { if (dist(P, c) > 6 && setPath(c.x, c.y)) return true; }   // 곧 다시 나오니 자리로 돌아가며 기다림
  else if (!m && !(m = reachMon(all.filter(o => far(o) < CAMP_R[2])))) { const z = zoneOf(c.x, c.y), out = all.filter(o => far(o) >= CAMP_R[2]).sort((a, b) => +(zoneOf(a.x, a.y) !== z) - +(zoneOf(b.x, b.y) !== z) || far(a) - far(b)); m = out.slice(0, 6).find(o => findPath(Math.floor(P.x), Math.floor(P.y), Math.floor(o.x), Math.floor(o.y))) || null; }
  if (m) { if (dist(P, m) < 11) { clickMon(m); return true; } return setPath(m.x, m.y); }
  if (fearK.size) { fearK.clear(); return false; }   // 220 피하던 것뿐이면 다시 싸움
  for (let i = 0; i < 12; i++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 3, x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (zoneOf(x, y) > 0 && !solidAt(x, y) && !nearPortal(x, y) && setPath(x, y)) return true; }   // 잡을 것이 하나도 없으면 자리 둘레를 돎
  return false;
}
/** 사냥 자리 둘레에서 쓰러진 몬스터는 그 둘레에 다시 나옴: 구역 아무 데나 나와서, 센 캐릭터가 주변을 다 잡으면 빈 자리만 남던 문제 */
const nearCamp = (m: Mon) => P.auto && !!camp && !m.d.boss && !m.inst && !m.tmp && worldOf(m.sy) === worldOf(camp.y) && worldOf(P.y) === worldOf(camp.y) && Math.hypot(m.sx - camp.x, m.sy - camp.y) < CAMP_R[2];
/** 퀘스트 대상이 모두 쓰러져 있으면 가장 먼저 다시 나올 것(살아 있는 것이 있으면 null) */
function lostMon(want: string): Mon | null {
  let b: Mon | null = null; const w = worldOf(P.y);
  for (const m of mons) if (m.key === want && !m.inst && !m.tmp && worldOf(m.sy) === w && !tooHigh(m)) { if (!m.dead) return null; if (!b || m.resp < b.resp) b = m; }
  return b;
}
let lostSay = 0;   // 기다린다고 이미 알린 보스(id)
let bossTgt: Mon | null = null;   // 자동 전투 중 싸우던 보스
function giveUp(m: Mon) { skipMon.set(m.id, clock + 8); P.tgt = null; P.path = []; }
export function clickNpc() { P.tgt = null; P.npc = true; setPath(NPC.x + .8, NPC.y + .8); }
export function clickGround(x: number, y: number) { bossTgt = null; P.tgt = null; P.npc = false; P.queued = ''; if (setPath(x, y)) steer(); }
/** 손으로 고른 몬스터·지점: 자동 사냥 자리도 그리로 */
export function tapMon(m: Mon) { clickMon(m); manual = true; if (P.auto && freeHunt() && zoneOf(m.x, m.y) > 0) { camp = { x: m.x, y: m.y }; offHz(m); } }
export function walkTo(x: number, y: number) { if (!setPath(x, y)) return false; steer(); return true; }

/* ---------- 자동 사냥 / 퀘스트 자동 진행 ---------- */
const ZONE_POINT: Record<number, { x: number; y: number }> = { 1: { x: 30.5, y: 40.5 }, 2: { x: 46.5, y: 40.5 }, 3: { x: 60.5, y: 14.5 }, 4: { x: 66.5, y: 72.5 } };
for (const f of DEPTHS) ZONE_POINT[f.zone] = f.start;
const skipLoot = new Set<number>(), lootT = { uid: 0, t: 0 };
// 자동 사냥: 발밑에 보스 장판 경고가 깔리면 원 밖으로 빠져나감
function dodge() {
  if (P.kite > 0) return false;
  const h = hazards.find(z => Math.hypot(P.x - z.x, P.y - z.y) < z.r + .2);
  if (!h) return false;
  const inAny = (x: number, y: number) => hazards.some(z => Math.hypot(x - z.x, y - z.y) < z.r + .3);
  const a0 = Math.atan2(P.y - h.y, P.x - h.x) || Math.random() * 6.28;
  for (let k = 0; k < 12; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .52, d = h.r + .7, x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d;
    if (!solidAt(x, y) && !inAny(x, y) && worldOf(y) === worldOf(P.y) && setPath(x, y)) { P.kite = .5; return true; }
  }
  return false;
}
/** 53 귀환 직후 물약 보충: 사냥터·퀘스트 자동일 때만. 보충했으면 자동 사냥 유지(사냥터로 다시 걸어감) */
export function refill(): boolean {
  if (P.opt.refill === false || !(P.hz || P.qAuto)) return false;
  const pr = IT.red.price, rp = IT.ret.price; let budget = Math.floor(P.gold * REFILL.budget), rt = 0;
  if ((P.inv.ret || 0) < REFILL.ret && budget >= rp) { rt = REFILL.ret - (P.inv.ret || 0); budget -= rp * rt; }
  const n = Math.min(REFILL.n, Math.floor(budget / pr)); if (n < REFILL.min) return false;
  const hz = P.hz; P.gold -= n * pr + rt * rp; P.inv.red = (P.inv.red || 0) + n; P.inv.ret = (P.inv.ret || 0) + rt;
  hooks.msg(`포션 ${n}개${rt ? '·리턴 스크롤' : ''} 보충 (−${(n * pr + rt * rp).toLocaleString()} 골드). 사냥터로 돌아간다`, '#4fd1a5'); hooks.dirty(); save(); const c = camp; if (hz && !P.qAuto && hzKnown(hz) && P.gold >= hzCost(hz) * 3 && hzGo(hz) && c && zoneOf(c.x, c.y) === hz) camp = c; return true;
}
// 14b 가속 물약 자동 사용(옵션, 기본 끔): 1단은 진한 것부터, 2단은 자기 직업 물약. 다 떨어지면 알림 1회
let hasteWarn = false;
function autoHaste() {
  const use = (ids: string[]) => { const id = ids.find(i => P.inv[i] > 0); if (id) useItem(id); return !!id; };
  let out = false;
  if (!((P.bufs.h1 || 0) > 0) && !gearHaste()) out = !use(['haste2', 'haste']) || out;
  const c = CPOT[P.cls], b = IT[c].buf!;
  if (!((P.bufs[b] || 0) > 0)) out = !use([c]) || out;
  if (out && !hasteWarn) { hasteWarn = true; hooks.msg('가속 포션이 떨어졌다. 상인에게서 살 수 있다.', '#ffb070'); }
  if (!out) hasteWarn = false;
}
/* ---------- 221 파티 자동 사냥: 방장을 따라다니며 같은 몬스터를 침 ---------- */
let folT = 0;
/** 따라갈 방장(없거나 따로 노는 중이면 null) */
const leadOf = () => P.opt.fol !== false && !P.qAuto && freeHunt() ? SH.host : null;
/** 방장이 멀면 하던 것을 놓고 따라감. 다른 지역이면 곁으로(못 가는 곳이면 제자리에서 사냥). true 면 이번 칸은 여기서 끝 */
function followFar(p: { x: number; y: number }, dt: number): boolean {
  const d = dist(P, p); if (worldOf(p.y) !== worldOf(P.y) || d > 45) { if ((folT -= dt) <= 0) { folT = 6; warpTo(p.x, p.y); } return false; }
  if (d < 9 || P.tgt && !P.tgt.dead && dist(P.tgt, p) < 9) return false; const e = P.path.at(-1); P.tgt = null; if (!e || dist(e, p) > 4) setPath(p.x, p.y); return P.path.length > 0;
}
/** 방장 둘레 8칸: 이미 맞고 있는 몬스터 먼저(레벨 차를 보지 않음), 없으면 내 레벨에 맞는 것, 그것도 없으면 곁에 섬 */
function followHunt(p: { x: number; y: number; dead: boolean }) {
  const L = p.dead ? [] : monsIn(16, m => dist(m, p) < 8 && !tooHigh(m) && !((skipMon.get(m.id) || 0) > clock)), hurt = L.filter(m => m.st === 'chase' && m.hp < m.mhp), m = reachMon(hurt) || reachMon(L.filter(huntable));
  if (m) clickMon(m); else if (dist(P, p) > (p.dead ? 1.8 : 3)) setPath(p.x, p.y);
}
function autoHunt(dt: number) {
  if (P.hp < maxHp() * P.opt.hp && (P.inv.red || 0) > 0 && P.potCd <= 0) useItem('red');
  if (P.opt.ret && !(P.inv.red > 0) && P.hp < maxHp() * .3 && P.inv.ret > 0 && zoneOf(P.x, P.y) > 0) { useItem('ret'); if (refill()) return; P.auto = false; P.qAuto = false; hooks.msg('포션이 떨어져 귀환했다. 상인에게 들르자.', '#ffb070'); hooks.dirty(); return; }
  if (P.mp < 12 && (P.inv.blue || 0) > 0 && P.bpCd <= 0 && P.cT > 0) useItem('blue');
  if (P.opt.haste && zoneOf(P.x, P.y) > 0) autoHaste();
  unstick();
  if (dodge()) return;
  // 보스를 치는 중 소환수가 붙으면 소환수부터 정리
  if (P.tgt?.d.boss) { bossTgt = P.tgt; const mi = nearestMon(2.2, m => !!m.tmp); if (mi) clickMon(mi); }
  // 소환수를 정리했거나 물러나며 대상을 놓쳤으면 싸우던 보스로 돌아감(원거리 직업이 보스를 버리고 떠나던 문제)
  if (bossTgt && (bossTgt.dead || dist(P, bossTgt) > 16)) bossTgt = null;
  if (P.auto && bossTgt && (!P.tgt || P.tgt.dead)) clickMon(nearestMon(2.2, m => !!m.tmp) || bossTgt);   // 붙은 소환수 먼저, 없으면 보스
  if (siegeIn() && P.tgt === SS.lord) { P.tgt = bossTgt = null; P.path = []; } if (siegeIn() && !P.tgt) { if (!P.path.length) { const g = siegeGoal(); setPath(g.x, g.y + 5); } return; }
  if (roamHold()) { P.tgt = null; return; }   // 258 별을 주우러 감
  if (SS.def && SS.on && (!P.tgt || P.tgt.dead)) { const m = siegeFoe(); if (m) clickMon(m); }
  // 182 자리에서 멀어져 돌아가는 몬스터는 쫓지 않음: 때리면 다시 쫓아오고 또 돌아가며 피가 차서 끝없이 되풀이되던 문제(활)
  if (P.tgt && !P.tgt.dead && P.tgt.st === 'home' && !P.tgt.d.boss) giveUp(P.tgt);
  autoSkills();
  const free = freeHunt(); if (P.hz && zoneOf(P.x, P.y) === P.hz) hzIn = true;
  if (input.kx || input.ky || input.hold) { manual = true; if (free && !P.qAuto) { if (input.hold && !P.tgt) steer(); else if (!input.hold) here(); } }
  const fo = leadOf(); if (fo && !input.kx && !input.ky && !input.hold && !manual && followFar(fo, dt)) return;
  if (input.kx || input.ky || input.hold || P.npc || (P.tgt && !P.tgt.dead)) return;
  P.autoT -= dt; if (P.autoT > 0) return; P.autoT = .3;
  if (!P.path.length) {
    if (manual && free) offHz(P);
    manual = false; ride = null;
  }
  const near = fo && worldOf(fo.y) === worldOf(P.y) && dist(P, fo) <= 45 ? fo : null, plan = near ? null : P.qAuto ? hooks.plan() : P.hz && !AR.mode && !inDepth() && !inTomb() ? hzPlan() : null;
  if (plan?.k === 'talk') { clickNpc(); return; }
  if (plan?.k === 'zone' && zoneOf(P.x, P.y) !== plan.z) { 
    // 188 가는 길에 따라붙은 적과는 싸우고, 구역 지점에 닿았는데 아직 그 구역이 아니면 그 구역 사냥감 쪽으로 (제자리에 서서 맞기만 하던 문제)
    const c = nearestMon(2.6, m => m.st === 'chase' && huntable(m)); if (c) { P.path = []; clickMon(c); return; }
    if (!P.path.length) { const zp = ZONE_POINT[plan.z]; if (!zp || dist(P, zp) < 1.5 || !setPath(zp.x, zp.y)) seekHunt(plan.z); }
    return;
  }
  let want = plan?.k === 'kill' ? plan.key : null;
  if (plan && P.qAuto) camp = null;   // 퀘스트를 끄면 그때 선 자리가 새 자리
  // 210 퀘스트 대상이 쓰러져 없으면: 서 있지 말고 다시 나올 자리로 가서 그 둘레를 사냥
  const lost = want && free ? lostMon(want) : null;
  if (lost) {
    want = null; const town = zoneOf(P.x, P.y) === 0; if (lost.d.boss && lostSay !== lost.id) { lostSay = lost.id; hooks.msg(`${lost.d.n} 다시 나올 때까지 근처에서 사냥`, '#ffd27a'); }
    if (dist(P, { x: lost.sx, y: lost.sy }) > (lost.resp < 8 ? 6 : CAMP_R[2] + 4) || town) {
      const c = nearestMon(2.6, m => m.st === 'chase' && huntable(m)); if (c) { P.path = []; clickMon(c); return; }
      if (P.path.length || setPath(lost.sx, lost.sy)) return;
    }
  } else if (want) lostSay = 0;
  // 퀘스트 대상이 멀리 있으면 그쪽으로 이동
  const wantF = (m: Mon) => m.key === want && !tooHigh(m) && !((skipMon.get(m.id) || 0) > clock);
  if (want && !monsIn(11, wantF).length) {
    if (!P.path.length) {
      const far = reachMon(monsIn(200, wantF));   // 길이 이어진 것 중 가장 가까운 것(닿을 수 없는 대상 옆에서 멈춰 있던 문제)
      if (far) setPath(far.x, far.y);
      else {   // 다른 층에 있으면 그 층 쪽으로 가는 포털로 (층 순서: 지상 0 → 지하 1 → 2장 2 → 3장 3, 전장 제외)
        const tw = mons.find(m => m.key === want && !m.inst && !m.tmp && routeOf(m.y) >= 0), w = routeOf(P.y), goal = tw ? routeOf(tw.y) : w, step = w < 0 ? 0 : Math.sign(goal - w);
        const po = portals.find(q => routeOf(q.y) === w && routeOf(q.to.y) === w + step);
        if (P.qAuto && tw && Math.abs(goal - w) > 1 && questWarp(zoneOf(tw.sx, tw.sy))) return;
        if (po && step && po.lv <= P.lv) { if (setPath(po.x, po.y)) ride = po; }
        else if (P.qAuto) hooks.short(step && po ? po.lv : tw?.d.boss ? tw.d.lv - 4 : 0);   // 188 레벨이 모자라 갈 수 없으면 서 있지 말고 수련
      }
    }
    return;
  }
  // 마을 안: 퀘스트 진행이면 첫 사냥터로, 일반 자동 사냥이면 거점·가까운 사냥감으로 (예전에는 제자리에 멈춤)
  if (near && zoneOf(P.x, P.y) === 0) { if (!P.path.length) followHunt(near); return; }
  if (zoneOf(P.x, P.y) === 0) { if (!P.path.length) { if (P.qAuto) { const zp = ZONE_POINT[1]; setPath(zp.x, zp.y); } else if (!(camp && worldOf(camp.y) === worldOf(P.y) && setPath(camp.x, camp.y)) && seekHunt()) steerTo(); } return; }
  let bl: Loot | null = null, bd = cls().range ? 7 : 4;   // 원거리 직업은 멀리 떨어진 전리품도 주우러 감
  if (!petOn()) for (const l of loots) { if (skipLoot.has(l.uid)) continue; const d = dist(P, l); if (d < bd) { bd = d; bl = l; } }
  if (bl) {
    // 갈 수 없거나 3초 안에 못 줍는 전리품은 포기
    if (lootT.uid !== bl.uid) { lootT.uid = bl.uid; lootT.t = 0; } lootT.t += .3;
    if (lootT.t > 3 || (!P.path.length && !setPath(bl.x, bl.y))) skipLoot.add(bl.uid);
    return;
  }
  // 183 걸어가는 길에 따라붙은 적은 지나치지 않고 싸움
  if (P.path.length) { const c = want ? null : nearestMon(2.6, m => m.st === 'chase' && huntable(m)); if (c) { P.path = []; clickMon(c); } return; }
  if (near) { followHunt(near); return; }
  const pz = plan?.k === 'zone' ? plan.z : 0;
  if (lost || free && !(P.qAuto && plan)) {   // 210 누른 자리(또는 보스 자리) 근처에서만
    if (!lost && (!camp || worldOf(camp.y) !== worldOf(P.y) || pz && zoneOf(camp.x, camp.y) !== pz)) here();
    if (campHunt(lost ? { x: lost.sx, y: lost.sy } : camp!, pz)) { idleN = 0; return; }
    if (++idleN >= 10) { idleN = 0; unstick(true); } return;
  }
  const bm = reachMon(monsIn(11, m => (want ? wantF(m) : huntable(m) && (!pz || zoneOf(m.x, m.y) === pz))), want ? Infinity : 18);   // 퀘스트 대상이 아니면 레벨 +4 이하만
  if (bm) { idleN = 0; clickMon(bm); return; }
  if (SS.on) { const g = siegeGoal(); if (dist(P, g) > 1.4) setPath(g.x, g.y); return; }   // 181 다음 자리(탑·왕좌)로
  if (inTomb()) { const g = tombGoal(); if (g && dist(P, g) > 1.4) setPath(g.x, g.y); return; }   // 182 다음 방으로
  if (!want && seekHunt(pz)) { idleN = 0; return; }   // 무작위로 떠돌다 사냥터를 벗어나 멈추던 문제 수정
  const z = zoneOf(P.x, P.y);
  for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, x = P.x + Math.cos(a) * 6, y = P.y + Math.sin(a) * 6; if (zoneOf(x, y) === z && !solidAt(x, y) && setPath(x, y)) { idleN = 0; return; } }
  // 막힌 구석에 갇혀 3초 넘게 아무것도 못 하면 길이 이어진 칸으로 빠져나옴
  if (++idleN >= 10) { idleN = 0; unstick(true); }
}
// 26 사냥터 안내: 구역별 몬스터 레벨 폭(보스·도전 전장 제외)
export function huntZones(): { z: number; lo: number; hi: number; keys: string[] }[] {
  const out: Record<number, { z: number; lo: number; hi: number; keys: string[] }> = {};
  for (const [k, d] of Object.entries(MD)) { if (d.boss || !d.z || d.z === 8) continue; const o = out[d.z] ??= { z: d.z, lo: 999, hi: 0, keys: [] }; o.lo = Math.min(o.lo, d.lv); o.hi = Math.max(o.hi, d.lv); o.keys.push(k); }
  return Object.values(out).sort((a, b) => a.lo - b.lo || a.z - b.z);
}
export const hzFit = (h: { lo: number; hi: number }) => P.lv >= h.lo - 2 && P.lv <= h.hi + 4;   // 추천: 몬스터 레벨 −2 ~ +4
function hzPlan(): { k: 'zone'; z: number } | { k: 'kill'; key: string } | null {
  if (zoneOf(P.x, P.y) === P.hz) return { k: 'zone', z: P.hz };
  const h = huntZones().find(x => x.z === P.hz); if (!h) return null;
  const key = h.keys.sort((a, b) => MD[a].lv - MD[b].lv)[0]; return { k: 'kill', key };   // 가는 길은 퀘스트 이동(포털 넘기)을 그대로 씀
}
/* 184 바로 이동: 뒤쪽 사냥터까지 3분 넘게 걷기만 하던 문제 */
/** 가 본 사냥터인지(예전 저장본은 도감의 처치 기록으로 앎) */
export const hzKnown = (z: number) => P.zs.includes(z) || z >= 60 && P.lv >= hiOpen(z) || Object.entries(MD).some(([k, d]) => d.z === z && P.dex[k] > 0);
export const hzCost = (z: number) => { const h = huntZones().find(x => x.z === z); return h ? HZGO.base + HZGO.lv * h.lo : 0; };
/** 내릴 자리: 사냥감이 가까이 있되 바로 붙지 않는 칸 */
function hzSpot(z: number): { x: number; y: number } | null {
  const L = mons.filter(m => !m.inst && !m.tmp && zoneOf(m.sx, m.sy) === z), T = L.filter(m => !m.d.boss); let best: { x: number; y: number } | null = null, bq = -1;
  for (const m of T.slice(0, 12)) for (let a = 0; a < 8; a++) {
    const x = Math.floor(m.sx + Math.cos(a / 4 * Math.PI) * 5.5) + .5, y = Math.floor(m.sy + Math.sin(a / 4 * Math.PI) * 5.5) + .5; if (zoneOf(x, y) !== z || solidAt(x, y) || nearPortal(x, y)) continue;
    const q = Math.min(...L.map(o => Math.hypot(o.x - x, o.y - y) - (o.d.boss ? 6 : 0)), 6); if (q > bq && findPath(Math.floor(x), Math.floor(y), Math.floor(m.sx), Math.floor(m.sy))) { bq = q; best = { x, y }; } if (bq >= 5) return best;
  }
  return best ?? (T[0] ? { x: T[0].sx, y: T[0].sy } : null);
}
/** 188 퀘스트 자동: 두 지역 넘게 떨어진 곳이 가 본 곳이면 같은 값을 내고 바로(뒤쪽 장은 걷기만 7분) */
function questWarp(z: number): boolean {
  const c = hzCost(z); if (!c || P.gold < c * 3 || !hzKnown(z)) return false; const at = hzSpot(z); if (!at) return false;
  P.gold -= c; fx.push({ k: 'warp', x: P.x, y: P.y }); P.x = at.x; P.y = at.y; P.path = []; bossTgt = null; portalCd = 1.5; fx.push({ k: 'warp', x: P.x, y: P.y }); hooks.sfx('portal'); hooks.msg(`퀘스트 사냥터로 바로 이동했다 (−${c.toLocaleString()} 골드)`, '#4fd1a5'); return true;
}
export function hzGo(z: number): boolean {
  const c = hzCost(z), at = !P.dead && !AR.mode && c && hzKnown(z) ? hzSpot(z) : null; if (!at) { if (AR.mode) hooks.msg('지금 하는 도전을 마친 뒤에 이동할 수 있다.', '#ff8a7a'); return false; }
  if (P.gold < c) { hooks.msg(`골드가 모자란다 (${c.toLocaleString()} 필요)`, '#ff8a7a'); return false; }
  P.gold -= c; fx.push({ k: 'warp', x: P.x, y: P.y }); P.x = at.x; P.y = at.y; P.path = []; P.tgt = bossTgt = null; P.npc = false; portalCd = 1.5; fx.push({ k: 'warp', x: P.x, y: P.y }); hooks.sfx('portal'); P.auto = false; setHunt(z); anchor = { x: P.x, y: P.y }; here(); return true;
}
/** 216 가족 곁으로: 걸어서 갈 수 있는 곳 가운데 마을과 가 본 사냥터만(바로 이동과 같은 규칙, 값은 안 받음). 못 가면 까닭 */
export function warpTo(tx: number, ty: number): string {
  if (P.dead) return '쓰러져 있을 때는 갈 수 없다.'; if (AR.mode) return '지금 하는 도전을 마친 뒤에 갈 수 있다.';
  const z = zoneOf(tx, ty), h = huntZones().find(x => x.z === z); if (z !== zoneOf(START.x, START.y)) { if (!h || routeOf(ty) < 0) return '걸어서만 갈 수 있는 곳에 있다.'; if (P.lv < h.lo - 6) return `Lv ${h.lo - 6}부터 갈 수 있는 곳에 있다.`; if (!hzKnown(z)) return '아직 가 보지 않은 곳에 있다.'; }
  for (const r of [1.5, 1, 2.5, 3.5]) for (let a = 0; a < 8; a++) {
    const x = Math.floor(tx + Math.cos(a / 4 * Math.PI) * r) + .5, y = Math.floor(ty + Math.sin(a / 4 * Math.PI) * r) + .5; if (solidAt(x, y) || nearPortal(x, y) || zoneOf(x, y) !== z || !findPath(Math.floor(x), Math.floor(y), Math.floor(tx), Math.floor(ty))) continue;
    fx.push({ k: 'warp', x: P.x, y: P.y }); P.x = x; P.y = y; P.path = []; P.tgt = bossTgt = null; P.npc = false; P.qAuto = false; portalCd = 1.5; anchor = { x, y }; fx.push({ k: 'warp', x, y }); hooks.sfx('portal'); hooks.dirty(); return '';
  }
  return '설 자리가 없다.';
}
export function setHunt(z: number) {
  if (z && (inDepth() || inTomb()) && !P.dead) { toTown(); portalCd = 1.5; }   // 184 던전·묘지에는 걸어 나가는 길이 없어 영영 도착하지 못하던 문제: 먼저 마을로
  P.hz = 0; hzIn = false; if (z) { P.qAuto = false; if (!P.auto) toggleAuto(); P.hz = z; hooks.msg(`사냥터를 정했다: 그곳으로 가서 자동 사냥한다.`, '#4fd1a5'); } hooks.dirty(); save();
}
export function toggleAuto() {
  P.auto = !P.auto; if (P.auto && !P.tgt) P.path = [];
  if (P.auto && zoneOf(P.x, P.y) > 0) { anchor = { x: P.x, y: P.y }; if (freeHunt()) { here(); if (P.hz && zoneOf(P.x, P.y) !== P.hz) P.hz = 0; } }   // 210 예전에 정해 둔 사냥터로 떠나지 않고 누른 자리에서(마을에서 누르면 정한 사냥터로)
  if (!P.auto) P.qAuto = false; P.autoT = 0; hooks.msg(P.auto ? '자동 사냥 시작: 이 근처에서 사냥한다.' : '자동 사냥 종료', P.auto ? '#4fd1a5' : '#a99fae'); hooks.dirty(); }
export function startQuestAuto() {
  if (AR.mode) { hooks.msg('지금 하는 도전을 마친 뒤에 할 수 있다.', '#ff8a7a'); return; }
  if ((inDepth() || inTomb()) && !P.dead) { toTown(); portalCd = 1.5; }   // 188 던전·묘지에는 퀘스트로 가는 길이 없어 서 있던 문제: 먼저 마을로
  P.auto = true; P.qAuto = true; P.autoT = 0; P.tgt = null; P.path = []; hooks.msg('퀘스트 자동 진행 시작', '#ffd27a'); hooks.dirty(); }

let regen = 0, portalCd = 0, stepD = 0;
function usePortal(po: Portal) {
  portalCd = 1.5;
  if (P.lv < po.lv) { hooks.msg(`${po.n}: Lv ${po.lv} 이상만 들어갈 수 있다.`, '#ff8a7a'); P.path = []; return; }
  hooks.sfx('portal'); fx.push({ k: 'warp', x: P.x, y: P.y });
  P.x = po.to.x; P.y = po.to.y; P.path = []; P.tgt = null; P.npc = false; if (po.y < 80 && !po.say) P.dun = true;
  fx.push({ k: 'warp', x: P.x, y: P.y }); hooks.msg(po.say ? po.say : po.y < 80 ? '차가운 바람과 함께 애쉬 던전으로 내려왔다.' : '지상으로 올라왔다.', '#c8a8ff');
}
function upPlayer(dt: number) {
  const sp = spd(); if ((P.bufs.ral || 0) > 0 && !P.dead) { P.hp = Math.min(maxHp(), P.hp + maxHp() * .04 * dt); for (const u of band) if (!u.down) u.hp = Math.min(u.mhp, u.hp + u.mhp * .04 * dt); }
  P.potCd -= dt; P.bpCd -= dt; for (const k in P.scd) P.scd[k] -= dt;
  if (P.dead) { if (P.auto) { if (P.qAuto) hooks.fell(); P.auto = false; P.qAuto = false; hooks.msg('쓰러져서 자동 사냥이 꺼졌다.', '#a99fae'); hooks.dirty(); } P.dead -= dt; if (P.dead <= 0) { P.dead = 0; const rise = depthRise(); if (rise) { P.x = rise.x; P.y = rise.y; P.path = []; P.tgt = null; } else toTown(); P.hp = Math.round(maxHp() * .7); P.mp = maxMp(); } return; }
  P.cd -= dt; for (const k in P.bufs) if ((P.bufs[k] -= dt) <= 0) { if (k === 'form') formEnd(); delete P.bufs[k]; } P.swing = Math.max(0, P.swing - dt); P.hitT -= dt; P.castT -= dt * sp.cs; P.slowT -= dt; P.cT -= dt; P.mv = false;
  const mvK = sp.mv * armMv() * RIDE.k, SPD = MOVE.base * mvK;   // 걷기 주기 WALK_T 와 보폭이 맞는 속도(기본 3.5), 가속 시 걷기 재생도 같은 배율
  if (input.kx || input.ky) {
    P.path = []; P.tgt = null; P.npc = false;
    let wx = input.kx + input.ky, wy = input.ky - input.kx; const l = Math.hypot(wx, wy); wx /= l; wy /= l;
    const kk = Math.min(1, Math.hypot(input.kx, input.ky));
    step(wx * SPD * kk * dt, wy * SPD * kk * dt); P.dir = dirOf(wx, wy); P.mv = true;
  } else {
    if (input.hold && !P.tgt) { input.holdT -= dt; if (input.holdT <= 0) { input.holdT = .2; setPath(input.hold.x, input.hold.y); } }
    const m = P.tgt;
    P.kite -= dt; P.kiteCd -= dt;
    // 원거리 직업 자동 사냥: 붙은 적에게서 한 걸음 물러남
    if (P.auto && cls().range && P.kiteCd <= 0 && m && !m.dead && dist(P, m) < 1.3 && m.st === 'chase') {
      P.kiteCd = 2.6; const dx = P.x - m.x, dy = P.y - m.y, l = Math.hypot(dx, dy) || 1;
      for (const a of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8, 2.3, -2.3]) { const c = Math.cos(a), sn = Math.sin(a), vx = (dx * c - dy * sn) / l, vy = (dx * sn + dy * c) / l, tx = P.x + vx * 3, ty = P.y + vy * 3; const hb = bossTgt && !bossTgt.dead && bossTgt.st === 'chase' ? bossTgt : m; if (Math.hypot(tx - hb.sx, ty - hb.sy) > (hb.d.boss ? 6.5 : 9)) continue; /* 182·183 제 구역 밖으로 끌어내면 돌아가 피를 다 채움 */ if (!solidAt(tx, ty) && zoneOf(tx, ty) > 0 && !nearPortal(tx, ty) && setPath(tx, ty)) { P.kite = .8; break; } }
    }
    if (m && !m.dead && P.kite <= 0) {
      const r = reach(m);
      if (dist(P, m) > r) {
        P.rp -= dt; P.chT += dt;
        if (P.rp <= 0 || !P.path.length) { P.rp = .35; if (!setPath(m.x, m.y) && P.auto) giveUp(m); }
        if (chTgt !== m) { chTgt = m; chBest = Infinity; }
        if (P.path.length < chBest - .5) { chBest = P.path.length; P.chT = 0; }
        if (P.auto && P.chT > 4) giveUp(m);   // 4초 동안 길이 줄지 않으면(제자리·뒤로 밀림) 다른 몬스터로. 멀어도 다가가는 중이면 계속
      }
      else {
        P.path = []; P.chT = 0; chBest = Infinity; P.dir = dirOf(m.x - P.x, m.y - P.y);
        const c = cls();
        if (P.queued && skillReady(P.queued)) { if (!useSkill(P.queued, true)) P.queued = ''; }   // 238 닿았는데도 못 쓰면(마나 부족 등) 예약을 풂: 안 풀면 몬스터 옆에 서서 기본 공격도 안 했음
        else if (P.cd <= 0) {
          const k = wepK();
          P.cd = c.cd * k / sp.as; P.swing = P.swT = (c.proj ? SHOT_LEAD.T * drawK(k) : ATK.T * k) / sp.as;
          if (c.proj) { const pk = c.proj; later(SHOT_LEAD.at * drawK(k) / sp.as, () => { if (!m.dead && P.tgt === m) shoot(m, pk, 1, 0, undefined, k); }); }
          else { later(Math.max(0, ATK.HIT * k - .07) / sp.as, () => hooks.sfx('swing')); later(ATK.HIT * k / sp.as, () => { if (!m.dead && P.tgt === m) strike(m, k, true); }); }
        }
      }
    }
    if (P.path.length && !(P.auto && (trapWait(P.path[0].x, P.path[0].y) || tombWait(P.path[0].x, P.path[0].y)))) {   // 자동: 솟은 가시 앞에서 기다림
      const w = P.path[0], dx = w.x - P.x, dy = w.y - P.y, d = Math.hypot(dx, dy), s = SPD * dt;
      if (d <= s) { P.x = w.x; P.y = w.y; P.path.shift(); } else { P.x += dx / d * s; P.y += dy / d * s; }
      if (d > .01) P.dir = dirOf(dx, dy); P.mv = true;
    }
  }
  if (P.mv) P.walk += dt * mvK;
  if (P.auto) autoHunt(dt);
  if (P.npc && dist(P, NPC) < 1.5) { P.npc = false; P.path = []; hooks.event('talk'); if (!P.qAuto) hooks.shop(); }
  for (let i = loots.length - 1; i >= 0; i--) if (dist(P, loots[i]) < .6) pickLoot(i);
  portalCd -= dt;
  const fighting = P.auto && P.tgt && !P.tgt.dead && P.cT > 0;   // 자동 사냥 전투 중에는 포털을 타지 않음(물러나다 보스 옆 포털로 빨려 가던 문제, 22)
  if (!fighting) for (const po of portals) if (portalCd <= 0 && !(P.qAuto && routeOf(po.to.y) < 0) && (!P.auto || manual || ride === po) && Math.hypot(P.x - po.x, P.y - po.y) < .55) usePortal(po);
  const z = zoneOf(P.x, P.y); if (z !== P.zone) { P.zone = z; if (!P.zs.includes(z)) P.zs.push(z); hooks.zone(z); }
  regen += dt;
  if (regen >= 1) {
    regen = 0; const town = P.zone === 0;
    const mk = (P.cls === 'mage' && engraved() ? EG().mage.mp : 1) * (1 + soulLv('b') * SOUL.b.re);   // 마도서 각인
    if (P.cT <= 0 || town) { P.hp = Math.min(maxHp(), P.hp + maxHp() * (town ? .08 : .025)); P.mp = Math.min(maxMp(), P.mp + maxMp() * (town ? .1 : .04) * mk); }
    else P.mp = Math.min(maxMp(), P.mp + (1 + P.lv * .1) * mk);
  }
}
export function mvToward(m: Mon, tx: number, ty: number, s: number) {
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy); if (d < .01) return true;
  const k = Math.min(s, d) / d, nx = m.x + dx * k, ny = m.y + dy * k;
  const ok = (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y); return zoneOf(x, y) > 0 && (m.d.fly && b < 79 ? a > 0 && b > 0 && a < 79 : !blocked(a, b)); };
  if (ok(nx, m.y)) m.x = nx; if (ok(m.x, ny)) m.y = ny;
  const sdx = dx - dy; if (Math.abs(sdx) > .05) m.f = sdx > 0 ? 1 : -1;
  return d <= s;
}
// 보스 전용: 장판(바닥 경고 후 폭발), 모르반은 번갈아 구울 소환, 체력 30% 아래면 격노
// 보스가 불러내는 약화 구울
/** 보스가 불러낸 부하의 이름 앞머리 */
export const MINION = '서번트 ';
const minion = (k: string, b = ''): MonDef => ({ ...MD[k], n: MINION + MD[k].n, hp: Math.round(MD[k].hp * BOSS.minionHp), atk: Math.round(MD[k].atk * (BOSS.minionAtkBy[b] ?? BOSS.minionAtk)), xp: Math.round(MD[k].xp * BOSS.minionXp), gd: [0, 0] });
// 소환하는 보스: 모르반 → 구울, 여왕 세르벨 → 물의 사제
const SUMMON: Record<string, { k: string; d: MonDef; say: string; c: string }> = {
  lich: { k: 'ghoul', d: minion('ghoul'), say: '모르반이 블러드 구울을 불러낸다!', c: '#c8a8ff' },
  queen: { k: 'priest', d: minion('priest'), say: '세르벨이 타이드 프리스트를 불러낸다!', c: '#8fe0f0' },
  ignar: { k: 'pyre', d: minion('pyre'), say: '이그나르가 엠버 샤먼을 불러낸다!', c: '#ff9a5a' },
  halv: { k: 'rimek', d: minion('rimek'), say: '할바른이 아이스 가드를 깨운다!', c: '#9fd8ff' },
  aurel: { k: 'crownk', d: minion('crownk'), say: '아우렐이 쓰론 나이트를 부른다!', c: '#ffe680' },
  nyx: { k: 'vwraith', d: minion('vwraith'), say: '녹스가 보이드 고스트를 토해 낸다!', c: '#c890ff' },
  elion: { k: 'starkn', d: minion('starkn'), say: '엘리온이 스타 나이트를 부른다!', c: '#fff0b0' },
  orden: { k: 'crowng', d: minion('crowng'), say: '오르덴이 오리진 가드를 부른다!', c: '#ffc890' },
  solen: { k: 'dawng', d: minion('dawng'), say: '솔렌이 햇빛 속에서 선라이즈 가드를 불러낸다!', c: '#ffd060' },
  veyra: { k: 'rootk', d: minion('rootk'), say: '베이라가 땅을 울려 루트 나이트를 깨운다!', c: '#c8e8b0' },
  orwin: { k: 'seedk', d: minion('seedk'), say: '오르윈이 씨앗을 흩뿌려 시드 나이트를 깨운다!', c: '#d8f0c8' },
  eil: { k: 'windk', d: minion('windk', 'eil'), say: '에일이 날개를 펼쳐 윈드 나이트를 부른다!', c: '#e0f4fc' },
  tesra: { k: 'gustk', d: minion('gustk', 'tesra'), say: '테스라가 먹구름을 모아 사이클론 나이트를 부른다!', c: '#b8c8e0' },
  urva: { k: 'thunk', d: minion('thunk', 'urva'), say: '우르바가 천둥을 울려 썬더 나이트를 부른다!', c: '#e0d890' },
  arven: { k: 'skyk', d: minion('skyk', 'arven'), say: '아르벤이 바람을 불러 헤븐 나이트를 부른다!', c: '#a8d8f0' },
  hesrin: { k: 'lantk', d: minion('lantk', 'hesrin'), say: '헤스린이 등불을 흔들어 랜턴 나이트를 부른다!', c: '#ffb060' },
  kairen: { k: 'kaigd', d: minion('kaigd'), say: '카이렌이 잿빛 왕관을 들어 로열 가드를 깨운다!', c: '#e8dcc0' },
  iseren: { k: 'gatek', d: minion('gatek'), say: '이세른이 관문을 두드려 게이트 나이트를 불러낸다!', c: '#d8f0e0' },
  noera: { k: 'apexk', d: minion('apexk'), say: '노에라가 빛의 실로 에이펙스 나이트를 엮어 낸다!', c: '#e0f0ff' },
  seraph: { k: 'halok', d: minion('halok'), say: '세라핀이 빛고리에서 헤일로 나이트를 불러낸다!', c: '#fff4c8' },
  riel: { k: 'dawnk', d: minion('dawnk'), say: '리엘이 종을 울려 오로라 팔라딘을 부른다!', c: '#ffe8a8' },
  ashara: { k: 'flamek', d: minion('flamek'), say: '아샤라가 불꽃 속에서 플레임 나이트를 일으킨다!', c: '#ffb070' },
  velas: { k: 'silkn', d: minion('silkn'), say: '벨라스가 말없이 사일런트 나이트를 부른다…', c: '#a8c0d8' },
};
/** 소환수 하나(죽은 소환수 자리는 다시 씀) */
export function addMinion(m: Mon) {
  const sm = SUMMON[m.key]; if (!sm) return; const a = Math.random() * Math.PI * 2, x = m.x + Math.cos(a) * 1.6, y = m.y + Math.sin(a) * 1.6; if (solidAt(x, y)) return;
  let g = mons.find(o => o.tmp && o.dead && o.die > 1 && o.key === sm.k);
  if (!g) { g = { key: sm.k, d: sm.d, id: uid++, tmp: true } as Mon; mons.push(g); }
  g.d = sm.d; place(g); Object.assign(g, { x, y, sx: x, sy: y, st: 'chase' }); fx.push({ k: 'warp', x, y });
}
export function bossSpecial(m: Mon, d: number, dt: number) {
  if (hiWake(m)) return;   // 287 둘째 모습
  if (!m.rage && m.hp < m.mhp * BOSS.enrage) { m.rage = true; hooks.sfx('roar', 0, m.key, m); hooks.msg(`${josa(m.d.n, '이')} 격노했다!`, '#ff6a5a'); fx.push({ k: 'num', x: m.x, y: m.y, s: '격노', c: '#ff6a5a', big: true }); }
  m.sp = (m.sp ?? 4) - dt; if (m.sp > 0 || d > 9) return;
  m.sp = BOSS.special[m.rage ? 1 : 0]; if (m.look?.startsWith('tb:')) { tombSpecial(m); return; } if (m.look) { depthSpecial(m); return; } if (isHi(m.key)) { hiSpecial(m); return; } if (isLegend(m.key)) { legendSpecial(m); return; }
  const lich = m.key === 'lich', c = lich ? '#b48aff' : m.key === 'queen' ? '#6fd6e8' : m.key === 'halv' ? '#9fd8ff' : m.key === 'aurel' ? '#ffe680' : m.key === 'nyx' ? '#c890ff' : m.key === 'elion' ? '#fff0b0' : m.key === 'solen' ? '#ffd060' : m.key === 'seraph' ? '#fff4c8' : m.key === 'noera' ? '#e0f0ff' : m.key === 'iseren' ? '#d8f0e0' : m.key === 'kairen' ? '#e8dcc0' : m.key === 'hesrin' ? '#ffb060' : m.key === 'arven' ? '#a8d8f0' : m.key === 'urva' ? '#e0d890' : m.key === 'tesra' ? '#b8c8e0' : m.key === 'eil' ? '#e0f4fc' : m.key === 'orwin' ? '#d8f0c8' : m.key === 'veyra' ? '#c8e8b0' : m.key === 'riel' ? '#ffe8a8' : m.key === 'ashara' ? '#ffb070' : m.key === 'velas' ? '#a8c0d8' : m.key === 'orden' ? '#ffc890' : '#ff7a3d';
  const sm = SUMMON[m.key];
  if (sm && (m.sum = (m.sum || 0) + 1) % 2 === 1) {
    // 살아 있는 소환수는 최대 minionMax, 죽은 소환수 자리는 다시 씀
    const alive = mons.filter(o => o.tmp && !o.dead).length, n = Math.min(m.rage ? 3 : 2, BOSS.minionMax - alive);
    if (n > 0) { hooks.msg(sm.say, sm.c); hooks.sfx('summon'); }
    for (let i = 0; i < n; i++) {
      addMinion(m);
    }
    if (n > 0) return;
  }
  if (m.key === 'queen') {   // 물 촉수: 주인공을 둘러싼 고리 6 + 가운데, 고리 밖으로 피해야 함
    later(1.5, () => hooks.sfx('splash'));
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI * 2, rr = i < 6 ? 2 : 0, x = P.x + Math.cos(a) * rr, y = P.y + Math.sin(a) * rr, t = 1.5 + (i < 6 ? 0 : .25);
      hazards.push({ x, y, r: 1.1, t, a: m.d.atk * 1.1 * (BOSS.atkMul[m.key] || 1), c, mk: m.key }); fx.push({ k: 'warn', x, y, r: 1.1, t, c, mk: m.key });
    }
    return;
  }
  if (BOSS.slam.keys.includes(m.key) && (m.sl = (m.sl || 0) + 1) % BOSS.slam.every === 0) {   // 50 강타: 보스 둘레 넓은 경고 → 원 밖으로 피해야 함
    const S = BOSS.slam; hooks.msg(`${josa(m.d.n, '이')} 힘을 모은다! 멀리 피하라`, c); hooks.sfx('roar', 0, m.key, m);
    hazards.push({ x: m.x, y: m.y, r: S.r, t: S.t, a: m.d.atk * S.mul * (BOSS.atkMul[m.key] || 1), c, mk: m.key }); fx.push({ k: 'warn', x: m.x, y: m.y, r: S.r, t: S.t, c, mk: m.key });
    return;
  }
  const n = lich ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, rr = i ? 1 + Math.random() * 1.8 : 0, x = P.x + Math.cos(a) * rr, y = P.y + Math.sin(a) * rr, t = 1.3 + i * .12;
    hazards.push({ x, y, r: 1.25, t, a: m.d.atk * 1.1 * (BOSS.atkMul[m.key] || 1), c, mk: m.key }); fx.push({ k: 'warn', x, y, r: 1.25, t, c, mk: m.key });
  }
}
/** 보스가 알아챔: 포효 소리, 한 생애 처음이면 제자리 포효(BOSS.roar 초) */
function bossRoar(m: Mon) { hooks.sfx('roar', 0, m.key, m); if (!m.rd) hooks.sfx('bossin', 0, auraKey(m), m); if (!m.rd) { m.rd = true; m.roar = BOSS.roar; } }
function upMon(m: Mon, dt: number) {
  m.anim += dt;
  if (m.dead) { m.die += dt; m.resp -= dt; if (m.resp <= 0 && !(SH.on && !SH.lead && m.resp > -6 && m.d.z === SH.z)) place(m, nearCamp(m) ? spawnNear(m.d.z, m.sx, m.sy, 10, (x, y) => dist(P, { x, y }) > 7 && dist(camp!, { x, y }) < CAMP_R[2]) : null); return; }
  const st = ailTick(m, dt); if (m.dead) return;
  m.cd -= dt; m.slow = Math.max(0, m.slow - dt); m.hit = Math.max(0, m.hit - dt); m.atkA = Math.max(0, m.atkA - dt);
  if (m.look === 'vargos') { vargosTick(m, dt); return; } if (m.look === 'duel') return;
  if (SS.on && m.look?.startsWith('sg:') && siegeMon(m, dt)) return;
  if (m.key === MIMIC) { mimicHit(m); if (!st) mimicTick(m, dt); return; }
  if (remTick(m, dt)) return; if (st) return;   // 186 기절
  if (famMon(m, dt) || coMon(m, dt) || palMon(m, dt)) return;
  foeTick(m, dt); const T = foeOf(m), mu = T === P ? null : T as BU;   // 179 용병이 없으면 늘 주인
  const d = dist(m, T), home = Math.hypot(m.x - m.sx, m.y - m.sy), pz = zoneOf(P.x, P.y);
  if (m.ph2 === 1 && !((m.roar ?? 0) > 0)) m.ph2 = 2;   // 287 다 바뀜
  if (m.st === 'chase' && (m.roar ?? 0) > 0) { m.roar = P.dead ? 0 : m.roar! - dt; return; }   // 포효 중: 제자리
  if (m.st === 'chase') {
    if (P.dead || pz === 0 || home > 11.5 || worldOf(m.y) !== worldOf(P.y)) { m.st = 'home'; m.rt = undefined; m.hb = undefined; m.hw = 0; }
    else if (m.d.rng && !m.d.boss && !m.tmp && d < m.d.rng && d > 1.8 && !P.dead) {   // 원거리 몬스터(소환수 제외: 여왕전 균형 유지): 멈춰 서서 물 화살(피해 = 공격력 70%, 방어 절반 적용)
      if (m.cd <= 0) { m.cd = MOB_RNG_CD; m.atkA = MON_ATK_T; proj.push({ x: m.x, y: m.y, z: 40, vx: (T.x - m.x) / d * 6, vy: (T.y - m.y) / d * 6, t: 0, a: matk(m) * .7, enemy: true, pk: SS.on ? 'arrow' : m.key === 'pyre' ? undefined : 'frost', slow: SS.on ? 0 : SLOW.t }); }
    }
    else if (d > .55 + m.d.sz / 40) mvToward(m, T.x, T.y, m.d.spd * CHASE.k * dt * (m.slow > 0 ? .45 : 1));
    else if (m.cd <= 0) { m.cd = m.d.boss ? BOSS.melee[m.rage ? 1 : 0] : 1.4; m.atkA = MON_ATK_T; const dd = m.d; if (Math.random() < .5) hooks.sfx('matk', 0, m.key, m); later(.16, () => { if (mu) { if (!m.dead && !mu.down && Math.hypot(m.x - mu.x, m.y - mu.y) < 1.6 + dd.sz / 40) hurtMerc(mu, matk(m) * (BOSS.atkMul[m.key] || 1)); return; } if (!m.dead && !P.dead && Math.hypot(m.x - P.x, m.y - P.y) < 1.6 + dd.sz / 40) hurtP(roll(matk(m) * (BOSS.atkMul[m.key] || 1), def()), m.d.boss ? 'boss' : m.tmp ? 'minion' : 'mob:' + m.key); }); }
    if (m.d.boss) {
      bossSpecial(m, d, dt);
      m.br -= dt;
      if (m.br <= 0 && d < 7 && d > 1.8) { m.br = BOSS.bolt[m.rage ? 1 : 0]; hooks.sfx('breath'); proj.push({ x: m.x, y: m.y, z: 70, vx: (T.x - m.x) / d * 6, vy: (T.y - m.y) / d * 6, t: 0, a: matk(m) * .9 * (BOSS.atkMul[m.key] || 1), enemy: true, pk: m.key === 'lich' ? 'bolt' : m.look ? 'frost' : undefined }); }
    }
  } else if (m.st === 'home') {
    m.hp = Math.min(m.mhp, m.hp + m.mhp * dt * .4);
    // 238 벽 너머가 제자리면 그 벽에 붙어 영영 '돌아가는 중'으로 굳고, 자동 사냥은 못 때리는 그 몬스터 앞을 오갔음: 0.6초 동안 가까워지지 않으면 길을 찾아 걸음(길이 없으면 제자리에 다시 섬)
    const w = m.rt?.[0], sp = m.d.spd * 1.6 * dt;
    if (w) { if (mvToward(m, w.x, w.y, sp)) m.rt!.shift(); if ((m.hw = (m.hw ?? 0) + dt) > 12) { m.x = m.sx; m.y = m.sy; } }
    else if (home < (m.hb ?? 99) - .02) { m.hb = home; m.hw = 0; }
    else if ((m.hw = (m.hw ?? 0) + dt) > .6) { m.rt = findPath(Math.floor(m.x), Math.floor(m.y), Math.floor(m.sx), Math.floor(m.sy))?.map(q => ({ x: q.x, y: q.y })) || []; m.hw = 0; if (!m.rt.length) { m.x = m.sx; m.y = m.sy; } }
    if (!w && mvToward(m, m.sx, m.sy, sp) || home < .15) { m.st = 'idle'; m.hp = m.mhp; m.rt = undefined; m.hb = undefined; m.hw = 0; m.ph2 = 0; }
  } else {
    if (m.d.agg && !P.dead && pz !== 0 && d < 3.8 && worldOf(m.y) === worldOf(P.y)) { m.st = 'chase'; if (m.d.boss) bossRoar(m); return; }
    m.wt -= dt;
    if (m.wt <= 0) { m.wt = 2 + Math.random() * 3; m.tx = m.sx + (Math.random() - .5) * 4; m.ty = m.sy + (Math.random() - .5) * 4; }
    if (m.tx !== null && m.ty !== null && mvToward(m, m.tx, m.ty, m.d.spd * .4 * dt)) m.tx = null;
  }
}
export function moving(m: Mon) { return !((m.stun || 0) > 0) && (m.st !== 'idle' || m.tx !== null); }

// 게임 시간 기준 예약 실행 (브라우저 타이머 대신: 경직·백그라운드·시뮬레이션에서도 정확)
const timers: { t: number; fn: () => void }[] = [];
export function later(sec: number, fn: () => void) { timers.push({ t: clock + sec, fn }); }
/** 전리품 줍기(주인·05 동료 공용) */
export function pickLoot(i: number) {
  const l = loots[i]; if (!l) return;
  loots.splice(i, 1);
  if (l.gold) { l.gold = Math.round(l.gold * OPB.g); P.gold += l.gold; HL.gold += l.gold; hooks.sfx('coin'); fx.push({ k: 'num', x: l.x, y: l.y, s: '+' + l.gold + 'G', c: '#e8c15a' }); }
  else if (l.id) {
    if (IT[l.id].k === 'use') { P.inv[l.id] = (P.inv[l.id] || 0) + 1; hooks.msg(`${IT[l.id].n} 획득`); hooks.sfx('pick'); }
    else { const g = l.g || 0; const got = addGear(l.id, g); HL.gear[g] = (HL.gear[g] || 0) + 1; hooks.sfx('gear', g); hooks.msg(`[${GRADE[g].n}] ${gn(got)} 획득`, GRADE[g].c); if (g >= 3) fx.push({ k: 'num', x: P.x, y: P.y, s: GRADE[g].n + '!', c: GRADE[g].c, big: true }); }
  }
  hooks.dirty();
}
function shove(k: { x: number; y: number; d: number }) { const dx = P.x - k.x, dy = P.y - k.y, l = Math.hypot(dx, dy) || 1; for (let i = 0; i < 8; i++) { const x = P.x + dx / l * k.d / 8, y = P.y + dy / l * k.d / 8; if (blocked(Math.floor(x), Math.floor(y))) break; P.x = x; P.y = y; } P.path = []; }
/** 236 레전드의 겹친 바닥 공격은 0.7초에 한 번만 맞음 */ let lgHit = -9;
export function update(dt: number) {
  hiSync();
  if (feel.stop > 0) { feel.stop -= dt; return; }
  clock += dt; HL.t += dt;
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].t <= clock) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  upPlayer(dt);
  const ft = Math.floor(P.walk * 2 / WALK_T + .5); if (P.mv && ft !== stepD) { stepD = ft; const z = zoneOf(P.x, P.y); hooks.sfx(RIDE.on ? 'hoof' : 'step', z === 0 || worldOf(P.y) > 0 ? 1 : 0); }   // 발소리: 발이 땅에 닿는 순간(걷기 주기 1/4·3/4), 마을·성채·왕도는 돌바닥
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i]; h.t -= dt; if (h.t > 0) continue;
    hazards.splice(i, 1); const lg = !!h.mk && isLegend(h.mk) && h.a > 0; if (Math.hypot(P.x - h.x, P.y - h.y) < h.r && !(lg && clock - lgHit < .7)) { if (lg) lgHit = clock; hurtP(roll(h.a, def() * .5), 'haz'); if (h.kb) shove(h.kb); } if (band.length) splash(h.x, h.y, h.r, h.a);
    if (h.c === '#b48aff') fx.push({ k: 'zap', x: h.x, y: h.y, c: h.c, mk: h.mk, r: h.r }); else fx.push({ k: 'boom', x: h.x, y: h.y, c: h.c, mk: h.mk, r: h.r });
  }
  for (const m of mons) upMon(m, dt);
  fieldTick(dt); arenaTick(dt); legendTick(dt); roamTick(dt); festTick(dt); fishTick(dt);
  depthTick(dt); tombTick(dt);
  petTick(dt); steedTick(dt);
  for (let i = proj.length - 1; i >= 0; i--) {
    const p = proj[i]; p.t += dt;
    if (!p.enemy) {
      const m = p.m!; if (m.dead || p.t > 2) { proj.splice(i, 1); continue; }
      const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy), s = (p.pk === 'arrow' ? 18 : 13) * dt;
      p.z += (24 - p.z) * Math.min(1, dt * 6);
      if (d <= s + .1) {
        proj.splice(i, 1); if (p.k && !p.ex) strike(m, p.k, false); else { const r = proll(atk() * (p.mul ?? 1), m.d.def * (p.pk === 'fire' ? .5 : 1)); if (p.k) hitMon(m, scaleHit(r, p.k), false, p.k); else hitMon(m, r); }
        if (p.slow) m.slow = p.slow; if (p.sk) afflict(m, p.sk);
        if (p.pk === 'fire') fx.push({ k: 'boom', x: m.x, y: m.y }); else if (p.pk !== 'arrow') fx.push({ k: 'zap', x: m.x, y: m.y, c: p.pk === 'frost' ? '#9fe8ff' : p.chain ? '#a8d8ff' : '#c8a0ff' });
      }
      else { p.x += dx / d * s; p.y += dy / d * s; }
    } else {
      p.x += p.vx! * dt; p.y += p.vy! * dt; p.z += (30 - p.z) * Math.min(1, dt * 3);
      if (Math.hypot(p.x - P.x, p.y - P.y) < .55) { hurtP(roll(p.a!, def() * .5), 'proj'); fx.push({ k: 'boom', x: p.x, y: p.y }); if (p.slow && !P.dead && Math.random() < SLOW.p) { if (P.slowT <= 0) fx.push({ k: 'num', x: P.x, y: P.y, s: '둔화', c: '#9fe8ff' }); P.slowT = p.slow; } proj.splice(i, 1); }
      else if (band.length && catchShot(p.x, p.y, p.a!)) { fx.push({ k: 'boom', x: p.x, y: p.y }); proj.splice(i, 1); }
      else if (p.t > 1.6) proj.splice(i, 1);
    }
  }
  for (let i = loots.length - 1; i >= 0; i--) { loots[i].t += dt; if (loots[i].t > 90) loots.splice(i, 1); }
}

const KEY0 = 'ashen-crown-iso-v1', SLOT_KEY = 'ashen-crown-slot';
// 캐릭터 슬롯 3개: 0번은 예전 저장 키를 그대로 쓴다
export const slotKey = (i: number) => i ? `${KEY0}-s${i}` : KEY0;
export let slot = 0;
let bakT = -1;   // 103 백업 시각(읽은 값 기억, 슬롯 바꾸면 다시 읽음)
try { slot = Math.max(0, Math.min(2, +(localStorage.getItem(SLOT_KEY) || 0))); } catch { /* 기본 0 */ }
export function setSlot(i: number) { slot = i; bakT = -1; try { localStorage.setItem(SLOT_KEY, String(i)); } catch { /* 무시 */ } }
export function slotInfo(i: number): { cls: ClsId; sex: Sex | ''; lv: number; ts: number; q: number } | null {
  try { const o = JSON.parse(localStorage.getItem(slotKey(i)) || 'null'); return o && o.lv ? { cls: o.cls || 'knight', sex: isSex(o.sex) ? o.sex : '', lv: o.lv, ts: o.ts || 0, q: o.q?.i || 0 } : null; } catch { return null; }
}
/** 205 캐릭터 선택에서 보여 줄 그 자리의 무기·갑옷 */
export function slotGear(i: number): { wep: Gear | null; arm: Gear | null } | null {
  try { const o = JSON.parse(localStorage.getItem(slotKey(i)) || 'null'), g = (x: Gear | null | undefined) => x && IT[x.id] ? x : null; return o?.lv ? { wep: dressAs(g(o.wep), String(o.look?.wep ?? ''), o.cls), arm: dressAs(g(o.arm), String(o.look?.arm ?? ''), o.cls) } : null; } catch { return null; }
}
export function deleteSlot(i: number) { try { localStorage.removeItem(slotKey(i)); localStorage.removeItem(slotKey(i) + BAK); } catch { /* 무시 */ } }
const keyNow = () => slotKey(slot);
/** 103 자동 백업 1칸(같은 브라우저): 저장할 때 백업이 BAK_MIN분보다 오래됐으면 덮어쓰기 전 저장본을 백업으로. 초기화·코드 붙여넣기 직전에도 백업 */
const BAK = '-bak', BAK_MIN = 30;
function backup(force: boolean) {
  try {
    if (bakT < 0) bakT = JSON.parse(localStorage.getItem(keyNow() + BAK) || 'null')?.bts || 0;
    if (!force && Date.now() - bakT <= BAK_MIN * 60e3) return;
    const o = JSON.parse(localStorage.getItem(keyNow()) || 'null'); if (!o?.lv) return;
    o.bts = bakT = Date.now(); localStorage.setItem(keyNow() + BAK, JSON.stringify(o));
  } catch { /* 무시 */ }
}
/** 백업 정보: 레벨·직업·저장된 시각(백업 안의 게임 저장 시각) */
export function backupInfo(): { lv: number; cls: ClsId; ts: number } | null {
  try { const o = JSON.parse(localStorage.getItem(keyNow() + BAK) || 'null'); return o?.lv ? { lv: o.lv, cls: o.cls || 'knight', ts: o.ts || o.bts || 0 } : null; } catch { return null; }
}
/** 백업으로 되돌리기: 지금 저장본은 백업과 맞바꿈(한 번 더 누르면 원래대로). 성공하면 이 화면의 저장을 막음(다시 불러와야 함) */
export function restoreBackup(): boolean {
  try {
    const b = localStorage.getItem(keyNow() + BAK), cur = localStorage.getItem(keyNow()); if (!b || !JSON.parse(b)?.lv) return false;
    save(); const now = localStorage.getItem(keyNow()) || cur;
    localStorage.setItem(keyNow(), b);
    if (now) { const o = JSON.parse(now); o.bts = bakT = Date.now(); localStorage.setItem(keyNow() + BAK, JSON.stringify(o)); }
  } catch { return false; }
  saveLock = true; return true;
}
let saveLock = false;
export const lockSave = () => { saveLock = true; };
/* 189 두 창에서 함께 열면 늦게 연 쪽만 저장(앱과 브라우저가 서로의 저장을 덮던 문제) */
const LIVE_KEY = 'ashen-crown-live', liveId = Math.random().toString(36).slice(2);
export const claimLive = () => { try { localStorage.setItem(LIVE_KEY, liveId); } catch { /* 무시 */ } };
export const isLive = () => { try { return (localStorage.getItem(LIVE_KEY) ?? liveId) === liveId; } catch { return true; } };
/** 214 지금 이 창이 저장해도 되는지 */ export const canSave = () => !saveLock && isLive();
/** 214 저장하지 않고, 저장돼 있는 것만 코드로 */ export const storedSave = () => { try { const j = localStorage.getItem(keyNow()); return j ? encodeSave(j) : ''; } catch { return ''; } };
/** 232 게임이 마지막으로 돈 때(한 장면마다 progress.ts wake 가 적음). 다른 앱·화면 꺼짐 동안은 멈춰 있음. 0 = 아직 안 돎 */ export const RUN = { at: 0 };
export function save() {
  if (saveLock || !isLive()) return;
  P.ts = Date.now(); if (RUN.at) P.ts = Math.min(P.ts, RUN.at);   // 232 가려진 채 자동 저장돼도 쉰 시간이 사라지지 않게
  const o: Record<string, unknown> = {}; for (const k of SAVE_KEYS) o[k] = P[k];
  if (zoneOf(P.x, P.y) === 8 || zoneOf(P.x, P.y) === SIEGE_ZONE || zoneOf(P.x, P.y) === TOMB_ZONE) { o.x = START.x; o.y = START.y; }   // 도전 전장 안에서 끄면 마을에서 시작
  backup(false);
  try { localStorage.setItem(keyNow(), JSON.stringify(o)); } catch { /* 저장 불가 환경 */ }
}
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(keyNow()) || 'null');
    if (s && s.lv) {
      for (const k of SAVE_KEYS) if (s[k] !== undefined) (P as Record<string, unknown>)[k] = s[k];
      // 예전 저장본: 등급 없는 장비는 일반
      // 없는 이름의 장비가 섞인 저장은 불러오다 멈췄음(191) → 그 장비만 뺌
      for (const k of ['wep', 'arm', 'ring', 'neck'] as const) if (P[k] && !IT[P[k]!.id]) P[k] = null as never; P.gear = P.gear.filter(x => x && IT[x.id]);
      for (const x of [P.wep, P.arm, P.ring, P.neck, ...P.gear]) if (x && x.g === undefined) x.g = 0;
      if (!CLS[P.cls]) P.cls = 'knight'; if (!isSex(P.sex)) P.sex = ''; applyClass(); P.pet = fixPet(P.pet); petJoin(true);
      // 밸런스 버전이 다르면 현재 레벨 진행 경험치를 같은 비율로 변환 (레벨은 유지)
      if ((s.bv || 0) < BAL_VER) { P.xp = Math.floor(Math.min(.999, P.xp / needOf(s.bv || 0, P.lv)) * need(P.lv)); P.bv = BAL_VER; }
      P.depth = { ...{ best: 0, at: -1, lit: [], open: 0, sec: 0, box: 0, day: '', el: 0, bs: 0, bk: 0 }, ...P.depth }; depthSync(); P.season = fixSeason(P.season); P.fest = fixFest(P.fest); P.look = fixLook(P.look); P.fish = fixFish(P.fish); P.side = fixSide(P.side); if (P.nv && !Array.isArray(P.nv.d)) P.nv = { d: [] }; closetSync(); P.soul = fixSoul(P.soul); P.band = fixBand(P.band); P.vargos = fixVargos(P.vargos); P.siege = fixSiege(P.siege); P.tomb = fixTomb(P.tomb); P.fdx = fixFormDex(P.fdx); P.trial = { ...{ wk: '', wb: 0, top: 0, at: 1 }, ...P.trial }; P.rush = fixRush(P.rush); P.q = fixQuest({ v: 1, ...(s.q ?? { i: 0, c: 0 }) }, QUESTS); for (const e of wrongEnds(P, QUESTS)) P[e] = 0; P.steed = fixSteed(P.steed); P.duel = fixDuel(P.duel); RIDE.on = false; RIDE.k = 1; if (P.form) fdMark(P.form); P.lgd = fixLegend(P.lgd); P.roam = fixRoam(P.roam); P.skb = fixBranch(P.skb); brVer++; if (zoneOf(P.x, P.y) === SIEGE_ZONE || zoneOf(P.x, P.y) === TOMB_ZONE) { P.x = START.x; P.y = START.y; }
      if (solidAt(P.x, P.y) || P.hp <= 0) { P.x = START.x; P.y = START.y; } if (P.hp <= 0) P.hp = maxHp();
      return true;
    }
  } catch { /* 무시 */ }
  return false;
}
/** 저장 옮기기: 지금 슬롯 저장본을 코드로(먼저 저장) */
export function exportSave(): string { save(); try { return encodeSave(localStorage.getItem(keyNow()) || ''); } catch { return ''; } }
/** 코드를 지금 슬롯에 덮어씀. 틀린 코드면 false(기존 저장 그대로). 성공하면 이 화면의 저장을 막음(다시 불러와야 함) */
export function importSave(code: string): boolean {
  const d = decodeSave(code, c => !!CLS[c as ClsId]); if (!d) return false;
  backup(true); try { localStorage.setItem(keyNow(), d.json); } catch { return false; }
  saveLock = true; return true;
}
export function resetSave() { saveLock = true; backup(true); try { localStorage.removeItem(keyNow()); } catch { /* 무시 */ } }

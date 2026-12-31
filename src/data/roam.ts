// 258 들판에서 만나는 일: 사냥하다 보면 골드 미믹·떨어진 별·떠돌이 상인이 차례로 나타남. 수치는 모두 여기, 진행은 game/roam.ts
import { bountyReward, huntGoldMin } from './balance.ts';
import { IT } from './defs.ts';

export type RoamKind = 'gob' | 'star' | 'mer';
export const ROAM_N: Record<RoamKind, string> = { gob: '골드 미믹', star: '떨어진 별', mer: '떠돌이 페들러' };
export const RO = {
  /** 이 레벨부터 */ lv: 20, /** 내 레벨보다 이만큼 낮은 몬스터까지 셈 */ under: 10, /** 이만큼 잡으면 하나 */ need: 70,
  /** 골드 미믹: 내 공격력 몇 번어치 체력, 머무는 초, 달리는 빠르기(내 걸음의 배), 달리고 쉬는 초, 보상(사냥 몇 분어치 골드·경험치), 맞을 때 흘리는 몫, 장비·스크롤 확률 */
  gob: { hits: 24, /** Lv 80 위로 이만큼 오를 때마다 체력 한 배 더(스킬이 늘어 빨리 잡으므로) */ grow: 700, stay: 40, spd: 1.12, run: 1.7, rest: 1.1, gold: 4, xp: 1, spill: .5, gear: .12, scroll: .15 },
  /** 떨어진 별: 내려오는 초, 머무는 초, 줍는 거리, 기운(초·사냥 경험치 배), 곧바로 받는 경험치(분) */
  star: { fall: 1.5, stay: 70, r: 1.3, dur: 180, xp: 1.4, now: 1 },
  /** 떠돌이 페들러: 머무는 초, 말을 걸 거리 */
  mer: { stay: 100, r: 2.4 },
};
export const ROAM_ORDER: RoamKind[] = ['gob', 'star', 'mer'];
/** 물건: 값은 내 레벨 사냥 골드의 몇 분어치. w 뽑힐 무게, 칸 0 소모품 · 1 스크롤 · 2 귀한 것 */
export interface Ware { id: string; n: number; min: number; w: number; slot: 0 | 1 | 2; g?: number }
export const WARES: Ware[] = [
  { id: 'red', n: 200, min: .7, w: 3, slot: 0 }, { id: 'blue', n: 200, min: 1, w: 3, slot: 0 }, { id: 'haste2', n: 3, min: .8, w: 2, slot: 0 }, { id: 'poly', n: 5, min: 1, w: 2, slot: 0 }, { id: 'sshard', n: 5, min: 3, w: 2, slot: 0 },
  { id: 'bsw', n: 1, min: 6, w: 3, slot: 1 }, { id: 'bsa', n: 1, min: 5, w: 3, slot: 1 }, { id: 'gsw', n: 1, min: 15, w: 1, slot: 1 }, { id: 'gsa', n: 1, min: 13, w: 1, slot: 1 },
  { id: 'gear', n: 1, min: 24, w: 3, slot: 2, g: 3 }, { id: 'gear', n: 1, min: 90, w: 1, slot: 2, g: 4 }, { id: 'tpt', n: 3, min: 4, w: 1, slot: 2 }, { id: 'sshard', n: 20, min: 11, w: 1, slot: 2 },
];
export interface Good { id: string; n: number; g: number; cost: number; sold: boolean }
/** 값: 상점에서도 파는 것은 상점 값의 85% 를 넘지 않게 */
export const wareCost = (w: Ware, lv: number) => { const c = Math.max(50, Math.round(huntGoldMin(lv) * w.min / 10) * 10), p = IT[w.id]?.k === 'use' ? IT[w.id].price : 0; return w.slot === 0 && p && w.id !== 'sshard' ? Math.min(c, Math.round(p * w.n * .85)) : c; };
const draw = (L: Ware[], rnd: () => number) => { let r = rnd() * L.reduce((a, w) => a + w.w, 0); for (const w of L) if ((r -= w.w) <= 0) return w; return L[L.length - 1]; };
/** 칸마다 하나씩 셋. gear 는 부르는 쪽이 내 레벨의 장비로 바꿈 */
export function rollGoods(lv: number, gear: () => string, rnd = Math.random): Good[] {
  return ([0, 1, 2] as const).map(s => { const w = draw(WARES.filter(x => x.slot === s), rnd), id = w.id === 'gear' ? gear() || 'sshard' : w.id; return { id, n: w.n, g: w.id === 'gear' ? w.g! : 0, cost: wareCost(w, lv), sold: false }; });
}
export const roamGold = (lv: number) => bountyReward(lv, RO.gob.gold).gold;
export type RoamRec = { /** 다음까지 잡은 수 */ m: number; /** 몇 번째 차례 */ i: number; /** 잡은 미믹·주운 별·산 물건 */ n: Record<RoamKind, number> };
export const newRoam = (): RoamRec => ({ m: 0, i: 0, n: { gob: 0, star: 0, mer: 0 } });
const nn = (v: unknown, hi = 1e9) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(0, Math.floor(v))) : 0;
export function fixRoam(v?: Partial<RoamRec> | null): RoamRec { const n = (v?.n ?? {}) as Partial<Record<RoamKind, number>>; return { m: nn(v?.m, RO.need), i: nn(v?.i), n: { gob: nn(n.gob), star: nn(n.star), mer: nn(n.mer) } }; }

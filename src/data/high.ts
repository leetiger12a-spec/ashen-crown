// 208 고레벨 구간: 내 레벨을 따라 세지는 몬스터(MonDef.hi)와 Lv 300~600 장비 단계.
// MD·DROP 의 해당 칸을 그 자리에서 바꾸므로, 표를 읽는 곳(사냥터 목록·도감·레이드·강화판·봉화·황혼·지하던전)이 저절로 내 레벨을 따라옴.
import { DROP, MD, type MonDef } from './defs.ts';

/** base: 표 수치의 기준 레벨(그 아래로는 안 내려감) · open: 들어갈 수 있는 레벨 · 나머지: 레벨 비율에 거는 지수 */
export const HI = { base: 260, open: 250, hp: 1.12, atk: 1, def: 1, xp: 1.6, gd: 1.4 };
/** 그 구역에 들어갈 수 있는 레벨(243 크로노 루인스만 600) */
export const hiOpen = (z: number) => Math.max(HI.open, ...Object.values(MD).filter(d => d.z === z).map(d => d.hiLo ?? 0));
export const TIERS = [300, 350, 400, 450, 500, 550, 600, 650, 700];
const IDS = ['crm', 'gla', 'pht', 'drd', 'drc', 'phx', 'csm', 'aeo', 'imm'];
/** 그 레벨에서 나오는 가장 높은 장비 단계(Lv 300 미만은 -1) */
export const tierOf = (lv: number) => TIERS.filter(t => lv >= t).length - 1;
/** 단계의 무기·갑옷·반지·목걸이. -1 은 헤스린 세트 */
export const tierIds = (i: number): [string, string, string, string] => i < 0 ? ['hesb', 'hesa', 'ring25', 'neck25'] : [IDS[i] + 'b', IDS[i] + 'a', IDS[i] + 'r', IDS[i] + 'n'];
export const isHi = (k: string) => MD[k]?.hi !== undefined;
export const HI_KEYS = Object.keys(MD).filter(isHi);
const BASE: Record<string, MonDef> = Object.fromEntries(HI_KEYS.map(k => [k, { ...MD[k] }]));
/** 장비 확률: 지금 단계 [무기, 갑옷, 반지, 목걸이]. 지난 단계 하나는 컬렉션용으로 조금 */
const P_MOB = [.0045, .0065, .003, .003], P_BOSS = [.6, 1, .5, .5];
function dropsOf(k: string, lv: number): [string, number][] {
  const d = BASE[k], t = tierOf(lv), at = (i: number, p: number[], q: number) => tierIds(i).map((id, j) => [id, p[j] * q] as [string, number]);
  const old = t > 0 ? (t - 1 - (d.z % 3) % t + t) % t : -1;   // 사냥터마다 다른 지난 단계
  if (d.boss) return [...at(t, P_BOSS, 1), ['sw', 1], ['sw', 1], ['sa', 1], ['sa', 1], ['bsw', .7], ['bsa', .7], ...(old >= 0 ? at(old, P_BOSS, .5) : [])];
  return [['red', .6], ['blue', .45], ['sw', .13], ['sa', .13], ...at(t, P_MOB, 1), ...(old >= 0 ? at(old, P_MOB, .6) : []), ['haste2', .004], ['cpot', .006]];
}
/** 244 레벨과 상관없이 lv 로 맞춘 능력치(첨탑 181층 위) */
export function hiAt(k: string, lv: number): MonDef { const b = BASE[k], r = lv / HI.base, up = (v: number, e: number) => Math.round(v * r ** e); return { ...MD[k], lv, hp: up(b.hp, HI.hp), atk: up(b.atk, HI.atk), def: up(b.def, HI.def), xp: up(b.xp, HI.xp), gd: [up(b.gd[0], HI.gd), up(b.gd[1], HI.gd)] }; }
let now = 0;
/** 표를 레벨 lv 에 맞춤. 바뀌었으면 true */
export function hiSet(lv: number): boolean {
  const L = Math.max(HI.base, lv); if (L === now && DROP[HI_KEYS[0]].length) return false; now = L;
  for (const k of HI_KEYS) { const b = BASE[k], l = Math.max(L, b.hiLo ?? 0), r = l / HI.base, up = (v: number, e: number) => Math.round(v * r ** e); Object.assign(MD[k], { lv: l + b.hi!, hp: up(b.hp, HI.hp), atk: up(b.atk, HI.atk), def: up(b.def, HI.def), xp: up(b.xp, HI.xp), gd: [up(b.gd[0], HI.gd), up(b.gd[1], HI.gd)] }); DROP[k] = dropsOf(k, b.hiLo ? l : L < TIERS[0] ? lv : L); }
  return true;
}
hiSet(HI.base);

// 240 변신 도감: 21종을 네 직업의 묶음으로. 내 직업의 모습은 한 번 변신하면, 다른 직업의 모습은 같은 자리의 레전드(236, 그 힘의 예전 주인)를 이기면 등록됨.
// 직업 묶음을 다 채우면 작은 능력치가 영구히, 전체 수마다 스크롤. 저장은 변신해 본 것과 받은 것만(레전드 기록은 P.lgd 를 그대로 봄)
import { FORM_SET, FORMS } from './balance.ts';
import type { LegendRec } from './legend.ts';
export interface FormDex { /** 변신해 본 모습 */ s: string[]; /** 받은 직업 묶음 */ c: string[]; /** 받은 전체 단계 */ g: number }
export const newFormDex = (): FormDex => ({ s: [], c: [], g: 0 });
const IDS = new Set(FORMS.map(f => f.id));
export const fixFormDex = (v: unknown): FormDex => { const o = (v && typeof v === 'object' ? v : {}) as Partial<FormDex>, L = (x: unknown, ok: (k: string) => boolean) => Array.isArray(x) ? [...new Set(x.filter((k): k is string => typeof k === 'string' && ok(k)))] : []; return { s: L(o.s, k => IDS.has(k)), c: L(o.c, k => k in FORM_SET), g: Math.min(FD_STEP.length, Math.max(0, Math.floor(Number(o.g) || 0))) }; };
/** 직업 묶음 보상(배율에 더함) */
export const FD_SET: Record<string, { atk?: number; def?: number; hp?: number }> = { knight: { def: .02 }, archer: { atk: .01 }, mage: { hp: .02 }, lord: { atk: .01 } };
/** 전체 수 → 블레스드 스크롤 두 종류 각각, 트랜스폼 스크롤 */
export const FD_STEP: readonly [number, number, number][] = [[5, 1, 5], [10, 2, 10], [15, 3, 15], [21, 5, 30]];
/** 도감 차례: 직업 묶음 안에서 레벨 순서 */
export const FD_LIST = Object.entries(FORM_SET).flatMap(([cls, L]) => L.map(([lv, id]) => ({ cls, lv, id, f: FORMS.find(f => f.id === id)! })));
export const fdHas = (R: FormDex, lg: LegendRec, id: string) => R.s.includes(id) || (lg.n[id] || 0) > 0;
export const fdCount = (R: FormDex, lg: LegendRec, cls?: string) => FD_LIST.filter(x => (!cls || x.cls === cls) && fdHas(R, lg, x.id)).length;
export const fdBonus = (R: FormDex) => { const b = { atk: 0, def: 0, hp: 0 }; for (const c of R.c) { const r = FD_SET[c]; if (r) { b.atk += r.atk ?? 0; b.def += r.def ?? 0; b.hp += r.hp ?? 0; } } return b; };

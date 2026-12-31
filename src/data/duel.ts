// 249 가족 대전: 가족 방에서 1대1. 체력은 레벨·장비와 상관없이 둘 다 100% 에서 시작하고, 피해는 '내 기본 공격 몇 번어치'로 셈
import type { ClsId } from './content';
export const DL1 = { time: 120, wait: 3, ask: 20, gone: 6, base: .013, cap: .22, orb: 12, orbHp: .1, orbR: 1.1, orbLife: 9, daily: 3, win: 5, lose: 3, /** 레벨이 낮은 쪽 도움: 두 배 차이마다 */ help: .02, helpMax: .1, side: 4 };
/** 직업 맞춤(시뮬로 맞춤): 주는 피해와 받는 피해 */
export const DU_K: Record<ClsId, { out: number; in: number }> = { knight: { out: .93, in: .98 }, lord: { out: 1.02, in: .97 }, archer: { out: .97, in: 1.02 }, mage: { out: 1.18, in: .89 } };
export type DuelSave = { w: number; l: number; day: string; n: number };
export const newDuel = (): DuelSave => ({ w: 0, l: 0, day: '', n: 0 });
export const fixDuel = (d?: Partial<DuelSave>): DuelSave => { const n = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0)); return { w: n(d?.w), l: n(d?.l), day: typeof d?.day === 'string' ? d.day : '', n: n(d?.n) }; };
export const helpOf = (me: number, foe: number) => me >= foe ? 1 : 1 + Math.min(DL1.helpMax, DL1.help * Math.log2(foe / Math.max(1, me)));
/** n 번째 회복 구슬의 자리(전장 가운데에서 -1~1). 두 폰이 같은 씨로 같은 자리 */
export const orbAt = (seed: number, n: number) => { const h = (k: number) => { let v = Math.imul(seed + n * 7919 + k * 104729, 2654435761) >>> 0; v = Math.imul(v ^ v >>> 15, 2246822519) >>> 0; return v / 4294967296; }; const a = h(1) * Math.PI * 2, r = .25 + .55 * h(2); return { x: Math.cos(a) * r, y: Math.sin(a) * r }; };

// 247 챔피언 건틀릿: 보스를 쉬지 않고 잇달아 상대하는 도전. 순서는 날마다, 세기는 내 레벨에 맞춰 하나씩 오름
export const RU = { lv: 80, start: 90, add: 28, cap: 120, gap: 2, heal: .3, hp: .62, hpUp: .1, atk: .75, atkUp: .045, min: 3, minMax: 12, lowHp: 1.2, lowAtk: .55, mark: 10 };
export type RushSave = { day: string; td: number; top: number; t10: number; got: number };
export const newRush = (): RushSave => ({ day: '', td: 0, top: 0, t10: 0, got: 0 });
export const fixRush = (r?: Partial<RushSave>): RushSave => { const n = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0)); return { day: typeof r?.day === 'string' ? r.day : '', td: n(r?.td), top: n(r?.top), t10: n(r?.t10), got: n(r?.got) }; };
/** 처음 닿으면 한 번 주는 것 */
export const RU_REW: { n: number; items: Record<string, number>; tok?: number }[] = [{ n: 3, items: { bsw: 1, bsa: 1 } }, { n: 6, items: { bsw: 2, bsa: 2 }, tok: 2 }, { n: 10, items: { gsw: 1, sshard: 5 } }, { n: 15, items: { gsa: 1 }, tok: 3 }, { n: 20, items: { gsw: 1, gsa: 1 }, tok: 5 }];
export const rushHp = (i: number) => RU.hp * (1 + RU.hpUp) ** i, rushAtk = (i: number) => RU.atk * (1 + RU.atkUp * i);
/** 날짜로 정하는 순서: 같은 날은 누구나 같은 순서 */
export function rushOrder<T>(list: T[], day: string): T[] { let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const L = [...list]; for (let i = L.length - 1; i > 0; i--) { h = Math.imul(h ^ h >>> 15, 2246822519) + i >>> 0; const j = h % (i + 1); [L[i], L[j]] = [L[j], L[i]]; } return L; }

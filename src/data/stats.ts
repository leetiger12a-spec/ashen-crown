// 능력치 단일 함수: 게임(src/game/state.ts)과 밸런스 계산기(tools/balance.ts)가 같이 쓴다.
// P(플레이어 상태)에 의존하지 않는 순수 함수만 둔다.
import { IT, type SlotKind } from './defs.ts';
import { COLS, GRADE, CLS, SETS, type ClsId } from './content.ts';

export interface Gear { id: string; e: number; g: number }
export type Equip = Partial<Record<SlotKind, Gear | null>>;
export interface Bonus { atk: number; def: number; hp: number }
export const SLOTS: SlotKind[] = ['wep', 'arm', 'ring', 'neck'];

const gm = (x: Gear | null | undefined) => x ? GRADE[x.g || 0].m : 1;
const add = (a: Bonus, b: { atk?: number; def?: number; hp?: number }) => { a.atk += b.atk || 0; a.def += b.def || 0; a.hp += b.hp || 0; };

/** 완성한 컬렉션 보너스 합계 */
export function colBonusOf(col: string[]): Bonus {
  const b = { atk: 0, def: 0, hp: 0 };
  COLS.forEach((c, i) => { if (c.req.every((_, j) => col.includes(`${i}:${j}`))) add(b, c.b); });
  return b;
}
/** 세트별 착용 개수 */
export function setCounts(eq: Equip): Record<string, number> {
  const r: Record<string, number> = {};
  for (const s of SETS) r[s.id] = SLOTS.filter(k => eq[k] && s.pieces.includes(eq[k]!.id)).length;
  return r;
}
/** 세트 보너스 합계: 4개 착용이면 4개 보너스, 2~3개면 2개 보너스 */
export function setBonusOf(eq: Equip): Bonus {
  const b = { atk: 0, def: 0, hp: 0 }, n = setCounts(eq);
  for (const s of SETS) { if (n[s.id] >= 4) add(b, s.b4); else if (n[s.id] >= 2) add(b, s.b2); }
  return b;
}

export interface Stats { atk: number; def: number; hp: number }
/** 공격·방어·최대 체력. 직업 배율은 레벨·무기·방어구·반지·목걸이(공격/방어)에만 곱하고, 컬렉션·세트·목걸이 체력은 마지막에 더한다 */
export function calcStats(lv: number, cls: ClsId, eq: Equip, col: string[]): Stats {
  const c = CLS[cls] || CLS.knight, cb = colBonusOf(col), sb = setBonusOf(eq);
  const w = eq.wep, a = eq.arm, r = eq.ring, n = eq.neck;
  const atk = (6 + lv * 2.2 + (w ? IT[w.id].atk! * gm(w) + w.e * 2.5 : 0) + (r ? (IT[r.id].atk || 0) * gm(r) : 0)) * c.atk + cb.atk + sb.atk;
  const def = (lv * .6 + (a ? IT[a.id].def! * gm(a) + a.e * 1.5 : 0) + (n ? (IT[n.id].def || 0) * gm(n) : 0)) * c.def + cb.def + sb.def;
  const hp = Math.round((80 + lv * 22) * c.hp) + cb.hp + sb.hp + (n ? Math.round((IT[n.id].hp || 0) * gm(n)) : 0);
  return { atk, def, hp };
}
/** 장비 한 개의 능력치 점수(더 좋은 장비 판정용) */
export function gearValue(x: Gear): number {
  const it = IT[x.id], m = GRADE[x.g || 0].m;
  switch (it.k) {
    case 'wep': return it.atk! * m + x.e * 2;
    case 'ring': return (it.atk || 0) * m;
    case 'arm': return it.def! * m + x.e * 1.5;
    case 'neck': return ((it.def || 0) * m) + (it.hp || 0) * m / 20;
    default: return 0;
  }
}
/** 장비 한 줄 설명 */
export function gearText(x: Gear): string {
  const it = IT[x.id], m = GRADE[x.g || 0].m, r = (v: number) => +v.toFixed(1);
  if (it.k === 'wep') return `공격 +${Math.round(it.atk! * m + x.e * 2)}`;
  if (it.k === 'arm') return `방어 +${r(it.def! * m + x.e * 1.5)}`;
  if (it.k === 'ring') return `공격 +${r(it.atk! * m)}`;
  return `방어 +${r((it.def || 0) * m)} · 체력 +${Math.round((it.hp || 0) * m)}`;
}
export const SLOT_NAME: Record<SlotKind, string> = { wep: '무기', arm: '방어구', ring: '반지', neck: '목걸이' };

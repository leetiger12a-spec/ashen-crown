// 능력치 단일 함수: 게임(src/game/state.ts)과 밸런스 계산기(tools/balance.ts)가 같이 쓴다.
// P(플레이어 상태)에 의존하지 않는 순수 함수만 둔다.
import { IT, type SlotKind } from './defs.ts';
import { COLS, GRADE, CLS, SETS, type ClsId } from './content.ts';
import { HASTE, PASSIVE, ACC } from './balance.ts';

export interface Gear { id: string; e: number; g: number; c?: number; t?: number; /** 239 활·지팡이 모양(heft Shape). 없으면 타고난 모양 */ s?: string }   // c: 24 직업 각인(무기만) · t: 217 가족에게 받은 장비의 착용 레벨
export type Equip = Partial<Record<SlotKind, Gear | null>>;
export interface Bonus { atk: number; def: number; hp: number }
export const SLOTS: SlotKind[] = ['wep', 'arm', 'ring', 'neck'];

const gm = (x: Gear | null | undefined) => x ? GRADE[x.g || 0].m : 1;
/** 52 장신구 강화 배율(반지·목걸이만) */
const am = (x: Gear | null | undefined) => x ? 1 + (x.e || 0) * ACC.per : 1;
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
  const atk = (6 + lv * 2.2 + (w ? IT[w.id].atk! * gm(w) + w.e * 2 : 0) + (r ? (IT[r.id].atk || 0) * gm(r) * am(r) : 0)) * c.atk + cb.atk + sb.atk;
  const def = (lv * .6 + (a ? IT[a.id].def! * gm(a) + a.e * 1.5 : 0) + (n ? (IT[n.id].def || 0) * gm(n) * am(n) : 0)) * c.def + cb.def + sb.def;
  const hp = Math.round((80 + lv * 22) * c.hp) + cb.hp + sb.hp + (n ? Math.round((IT[n.id].hp || 0) * gm(n) * am(n)) : 0);
  if (lv >= PASSIVE.lv) { const q = PASSIVE[cls] || PASSIVE.knight; return { atk: atk * (1 + q.atk), def: def * (1 + q.def), hp: Math.round(hp * (1 + q.hp)) }; }   // 51 Lv 110 직업 패시브
  return { atk, def, hp };
}
/** 장비 한 개의 능력치 점수(더 좋은 장비 판정용) */
export function gearValue(x: Gear): number {
  if (IT[x.id].haste) return gearValue0(x) * 1.3;   // 14c 상시 1단 가속 ≈ 효율 +14% → 능력치 ×1.3 로 비교
  return gearValue0(x);
}
function gearValue0(x: Gear): number {
  const it = IT[x.id], m = GRADE[x.g || 0].m;
  switch (it.k) {
    case 'wep': return (it.atk! * m + x.e * 2) * (x.c ? (x.c >= 2 ? 1.08 : 1.05) : 1);   // 각인한 무기는 조금 더 높게(자동 장착이 각인을 버리지 않게)
    case 'ring': return (it.atk || 0) * m * am(x);
    case 'arm': return it.def! * m + x.e * 1.5;
    case 'neck': return (((it.def || 0) * m) + (it.hp || 0) * m / 20) * am(x);
    default: return 0;
  }
}
/** 장비 한 줄 설명 */
export function gearText(x: Gear): string {
  return gearText0(x) + (IT[x.id].haste ? ' · 가속' : '') + (x.c ? (x.c >= 2 ? ' · 각인 II' : ' · 각인') : '');
}
/** 40 장비 비교: 장비 하나의 공격·방어·체력 수치 */
export function gearNums(x: Gear) {
  const it = IT[x.id], m = GRADE[x.g || 0].m;
  if (it.k === 'wep') return { atk: Math.round(it.atk! * m + x.e * 2), def: 0, hp: 0 };
  if (it.k === 'arm') return { atk: 0, def: +(it.def! * m + x.e * 1.5).toFixed(1), hp: 0 };
  if (it.k === 'ring') return { atk: +(it.atk! * m).toFixed(1), def: 0, hp: 0 };
  return { atk: 0, def: +((it.def || 0) * m).toFixed(1), hp: Math.round((it.hp || 0) * m) };
}
/** 40 착용 장비 대비 차이 글(HTML): 수치 ± 와 종합 판정(▲ 더 좋음·▼ 더 나쁨, 가속·각인 포함 gearValue 기준) */
export function gearCompare(x: Gear, cur: Gear | null): string {
  const a = gearNums(x), b = cur ? gearNums(cur) : { atk: 0, def: 0, hp: 0 };
  const parts = (['atk', 'def', 'hp'] as const).map(k => { const d = +(a[k] - b[k]).toFixed(1); return d ? `${{ atk: '공격', def: '방어', hp: '체력' }[k]} ${d > 0 ? '+' : ''}${d}` : ''; }).filter(Boolean);
  const va = gearValue(x), vb = cur ? gearValue(cur) : 0, up = va > vb + 1e-9, dn = va < vb - 1e-9;
  return `<span style="color:${up ? '#8fe08f' : dn ? '#f08a8a' : '#c8bfa8'}">${up ? '▲' : dn ? '▼' : '='} 착용 대비 ${parts.join(' · ') || '같음'}</span>`;
}
function gearText0(x: Gear): string {
  const it = IT[x.id], m = GRADE[x.g || 0].m, r = (v: number) => +v.toFixed(1);
  if (it.k === 'wep') return `공격 +${Math.round(it.atk! * m + x.e * 2)}`;
  if (it.k === 'arm') return `방어 +${r(it.def! * m + x.e * 1.5)}`;
  if (it.k === 'ring') return `공격 +${r(it.atk! * m)}`;
  return `방어 +${r((it.def || 0) * m)} · 체력 +${Math.round((it.hp || 0) * m)}`;
}
/** 버프 목록: id → 남은 초. h1 1단 가속, h2 2단(공격), h2c 2단(마법사 시전), cry 군주 함성 */
export type Bufs = Record<string, number>;
export interface Speed { mv: number; as: number; cs: number }
/** 속도 배율 단일 함수: 이동 mv, 공격 as(간격·동작을 나눔), 시전 cs. gearHaste = 장비 1단(물약 1단과 안 겹침), slowT = 둔화 남은 초 */
export function speedOf(b: Bufs, gearHaste = false, slowT = 0): Speed {
  const t1 = gearHaste || (b.h1 || 0) > 0, t2 = (b.h2 || 0) > 0, c2 = (b.h2c || 0) > 0, k1 = t1 ? HASTE.t1 : 1;
  const mv = slowT > 0 ? (t1 ? 1 : HASTE.slow) : k1;   // 둔화와 1단 가속은 상쇄
  return { mv: Math.min(HASTE.mvCap, mv), as: Math.min(HASTE.asCap, k1 * (t2 ? HASTE.t2 : 1)), cs: Math.min(HASTE.asCap, k1 * (c2 ? HASTE.cast2 : 1)) };
}
export const SLOT_NAME: Record<SlotKind, string> = { wep: '무기', arm: '방어구', ring: '반지', neck: '목걸이' };

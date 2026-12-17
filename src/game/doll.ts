// 72 마법인형: 데리고 다니면 능력치 보너스만 주는 소환물(싸우지 않음, 동료 새끼늑대와 따로). 하나만 데리고 다닌다
import { DOLLS, DOLL, dollCost } from '../data/balance';
import { P, hooks, save, fx } from './state';

/** 사거나(0 → 1단계) 단계 올리기 */
export function dollUp(id: string): boolean {
  const i = DOLLS.findIndex(d => d.id === id); if (i < 0) return false;
  const d = DOLLS[i], l = P.doll.lv[id] || 0;
  if (P.lv < d.lv) { hooks.msg(`${d.n}은(는) Lv ${d.lv}부터.`, '#a99fae'); return false; }
  if (l >= DOLL.max) return false;
  const c = dollCost(i, l); if (P.gold < c) { hooks.msg(`골드가 부족하다 (${c.toLocaleString()} 필요)`, '#ff8a6a'); return false; }
  P.gold -= c; P.doll.lv[id] = l + 1; if (!P.doll.cur) P.doll.cur = id;
  hooks.msg(l ? `${d.n} ${l + 1}단계!` : `${d.n}을(를) 얻었다! 데리고 다니면 능력치가 오른다.`, d.col);
  fx.push({ k: 'lvl', x: P.x, y: P.y }); save(); hooks.dirty(); return true;
}
/** 데리고 다닐 인형 고르기(같은 걸 다시 누르면 넣어 두기) */
export function dollSet(id: string): boolean {
  if (!((P.doll.lv[id] || 0) > 0)) return false;
  P.doll.cur = P.doll.cur === id ? '' : id; save(); hooks.dirty(); return true;
}

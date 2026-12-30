// 스피릿 스톤 키우기·깃들이기(178). 능력 계산은 state.ts(치명·공격 속도·마나 회복)가 soulLv 로 읽음
import { P, fx, hooks, save } from './state';
import { today } from './progress';
import { SOUL, soulP, type SoulK } from '../data/soul';
const no = (t: string) => { hooks.msg(t, '#a99fae'); return false; };
export const canGrow = (k: SoulK) => { const l = P.soul.lv[k]; return P.lv >= SOUL.lv && l < SOUL.max && (P.inv.sshard || 0) >= SOUL.cost[l] && P.gold >= SOUL.gold[l]; };
/** 한 단계 키우기(0단계면 빚기). 성공하면 true */
export function soulGrow(k: SoulK): boolean {
  const s = P.soul, l = s.lv[k], K = SOUL[k];
  if (P.lv < SOUL.lv) return no(`스피릿 스톤은 Lv ${SOUL.lv}부터 빚을 수 있다.`); if (l >= SOUL.max) return no('이미 다 자란 스피릿 스톤이다.');
  if ((P.inv.sshard || 0) < SOUL.cost[l]) return no(`스피릿 샤드 ${SOUL.cost[l]}개가 필요하다.`); if (P.gold < SOUL.gold[l]) return no(`골드가 부족하다 (${SOUL.gold[l].toLocaleString()}).`);
  P.inv.sshard -= SOUL.cost[l]; P.gold -= SOUL.gold[l]; const ok = Math.random() < soulP(l, s.f[k]);
  if (ok) { s.lv[k]++; s.f[k] = 0; if (!s.on) s.on = k; hooks.msg(l ? `${K.n}이 ${l + 1}단계로 자랐다!` : `${K.n}을 빚었다!`, K.css); }
  else { s.f[k]++; hooks.msg(`실패. 단계는 그대로, 다음 성공률 ${Math.round(SOUL.pity * 100)}% 오름.`, '#c8a8a0'); }
  fx.push({ k: 'soul', x: P.x, y: P.y, v: k, how: ok ? 'grow' : 'fail' }); hooks.sfx(ok ? 'soulup' : 'soulfail'); save(); hooks.dirty(); return ok;
}
/** 무기에 깃들이기. 이미 깃든 돌이면 거둠 */
export function soulSet(k: SoulK) {
  const s = P.soul; if (!s.lv[k]) return no('아직 빚지 않은 스피릿 스톤이다.'); const off = s.on === k; s.on = off ? '' : k;
  hooks.msg(off ? `${SOUL[k].n}을 거두었다.` : `${SOUL[k].n}이 무기에 깃들었다.`, SOUL[k].css); if (!off) fx.push({ k: 'soul', x: P.x, y: P.y, v: k, how: 'set' }); hooks.sfx('soulset'); save(); hooks.dirty(); return true;
}
/** 지역 보스: 하루 한 번 조각 */
export function soulBoss(key: string): number { if (P.lv < SOUL.lv) return 0; const s = P.soul, t = today(); if (s.day !== t) { s.day = t; s.bs = []; } if (s.bs.includes(key)) return 0; s.bs.push(key); return SOUL.boss; }

// 248 스티드의 진행: 언제 타고 내리는지, 사고 고르기. 값은 data/steed.ts
import { RIDE, SD, STEEDS, STEED_BY, type Steed } from '../data/steed';
import { bountyReward } from '../data/balance';
import { zoneOf } from '../world/map';
import { P, fx, hooks, input, save } from './state';
import { AR } from './arena';
import { inDepth } from './depths';
import { inTomb } from './tomb';

const T = { calm: 0, hold: 0, still: 0, x: 0, y: 0 };
export const steedCur = (): Steed | undefined => STEED_BY[P.steed.cur];
export const steedCost = (s: Steed) => bountyReward(s.lv, s.min).gold;
/** 말이 못 들어가는 곳: 도전 전장, 층 던전, 묘지, 애쉬 던전 */
export const steedPlace = () => !AR.mode && !inDepth() && !inTomb() && zoneOf(P.x, P.y) !== 8 && P.y < 1e4;
export function ride(on: boolean) { if (RIDE.on === on) return; RIDE.on = on; RIDE.k = on ? 1 + (steedCur()?.mv ?? 0) : 1; T.still = 0; fx.push({ k: 'ride', x: P.x, y: P.y, on, c: steedCur()?.col ?? '#c8b8a0' }); hooks.sfx(on ? 'mount' : 'unmount'); }
export function steedTick(dt: number) {
  const s = P.steed.on ? steedCur() : undefined, m = P.tgt, d = m && !m.dead ? Math.hypot(m.x - P.x, m.y - P.y) : 99, fight = P.swing > 0 || P.castT > 0 || P.hitT > 0 || d < SD.near;
  T.calm = fight ? 0 : T.calm + dt; T.hold = P.mv && (input.kx || input.ky || input.hold) ? T.hold + dt : 0; T.still = P.mv ? 0 : T.still + dt;
  if (RIDE.on) { if (!s || P.dead || fight || T.still > SD.rest || !steedPlace()) ride(false); else RIDE.k = 1 + s.mv; return; }
  if (s && !P.dead && P.lv >= s.lv && P.mv && T.calm >= SD.calm && (P.path.length >= SD.far || T.hold >= SD.hold) && steedPlace()) ride(true);
}
export function steedBuy(id: string): boolean {
  const s = STEED_BY[id]; if (!s || P.steed.own.includes(id)) return false; const c = steedCost(s);
  if (P.lv < s.lv) { hooks.msg(`Lv ${s.lv}부터 탈 수 있다.`, '#a99fae'); return false; } if (P.gold < c) { hooks.msg(`골드가 부족하다 (${c.toLocaleString()} 필요)`, '#ff8a6a'); return false; }
  P.gold -= c; P.steed.own.push(id); P.steed.cur = id; P.steed.on = true; hooks.msg(`${s.n}과 함께한다! 먼 길에서는 저절로 올라탄다. (이동 +${Math.round(s.mv * 100)}%)`, '#ffd27a'); hooks.sfx('mount'); save(); hooks.dirty(); return true;
}
/** 고르기: 지금 것이면 쉬게 하거나 다시 부름 */
export function steedSet(id: string) { if (!P.steed.own.includes(id)) return; if (P.steed.cur === id) P.steed.on = !P.steed.on; else { P.steed.cur = id; P.steed.on = true; } if (!P.steed.on) ride(false); save(); hooks.dirty(); }
export { STEEDS };

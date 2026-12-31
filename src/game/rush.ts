// 247 챔피언 건틀릿의 진행. 들고 나기는 arena.ts, 값은 data/rush.ts
import { IT, MD, type MonDef } from '../data/defs';
import { bountyReward } from '../data/balance';
import { RU, RU_REW, rushAtk, rushHp, rushOrder } from '../data/rush';
import { trialLow } from '../data/trial';
import { ARENA } from '../world/map';
import { P, addInst, clearInst, fx, gainXp, hazards, hooks, maxHp, mons, save } from './state';
import { AR } from './arena';
import { today } from './progress';
import { FR, coGuest, coOn, coTag } from './fam';

export const RS = { on: false, i: 0, n: 0, used: 0, was: 0, list: [] as string[] };
export function rushDay() { const R = P.rush, t = today(); if (R.day !== t) { R.day = t; R.td = 0; } return R; }
/** 오늘의 순서: 내 레벨에서 만날 수 있는 보스 모두 */
export const rushList = () => rushOrder(Object.keys(MD).filter(k => MD[k].boss && (MD[k].hiLo ?? 0) <= P.lv), today());
/** 어느 보스든 내 레벨 보스의 체력·공격으로 맞춤(움직임과 공격은 제 것) */
export function rushDef(k: string, i: number): MonDef {
  const d = MD[k], b = Object.values(MD).filter(m => m.boss && (m.hiLo ?? 0) <= P.lv && m !== MD.queen).sort((x, y) => Math.abs(x.lv - P.lv) - Math.abs(y.lv - P.lv))[0], r = P.lv / b.lv, low = trialLow(P.lv);
  return { ...d, lv: P.lv, hp: Math.round(b.hp * r * rushHp(i) * (1 + RU.lowHp * low)), atk: Math.round(b.atk * r * rushAtk(i) * (1 + RU.lowAtk * low)), def: Math.round(b.def * r), xp: 0, gd: [0, 0] };
}
function next() { const k = RS.list[RS.i % RS.list.length]; clearInst(); hazards.length = 0; addInst(k, rushDef(k, RS.i), ARENA.x, ARENA.y - ARENA.ry * .45); coTag(RS.i + 1); hooks.msg(`건틀릿 ${RS.i + 1}번째 · ${MD[k].n}`, '#ff9a6a'); hooks.dirty(); }
/** 254 이끄는 폰이 부른 보스로(1부터) */
export function rushGo(s: number) { RS.i = s - 1; next(); }
export function rushOn(list = rushList()) { Object.assign(RS, { on: true, i: 0, n: 0, used: 0, was: rushDay().top, list }); if (!coOn()) next(); }
export function rushOff() { RS.on = false; hazards.length = 0; }
/** 보스가 쓰러졌는지 보고 다음을 부름 */
export function rushTick(dt: number) {
  if (coOn() && !FR.s) return; RS.used += dt; if (AR.next > 0) { if (coGuest()) return; if ((AR.next -= dt) <= 0) { AR.next = 0; RS.i++; next(); } return; }
  if (mons.some(m => m.inst && !m.dead && m.d.boss)) return;
  RS.n++; AR.next = RU.gap; AR.t = Math.min(RU.cap, AR.t + RU.add); P.hp = Math.min(maxHp(), P.hp + maxHp() * RU.heal); hazards.length = 0; clearInst();
  if (RS.n === RU.mark && (!P.rush.t10 || RS.used < P.rush.t10)) P.rush.t10 = Math.max(1, Math.round(RS.used));
  fx.push({ k: 'num', x: P.x, y: P.y, s: `${RS.n}연속`, c: '#ffd27a', big: true }); hooks.sfx('quest');
}
/** 끝남: 오늘 새로 늘린 만큼 경험치·골드, 처음 닿은 수의 보상 */
export function rushEnd() {
  const R = rushDay(), more = Math.max(0, Math.min(RU.minMax, RS.n) - Math.min(RU.minMax, R.td)), got: string[] = []; R.td = Math.max(R.td, RS.n); R.top = Math.max(R.top, RS.n);
  if (more) { const b = bountyReward(P.lv, RU.min * more); P.gold += b.gold; gainXp(b.xp); got.push(`경험치 ${b.xp.toLocaleString()} · ${b.gold.toLocaleString()} 골드`); }
  for (const r of RU_REW) if (r.n > R.got && r.n <= R.top) { for (const [k, c] of Object.entries(r.items)) { P.inv[k] = (P.inv[k] || 0) + c; got.push(`${IT[k].n} ×${c}`); } if (r.tok) { P.raid.tok = (P.raid.tok || 0) + r.tok; got.push(`레이드 토큰 ${r.tok}개`); } } R.got = Math.max(R.got, R.top);
  hooks.msg(`챔피언 건틀릿: 보스 ${RS.n}마리 연속${RS.n > RS.was ? ' · 최고 기록' : ''}${got.length ? ' — ' + got.join(' · ') : ''}`, '#ffd27a'); save();
}

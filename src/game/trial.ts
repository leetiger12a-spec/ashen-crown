// 246 엠버 크루서블: 방 셋을 한 번에 넘는 짧은 도전. 조건은 data/trial.ts, 들어가고 나가기는 arena.ts
import { MD, IT, type MonDef } from '../data/defs';
import { bountyReward } from '../data/balance';
import { BOONS, BURDENS, MODS, TR, TR_REW, modsOff, trialAtk, trialHp, trialLow, trialOf, type Burden } from '../data/trial';
import { ARENA } from '../world/map';
import { P, addInst, fx, gainXp, hazard, hooks, maxHp, mons, save, zap, type Mon } from './state';
import { AR, spot, weekKey } from './arena';
import { FR, coGuest, coMob, coOn, coOwn, coTag } from './fam';

export const TS = { on: false, n: 1, room: 1, seen: new Set<number>(), kids: new Set<number>(), stack: 0, stT: 0, rainT: 0, sparkT: 0, hp: 0, hitT: 0, keys: ['', ''], boss: '' };
/** 주가 바뀌면 새로: 이번 주 최고는 0, 시작 단계는 지난 최고보다 셋 아래 */
export function trialWeek() { const w = weekKey(), T = P.trial; if (T.wk !== w) Object.assign(T, { wk: w, wb: 0, at: Math.max(1, T.top - 3) }); return T; }
export const trialNow = () => trialOf(+weekKey());
const has = (b: Burden) => { const t = trialNow(); return t.a === b || TS.n >= TR.two && t.b === b; };
const near = (boss: boolean, n: number) => Object.keys(MD).filter(k => !!MD[k].boss === boss && (MD[k].hiLo ?? 0) <= P.lv).sort((a, b) => Math.abs(MD[a].lv - P.lv) - Math.abs(MD[b].lv - P.lv) || MD[a].lv - MD[b].lv).slice(0, n);
/** 이번 주의 식구: 내 레벨 가까이에서 주마다 다르게 고름(Lv 280 위는 같은 사냥터가 이어지므로 더 넓게) */
export function trialCast(): { keys: [string, string]; boss: string } { const w = +weekKey(), hi = P.lv > 280, L = near(false, hi ? 14 : 6), a = w % L.length, b = (a + 1 + Math.floor(w / L.length) % (L.length - 1)) % L.length, B = near(true, hi ? 7 : 3); return { keys: [L[a], L[b]], boss: B[w % B.length] }; }
export function trialDef(k: string, kind: 'mob' | 'elite' | 'boss' | 'kid', n = TS.n): MonDef {
  const d = MD[k], r = P.lv / d.lv, low = trialLow(P.lv), hp = kind === 'boss' ? TR.bossHp : kind === 'elite' ? TR.eliteHp : kind === 'kid' ? .4 : TR.hp, w = kind === 'kid' ? .2 : .5;
  return { ...d, lv: P.lv, hp: Math.round(d.hp * r * hp * trialHp(n) * (1 + TR.lowHp * low) * (has('iron') ? 1.15 : 1)), atk: Math.round(d.atk * r * (kind === 'kid' ? .7 : 1) * trialAtk(n) * (1 + TR.lowAtk * low) * (has('fury') ? 1.2 : 1)), def: Math.round(d.def * r * (has('iron') ? 1.5 : 1)), spd: d.spd * (has('swift') ? 1.35 : 1), xp: Math.round(d.xp * w), gd: [Math.round(d.gd[0] * w), Math.round(d.gd[1] * w)], agg: true, sz: kind === 'elite' ? Math.round(d.sz * 1.25) : kind === 'kid' ? Math.round(d.sz * .7) : d.sz, n: (kind === 'elite' ? '엘리트 ' : kind === 'boss' ? '크루서블 ' : '') + d.n };
}
function room(i: number) {
  TS.room = i; TS.seen.clear(); const [a, b] = TS.keys, put = (k: string, kind: 'mob' | 'elite') => { const p = spot(); addInst(k, trialDef(k, kind), p.x, p.y, kind === 'elite'); };
  if (i < 3) for (let j = 0; j < TR.mobs; j++) put(j % 2 ? b : a, 'mob'); if (i === 2) put(a, 'elite');
  if (i === 3) addInst(TS.boss, trialDef(TS.boss, 'boss'), ARENA.x, ARENA.y - ARENA.ry * .45);
  for (const m of mons) if (m.inst && !m.dead) TS.seen.add(m.id); coTag(i); hooks.msg(`크루서블 ${TS.n}단계 · 방 ${i} / 3${i === 3 ? ` · ${MD[TS.boss].n}` : ''}`, '#ffb070'); hooks.dirty();
}
/** 254 이끄는 폰이 부른 방으로 */
export function trialGo(i: number) { if (i > 1) P.hp = Math.min(maxHp(), P.hp + (P.dead ? 0 : maxHp() * TR.rest)); room(i); }
export function trialOn(n: number, c = trialCast()) { Object.assign(TS, { on: true, n, stack: 0, stT: 0, rainT: TR.rain, sparkT: TR.spark, hp: 0, hitT: 0, keys: c.keys, boss: c.boss }); TS.kids.clear(); MODS.pot = has('dry') ? TR.dry : 1; MODS.atk = trialNow().g === 'might' ? 1 + TR.might : 1; if (coOn()) TS.room = 0; else room(1); }
export function trialOff() { TS.on = false; TS.seen.clear(); TS.kids.clear(); modsOff(); }
/** 쓰러진 순간 한 번 */
function fell(m: Mon) {
  if (has('burst') && !m.d.boss && !coGuest()) hazard(m, m.x, m.y, 1.5, 1.15, .9);
  if (has('split') && !m.d.boss && !TS.kids.has(m.id)) { const c = addInst(m.key, trialDef(m.key, 'kid'), m.x + .3, m.y + .2); TS.kids.add(c.id); TS.seen.add(c.id); coMob(c, 100 + (m.co ?? 0)); }
  if (trialNow().g === 'chain') { TS.stack = Math.min(TR.chainMax, TS.stack + 1); TS.stT = TR.chainT; MODS.atk = 1 + TR.chain * TS.stack; }
}
/** 'win' 셋째 방까지 넘음 */
export function trialTick(dt: number): 'win' | '' {
  if (coOn() && !FR.s) return ''; const L = mons.filter(m => m.inst && TS.seen.has(m.id)), live = L.filter(m => !m.dead), g = trialNow().g;
  for (const m of L) if (m.dead) { TS.seen.delete(m.id); fell(m); }
  if (has('mend')) for (const m of live) if (m.hp > 0) m.hp = Math.min(m.mhp, m.hp + m.mhp * (m.d.boss ? TR.mendBoss : TR.mend) * dt);
  if (has('rain') && live.length && (TS.rainT -= dt) <= 0) { TS.rainT = TR.rain; hazard(live[0], P.x, P.y, 1.35, 1.2, .75); coOwn(); }
  if (g === 'chain' && TS.stack && (TS.stT -= dt) <= 0) { TS.stack = 0; MODS.atk = 1; }
  if (g === 'leech') { const h = live.reduce((a, m) => a + m.hp, 0); if (h < TS.hp - 1) TS.hitT = 1; TS.hp = h; if ((TS.hitT -= dt) > 0 && P.hp > 0) P.hp = Math.min(maxHp(), P.hp + maxHp() * TR.leech * dt); }
  if (g === 'focus') for (const k in P.scd) if (P.scd[k] > 0) P.scd[k] = Math.max(0, P.scd[k] - dt * TR.focus);
  if (g === 'spark' && (TS.sparkT -= dt) <= 0) { const N = live.map(m => ({ m, d: Math.hypot(m.x - P.x, m.y - P.y) })).filter(o => o.d < 6.5).sort((a, b) => a.d - b.d).slice(0, 3); if (N.length) { TS.sparkT = TR.spark; hooks.sfx('fs_bolt', 0, undefined, N[0].m); for (const o of N) { fx.push({ k: 'trial', x: o.m.x, y: o.m.y, fx: P.x, fy: P.y }); zap(o.m, TR.sparkK); } } }
  if (!mons.some(m => m.inst && !m.dead)) { if (TS.room >= 3) return 'win'; if (coGuest()) return ''; if (AR.next <= 0) AR.next = TR.gap; else if ((AR.next -= dt) <= 0) { AR.next = 0; P.hp = Math.min(maxHp(), P.hp + maxHp() * TR.rest); room(TS.room + 1); } }
  return '';
}
/** 넘음: 이번 주 최고·역대 최고를 올리고, 새로 넘은 단계의 보상을 모두 줌 */
export function trialWin() {
  const T = trialWeek(), co = coOn(), n = co ? Math.min(TS.n, T.at + 3) : TS.n, was = T.wb, got: string[] = []; T.wb = Math.max(T.wb, n); T.top = Math.max(T.top, n); T.at = Math.min(TR.max, co ? Math.max(T.at, n + 1) : n + 1);
  for (const r of TR_REW) if (r.n > was && r.n <= T.wb) { if (r.min) { const b = bountyReward(P.lv, r.min); P.gold += b.gold; gainXp(b.xp); got.push(`경험치 ${b.xp.toLocaleString()} · ${b.gold.toLocaleString()} 골드`); } for (const [k, c] of Object.entries(r.items ?? {})) { P.inv[k] = (P.inv[k] || 0) + c; got.push(`${IT[k].n} ×${c}`); } if (r.tok) { P.raid.tok = (P.raid.tok || 0) + r.tok; got.push(`레이드 토큰 ${r.tok}개`); } }
  hooks.msg(`크루서블 ${n}단계 돌파!${got.length ? ' ' + got.join(' · ') : ''}`, '#ffd27a'); fx.push({ k: 'num', x: P.x, y: P.y, s: `${n}단계 돌파`, c: '#ffd27a', big: true }); hooks.sfx('quest'); save();
}
/** 못 넘음: 다음에는 한 단계 아래(이미 넘은 단계까지는 안 내려감) */
export function trialLose() { if (coOn()) { hooks.msg('함께 도전 실패. 다시 해 보자!', '#ff8080'); return; } const T = trialWeek(); T.at = Math.max(1, T.wb + 1, TS.n - 1); hooks.msg(`크루서블 ${TS.n}단계 실패${T.at < TS.n ? ` · 다음은 ${T.at}단계부터` : ''}`, '#ff8080'); save(); }
/** 창에 보일 이번 주 조건 */
export const trialText = () => { const t = trialNow(); return { a: BURDENS[t.a], b: BURDENS[t.b], g: BOONS[t.g] }; };

// 260 시즌 타워: 한 번에 오르는 타워. 조건·카드는 data/season.ts, 들어가고 나가기는 arena.ts
import { MD, IT, type MonDef } from '../data/defs';
import { bountyReward } from '../data/balance';
import { MODS, TR, modsOff, trialLow } from '../data/trial';
import { CARDS, SE, SE_REW, bossFloor, monthKey, seasonAtk, seasonHp, seasonOf, type Card } from '../data/season';
import { ARENA } from '../world/map';
import { P, addInst, fx, gainXp, hazard, hooks, maxHp, mons, save, zap, type Mon } from './state';
import { AR, spot } from './arena';

export const ST = { on: false, f: 1, cards: {} as Partial<Record<Card, number>>, offer: [] as Card[], wait: 0, seen: new Set<number>(), kids: new Set<number>(), rainT: 0, sparkT: 0, hp: 0, hitT: 0, gap: 0, used: 0 };
/** 달이 바뀌면 지난달 기록을 뒤로 넘기고 새로 */
export function seasonMonth() { const k = monthKey(), T = P.season; if (T.mo !== k) { if (T.mo && T.best) T.log = [{ m: T.mo, f: T.best }, ...T.log.filter(x => x.m !== T.mo)].slice(0, SE.keep); Object.assign(T, { mo: k, best: 0, sec: 0 }); } return T; }
export const seasonNow = () => seasonOf(monthKey());
const lit = (c: Card) => ST.cards[c] ?? 0;
/** 카드 힘: 장수 × 한 장의 힘, 이달의 카드는 더 셈 */
const pow = (c: Card) => lit(c) * CARDS[c].k * (seasonNow().c === c ? SE.boost : 1);
const near = (boss: boolean, n: number) => Object.keys(MD).filter(k => !!MD[k].boss === boss && (MD[k].hiLo ?? 0) <= P.lv).sort((a, b) => Math.abs(MD[a].lv - P.lv) - Math.abs(MD[b].lv - P.lv) || MD[a].lv - MD[b].lv).slice(0, n);
/** 층마다 식구가 바뀜: 내 레벨 가까이에서 달과 층으로 고름 */
export function seasonCast(f: number): { keys: [string, string]; boss: string } { const k = monthKey(), s = +k.slice(0, 4) * 12 + +k.slice(5), hi = P.lv > 280, L = near(false, hi ? 14 : 6), B = near(true, hi ? 7 : 3), a = (s * 5 + Math.floor((f - 1) / 2) * 5) % L.length; return { keys: [L[a], L[(a + 1 + s % (L.length - 1)) % L.length]], boss: B[(s + Math.floor(f / 4)) % B.length] }; }
export function seasonDef(k: string, kind: 'mob' | 'elite' | 'boss' | 'kid', f = ST.f): MonDef {
  const d = MD[k], r = P.lv / d.lv, low = trialLow(P.lv), R = seasonNow().r, w = kind === 'kid' ? .1 : SE.xp, hp = kind === 'boss' ? SE.bossHp : kind === 'elite' ? SE.eliteHp : kind === 'kid' ? .35 : SE.hp * (R === 'horde' ? .78 : 1);
  return { ...d, lv: P.lv, hp: Math.round(d.hp * r * hp * seasonHp(f) * (1 + TR.lowHp * low) * (R === 'iron' ? 1.12 : 1)), atk: Math.round(d.atk * r * (kind === 'kid' ? .7 : 1) * seasonAtk(f) * (1 + TR.lowAtk * low) * (R === 'fury' ? 1.2 : 1)), def: Math.round(d.def * r * (R === 'iron' ? 1.4 : 1)), spd: d.spd * (R === 'swift' ? 1.35 : 1) * (1 - Math.min(.6, pow('frost'))), xp: Math.round(d.xp * w), gd: [Math.round(d.gd[0] * w), Math.round(d.gd[1] * w)], agg: true, sz: kind === 'elite' ? Math.round(d.sz * 1.25) : kind === 'kid' ? Math.round(d.sz * .7) : d.sz };
}
const isBoss = (f = ST.f) => bossFloor(f, seasonNow().r);
function mods() { MODS.pot = seasonNow().r === 'dry' ? TR.dry : 1; MODS.atk = 1 + pow('might') + (isBoss() ? pow('hunter') : 0); MODS.hurt = 1 - Math.min(.7, pow('guard')); }
function floor(f: number) {
  ST.f = AR.floor = f; ST.seen.clear(); ST.kids.clear(); mods(); const R = seasonNow().r, { keys: [a, b], boss } = seasonCast(f), put = (k: string, kind: 'mob' | 'elite') => { const p = spot(); addInst(k, seasonDef(k, kind), p.x, p.y, kind === 'elite'); };
  if (isBoss(f)) addInst(boss, seasonDef(boss, 'boss'), ARENA.x, ARENA.y - ARENA.ry * .45);
  else { const n = SE.mobs + (R === 'horde' ? 2 : 0) - (R === 'giant' ? 1 : 0); for (let j = 0; j < n; j++) put(j % 2 ? b : a, 'mob'); if (R === 'giant' || f % 5 === 3) put(a, 'elite'); }
  for (const m of mons) if (m.inst && !m.dead) ST.seen.add(m.id); hooks.msg(`시즌 타워 ${f}층${isBoss(f) ? ` · ${MD[boss].n}` : ''}`, '#ffb070'); hooks.dirty();
}
export function seasonOn() { Object.assign(ST, { on: true, cards: {}, offer: [], wait: 0, rainT: TR.rain, sparkT: TR.spark, hp: 0, hitT: 0, gap: 0, used: 0 }); floor(1); }
export function seasonOff() { ST.on = false; ST.offer = []; ST.seen.clear(); ST.kids.clear(); modsOff(); }
/** 카드 셋: 아직 세 장이 안 된 것 가운데. 이달의 카드는 네 번에 한 번꼴로 꼭 섞임 */
function deal() { const L = (Object.keys(CARDS) as Card[]).filter(c => lit(c) < SE.stack), out: Card[] = []; const s = seasonNow().c; if (L.includes(s) && Math.random() < .5) { out.push(s); L.splice(L.indexOf(s), 1); } while (out.length < 3 && L.length) out.push(...L.splice(Math.floor(Math.random() * L.length), 1)); ST.offer = out; ST.wait = P.auto ? SE.waitAuto : SE.wait; hooks.dirty(); }
/** 저절로 고를 때의 차례: 체력이 모자라면 지키는 카드, 아니면 치는 카드 */
export const autoCard = (L: Card[]) => { const hurt = P.hp < maxHp() * .55, W: Record<Card, number> = { might: 9, focus: 7, spark: 6, blast: 5, hunter: 5, sand: 4, guard: hurt ? 12 : 6, leech: hurt ? 11 : 6, rest: hurt ? 10 : 3, frost: hurt ? 8 : 2 }; return [...L].sort((a, b) => W[b] + (seasonNow().c === b ? 3 : 0) - W[a] - (seasonNow().c === a ? 3 : 0))[0]; };
export function pickCard(c: Card): boolean { if (!ST.on || !ST.offer.includes(c)) return false; ST.cards[c] = lit(c) + 1; ST.offer = []; ST.gap = .01; mods(); hooks.msg(`${CARDS[c].n} 카드 ${lit(c) > 1 ? `${lit(c)}장째` : '획득'}`, '#ffd27a'); fx.push({ k: 'num', x: P.x, y: P.y, s: CARDS[c].n, c: '#ffd27a', big: true }); hooks.sfx('ui'); hooks.dirty(); return true; }
/** 쓰러진 순간 한 번 */
function fell(m: Mon) {
  const R = seasonNow().r; if (R === 'burst' && !m.d.boss) hazard(m, m.x, m.y, 1.5, 1.15, .7);
  if (R === 'split' && !m.d.boss && !ST.kids.has(m.id)) { const c = addInst(m.key, seasonDef(m.key, 'kid'), m.x + .3, m.y + .2); ST.kids.add(c.id); ST.seen.add(c.id); }
  if (lit('blast')) { fx.push({ k: 'warp', x: m.x, y: m.y }); for (const o of mons) if (o.inst && !o.dead && Math.hypot(o.x - m.x, o.y - m.y) < 3.2) zap(o, pow('blast')); }
}
/** 넘은 층의 첫 보상과 기록 */
function passed() {
  const T = seasonMonth(), f = ST.f, was = T.best, got: string[] = []; if (f > was) { T.best = f; T.sec = Math.round(ST.used); T.top = Math.max(T.top, f); }
  for (const r of SE_REW) if (r.n > was && r.n <= T.best) { if (r.min) { const b = bountyReward(P.lv, r.min); P.gold += b.gold; gainXp(b.xp); got.push(`경험치 ${b.xp.toLocaleString()} · ${b.gold.toLocaleString()} 골드`); } for (const [k, c] of Object.entries(r.items ?? {})) { P.inv[k] = (P.inv[k] || 0) + c; got.push(`${IT[k].n} ×${c}`); } if (r.tok) { P.raid.tok = (P.raid.tok || 0) + r.tok; got.push(`레이드 토큰 ${r.tok}개`); } }
  if (got.length) { hooks.msg(`시즌 ${f}층 보상! ${got.join(' · ')}`, '#ffd27a'); hooks.sfx('quest'); } if (f > was) save();
}
/** 'end' 끝 층까지 오름 */
export function seasonTick(dt: number): 'end' | '' {
  if (ST.offer.length) { if ((ST.wait -= dt) <= 0) pickCard(autoCard(ST.offer)); return ''; }   // 고르는 동안은 시간이 멈춤
  if (ST.gap > 0) { if ((ST.gap -= dt) <= 0) { ST.gap = 0; floor(ST.f + 1); } return ''; }
  AR.t -= dt; ST.used += dt; const R = seasonNow().r, L = mons.filter(m => m.inst && ST.seen.has(m.id));
  for (const m of L) if (m.dead) { ST.seen.delete(m.id); fell(m); }
  const live = mons.filter(m => m.inst && !m.dead && ST.seen.has(m.id));
  if (R === 'mend') for (const m of live) if (m.hp > 0) m.hp = Math.min(m.mhp, m.hp + m.mhp * (m.d.boss ? TR.mendBoss : TR.mend) * dt);
  if (R === 'rain' && live.length && (ST.rainT -= dt) <= 0) { ST.rainT = TR.rain; hazard(live[0], P.x, P.y, 1.35, 1.2, .6); }
  if (lit('leech')) { const h = live.reduce((a, m) => a + m.hp, 0); if (h < ST.hp - 1) ST.hitT = 1; ST.hp = h; if ((ST.hitT -= dt) > 0 && P.hp > 0) P.hp = Math.min(maxHp(), P.hp + maxHp() * pow('leech') * dt); }
  if (lit('focus')) for (const k in P.scd) if (P.scd[k] > 0) P.scd[k] = Math.max(0, P.scd[k] - dt * pow('focus'));
  if (lit('spark') && (ST.sparkT -= dt) <= 0) { const N = live.map(m => ({ m, d: Math.hypot(m.x - P.x, m.y - P.y) })).filter(o => o.d < 6.5).sort((a, b) => a.d - b.d).slice(0, 3); if (N.length) { ST.sparkT = TR.spark; hooks.sfx('fs_bolt', 0, undefined, N[0].m); for (const o of N) { fx.push({ k: 'trial', x: o.m.x, y: o.m.y, fx: P.x, fy: P.y }); zap(o.m, pow('spark')); } } }
  if (!mons.some(m => m.inst && !m.dead)) {
    passed(); const g = (isBoss() ? SE.bossGain : SE.gain) * (R === 'hour' ? SE.hour : 1) + pow('sand'); AR.t = Math.min(SE.cap, AR.t + g); P.hp = Math.min(maxHp(), P.hp + maxHp() * (SE.rest + pow('rest')));
    fx.push({ k: 'num', x: P.x, y: P.y, s: `${ST.f}층 돌파`, c: '#ffd27a', big: true }); if (ST.f >= SE.max) return 'end'; ST.gap = SE.gap; if (ST.f % SE.pick === 0) deal();
  }
  return '';
}
/** 오르기를 마침(쓰러짐·시간 끝·나가기) */
export function seasonEnd() { const T = seasonMonth(), n = ST.f - (mons.some(m => m.inst && !m.dead) ? 1 : 0); hooks.msg(n ? `시즌 타워 ${n}층까지 올랐다 · 이달 최고 ${T.best}층` : '시즌 타워에서 물러났다.', '#ffd27a'); save(); }

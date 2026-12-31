// 249 가족 대전의 진행. 맞는 쪽 폰이 제 체력을 정하고(그림이 늦어도 다투지 않게), 때린 쪽은 비율만 보냄. 상대는 내 화면에서 '때릴 수 있는 그림자'(look: duel)로 서고 그 위에 가족의 몸이 그려짐
import { MD, type MonDef } from '../data/defs';
import { bountyReward } from '../data/balance';
import { DL1, DU_K, helpOf, orbAt } from '../data/duel';
import { ARENA } from '../world/map';
import { P, addInst, atk, clockNow, fx, gainXp, hooks, maxHp, save, spd, type Mon } from './state';
import { AR, enterDuel, leave } from './arena';
import { SH, type Pal } from './share';
import { today } from './progress';
import { josa } from '../data/josa';

export const DU = { ph: 'none' as 'none' | 'ask' | 'asked' | 'on', foe: 0, nick: '', cls: 'knight', lv: 1, side: 0, seed: 1, at: 0, wait: 0, hp: 1, eh: 1, res: '' as '' | 'win' | 'lose' | 'draw', end: 0, m: null as Mon | null, seen: 0, n: 0, ko: 0, both: false, orb: 0, orbs: [] as { n: number; x: number; y: number; t: number; f: number }[] };
let pals: Pal[] = [], out = 0, sT = 0, hT = 0, last = 0, keep = 1; const num = (v: unknown, lo: number, hi: number, d = lo) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const say = (o: Record<string, unknown>) => SH.send(DU.foe, o), me = () => ({ c: P.cls, l: P.lv });
const reset = () => Object.assign(DU, { ph: 'none', foe: 0, m: null, orbs: [], res: '', end: 0 });
export const duelOn = () => AR.mode === 'duel';
export function duelSync(l: Pal[]) { pals = l; if ((DU.ph === 'ask' || DU.ph === 'asked') && (clockNow() - DU.at > DL1.ask || !l.some(p => p.id === DU.foe) && !SH.nick(DU.foe))) { reset(); hooks.dirty(); } }
/** 겨루자고 청함 */
export function duelAsk(id: number, nick: string): boolean { if (AR.mode || P.dead || DU.ph !== 'none') return false; Object.assign(DU, { ph: 'ask', foe: id, nick, at: clockNow(), seed: 1 + Math.floor(Math.random() * 1e6) }); say({ k: 'Da', ...me(), s: DU.seed }); hooks.msg(`${nick}에게 대전을 청했다.`, '#ffd27a'); hooks.dirty(); return true; }
export function duelYes(): boolean { if (DU.ph !== 'asked' || AR.mode || P.dead) return false; say({ k: 'Dy', ...me() }); start(1); return true; }
export function duelNo() { if (DU.ph !== 'asked' && DU.ph !== 'ask') return; say({ k: 'Dn' }); reset(); hooks.dirty(); }
function start(side: number) {
  const d: MonDef = { ...MD.dknight, n: DU.nick, lv: DU.lv, boss: true, hp: 1e15, atk: 0, def: 0, spd: 0, xp: 0, gd: [0, 0], agg: false, mv: undefined } as MonDef; keep = Math.max(.3, P.hp / maxHp()); enterDuel(side); Object.assign(DU, { ph: 'on', side, wait: DL1.wait, hp: 1, eh: 1, res: '', ko: 0, both: false, end: 0, seen: clockNow(), n: 0, orb: DL1.orb, orbs: [] }); out = sT = hT = 0;
  const m = DU.m = addInst('dknight', d, ARENA.x + (side ? -1 : 1) * DL1.side, ARENA.y); m.look = 'duel'; m.st = 'idle'; m.cd = 1e9; last = m.hp; hooks.msg(`${josa(DU.nick, '과')} 대전! 3초 뒤 시작`, '#ff9a6a'); hooks.sfx('roar'); hooks.dirty();
}
/** 지금 한 번에 내보내는 피해의 배율: 공격력과 공격 빠르기를 나눠 레벨·장비 차이를 없앰 */
export const duelMul = () => DL1.base / Math.max(1, atk()) / Math.max(.5, spd().as) * (DU_K[P.cls]?.out ?? 1) * helpOf(P.lv, DU.lv);
export function duelTick(dt: number) {
  const m = DU.m; if (!m) { leave(); return; } const p = pals.find(q => q.id === DU.foe), now = clockNow(); P.hp = Math.max(1, Math.round(maxHp() * Math.max(.001, DU.hp))); P.dead = 0;
  if (DU.res) { m.hp = m.mhp * .5; if ((DU.end -= dt) <= 0) leave(); return; }
  if (p) { DU.seen = now; const e = Math.hypot(p.x - m.x, p.y - m.y) > 5 ? 1 : 1 - Math.exp(-dt * 9); m.x += (p.x - m.x) * e; m.y += (p.y - m.y) * e; } else if (now - DU.seen > DL1.gone) { finish('draw', `${DU.nick}의 연결이 끊겼다.`); return; }
  const hit = Math.max(0, last - m.hp); m.hp = last = m.mhp * Math.max(.02, DU.eh); m.dead = false;
  if (DU.wait > 0) { const w = Math.ceil(DU.wait); DU.wait -= dt; P.tgt = null; if (Math.ceil(DU.wait) !== w) hooks.sfx('ui'); if (DU.wait <= 0) { hooks.msg('시작!', '#ffd27a'); if (P.auto) P.tgt = m; } return; }
  if (P.auto && P.tgt !== m) P.tgt = m;   // 자동은 레벨 차이가 크면 보스를 피하므로 여기서 늘 상대를 노리게
  out = Math.min(DL1.cap, out + hit * duelMul()); if ((hT -= dt) <= 0) { hT = .12; if (out > 1e-4 || m.slow > 0) { say({ k: 'Dh', q: Math.round(out * 1e4) / 1e4, ...(m.slow > 0 ? { s: 1 } : {}) }); out = 0; m.slow = 0; } } if ((sT -= dt) <= 0) { sT = .15; say({ k: 'Ds', h: Math.round(DU.hp * 1e3) / 1e3 }); }
  if ((DU.orb -= dt) <= 0) { DU.orb = DL1.orb; const o = orbAt(DU.seed, ++DU.n); DU.orbs.push({ n: DU.n, x: ARENA.x + o.x * ARENA.rx * .8, y: ARENA.y + o.y * ARENA.ry * .8, t: DL1.orbLife, f: 0 }); }
  for (let i = DU.orbs.length - 1; i >= 0; i--) { const o = DU.orbs[i]; o.t -= dt; if ((o.f -= dt) <= 0) { o.f = 1; fx.push({ k: 'warn', x: o.x, y: o.y, r: DL1.orbR, t: 1, c: '#5affa0' }); } if (o.t <= 0) DU.orbs.splice(i, 1); else if (Math.hypot(P.x - o.x, P.y - o.y) < DL1.orbR) { DU.orbs.splice(i, 1); DU.hp = Math.min(1, DU.hp + DL1.orbHp); say({ k: 'Do', n: o.n }); fx.push({ k: 'heal', x: P.x, y: P.y, c: '#5affa0' }); hooks.sfx('heal'); } }
  AR.t -= dt; if (AR.t <= 0 && (DU.side === 0 || AR.t < -3)) { const r = Math.abs(DU.hp - DU.eh) < .01 ? 'draw' : DU.hp > DU.eh ? 'win' : 'lose'; say({ k: 'De', r: r === 'draw' ? 'D' : r === 'win' ? 'L' : 'W' }); finish(r, '시간 끝.'); }
}
function finish(r: 'win' | 'lose' | 'draw', why = '') {
  if (DU.res || DU.ph !== 'on') return; DU.res = r; DU.end = 3; P.tgt = null; P.auto = false; const D = P.duel, t = today(); if (D.day !== t) { D.day = t; D.n = 0; } let got = '';
  if (r !== 'draw' || AR.t <= 0) { if (r === 'win') D.w++; else if (r === 'lose') D.l++; if (D.n < DL1.daily) { D.n++; const b = bountyReward(P.lv, r === 'win' ? DL1.win : DL1.lose); P.gold += b.gold; gainXp(b.xp); got = ` 경험치 ${b.xp.toLocaleString()} · ${b.gold.toLocaleString()} 골드`; } }
  hooks.msg(`${why ? why + ' ' : ''}${r === 'win' ? `${DU.nick}에게 이겼다!` : r === 'lose' ? `${DU.nick}에게 졌다.` : '비겼다.'}${got}`, r === 'win' ? '#ffd27a' : '#c8b8a0'); fx.push({ k: 'num', x: P.x, y: P.y, s: r === 'win' ? '승리' : r === 'lose' ? '패배' : '무승부', c: r === 'win' ? '#ffd27a' : '#c8c8d8', big: true }); hooks.sfx(r === 'win' ? 'quest' : 'ui'); save(); hooks.dirty();
}
/** 말이 오가는 사이 둘 다 쓰러짐(두 폰이 저마다 '졌다'고 함): 덜 깊이 맞은 쪽이 이김. 같으면 도전한 쪽. 두 폰이 같은 답을 냄 */
function both(foe: number) { DU.both = true; const D = P.duel; if (foe < DU.ko || (foe === DU.ko && DU.side !== 0)) return; DU.res = 'win'; D.l = Math.max(0, D.l - 1); D.w++; hooks.msg(`간발의 차로 ${DU.nick}에게 이겼다!`, '#ffd27a'); fx.push({ k: 'num', x: P.x, y: P.y, s: '승리', c: '#ffd27a', big: true }); hooks.sfx('quest'); save(); hooks.dirty(); }
/** 나갈 때(arena leave): 끝나기 전에 나가면 짐 */
export function duelEnd() { if (DU.ph === 'on' && !DU.res) { say({ k: 'De', r: 'W' }); finish('lose', '대전을 그만두었다.'); } if (DU.m) DU.m.look = undefined; P.hp = Math.max(1, Math.round(maxHp() * keep)); reset(); }
/** 가족이 보낸 대전 말. 내 것이면 true */
export function onDuel(from: number, v: Record<string, unknown>): boolean {
  const k = v.k; if (typeof k !== 'string' || k.length !== 2 || k[0] !== 'D') return false; const info = () => { DU.cls = typeof v.c === 'string' && Object.hasOwn(DU_K, v.c) ? v.c : 'knight'; DU.lv = Math.round(num(v.l, 1, 999)); };
  if (k === 'Da') { const n = pals.find(p => p.id === from)?.nick ?? SH.nick(from); /* 방금 들어온 가족은 자리 소식이 아직 없을 수 있음(261) */ if (!n || AR.mode || P.dead || DU.ph !== 'none') { SH.send(from, { k: 'Dn' }); return true; } Object.assign(DU, { ph: 'asked', foe: from, nick: n, at: clockNow(), seed: Math.round(num(v.s, 1, 1e6)) }); info(); hooks.msg(`${n}: 대전하자! 가족 방을 여세요`, '#ff9a6a'); hooks.sfx('quest'); hooks.dirty(); return true; }
  if (from !== DU.foe) return true;
  if (k === 'Dn') { if (DU.ph === 'ask' || DU.ph === 'asked') { hooks.msg(`${DU.nick}: 지금은 어려움`, '#a99fae'); reset(); hooks.dirty(); } return true; }
  if (k === 'Dy') { if (DU.ph === 'ask') { info(); if (AR.mode || P.dead) { say({ k: 'De', r: 'W' }); reset(); } else start(0); } return true; }
  if (k === 'De' && v.r === 'W' && DU.ph === 'on' && DU.res === 'lose' && DU.ko && !DU.both) { both(num(v.o, 0, 99)); return true; }
  if (DU.ph !== 'on' || DU.res) return true;
  if (k === 'Dh') { if (DU.wait > 0 || (P.bufs.blink || 0) > 0) return true; const q = num(v.q, 0, DL1.cap) * (DU_K[P.cls]?.in ?? 1); if (v.s) P.slowT = Math.max(P.slowT, 1.2); if (q > 0) { DU.hp -= q; P.hitT = .15; fx.push({ k: 'num', x: P.x, y: P.y, s: `−${Math.max(1, Math.round(q * 100))}%`, c: '#ff8a7a' }); fx.push({ k: 'hit', x: P.x, y: P.y, c: '#ffb0a0', mk: 'dknight' }); hooks.sfx('hurt'); } if (DU.hp <= 0) { DU.ko = Math.max(1e-6, -DU.hp); DU.hp = 0; say({ k: 'De', r: 'W', o: DU.ko }); finish('lose'); } }
  else if (k === 'Ds') DU.eh = num(v.h, 0, 1); else if (k === 'Do') { const i = DU.orbs.findIndex(o => o.n === v.n); if (i >= 0) { const o = DU.orbs[i]; DU.orbs.splice(i, 1); fx.push({ k: 'heal', x: o.x, y: o.y, c: '#5affa0' }); } }
  else if (k === 'De') finish(v.r === 'W' ? 'win' : v.r === 'L' ? 'lose' : 'draw');
  return true;
}

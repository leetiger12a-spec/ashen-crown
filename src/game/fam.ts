// 가족 방 4단계(219): 가족 보스 레이드. 먼저 연 폰(이끄는 폰)이 보스를 움직이고 자리·체력 비율·경고 원·투사체·부하를 모두에게 보냄.
// 보스는 주간 레이드판 그대로(221). 피해는 자기 폰에서 받음. 이끄는 폰이 나가면 남은 사람 가운데 번호가 작은 폰이 이어받음.
import { MD } from '../data/defs';
import { CO, FAM, famOk } from '../data/scale';
import { MON_ATK_T } from '../render/dir';
import { P, mons, fx, proj, hazards, hooks, clockNow, def, hurtMe, killMon, later, matk, roll, stepTo, bossSpecial, addMinion, type Mon } from './state';
import { wakeSay } from './high';
import { BOSS } from '../data/balance';
import { AR } from './arena';
import { SH, raise, type Pal } from './share';
import { TS, trialGo } from './trial';
import { RS, rushGo } from './rush';

/** m = 내 화면의 보스, head = 이끄는 폰, peers = 함께 싸우는 가족(마지막 소식 때), inv = 받은 초대 */
export const FR = { m: null as Mon | null, k: '', head: 0, id: 1, peers: new Map<number, number>(), inv: null as { b: string; head: number; at: number; n: string; co?: Co } | null,
  /** 254 함께 도전: 어떤 도전인지, 지금 방(건틀릿은 몇 번째 보스, 0 은 기다리는 중)·시작까지 남은 초·적의 공격(받는 쪽이 비율로 되돌림) */ co: '' as '' | CoKind, s: 0, wait: 0, a: 1 };
export type CoKind = 'trial' | 'rush'; type Co = { k: CoKind; n: number; c: string[]; s: number };
let hT = 0, sT = 0, qT = 0, tgt = 0, tgT = 0, told = -99; let sent = new WeakSet<object>(), seen = new Set<Mon>(), pals: Pal[] = [];
const num = (v: unknown, lo: number, hi: number, d = lo) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const live = () => pals.filter(p => FR.peers.has(p.id)), size = () => 1 + FR.peers.size, r2 = (v: number) => Math.round(v * 100) / 100, r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const all = (o: Record<string, unknown>) => { for (const id of FR.peers.keys()) SH.send(id, o); };
export const coOn = () => !!FR.co && AR.mode === FR.co, teamOn = () => AR.mode === 'fam' || coOn(), coGuest = () => coOn() && !famLead();
export const famOn = () => teamOn() && !!FR.m, famLead = () => FR.head === FR.id;
const fresh = () => FR.inv && clockNow() - FR.inv.at < 4 ? FR.inv : null;
export const famInv = () => { const v = fresh(); return v && !v.co ? v : null; }, coInv = () => { const v = fresh(); return v?.co ? v : null; };
export function famStart(m: Mon, k: string) {
  const v = famInv(), join = v && v.b === k; Object.assign(FR, { m, k, co: '', a: m.d.atk, head: join ? v.head : FR.id, inv: null }); FR.peers.clear(); if (join) FR.peers.set(v.head, clockNow()); m.fam = true; m.roar = FAM.wait; hT = sT = qT = tgT = 0; tgt = 0; sent = new WeakSet(); seen = new Set(); if (join) { m.rem = 4; m.gx = m.x; m.gy = m.y; }
  if (!join) for (const p of pals) SH.send(p.id, { k: 'I', b: k, h: FR.head });
}
export function famEnd() { if (FR.m) { FR.m.fam = undefined; FR.m.rem = undefined; FR.m.q = 0; } FR.m = null; FR.co = ''; all({ k: 'O' }); FR.peers.clear(); }
/* ---------- 254 함께 도전(크루서블·건틀릿) ---------- */
/** 이끄는 폰이 단계·식구·지금 방을 알리고, 저마다 자기 레벨로 같은 적을 세움. 체력은 비율로 주고받음 */
export function coStart(k: CoKind) { const v = coInv(), join = v?.co!.k === k; Object.assign(FR, { m: null, k: '', co: k, s: 0, wait: join ? 0 : CO.wait, head: join ? v!.head : FR.id, inv: null }); FR.peers.clear(); if (join) FR.peers.set(v!.head, clockNow()); hT = sT = qT = tgT = 0; tgt = 0; sent = new WeakSet(); seen = new Set(); if (!join) hooks.msg(`가족을 기다리는 중 ${CO.wait}초`, '#8fe0ff'); }
const card = () => ({ k: 'J', b: FR.co, h: FR.head, s: FR.s, n: FR.co === 'trial' ? TS.n : 0, c: FR.co === 'trial' ? [...TS.keys, TS.boss] : RS.list.slice(0, 90) });
/** 새 방의 적에 번호를 달고 사람 수만큼 체력을 늘림. trial.ts·rush.ts 가 방을 세운 바로 뒤에 부름 */
export function coTag(s: number) {
  if (!coOn()) return; for (const m of mons) if (m.co !== undefined) m.co = undefined; FR.s = s; const L = mons.filter(m => m.inst && !m.dead), g = !famLead(); FR.m = L.find(m => m.d.boss) ?? null; FR.a = L[0]?.d.atk ?? 1; let j = 0; tgt = 0; tgT = 0;
  for (const m of L) coMob(m, ++j, g); if (famLead()) { sT = 0; for (const p of pals) SH.send(p.id, card()); }
}
export function coMob(m: Mon, j: number, g = !famLead()) { if (!coOn()) return; if (m.d.boss) m.fam = true; else m.co = j; m.mhp = m.hp = Math.round(m.hp * (1 + CO.hp * (size() - 1))); if (g) { m.rem = 4; m.gx = m.x; m.gy = m.y; } }
const coMobs = () => mons.filter(m => m.inst && m.co !== undefined);
/** 내 자리에만 떨어지는 불덩이(메테오)는 남에게 보내지 않음 */
export const coOwn = () => { const h = hazards.at(-1); if (h) sent.add(h); };
/** 이끄는 폰: 작은 적이 다른 가족을 노리는 칸 */
export function coMon(m: Mon, dt: number): boolean {
  if (m.co === undefined || !coOn() || !famLead()) return false; const L = live().filter(p => !p.dead); if (!L.length) return !!P.dead;
  if ((m.mtT = (m.mtT ?? 0) - dt) <= 0 || m.mt && !L.some(p => p.id === m.mt) || !m.mt && P.dead) { m.mtT = 5; const c = [...L.map(p => ({ i: p.id, d: Math.hypot(p.x - m.x, p.y - m.y) })), ...P.dead ? [] : [{ i: 0, d: Math.hypot(P.x - m.x, P.y - m.y) }]].sort((a, b) => a.d - b.d); m.mt = c[0].i || undefined; }
  const T = m.mt ? L.find(p => p.id === m.mt) : null; if (!T) return false; m.st = 'chase'; const d = Math.hypot(T.x - m.x, T.y - m.y);
  if (d > .55 + m.d.sz / 40) stepTo(m, T.x, T.y, dt); else if (m.cd <= 0) { m.cd = 1.4; m.atkA = MON_ATK_T; SH.send(T.id, { k: 'E', s: FR.s, j: m.co }); } return true;
}
/** 손님: 이끄는 폰이 다음 방으로 갔으면 따라감 */
function coGo(s: number) { for (const m of mons) if (m.inst && !m.dead) { m.dead = true; m.die = 9; m.resp = 1e9; } AR.next = 0; if (FR.co === 'trial') trialGo(s); else rushGo(s); }
/** 매 칸(게임 진행 앞): 방의 가족 모두(자리가 보이는) */
export function famSync(id: number, l: Pal[]) { FR.id = id; pals = l; if (!teamOn() && FR.peers.size) FR.peers.clear(); }
/** 도전 전장 진행(arenaTick)에서 매 칸 */
export function famTick(dt: number) {
  const m = FR.m, now = clockNow(); for (const [i, t] of FR.peers) if (now - t > 3) { FR.peers.delete(i); if (i === FR.head) FR.head = Math.min(FR.id, ...FR.peers.keys()); } if (FR.head !== FR.id && !FR.peers.has(FR.head)) FR.head = Math.min(FR.id, ...FR.peers.keys());
  for (const o of mons) if (o.inst) o.xn = size();
  const L = live(); if ((hT -= dt) <= 0) { hT = .8; for (const p of pals) SH.send(p.id, FR.co ? card() : { k: 'I', b: FR.k, h: FR.head }); }
  if (FR.co && !FR.s) { if (famLead()) { const w = Math.ceil(FR.wait); FR.wait -= dt; if (FR.wait > 3 && FR.peers.size && FR.peers.size >= pals.length) FR.wait = 3; if (FR.wait <= 0) coGo(1); else if (FR.wait < 3 && Math.ceil(FR.wait) !== w) hooks.sfx('ui'); } return; }
  if (P.dead > 1.5 && !L.some(p => !p.dead)) P.dead = 1.5; raise(dt, L);
  for (const o of mons) if (o.tmp) { if (o.dead) seen.delete(o); else if (!seen.has(o)) { seen.add(o); if (m && famLead()) all({ k: 'm' }); } }
  if (!famLead()) { if ((qT -= dt) <= 0) { qT = .1; if (m?.q) { SH.send(FR.head, { k: 'H', q: r4(m.q) }); m.q = 0; } const Q: number[][] = []; if (FR.co) for (const o of coMobs()) if (o.q) { Q.push([o.co!, r4(o.q), Math.round(o.slow * 10) / 10, Math.round((o.stun || 0) * 10) / 10]); o.q = 0; } if (Q.length) SH.send(FR.head, { k: 'Q', s: FR.s, L: Q }); } return; }
  if (m) m.rem = undefined; const a = FR.a;
  for (const h of hazards) if (!sent.has(h)) { sent.add(h); all({ k: 'w', x: r2(h.x), y: r2(h.y), r: r2(h.r), t: r2(h.t), q: r4(h.a / a), c: h.c, m: h.mk }); }
  for (const p of proj) if (p.enemy && !sent.has(p)) { sent.add(p); all({ k: 'p', x: r2(p.x), y: r2(p.y), z: p.z, u: r2(p.vx || 0), v: r2(p.vy || 0), q: r4((p.a || 0) / a), g: p.pk }); }
  if (FR.co && !m && (sT -= dt) <= 0) { sT = .125; for (const o of coMobs()) o.rem = undefined; all({ k: 'Z', s: FR.s, t: r2(AR.t), L: coMobs().map(o => [o.co!, r2(o.x), r2(o.y), o.dead ? 0 : Math.max(1, Math.round(o.hp / o.mhp * 1000)), (o.st === 'chase' ? 1 : 0) | (o.atkA > 0 ? 4 : 0)]) }); }
  if (!m) return; if (m.dead) { if ((sT -= dt) <= 0 || !sent.has(m)) { sent.add(m); sT = .125; all({ k: 'D' }); } return; }
  if ((sT -= dt) <= 0) { sT = .125; all({ k: 'B', x: r2(m.x), y: r2(m.y), h: Math.max(1e-4, r4(m.hp / m.mhp)), f: (m.st === 'chase' ? 1 : 0) | (m.atkA > 0 ? 2 : 0) | (m.rage ? 4 : 0) | (m.ph2 ? 8 : 0), t: r2(AR.t), o: r2(m.roar || 0) }); }
}
/** 이끄는 폰: 보스가 다른 가족을 노리는 칸. true 면 여기서 끝 */
export function famMon(m: Mon, dt: number): boolean {
  if (!m.fam || !famOn() || !famLead()) return false; if ((m.roar || 0) > 0) { m.roar! -= dt; return true; }
  const L = live().filter(p => !p.dead); if ((tgT -= dt) <= 0 || tgt && !L.some(p => p.id === tgt) || !tgt && P.dead) { tgT = 5; const c = [...L.map(p => p.id), ...P.dead ? [] : [0]]; if (!c.length) return true; tgt = c[Math.floor(Math.random() * c.length)]; }
  const T = tgt ? L.find(p => p.id === tgt) : null; m.st = 'chase'; if (!T) return false;
  const d = Math.hypot(T.x - m.x, T.y - m.y); if (d > .55 + m.d.sz / 40) stepTo(m, T.x, T.y, dt); else if (m.cd <= 0) { m.cd = BOSS.melee[m.rage ? 1 : 0]; m.atkA = MON_ATK_T; SH.send(T.id, { k: 'A' }); }
  const x = P.x, y = P.y; P.x = T.x; P.y = T.y; try { bossSpecial(m, d, dt); } finally { P.x = x; P.y = y; }   // 보스 기술은 주인공 자리를 겨누므로, 부르는 동안만 노리는 가족의 자리로
  m.br -= dt; if (m.br <= 0 && d < 7 && d > 1.8) { m.br = BOSS.bolt[m.rage ? 1 : 0]; hooks.sfx('breath'); proj.push({ x: m.x, y: m.y, z: 70, vx: (T.x - m.x) / d * 6, vy: (T.y - m.y) / d * 6, t: 0, a: matk(m) * .9 * (BOSS.atkMul[m.key] || 1), enemy: true, pk: m.key === 'lich' ? 'bolt' : undefined }); }
  return true;
}
const PK = new Set(['bolt', 'frost']);
/** 가족이 보낸 레이드 말. 내 것이면 true */
export function onFam(from: number, v: Record<string, unknown>): boolean {
  if (v.k === 'I') {
    if (!famOk(v.b)) return true; const h = num(v.h, 1, 1e6, from), now = clockNow();
    if (famOn()) { if (v.b === FR.k) { FR.peers.set(from, now); if (h === from && from !== FR.head && (FR.head !== FR.id || from < FR.id)) FR.head = from; } return true; }
    const n = pals.find(p => p.id === from)?.nick ?? '가족'; if (!famInv() && now - told > 20) { told = now; hooks.msg(`${n}: 보스 레이드 초대! 가족 방을 여세요`, '#ff9a6a'); hooks.sfx('roar'); } FR.inv = { b: v.b, head: h, at: now, n }; hooks.dirty(); return true;
  }
  if (v.k === 'J') {
    if (v.b !== 'trial' && v.b !== 'rush' || !Array.isArray(v.c)) return true; const c = (v.c as unknown[]).slice(0, 90).filter((x): x is string => typeof x === 'string' && Object.hasOwn(MD, x)); if (c.length !== v.c.length || c.length < 3 || v.b === 'trial' && !MD[c[2]].boss || v.b === 'rush' && c.some(x => !MD[x].boss)) return true;
    const h = num(v.h, 1, 1e6, from), now = clockNow(), s = Math.floor(num(v.s, 0, 400)), n = Math.floor(num(v.n, 0, 30));
    if (coOn() && FR.co === v.b) { FR.peers.set(from, now); if (h === from && from !== FR.head && (FR.head !== FR.id || from < FR.id)) FR.head = from; if (from === FR.head && s > FR.s) coGo(s); return true; }
    const who = pals.find(p => p.id === from)?.nick ?? '가족'; if (!coInv() && now - told > 20) { told = now; hooks.msg(`${who}: ${v.b === 'trial' ? '크루서블' : '건틀릿'} 초대! 가족 방을 여세요`, '#ff9a6a'); hooks.sfx('roar'); } FR.inv = { b: '', head: h, at: now, n: who, co: { k: v.b, n, c, s } }; hooks.dirty(); return true;
  }
  if (v.k === 'Z' || v.k === 'Q' || v.k === 'E') {
    if (!coOn() || !FR.peers.has(from) || v.s !== FR.s) return true; const by = (j: unknown) => mons.find(m => m.inst && m.co !== undefined && m.co === j);
    if (v.k === 'E') { const m = by(v.j); if (from !== FR.head || !m || m.dead || P.dead) return true; m.atkA = MON_ATK_T; later(.16, () => { if (!m.dead && !P.dead && Math.hypot(P.x - m.x, P.y - m.y) < 3) hurtMe(roll(matk(m), def())); }); return true; }
    if (!Array.isArray(v.L)) return true; if (v.k === 'Z' && from === FR.head) AR.t = num(v.t, 0, FAM.time);
    for (const c of (v.L as unknown[]).slice(0, 40)) { if (!Array.isArray(c)) continue; const m = by(c[0]); if (!m || m.dead) continue;
      if (v.k === 'Q') { if (!famLead()) break; m.hp -= num(c[1], 0, 1) * m.mhp; m.hit = .1; m.slow = Math.max(m.slow, num(c[2], 0, 6)); m.stun = Math.max(m.stun || 0, num(c[3], 0, 6)); m.st = 'chase'; if (m.hp <= 0) killMon(m); continue; }
      if (from !== FR.head) break; const hp = num(c[3], 0, 1000) / 1000 * m.mhp, f = num(c[4], 0, 7); if (hp <= 0) { m.rem = undefined; killMon(m); continue; }
      m.rem = 2.5; m.gx = num(c[1], 0, 4000); m.gy = num(c[2], 0, 4000); m.st = f & 1 ? 'chase' : 'idle'; if (f & 4 && m.atkA <= 0) m.atkA = MON_ATK_T; if (hp < m.hp || clockNow() - (m.mine ?? -9) > .6) m.hp = Math.max(1, hp); }
    return true;
  }
  if (v.k === 'O') { FR.peers.delete(from); if (FR.inv?.head === from) FR.inv = null; if (FR.head === from) FR.head = Math.min(FR.id, ...FR.peers.keys()); hooks.dirty(); return true; }
  if (!'BHDwpmA'.includes(String(v.k)) || String(v.k).length !== 1) return false;
  const m = FR.m ?? (coOn() && (v.k === 'w' || v.k === 'p') ? mons.find(o => o.inst) : null); if (!teamOn() || !m || m.dead && !!FR.m || !FR.peers.has(from)) return true;
  if (v.k === 'H') { if (famLead()) { m.hp -= num(v.q, 0, 1) * m.mhp; m.hit = .1; if (m.hp <= 0) killMon(m); } return true; }
  if (from !== FR.head) return true; const a = FR.a, x = num(v.x, 0, 4000), y = num(v.y, 0, 4000), c = typeof v.c === 'string' && /^#[0-9a-f]{6}$/i.test(v.c) ? v.c : m.d.col, q = num(v.q, 0, 6);
  if (v.k === 'B') { const f = num(v.f, 0, 15), hp = num(v.h, 0, 1) * m.mhp; m.rem = 2.5; m.gx = x; m.gy = y; m.st = f & 1 ? 'chase' : 'idle'; if (f & 2 && m.atkA <= 0) m.atkA = MON_ATK_T; if (f & 4 && !m.rage) { m.rage = true; hooks.sfx('roar', 0, m.key, m); } m.roar = num(v.o, 0, 30); if (f & 8) { if (!m.ph2) wakeSay(m); m.ph2 = m.roar > 0 && m.ph2 !== 2 ? 1 : 2; } AR.t = num(v.t, 0, FAM.time); if (hp < m.hp || clockNow() - (m.mine ?? -9) > .6) m.hp = Math.max(1, hp); }
  else if (v.k === 'D') { m.rem = undefined; killMon(m); }
  else if (v.k === 'w') { const r = num(v.r, .3, 8), t = num(v.t, .2, 6), mk = typeof v.m === 'string' && Object.hasOwn(MD, v.m) ? v.m : m.key; if (hazards.length < 60) { hazards.push({ x, y, r, t, a: a * q, c, mk }); fx.push({ k: 'warn', x, y, r, t, c, mk }); } }
  else if (v.k === 'p') { if (proj.length < 80) proj.push({ x, y, z: num(v.z, 0, 120), vx: num(v.u, -12, 12, 0), vy: num(v.v, -12, 12, 0), t: 0, a: a * q, enemy: true, pk: PK.has(v.g as string) ? v.g as 'bolt' : undefined }); }
  else if (v.k === 'm') { if (mons.filter(o => o.tmp && !o.dead).length < BOSS.minionMax) addMinion(m); }
  else if (v.k === 'A') { m.atkA = MON_ATK_T; later(.16, () => { if (!m.dead && !P.dead && Math.hypot(P.x - m.x, P.y - m.y) < 2.6 + m.d.sz / 40) hurtMe(roll(matk(m) * (BOSS.atkMul[m.key] || 1), def()), 'boss'); }); }
  return true;
}

// 가족 방 4단계(219): 가족 보스 레이드. 먼저 연 폰(이끄는 폰)이 보스를 움직이고 자리·체력 비율·경고 원·투사체·부하를 모두에게 보냄.
// 피해는 각자 자기 레벨 보스의 공격력에 비율을 곱해 자기 폰에서 받음. 이끄는 폰이 나가면 남은 사람 가운데 번호가 작은 폰이 이어받음.
import { MD } from '../data/defs';
import { FAM, famOk } from '../data/scale';
import { MON_ATK_T } from '../render/dir';
import { P, mons, fx, proj, hazards, hooks, clockNow, def, hurtMe, killMon, later, matk, roll, stepTo, bossSpecial, addMinion, type Mon } from './state';
import { BOSS } from '../data/balance';
import { AR } from './arena';
import { SH, raise, type Pal } from './share';

/** m = 내 화면의 보스, head = 이끄는 폰, peers = 함께 싸우는 가족(마지막 소식 때), inv = 받은 초대 */
export const FR = { m: null as Mon | null, k: '', head: 0, id: 1, peers: new Map<number, number>(), inv: null as { b: string; head: number; at: number; n: string } | null };
let hT = 0, sT = 0, qT = 0, n0 = 1, tgt = 0, tgT = 0, told = -99; let sent = new WeakSet<object>(), seen = new Set<Mon>(), pals: Pal[] = [];
const num = (v: unknown, lo: number, hi: number, d = lo) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const live = () => pals.filter(p => FR.peers.has(p.id)), size = () => 1 + FR.peers.size, r2 = (v: number) => Math.round(v * 100) / 100, r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const all = (o: Record<string, unknown>) => { for (const id of FR.peers.keys()) SH.send(id, o); };
export const famOn = () => AR.mode === 'fam' && !!FR.m, famLead = () => FR.head === FR.id;
export const famInv = () => FR.inv && clockNow() - FR.inv.at < 4 ? FR.inv : null;
export function famStart(m: Mon, k: string) {
  const v = famInv(), join = v && v.b === k; Object.assign(FR, { m, k, head: join ? v.head : FR.id, inv: null }); FR.peers.clear(); if (join) FR.peers.set(v.head, clockNow()); m.fam = true; m.roar = FAM.wait; n0 = 1; hT = sT = qT = tgT = 0; tgt = 0; sent = new WeakSet(); seen = new Set(); if (join) { m.rem = 4; m.gx = m.x; m.gy = m.y; }
  if (!join) for (const p of pals) SH.send(p.id, { k: 'I', b: k, h: FR.head });
}
export function famEnd() { if (FR.m) { FR.m.fam = undefined; FR.m.rem = undefined; FR.m.q = 0; } FR.m = null; all({ k: 'O' }); FR.peers.clear(); }
/** 매 칸(게임 진행 앞): 방의 가족 모두(자리가 보이는) */
export function famSync(id: number, l: Pal[]) { FR.id = id; pals = l; if (!famOn() && FR.peers.size) FR.peers.clear(); }
const count = () => { const n = size(), m = FR.m!; if (n === n0) return; const q = m.hp / m.mhp; n0 = n; m.mhp = Math.round(m.d.hp * (1 + FAM.more * (n - 1))); m.hp = m.mhp * q; };
/** 부하를 내 레벨 힘으로 */
const weakMin = (o: Mon) => { const q = matk(FR.m!) / MD[FR.k].atk, d = o.d; o.d = { ...d, lv: Math.min(d.lv, P.lv), hp: Math.max(1, Math.round(d.hp * q)), atk: d.atk * q, def: Math.round(d.def * q), xp: Math.round(d.xp * q), gd: [0, 0] }; o.hp = o.mhp = o.d.hp; };
/** 도전 전장 진행(arenaTick)에서 매 칸 */
export function famTick(dt: number) {
  const m = FR.m!, now = clockNow(); for (const [i, t] of FR.peers) if (now - t > 3) { FR.peers.delete(i); if (i === FR.head) FR.head = Math.min(FR.id, ...FR.peers.keys()); } if (FR.head !== FR.id && !FR.peers.has(FR.head)) FR.head = Math.min(FR.id, ...FR.peers.keys()); count();
  const L = live(); if ((hT -= dt) <= 0) { hT = .8; for (const p of pals) SH.send(p.id, { k: 'I', b: FR.k, h: FR.head }); }
  if (P.dead > 1.5 && !L.some(p => !p.dead)) P.dead = 1.5; raise(dt, L);
  for (const o of mons) if (o.tmp) { if (o.dead) seen.delete(o); else if (!seen.has(o)) { seen.add(o); weakMin(o); if (famLead()) all({ k: 'm' }); } }
  if (!famLead()) { if ((qT -= dt) <= 0) { qT = .1; if (m.q) { SH.send(FR.head, { k: 'H', q: r4(m.q) }); m.q = 0; } } return; }
  m.rem = undefined; const a = m.d.atk;
  for (const h of hazards) if (!sent.has(h)) { sent.add(h); all({ k: 'w', x: r2(h.x), y: r2(h.y), r: r2(h.r), t: r2(h.t), q: r4(h.a / a), c: h.c, m: h.mk }); }
  for (const p of proj) if (p.enemy && !sent.has(p)) { sent.add(p); all({ k: 'p', x: r2(p.x), y: r2(p.y), z: p.z, u: r2(p.vx || 0), v: r2(p.vy || 0), q: r4((p.a || 0) / a), g: p.pk }); }
  if (m.dead) { all({ k: 'D' }); return; }
  if ((sT -= dt) <= 0) { sT = .125; all({ k: 'B', x: r2(m.x), y: r2(m.y), h: Math.max(1e-4, r4(m.hp / m.mhp)), f: (m.st === 'chase' ? 1 : 0) | (m.atkA > 0 ? 2 : 0) | (m.rage ? 4 : 0), t: r2(AR.t), o: r2(m.roar || 0) }); }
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
  if (v.k === 'O') { FR.peers.delete(from); if (FR.inv?.head === from) FR.inv = null; if (FR.head === from) FR.head = Math.min(FR.id, ...FR.peers.keys()); hooks.dirty(); return true; }
  if (!'BHDwpmA'.includes(String(v.k)) || String(v.k).length !== 1) return false;
  const m = FR.m; if (!famOn() || !m || m.dead || !FR.peers.has(from)) return true;
  if (v.k === 'H') { if (famLead()) { m.hp -= num(v.q, 0, .5) * m.mhp; m.hit = .1; if (m.hp <= 0) killMon(m); } return true; }
  if (from !== FR.head) return true; const a = m.d.atk, x = num(v.x, 0, 4000), y = num(v.y, 0, 4000), c = typeof v.c === 'string' && /^#[0-9a-f]{6}$/i.test(v.c) ? v.c : m.d.col, q = num(v.q, 0, 6);
  if (v.k === 'B') { const f = num(v.f, 0, 7), hp = num(v.h, 0, 1) * m.mhp; m.rem = 2.5; m.gx = x; m.gy = y; m.st = f & 1 ? 'chase' : 'idle'; if (f & 2 && m.atkA <= 0) m.atkA = MON_ATK_T; if (f & 4 && !m.rage) { m.rage = true; hooks.sfx('roar', 0, m.key, m); } m.roar = num(v.o, 0, 30); AR.t = num(v.t, 0, FAM.time); if (hp < m.hp || clockNow() - (m.mine ?? -9) > .6) m.hp = Math.max(1, hp); }
  else if (v.k === 'D') { m.rem = undefined; killMon(m); }
  else if (v.k === 'w') { const r = num(v.r, .3, 8), t = num(v.t, .2, 6), mk = typeof v.m === 'string' && Object.hasOwn(MD, v.m) ? v.m : m.key; if (hazards.length < 60) { hazards.push({ x, y, r, t, a: a * q, c, mk }); fx.push({ k: 'warn', x, y, r, t, c, mk }); } }
  else if (v.k === 'p') { if (proj.length < 80) proj.push({ x, y, z: num(v.z, 0, 120), vx: num(v.u, -12, 12, 0), vy: num(v.v, -12, 12, 0), t: 0, a: a * q, enemy: true, pk: PK.has(v.g as string) ? v.g as 'bolt' : undefined }); }
  else if (v.k === 'm') { if (mons.filter(o => o.tmp && !o.dead).length < BOSS.minionMax) addMinion(m); }
  else if (v.k === 'A') { m.atkA = MON_ATK_T; later(.16, () => { if (!m.dead && !P.dead && Math.hypot(P.x - m.x, P.y - m.y) < 2.6 + m.d.sz / 40) hurtMe(roll(matk(m) * (BOSS.atkMul[m.key] || 1), def()), 'boss'); }); }
  return true;
}

// 가족 방 3단계(218): 함께 사냥. 같은 사냥터에 있는 가족 가운데 번호가 가장 작은 사람(이끄는 폰)이 몬스터를 움직이고, 나머지는 그 자리·체력을 받아 그림.
// 체력은 비율로 주고받음. 몬스터의 레벨·힘은 원래 그대로(221: 각자 레벨에 맞추던 것을 사용자 뜻에 따라 뺌). 경험치는 함께한 사람 수로 나누고, 전리품은 때린 사람마다 자기 폰에서 따로(kill).
// 보스·도전 전장·지하던전은 아직 각자(4단계에서).
import { zoneOf } from '../world/map';
import { MON_ATK_T } from '../render/dir';
import { P, mons, fx, proj, hooks, clockNow, def, hurtMe, killMon, gainXp, xpOf, HL, later, matk, maxHp, mobRngCd, place, roll, stepTo, type Mon } from './state';
import { AR } from './arena';
import { FR, famSync, onFam } from './fam';
import { duelSync, onDuel } from './duel';

export type Pal = { id: number; nick: string; x: number; y: number; dead: boolean; /** 261 몬스터 번호표가 같은 판(아니면 함께 사냥만 쉼) */ same?: boolean };
export const SH = { on: false, lead: false, z: 0, id: 0, head: 0, pals: [] as Pal[], /** 방장(내가 방장이거나 안 보이면 null) */ host: null as Pal | null, send: (_to: number, _m: Record<string, unknown>) => { /* main 이 채움 */ }, /** 방에 있는 가족의 별명(자리 소식보다 먼저 알 수 있음, 261). main 이 채움 */ nick: (_id: number): string | undefined => undefined };
const plain = (m: Mon) => !m.inst && !m.tmp && !m.look && !m.d.boss;
let byId: Map<number, Mon> | null = null; const at = (id: unknown) => { byId ??= new Map(mons.filter(plain).map(m => [m.id, m])); return typeof id === 'number' ? byId.get(id) : undefined; };
let zl: Mon[] = [], sT = 0, fT = 0, hT = 0, up = 0, upId = 0, lost = 0, inT = -9, said = -99; const seen = new Map<number, [number, number]>();
const REM = 2.5, RISE = 2, XP_R = 15;
/** 쓰러진 뒤 마을로 가기까지(가족이 곁에 있으면 일으켜 줄 틈) */
export const deadWait = (xp: number) => { lost = xp; return (SH.on || AR.mode === 'fam') && SH.pals.some(p => !p.dead) ? 14 : 4; };
const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo;

function set(on: boolean, z: number) {
  for (const m of zl) { m.rem = undefined; m.mt = undefined; m.sn = ''; m.q = 0; m.by = undefined; m.mine = undefined; if (m.dead) m.resp = Math.max(m.resp, 8); } zl = on ? mons.filter(m => plain(m) && m.d.z === z) : []; SH.on = on; SH.z = z; sT = fT = 0;
}
/** 매 칸(게임 진행 앞). pals: 같은 방에서 자리가 보이는 가족 모두 */
export function shareTick(dt: number, id: number, pals: Pal[]) {
  duelSync(pals);
  const now = clockNow(), here = zoneOf(P.x, P.y); if (here === SH.z) inT = now; const z = SH.on && here !== SH.z && now - inT < 3 ? SH.z : here;   // 경계를 잠깐 넘는 동안(3초)은 그대로: 풀렸다 붙으면 죽은 몬스터가 일찍 살아남
  for (const p of pals) if (zoneOf(p.x, p.y) === z) seen.set(p.id, [z, now]); const g = AR.mode || z <= 0 ? [] : pals.filter(p => { const s = p.same === false ? undefined : seen.get(p.id); return !!s && s[0] === z && now - s[1] < 3; }), on = g.length > 0 && (SH.on && SH.z === z || mons.some(m => plain(m) && m.d.z === z)); SH.pals = AR.mode === 'fam' ? pals.filter(p => FR.peers.has(p.id)) : on ? g : []; SH.id = id; SH.host = id === 1 ? null : pals.find(p => p.id === 1) ?? null; famSync(id, pals);
  if (on !== SH.on || on && z !== SH.z) { const was = SH.on; set(on, z); if (on && !was && now - said > 60) { said = now; hooks.msg(`${g.map(p => p.nick).join('·')}: 함께 사냥 시작!`, '#8fe0ff'); } }
  if (!on) { SH.lead = false; SH.head = 0; return; }
  SH.head = Math.min(id, ...g.map(p => p.id)); const lead = SH.head === id; if (lead && !SH.lead) for (const m of zl) { m.rem = undefined; m.sn = ''; } SH.lead = lead;
  if (lead) { sT -= dt; fT -= dt; if (sT <= 0) { sT = .125; const full = fT <= 0; if (full) fT = 1; const L: number[][] = []; for (const m of zl) { const c = pack(m), s = c.join(); if (full || s !== m.sn) { m.sn = s; L.push(c); } } if (L.length) for (const p of g) SH.send(p.id, { k: 'z', z, L }); } }
  else { hT -= dt; if (hT <= 0) { hT = .1; const L: number[][] = []; for (const m of zl) if (m.q) { L.push([m.id, Math.round(m.q * 1e4) / 1e4, Math.round(m.slow * 10) / 10, Math.round((m.stun || 0) * 10) / 10]); m.q = 0; } if (L.length) SH.send(SH.head, { k: 'h', L }); } }
  raise(dt, g);
}
/** 쓰러진 가족 곁에 서 있으면 일으킴 */
export function raise(dt: number, g: Pal[]) {
  const f = P.dead ? undefined : g.find(p => p.dead && Math.hypot(p.x - P.x, p.y - P.y) < 2.4); if (!f) { up = 0; upId = 0; return; } if (upId !== f.id) { upId = f.id; up = 0; hooks.msg(`${f.nick}: 일으켜 세우는 중…`, '#8fe0ff'); } const o = up; up += dt; if (o < RISE && up >= RISE) { SH.send(f.id, { k: 'r' }); fx.push({ k: 'heal', x: f.x, y: f.y, c: '#8fe0ff' }); } if (up > RISE + 2) up = 0;
}
const pack = (m: Mon) => [m.id, Math.round(m.x * 20) / 20, Math.round(m.y * 20) / 20, m.dead ? 0 : Math.max(1, Math.round(m.hp / m.mhp * 1000)), (m.st === 'chase' ? 1 : 0) | (m.dead ? 2 : 0) | (m.atkA > 0 ? 4 : 0)];

/** 내가 때림: 받아 그리는 몬스터면 비율만 모아 이끄는 폰으로(여기서는 죽지 않음). 돌려주는 값 = 죽었는지 */
export function lose(m: Mon, v: number): boolean {
  if (m.fam || SH.on && plain(m)) m.mine = clockNow(); if (!m.rem) { m.hp -= v; return m.hp <= 0; }
  m.q = Math.min(1, (m.q || 0) + v / m.mhp); m.hp = Math.max(1, m.hp - v); return false;
}
/** 이끄는 폰에서 죽는 순간: 때린 가족에게 알림. 내가 안 때렸으면 보상 없이 쓰러지기만 */
export function sharedKill(m: Mon): boolean {
  if (!SH.on || !SH.lead || !plain(m) || m.d.z !== SH.z) return true; const by = [...(m.by ?? [])], mine = m.mine !== undefined, near = (p: { x: number; y: number }) => Math.hypot(p.x - m.x, p.y - m.y) < XP_R;
  const w = SH.pals.filter(p => by.includes(p.id) || !p.dead && near(p)).map(p => p.id); if (mine || !P.dead && near(P)) w.push(SH.id); const n = Math.max(1, w.length);   // 221 경험치를 나눠 받는 사람: 때렸거나 곁에 있던 가족 m.by = undefined; m.mine = undefined; m.mt = undefined;
  for (const p of SH.pals) SH.send(p.id, { k: 'd', id: m.id, by, w }); m.xn = n; if (mine) return true; if (w.includes(SH.id)) part(m); fall(m); return false;
}
/** 안 때렸어도 곁에 있던 가족의 몫 */
const part = (m: Mon) => { const x = xpOf(m); HL.xp += x; gainXp(x); };
function fall(m: Mon) { m.dead = true; m.die = 0; m.resp = 12; if (P.tgt === m) P.tgt = null; fx.push({ k: 'die', x: m.x, y: m.y, c: m.d.col, mk: m.key }); }
/** 다른 폰이 움직이는 몬스터의 한 칸. false 면 소식이 끊겨 여기서 움직임 */
export function remTick(m: Mon, dt: number): boolean {
  if (!m.rem) return false; m.rem -= dt; if (m.rem <= 0) { m.rem = undefined; return false; } const far = Math.hypot(m.gx! - m.x, m.gy! - m.y) > 4, e = far ? 1 : Math.min(1, dt * 9); m.x += (m.gx! - m.x) * e; m.y += (m.gy! - m.y) * e; return true;
}
/** 이끄는 폰: 가족을 노리는 몬스터의 한 칸. true 면 여기서 끝 */
export function palMon(m: Mon, dt: number): boolean {
  if (!SH.on || !SH.lead || !plain(m)) return false; const near = () => SH.pals.filter(p => !p.dead).map(p => ({ p, d: Math.hypot(p.x - m.x, p.y - m.y) })).sort((a, b) => a.d - b.d)[0];
  if (m.st === 'idle') { m.mt = undefined; if (m.d.agg) { const n = near(); if (n && n.d < 3.8 && (P.dead || n.d < Math.hypot(P.x - m.x, P.y - m.y))) { m.st = 'chase'; m.mt = n.p.id; } } if (!m.mt) return false; }
  if (m.st !== 'chase') { m.mt = undefined; return false; }
  if (!m.mt) { if (!P.dead) return false; const n = near(); if (!n || n.d > 9) return false; m.mt = n.p.id; }
  const T = SH.pals.find(p => p.id === m.mt); if (!T || T.dead) { m.mt = undefined; if (!m.mine) m.st = 'home'; return false; }
  if (Math.hypot(m.x - m.sx, m.y - m.sy) > 11.5) { m.mt = undefined; m.st = 'home'; return true; }
  const d = Math.hypot(T.x - m.x, T.y - m.y), rng = !!m.d.rng && d < m.d.rng && d > 1.8;
  if (!rng && d > .55 + m.d.sz / 40) stepTo(m, T.x, T.y, dt); else if (m.cd <= 0) { m.cd = rng ? mobRngCd : 1.4; m.atkA = MON_ATK_T; SH.send(T.id, { k: 'a', id: m.id }); }
  return true;
}
/** 가족이 보낸 말. 남의 값이라 모두 모양·범위를 봄 */
export function onShare(from: number, v: Record<string, unknown>) {
  if (onDuel(from, v)) return; if (onFam(from, v)) return;   // 219 가족 레이드
  if (v.k === 'r') { if (P.dead > 0 && SH.pals.some(p => p.id === from)) { P.dead = 0; P.hp = Math.round(maxHp() * .4); P.xp += lost; lost = 0; fx.push({ k: 'heal', x: P.x, y: P.y, c: '#8fe0ff' }); hooks.sfx('heal'); hooks.msg('가족이 일으켜 주었다! 잃은 경험치도 돌아왔다.', '#8fe0ff'); hooks.dirty(); } return; }
  if (!SH.on) return;
  if (v.k === 'z') {
    if (SH.lead || from !== SH.head || v.z !== SH.z || !Array.isArray(v.L)) return;
    for (const c of v.L.slice(0, 200) as unknown[]) { if (!Array.isArray(c)) continue; const m = at(c[0]); if (!m || m.d.z !== SH.z) continue; const x = num(c[1], 0, 4000), y = num(c[2], 0, 4000), h = num(c[3], 0, 1000) / 1000, f = num(c[4], 0, 7);
      if (f & 2) { if (!m.dead) { m.dead = true; m.die = 9; if (P.tgt === m) P.tgt = null; } m.resp = 3; m.rem = undefined; continue; }
      if (m.dead) { if (m.die < .8) continue; place(m, { x, y }); } const first = !m.rem; m.rem = REM; m.gx = x; m.gy = y; if (first) { m.x = x; m.y = y; } m.st = f & 1 ? 'chase' : 'idle'; if (f & 4 && m.atkA <= 0) m.atkA = MON_ATK_T;
      const hp = h * m.mhp; if (hp < m.hp || clockNow() - (m.mine ?? -9) > .6) m.hp = Math.max(1, hp); }
  } else if (v.k === 'h') {
    if (!SH.lead || !Array.isArray(v.L) || !SH.pals.some(p => p.id === from)) return;
    for (const c of v.L.slice(0, 60) as unknown[]) { if (!Array.isArray(c)) continue; const m = at(c[0]); if (!m || m.dead || m.d.z !== SH.z) continue; m.hp -= num(c[1], 0, 1) * m.mhp; (m.by ??= new Set()).add(from); m.hit = .1; m.slow = Math.max(m.slow, num(c[2], 0, 6)); m.stun = Math.max(m.stun || 0, num(c[3], 0, 6)); if (m.st !== 'chase') { m.st = 'chase'; m.mt = from; } if (m.hp <= 0) killMon(m); }
  } else if (v.k === 'd') { if (SH.lead || from !== SH.head) return; const m = at(v.id); if (!m || m.dead || m.d.z !== SH.z) return; m.rem = undefined; m.mine = undefined; m.q = 0; const w = Array.isArray(v.w) ? v.w.slice(0, 8) : []; m.xn = Math.max(1, Math.min(4, w.length)); if (Array.isArray(v.by) && v.by.includes(SH.id)) killMon(m); else { if (w.includes(SH.id)) part(m); fall(m); } }
  else if (v.k === 'a') { const m = at(v.id); if (!m || m.dead || from !== SH.head || P.dead) return; m.atkA = MON_ATK_T; const d = Math.hypot(P.x - m.x, P.y - m.y); if (d > 12) return;
    if (m.d.rng && d > 1.8) proj.push({ x: m.x, y: m.y, z: 40, vx: (P.x - m.x) / d * 6, vy: (P.y - m.y) / d * 6, t: 0, a: matk(m) * .7, enemy: true, pk: m.key === 'pyre' ? undefined : 'frost', slow: 0 }); else later(.16, () => { if (!m.dead && !P.dead && Math.hypot(P.x - m.x, P.y - m.y) < 3) hurtMe(roll(matk(m), def())); }); }
}

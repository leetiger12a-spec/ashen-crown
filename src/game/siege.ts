// 181 공성전 「로웬 성」: 성문 → 수호탑 셋 → 성주 → 왕좌에 깃발. 다음 주에는 안뜰 깃대를 지키는 방어전. 치는 자리는 모두 바닥에 먼저 알림
import { SG, SMK, type LAct, type ManK, type SFx } from '../data/siege';
import { MD, type MonDef } from '../data/defs';
import { P, mons, hooks, fx, hazards, addInst, later, type Mon } from './state';
import { blocked, shut, W, H } from '../world/map';
import { CASTLE, at, gateCells } from '../world/siege';
import { band, foeOf } from './band';

export const SS = { on: false, def: false, ph: 0, t: 0, gate: null as Mon | null, ward: [] as (Mon | null)[], lord: null as Mon | null, open: { gate: false, inner: false }, treb: 0, vol: 0, sally: 0, claim: 0, flag: 0, wave: 0, next: 0, win: false, act: '' as LAct | '', at: 0, dir: Math.PI / 2, gap: 0, last: '', sp: 1, lp: 0, hx: 0, hy: 0, cx: 0, cy: 0, held: false };
const NOBOSS = Object.keys(MD).filter(k => !MD[k].boss && !MD[k].fly), BOSSES = Object.keys(MD).filter(k => MD[k].boss);
const near = (L: string[]) => [...L].sort((a, b) => Math.abs(MD[a].lv - P.lv) - Math.abs(MD[b].lv - P.lv) || MD[a].lv - MD[b].lv)[0];
const base = (L: string[]) => { const d = MD[near(L)], r = P.lv / d.lv; return { hp: d.hp * r, atk: d.atk * r, def: Math.round(d.def * r) }; };
const NIL = { xp: 0, gd: [0, 0] as [number, number], agg: true, lv: 0, rng: undefined, fly: false, gb: 0 };
export function siegeDef(k: ManK | 'gate' | 'ward' | 'lord'): MonDef {
  if (k === 'gate' || k === 'ward' || k === 'lord') { const b = base(BOSSES); return { ...MD.dknight, ...NIL, lv: P.lv, def: b.def, spd: 0, boss: k === 'lord', hp: Math.round(b.hp * SG[k]), atk: Math.round(b.atk * (k === 'lord' ? SG.lordAtk : 1)), sz: k === 'gate' ? 40 : k === 'ward' ? 44 : SG.lordSz, n: k === 'gate' ? '로웬 게이트' : k === 'ward' ? '가디언 타워' : '아이언 로드 하르켄', col: k === 'ward' ? '#8fd0ff' : '#e0b060' }; }
  const m = SG.man[k], b = base(NOBOSS); return { ...MD.dknight, ...NIL, lv: P.lv, def: b.def, spd: m.spd, hp: Math.round(b.hp * m.hp), atk: Math.round(b.atk * m.atk), rng: m.rng || undefined, sz: m.sz, n: m.n, col: '#c8a878' };
}
const fire = (v: SFx, x: number, y: number, o: { tx?: number; ty?: number; r?: number } = {}) => fx.push({ k: 'siege', v, x, y, ...o });
function man(k: ManK, x: number, y: number, idle = false) {
  for (let i = 0; i < 12 && blocked(Math.floor(x), Math.floor(y)); i++) { x += (Math.random() - .5) * 1.6; y += (Math.random() - .5) * 1.2; }
  const d = siegeDef(k), m = addInst('dknight', SS.def ? { ...d, n: k === 'capt' ? '시즈 캡틴' : k === 'xbow' ? '시즈 아처' : '시즈 랜서' } : d, x, y); m.look = `sg:${SS.def ? 'r' : ''}${k}`; if (idle) m.st = 'idle'; return m;
}
const build = (k: 'gate' | 'ward', x: number, y: number) => { const m = addInst('dknight', siegeDef(k), x, y); m.look = 'sg:' + k; m.st = 'idle'; return m; };
/** 탑(무너진 밑동 포함) 자리: 길찾기가 돌아가는 칸 */
let stubA: Uint8Array | null = null;
export const stubs = () => { if (!stubA) { stubA = new Uint8Array(W * H); for (const w of CASTLE.ward) { const q = at(w); for (let y = Math.floor(q.y) - 1; y <= q.y + 1; y++) for (let x = Math.floor(q.x) - 1; x <= q.x + 1; x++) if (Math.hypot(x + .5 - q.x, y + .5 - q.y) < .95) stubA[y * W + x] = 1; } } return stubA; };
const doors = () => { for (const k of ['gate', 'inner'] as const) for (const c of gateCells(k)) shut[c.y * W + c.x] = SS.open[k] ? 0 : 1; };
const C = () => ({ gate: at(CASTLE.gate), inner: at(CASTLE.inner), throne: at(CASTLE.throne), mid: at({ x: 40.5, y: 28 }) });
export function siegeOn(def: boolean, held: boolean) {
  const c = C(); Object.assign(SS, { on: true, def, held, ph: 0, t: 0, gate: null, ward: [], lord: null, open: { gate: def, inner: def }, treb: 5, vol: 5, sally: 3, claim: 0, flag: SG.def.flag, wave: 0, next: 3, win: false, act: '', at: 0, dir: Math.PI / 2, gap: .5, last: '', sp: 1, lp: 0 }); doors();
  if (def) { P.x = 40.5; P.y = c.mid.y + 2.4; return; }
  SS.gate = build('gate', c.gate.x, c.gate.y + 1.15); SS.ward = CASTLE.ward.map(w => { const p = at(w); return build('ward', p.x, p.y); });
  for (const w of CASTLE.ward) { const p = at(w), s = w.x === 40.5 ? 0 : Math.sign(40.5 - w.x); man('halb', p.x + s * 1.8 + (s ? 0 : -2), p.y + 1.6, true); man('halb', p.x + (s ? s * 1.4 : 2), p.y - 1.2 + (s ? 0 : 2.8), true); man('xbow', p.x + (s ? 0 : 3.4), p.y + (s ? 2.4 : 1.4), true); }
}
export function siegeOff() { SS.on = false; SS.lord = SS.gate = null; SS.ward = []; SS.act = ''; SS.open = { gate: false, inner: false }; doors(); clear(); }
const clear = () => { for (let i = hazards.length - 1; i >= 0; i--) if (SMK.has(hazards[i].mk ?? '')) hazards.splice(i, 1); };
const men = (y = 0) => mons.filter(m => m.y > y && m.inst && !m.dead && !!m.look?.startsWith('sg:') && m.d.spd > 0).length;
function put(p: { x: number; y: number }, r: number, t: number, a: number, mk: string, kb = 0, from?: { x: number; y: number }) { const c = mk === 'sward' ? '#8fd0ff' : '#ff9a50'; if (blocked(Math.floor(p.x), Math.floor(p.y))) return; hazards.push({ x: p.x, y: p.y, r, t, a, c, mk, kb: kb && from ? { ...from, d: kb } : undefined }); fx.push({ k: 'warn', x: p.x, y: p.y, r, t, c, mk }); }
/** 쓰러짐(state.kill): 몸만 빌리므로 도감·현상금에 세지 않음 */
export function siegeKill(m: Mon) {
  const k = m.look!.slice(3), c = C();
  if (m === SS.gate) { SS.gate = null; SS.open.gate = true; doors(); SS.ph = 1; fire('gate', c.gate.x, c.gate.y); hooks.sfx('crumble', 0, 'dknight', m); hooks.msg('성문이 부서졌다! 안뜰의 가디언 타워 셋을 무너뜨려라', '#ffd27a'); fx.push({ k: 'num', x: P.x, y: P.y, s: '성문 돌파', c: '#ffd27a', big: true }); hooks.dirty(); }
  else if (k === 'ward') {
    fire('tower', m.x, m.y); hooks.sfx('crumble', 0, 'dknight', m); const wi = SS.ward.indexOf(m); if (wi >= 0) SS.ward[wi] = null; const n = SS.ward.filter(w => w).length;
    if (n) hooks.msg(`가디언 타워가 무너졌다. 남은 탑 ${n}`, '#9fd8ff');
    else { SS.open.inner = true; SS.ph = 2; doors(); fire('door', c.inner.x, c.inner.y); hooks.sfx('gate'); hooks.msg('왕좌의 방이 열렸다! 아이언 로드 하르켄이 기다린다', '#ffb050'); const L = addInst('dknight', siegeDef('lord'), c.throne.x, c.throne.y + 2); L.look = 'sg:lord'; L.st = 'idle'; SS.lord = L; man('capt', c.throne.x - 3.4, c.throne.y + 5, true); man('capt', c.throne.x + 3.4, c.throne.y + 5, true); hooks.dirty(); }
  } else if (m === SS.lord) { SS.lord = null; SS.ph = 3; SS.act = ''; clear(); hooks.msg(`하르켄이 쓰러졌다! 왕좌 앞에 ${SG.claim}초 동안 서서 깃발을 꽂아라`, '#ffd27a'); for (const s of [-1.4, 0, 1.4]) man('halb', c.inner.x + s, c.inner.y + 2.4); man('xbow', c.inner.x, c.inner.y + 3.4); hooks.dirty(); }
}
/* ---------- 성주 ---------- */
/** 성주는 왕좌의 방을 떠나지 않음 */
const wallL = (x: number, y: number) => blocked(Math.floor(x), Math.floor(y)) || y > C().inner.y - 3;
/** 둥근 돌에 부딪히면 옆으로 미끄러져 돌아감 */
function roundOff(o: { x: number; y: number }, q: { x: number; y: number }, r: number) { const d = Math.hypot(o.x - q.x, o.y - q.y); if (d >= r) return; const a = (d > .01 ? Math.atan2(o.y - q.y, o.x - q.x) : Math.PI / 2) + .09, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r; if (!blocked(Math.floor(x), Math.floor(y))) { o.x = x; o.y = y; } }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function lordPick(d: number, ph: number, last: string, r = Math.random): LAct {
  const L: [LAct, number][] = d > 3.6 ? [['charge', 3], ['slam', 2.4]] : [['sweep', 3], ['slam', 1.4], ['quake', ph ? 1.8 : .5]], O = L.filter(a => a[0] !== last); let q = r() * O.reduce((s, a) => s + a[1], 0); for (const [a, w] of O) if ((q -= w) <= 0) return a; return O[0][0];
}
export function lordGo(m: Mon, a: LAct) {
  const A = SG.act[a], T = A.hit / SS.sp, dmg = m.d.atk * A.mul, f = foeOf(m), dir = SS.dir, c = Math.cos(dir), s = Math.sin(dir); SS.act = a; SS.at = 0; SS.last = a; SS.hx = m.x; SS.hy = m.y; SS.cx = m.x; SS.cy = m.y;
  if (a === 'sweep') for (const o of [-.75, 0, .75]) put({ x: m.x + Math.cos(dir + o) * 1.7, y: m.y + Math.sin(dir + o) * 1.7 }, 1.15, T, dmg, 'ssweep', o ? 0 : 1.2, m);
  else if (a === 'slam') { const d = Math.min(6.5, Math.hypot(f.x - m.x, f.y - m.y)); for (let q = d; q > 0; q -= .4) { const x = m.x + c * (q - .9), y = m.y + s * (q - .9); if (!wallL(x, y)) { SS.cx = x; SS.cy = y; break; } } put({ x: SS.cx + c * .9, y: SS.cy + s * .9 }, 2.1, T, dmg, 'sslam', 1.8, { x: SS.cx, y: SS.cy }); }
  else if (a === 'charge') { for (let i = 1; i <= 6; i++) { const x = m.x + c * i * 1.2, y = m.y + s * i * 1.2; if (wallL(x, y)) break; SS.cx = x; SS.cy = y; put({ x, y }, .95, T + i * .06, dmg, 'scharge', 0); } }
  else for (let q = 0; q < 2; q++) for (let i = 0; i < 6 + q * 4; i++) { const b = i / (6 + q * 4) * Math.PI * 2 + q * .3, R = 1.9 + q * 2.1; put({ x: m.x + Math.cos(b) * R, y: m.y + Math.sin(b) * R }, 1.05, T + q * .45, dmg, 'squake', 0); }
  hooks.sfx('matk', 0, 'dknight', m);
}
function lordTick(m: Mon, dt: number) {
  const f = foeOf(m), dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy); m.sx = m.x; m.sy = m.y; m.rd = true;
  if (m.st !== 'chase') { if (d < 7.5 && !P.dead) { m.st = 'chase'; m.roar = 1.8; hooks.sfx('roar', 0, 'dknight', m); hooks.msg('하르켄: 이 문턱을 넘은 깃발은 모두 재가 되었다!', '#ffb050'); } return; }
  if ((m.roar ?? 0) > 0) { m.roar = m.roar! - dt; return; }
  if (P.y > C().inner.y + 1.2 && !SS.act) { m.hp = Math.min(m.mhp, m.hp + m.mhp * .02 * dt); SS.dir = Math.PI / 2; return; }   // 문 밖에서 쏘아 잡지 못하게: 방을 나가면 숨을 고름
  const n = SG.phase.filter(p => m.hp <= m.mhp * p).length;
  if (n > SS.lp) { SS.lp = n; SS.act = ''; clear(); m.roar = 1.4; hooks.sfx('roar', 0, 'dknight', m); fire('roar', m.x, m.y); if (n === 1) { hooks.msg('하르켄이 캐슬 랜서를 부른다!', '#ffb050'); const c = C(); man('halb', c.throne.x - 5, c.throne.y + 3); man('halb', c.throne.x + 5, c.throne.y + 3); } else { SS.sp = SG.fast; hooks.msg('하르켄이 방패를 버리고 두 손으로 망치를 쥔다!', '#ff7a4a'); fx.push({ k: 'num', x: m.x, y: m.y, s: '광폭', c: '#ff6a5a', big: true }); } return; }
  if (SS.act) {
    const A = SG.act[SS.act], t0 = SS.at; SS.at += dt * SS.sp; m.atkA = 0;
    if ((SS.act === 'slam' || SS.act === 'charge') && SS.at > A.hit * .45) { const u = Math.min(1, (SS.at - A.hit * .45) / (A.hit * .55 + (SS.act === 'charge' ? .35 : 0))), e = u * u * (3 - 2 * u); m.x = SS.hx + (SS.cx - SS.hx) * e; m.y = SS.hy + (SS.cy - SS.hy) * e; }
    if (t0 < A.hit && SS.at >= A.hit) { hooks.sfx(SS.act === 'sweep' ? 'spin' : 'boom', 0, 'dknight', m); fire(SS.act, m.x, m.y, { tx: Math.cos(SS.dir), ty: Math.sin(SS.dir) }); }
    if (SS.at >= A.dur) { SS.act = ''; SS.gap = SG.gap[SS.lp]; } return;
  }
  const e = wrap(Math.atan2(dy, dx) - SS.dir), s = 4.5 * dt; SS.dir += Math.max(-s, Math.min(s, e)); SS.gap -= dt * (m.slow > 0 ? .7 : 1);
  if (d > 1.9) { const v = SG.lordSpd * SS.sp * dt * (m.slow > 0 ? .6 : 1), x = m.x + dx / d * v, y = m.y + dy / d * v; if (!wallL(x, m.y)) m.x = x; if (!wallL(m.x, y)) m.y = y; }
  if (SS.gap <= 0 && !P.dead && Math.abs(e) < .6) lordGo(m, lordPick(d, SS.lp, SS.last));
}
/** state.upMon 에서: true 면 여기서 다 움직임 */
export function siegeMon(m: Mon, dt: number): boolean {
  if (m === SS.lord) { lordTick(m, dt); return true; }
  if (m.d.spd === 0) {
    m.x = m.sx; m.y = m.sy; m.st = 'idle'; if (m.look !== 'sg:ward' || P.dead) return true;
    for (const o of [P, ...band]) roundOff(o, m, .95);   // 탑 몸속으로는 못 들어감
    const L = [P, ...band.filter(u => !u.down)].filter(u => Math.hypot(u.x - m.x, u.y - m.y) < SG.wardR); if (!L.length || SS.ph < 1) { m.cd = Math.max(m.cd, .8); return true; }
    if (m.cd <= 0) { m.cd = SG.wardEvery + Math.random() * .5; const u = L[0] === P && Math.random() < .7 ? P : L[Math.floor(Math.random() * L.length)], p = { x: u.x, y: u.y }; put(p, SG.wardHit, SG.wardWarn, m.d.atk * SG.wardMul, 'sward'); m.atkA = SG.wardWarn; later(SG.wardWarn - .32, () => { if (!m.dead && SS.on) fire('ward', m.x, m.y, { tx: p.x, ty: p.y }); }); hooks.sfx('zap', 0, 'dknight', m); } return true;
  }
  if (m.st === 'chase') { m.sx = m.x; m.sy = m.y; }   // 쫓기 시작하면 제자리로 돌아가 회복하지 않음
  if (!SS.def) return false;
  m.sx = m.x; m.sy = m.y; const f = foeOf(m), c = C().mid; if (Math.hypot(f.x - m.x, f.y - m.y) < 3.4 || m.d.rng) return false;   // 포위군: 가까이 막아서면 싸우고, 아니면 깃대로
  const dx = c.x - m.x, dy = c.y - m.y, d = Math.hypot(dx, dy);
  if (d > 1.5) { m.st = 'chase'; const v = m.d.spd * .95 * dt * (m.slow > 0 ? .45 : 1), gy = m.y > at({ x: 0, y: 35 }).y && Math.abs(m.x - 40.5) > 1 ? { x: 40.5 - m.x, y: 0 } : { x: dx, y: dy }, l = Math.hypot(gy.x, gy.y) || 1, x = m.x + gy.x / l * v, y = m.y + gy.y / l * v; if (!blocked(Math.floor(x), Math.floor(m.y))) m.x = x; if (!blocked(Math.floor(m.x), Math.floor(y))) m.y = y; return true; }
  if (m.cd <= 0) { m.cd = SG.def.hit; m.atkA = .4; later(.2, () => { if (m.dead || !SS.on) return; SS.flag -= m.look === 'sg:rcapt' ? 2 : 1; fire('flaghit', c.x, c.y); hooks.sfx('hit', 0, 'dknight', m); if (SS.flag === Math.round(SG.def.flag / 2)) hooks.msg('깃대가 흔들린다! 깃발을 지켜라', '#ff9a7a'); }); }
  return true;
}
function wave() {
  const w = ++SS.wave, D = SG.def, last = w === D.waves, y0 = CASTLE.y0, side = [[40.5, 40.5], [22, 27], [59, 27]] as const;
  for (let i = 0; i < D.n + Math.floor(w / 2) - (band.length ? 0 : 2 /* 혼자 */); i++) { const [x, y] = side[w < 2 ? 0 : (i + w) % 3]; man(i % 3 === 2 ? 'xbow' : 'halb', x + (Math.random() - .5) * 2, y + y0 + (Math.random() - .5) * 2.4).st = 'chase'; }
  if (last) { for (const [x, y] of band.length ? [[40.5, 39.5], [22, 28]] : [[40.5, 39.5]]) { const m = man('capt', x, y + y0); m.hp = m.mhp *= .65; m.st = 'chase'; } }
  hooks.sfx('gate'); fx.push({ k: 'num', x: P.x, y: P.y, s: last ? '마지막 물결' : `${w}번째 물결`, c: '#ffb070', big: true }); if (w === 2) hooks.msg('포위군이 동서 성벽에 사다리를 걸었다!', '#ffb070'); hooks.dirty();
}
/** 한 칸. 'win' 이면 이김, 'lose' 면 깃대가 꺾임 */
export function siegeTick(dt: number): '' | 'win' | 'lose' {
  if (!SS.on) return ''; SS.t += dt; const c = C();
  CASTLE.ward.forEach((w, i) => { if (!SS.def && SS.ward[i]) return; for (const o of [P, ...band, ...mons.filter(m => m.inst && !m.dead)]) roundOff(o, at(w), .72); });   // 무너진 탑 밑동
  if (SS.def) { if (SS.flag <= 0) return 'lose'; if (men()) return ''; if (SS.wave >= SG.def.waves) return 'win'; if ((SS.next -= dt) <= 0) { SS.next = SG.def.gap; wave(); } return ''; }
  const g = SS.gate;
  if (SS.ph === 0 && g) {
    if ((SS.treb -= dt) <= 0) { SS.treb = SG.treb.every; const t = CASTLE.props.filter(p => p.k === 'treb')[Math.floor(SS.t / SG.treb.every) % 2], p = at(t); fire('treb', p.x, p.y, { tx: c.gate.x + (Math.random() - .5) * 2, ty: c.gate.y + .6 }); hooks.sfx('spin', 0, 'dknight', p); later(SG.treb.fly, () => { if (!SS.on || g.dead) return; g.hp = Math.max(1, g.hp - g.mhp * SG.treb.dmg); g.hit = .12; fire('gatehit', c.gate.x, c.gate.y + .8); hooks.sfx('boom', 0, 'dknight', g); }); }
    if ((SS.sally -= dt) <= 0 && men(c.gate.y) < 4) { SS.sally = SG.sally; man('halb', 36.4, c.gate.y + 3.4); man('halb', 44.6, c.gate.y + 3.4); if (g.hp < g.mhp * .6) man('xbow', 40.5, c.gate.y + 3); }
    if (Math.hypot(P.x - c.gate.x, P.y - c.gate.y) < 9 && (SS.vol -= dt) <= 0) { SS.vol = SG.volley.every; const V = SG.volley, a = siegeDef('xbow').atk * V.mul, x0 = P.x, y0 = P.y; for (let i = 0; i < V.n; i++) put({ x: x0 + (i ? (Math.random() - .5) * 5 : 0), y: Math.max(c.gate.y + 1.4, y0 + (i ? (Math.random() - .5) * 3.4 : 0)) }, V.r, V.warn + i * .08, a, 'svolley'); hooks.sfx('bow'); }
  } else if (SS.ph === 3) {
    const d = Math.hypot(P.x - c.throne.x, P.y - c.throne.y - 1.6);
    if (d < SG.claimR && !P.dead) { const s0 = Math.floor(SS.claim); SS.claim += dt; if (Math.floor(SS.claim) !== s0) { fire('claim', c.throne.x, c.throne.y); hooks.sfx('gate'); } if (SS.claim >= SG.claim) { SS.win = true; return 'win'; } } else SS.claim = Math.max(0, SS.claim - dt * .5);
  }
  return '';
}
/** 화면 위 안내 한 줄 */
export const siegeLine = () => SS.def ? `방어전 ${Math.max(1, SS.wave)}/${SG.def.waves} · 깃대 ${Math.max(0, Math.round(SS.flag / SG.def.flag * 100))}%` : SS.ph === 0 ? `성문 ${Math.ceil(SS.gate ? SS.gate.hp / SS.gate.mhp * 100 : 0)}%` : SS.ph === 1 ? `가디언 타워 ${SS.ward.filter(w => !w).length}/3` : SS.ph === 2 ? '아이언 로드 하르켄' : `왕좌에 깃발 ${Math.floor(SS.claim)}/${SG.claim}초`;
/** 성주전 자동: 문 밖이면 싸우기 전에 먼저 들어감 */
export const siegeIn = () => SS.on && SS.ph === 2 && !!SS.lord && P.y > C().inner.y - 2;
/** 방어전 자동: 깃대에 가장 가까운 적부터 */
export const siegeFoe = () => { if (!SS.on || !SS.def) return null; const c = C().mid; let b: Mon | null = null, bd = 60; for (const m of mons) if (m.inst && !m.dead && m.look?.startsWith('sg:')) { const d = Math.hypot(m.x - c.x, m.y - c.y); if (d < bd) { bd = d; b = m; } } return b; };
/** 다음에 갈 곳(자동 진행·미니맵) */
export const siegeGoal = () => { const c = C(); return SS.def ? c.mid : SS.ph === 0 ? { x: c.gate.x, y: c.gate.y + 2 } : SS.ph === 1 ? SS.ward.find(w => w) ?? c.mid : { x: c.throne.x, y: c.throne.y + 2 }; };

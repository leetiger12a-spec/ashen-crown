// 180 대형 용 「잠든 산 바르고스」: 둥지 안쪽에 버티고 선 채 몸을 돌려 앞발·꼬리·날개·숨결로 싸움. 치는 자리는 모두 바닥에 먼저 알림
import { VG, EGGS, VMK, type VAct } from '../data/vargos';
import { MD, type MonDef } from '../data/defs';
import { P, hooks, fx, hazards, addInst, type Mon } from './state';
import { blocked } from '../world/map';

export const VS = { m: null as Mon | null, act: '' as VAct | '', t: 0, dir: Math.PI / 2, ph: 0, gap: 0, last: '', sp: 1 };
const near = () => Object.keys(MD).filter(k => MD[k].boss).sort((a, b) => Math.abs(MD[a].lv - P.lv) - Math.abs(MD[b].lv - P.lv) || MD[a].lv - MD[b].lv)[0];
/** 내 레벨에 맞춘 능력치: 가장 가까운 레벨의 보스를 늘이거나 줄임 */
export function vargosDef(): MonDef { const d = MD[near()], r = P.lv / d.lv; return { ...MD.wyrm, n: '마운틴 드래곤 바르고스', lv: P.lv, hp: Math.round(d.hp * r * VG.hp), atk: Math.round(d.atk * r * VG.atk), def: Math.round(d.def * r * VG.def), xp: 0, gd: [0, 0], sz: VG.sz, spd: 0, agg: true, boss: true, col: '#ffb050' }; }
export function vargosOn(x: number, y: number) { const m = addInst('wyrm', vargosDef(), x, y); m.look = 'vargos'; m.rd = true; m.roar = VG.roar; Object.assign(VS, { m, act: '', t: 0, dir: Math.PI / 2, ph: 0, gap: .4, last: '', sp: 1 }); hooks.sfx('roar', 0, 'wyrm', m); return m; }
export function vargosOff() { VS.m = null; VS.act = ''; }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** 용 앞(f)·왼쪽(l) 자리. 왼쪽 = 용 자신의 왼쪽 */
const at = (m: Mon, f: number, l: number, dir = VS.dir) => { const c = Math.cos(dir), s = Math.sin(dir); return { x: m.x + c * f + s * l, y: m.y + s * f - c * l }; };
function put(m: Mon, a: VAct, p: { x: number; y: number }, r: number, t: number, mk: string, kb = 0) { const A = VG.act[a], c = '#ffb050', T = t / VS.sp; hazards.push({ x: p.x, y: p.y, r, t: T, a: m.d.atk * A.mul, c, mk, kb: kb ? { x: m.x, y: m.y, d: kb } : undefined }); fx.push({ k: 'warn', x: p.x, y: p.y, r, t: T, c, mk }); }
export function go(m: Mon, a: VAct) {
  VS.act = a; VS.t = 0; VS.last = a; const A = VG.act[a], h = A.hit;
  if (a === 'bite') put(m, a, at(m, 3.3, 0), 1.35, h, 'vbite');
  else if (a === 'pawL' || a === 'pawR') { const k = a === 'pawL' ? 1 : -1; put(m, a, at(m, 2.7, k * 1.5), 2.05, h, 'vpaw'); }
  else if (a === 'tailL' || a === 'tailR') { const k = a === 'tailL' ? 1 : -1; [2.7, 2.15, 1.6, 1.05].forEach((q, i) => put(m, a, at(m, Math.cos(q) * 3.7, k * Math.sin(q) * 3.7), 1.45, h - .12 + i * .09, 'vtail', i > 1 ? 1.2 : 0)); }
  else if (a === 'wing') { for (const k of [1, -1]) put(m, a, at(m, 1.7, k * 3.1), 1.75, h, 'vwing', 2.4); put(m, a, at(m, 3.6, 0), 1.7, h, 'vwing', 2.4); }
  else if (a === 'breath') { const B = VG.act.breath, n = 6; for (let i = 0; i <= n; i++) { const q = B.sweep * (1 - 2 * i / n), t = B.hit + .1 + (B.end - B.hit - .15) * i / n; for (const [d, r] of [[4.3, 1.15], [6.4, 1.4], [8.7, 1.55]]) { const p = at(m, Math.cos(q) * d, Math.sin(q) * d); if (!blocked(Math.floor(p.x), Math.floor(p.y))) put(m, a, p, r, t + d * .02, 'vfire'); } } }
  else { const to = wrap(Math.atan2(P.y - m.y, P.x - m.x)); for (const o of VS.ph >= 3 ? [-.85, -.42, 0, .42, .85] : [-.6, 0, .6]) for (let i = 0; i < 6; i++) { const d = 2.3 + i * 1.35, p = { x: m.x + Math.cos(to + o) * d, y: m.y + Math.sin(to + o) * d }; if (blocked(Math.floor(p.x), Math.floor(p.y))) break; put(m, a, p, .82, h + i * .09, 'vcrack'); } }
  if (a === 'breath') hooks.sfx('roar', 0, 'wyrm', m); else if (a === 'crack') hooks.sfx('gushin', 0, 'wyrm', m); else hooks.sfx('matk', 0, 'wyrm', m);
}
const SND: Record<VAct, string> = { bite: 'matk', pawL: 'boom', pawR: 'boom', tailL: 'boom', tailR: 'boom', wing: 'spin', breath: 'breath', crack: 'crumble' };
/** 다음 공격: 옆·뒤로 돌면 꼬리, 멀면 숨결과 땅 가름, 앞에서는 섞어서. 같은 것을 잇달아 쓰지 않음 */
export function vargosPick(ang: number, d: number, ph: number, last: string, r = Math.random): VAct {
  const L: [VAct, number][] = Math.abs(ang) > 1.25 ? [[ang < 0 ? 'tailL' : 'tailR', 3], ['wing', 1]]
    : d > 4.6 ? [['breath', 3], ['crack', ph ? 3 : 0], ['wing', .3]] : [[ang < 0 ? 'pawL' : 'pawR', 3], ['bite', 2.4], ['wing', 1.4], ['breath', 1.3], [ang < 0 ? 'tailL' : 'tailR', .8], ['crack', ph ? 1.5 : 0]];
  const O = L.filter(a => a[1] > 0 && a[0] !== last), U = O.length ? O : L; let q = r() * U.reduce((s, a) => s + a[1], 0); for (const [a, w] of U) if ((q -= w) <= 0) return a; return U[0][0];
}
const clear = () => { for (let i = hazards.length - 1; i >= 0; i--) if (VMK.has(hazards[i].mk ?? '')) hazards.splice(i, 1); };
/** 쓰러지면 이미 예고한 공격도 멈춤 */
export function vargosEnd(m: Mon) { VS.act = ''; clear(); fx.push({ k: 'vargos', v: 'end', x: m.x, y: m.y, dir: VS.dir }); }
function phase(m: Mon) {
  const n = VG.phase.filter(p => m.hp <= m.mhp * p).length; if (n <= VS.ph) return; VS.ph = n; VS.act = ''; VS.gap = .3; m.roar = VG.roar; clear();
  hooks.sfx('roar', 0, 'wyrm', m); fx.push({ k: 'vargos', v: 'roar', x: m.x, y: m.y, dir: VS.dir });
  if (n === 1) hooks.msg('바르고스가 땅을 가른다! 갈라진 틈을 피하라', '#ffb050');
  else if (n === 2) {
    hooks.msg('둥지의 알이 깨진다! 새끼 용이 덤벼든다', '#ffb050'); hooks.sfx('crumble', 0, 'wyrm', m); const d = vargosDef();
    for (let i = 0; i < VG.pups; i++) { const p = EGGS[i], x = m.x + p[0], y = m.y + p[1], q = addInst('wyrm', { ...d, n: '마운틴 드레이크', boss: false, hp: Math.round(m.mhp / VG.hp * .035 * VG.pupHp), atk: Math.round(d.atk * VG.pupAtk), sz: 17, spd: 1.7 }, x, y); q.look = 'vpup'; fx.push({ k: 'vargos', v: 'egg', x, y, dir: 0 }); }
  } else { VS.sp = VG.fast; hooks.msg('바르고스가 미쳐 날뛴다! 몸의 불길이 터져 나온다', '#ff7a4a'); fx.push({ k: 'num', x: m.x, y: m.y, s: '광폭', c: '#ff6a5a', big: true }); }
}
/** 둥지 뒤쪽 바위 테(nest3d 와 같은 타원) 안으로 되돌림: 사람과 용병이 바위 속에 서지 않게 */
export function nestIn(o: { x: number; y: number }) { const m = VS.m; if (!m) return; const x = o.x - m.x, y = o.y - m.y - 1.1; if (y >= 0) return; const q = Math.hypot(x / 6.5, y / 2.5); if (q > 1) { o.x = m.x + x / q; o.y = m.y + 1.1 + y / q; } }
export function vargosTick(m: Mon, dt: number) {
  VS.m ??= m; const dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy);
  if (d < VG.body && !P.dead) { const k = VG.body / (d || 1), x = m.x + (d ? dx * k : 0), y = m.y + (d ? dy * k : VG.body); if (!blocked(Math.floor(x), Math.floor(y))) { P.x = x; P.y = y; } }   // 몸 속으로는 못 들어감
  phase(m); if ((m.roar ?? 0) > 0) { m.roar = m.roar! - dt; return; }
  if (VS.act) {
    const A = VG.act[VS.act], t0 = VS.t; VS.t += dt * VS.sp; m.atkA = 0;
    if (t0 < A.hit && VS.t >= A.hit) { hooks.sfx(SND[VS.act], 0, 'wyrm', m); fx.push({ k: 'vargos', v: VS.act, x: m.x, y: m.y, dir: VS.dir }); }
    if (VS.t >= A.dur) { VS.act = ''; VS.gap = VG.gap[VS.ph]; } return;
  }
  const to = Math.atan2(dy, dx), south = Math.PI / 2, want = south + Math.max(-VG.arc, Math.min(VG.arc, wrap(to - south))), e = wrap(want - VS.dir), s = VG.turn * VS.sp * dt; VS.dir += Math.max(-s, Math.min(s, e));
  if (P.dead || (VS.gap -= dt * (m.slow > 0 ? .7 : 1)) > 0) return;
  // 화면 좌표는 y 가 아래: 각이 줄어드는 쪽이 용의 왼쪽
  go(m, vargosPick(wrap(to - VS.dir), d, VS.ph, VS.last));
}

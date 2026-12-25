// 179 용병단: 함께 싸우는 단원(움직임·공격·기술·쓰러짐), 등급·동행·깃발, 깃발 임무(도전 전장)
import { josa } from '../data/josa';
import { MERCS, mercOf, mercGrow, BAND, EMBLEMS, DYES, type MercDef, type MercId } from '../data/band';
import { huntGoldMin, MOVE } from '../data/balance';
import { MON_ATK_T } from '../render/dir';
import { blocked } from '../world/map';
import { P, mons, fx, hooks, atk, def, maxHp, roll, spd, armMv, save, later, hitPet, type Mon } from './state';

export interface BU { id: MercId; d: MercDef; g: number; x: number; y: number; hp: number; mhp: number; cd: number; sk: number; atkA: number; how: 'atk' | 'sk'; anim: number; mv: boolean; /** 바라보는 쪽 */ fx: number; fy: number; hit: number; down: number; t: Mon | null; think: number }
export const band: BU[] = [];
/** 깃발 꽂은 자리 */
export const flag = { on: false, x: 0, y: 0 };
export const gradeOf = (id: MercId) => P.band.g[id] ?? 1;
export const joined = (id: MercId) => P.lv >= BAND.lv && mercOf(id).win <= P.band.win;
export const mercDmg = (d: MercDef, g: number) => d.dmg * mercGrow(g);
export const upCost = (id: MercId) => { const g = gradeOf(id); return g >= BAND.max ? null : { seal: BAND.seal[g - 1], gold: huntGoldMin(P.lv) * BAND.gold[g - 1] }; };
export const canUp = (id: MercId) => { const c = upCost(id); return !!c && joined(id) && P.band.seal >= c.seal && P.gold >= c.gold; };
export function mercUp(id: MercId): boolean {
  const c = upCost(id); if (!c || !canUp(id)) return false;
  P.band.seal -= c.seal; P.gold -= c.gold; const g = P.band.g[id] = gradeOf(id) + 1; hooks.msg(`${mercOf(id).n} ${g}등급! 새 이야기가 열렸다`, '#ffd27a'); hooks.sfx('lvl'); save(); hooks.dirty(); return true;
}
/** 데려가기/쉬게 하기 */
export function mercPick(id: MercId): boolean {
  if (!joined(id) || band.length) return false; const L = P.band.p, i = L.indexOf(id);
  if (i >= 0) L.splice(i, 1); else { if (L.length >= BAND.n) { hooks.msg(`동행은 ${BAND.n}명까지. 먼저 한 명을 쉬게 하자.`, '#a99fae'); return false; } L.push(id); }
  save(); hooks.dirty(); return true;
}
export function flagSet(k: 'em' | 'dye', v: number) { if (v < 0 || v >= (k === 'em' ? EMBLEMS : DYES).length || k === 'em' && v === 4 && !P.vargos.n) return; P.band[k] = v; save(); hooks.dirty(); }

const near = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** 싸움터에 부름 */
export function bandOn() {
  band.length = 0; flag.on = true; flag.x = P.x + 1.6; flag.y = P.y + .6;
  P.band.p.filter(joined).forEach((id, i) => { const d = mercOf(id), g = gradeOf(id), mhp = Math.round(maxHp() * d.hp * mercGrow(g)), a = Math.PI * (.25 + i * .25); band.push({ id, d, g, x: P.x + Math.cos(a) * 1.5, y: P.y + Math.sin(a) * .9, hp: mhp, mhp, cd: .6 + i * .3, sk: 3 + i * 1.5, atkA: 0, how: 'atk', anim: 0, mv: false, fx: 0, fy: -1, hit: 0, down: 0, t: null, think: 0 }); });
  for (const u of band) fx.push({ k: 'warp', x: u.x, y: u.y });
}
export function bandOff() { band.length = 0; flag.on = false; for (const m of mons) m.foe = undefined; }
/** 몬스터가 노리는 상대: 용병이 없으면 언제나 주인 */
export function foeOf(m: Mon): { x: number; y: number } & Partial<BU> {
  if (!band.length) return P;
  const u = m.foe; if (u && !u.down && band.includes(u) && (m.foeT ?? 0) > 0) return u; return P;
}
/** 새 상대 고르기: 보스는 도발에만 돌아섬, 졸개는 가까운 쪽 */
export function foeTick(m: Mon, dt: number) {
  if (!band.length) return; m.foeT = (m.foeT ?? 0) - dt; if (m.foeT > 0 && m.foe && !m.foe.down) return;
  m.foe = undefined; m.foeT = 1.5 + Math.random(); if (m.d.boss) return;
  let b = near(m, P); for (const u of band) if (!u.down) { const d = near(m, u) * (u.id === 'dorgan' ? .7 : 1); if (d < b) { b = d; m.foe = u; } }
}
export function hurtMerc(u: BU, a: number) {
  if (u.down) return; const v = Math.max(1, Math.round(roll(a, def()).v * (u.id === 'dorgan' && u.sk > u.d.skCd - BAND.taunt ? BAND.tauntCut : 1)));
  u.hp -= v; u.hit = .15; fx.push({ k: 'num', x: u.x, y: u.y, s: '-' + v, c: '#ffa08a' });
  if (u.hp <= 0) { u.hp = 0; u.down = BAND.down; hooks.msg(`${josa(u.d.n, '이')} 쓰러졌다. ${BAND.down}초 뒤 다시 일어난다.`, '#ff9a7a'); }
}
/** 바닥 공격이 단원에게 */
export function splash(x: number, y: number, r: number, a: number) { for (const u of band) if (near(u, { x, y }) < r) hurtMerc(u, a * BAND.splash); }
/** 날아온 것이 단원에 맞았는지 */
export function catchShot(x: number, y: number, a: number): boolean { const u = band.find(u => !u.down && near(u, { x, y }) < .5); if (u) hurtMerc(u, a); return !!u; }

const foes = () => mons.filter(m => m.inst && !m.dead);
const strike = (u: BU, m: Mon, k = 1, crit = 0) => { if (m.dead) return; const c = Math.random() < crit, v = Math.max(1, Math.round(atk() * mercDmg(u.d, u.g) * k * (c ? 1.8 : 1) * (.9 + Math.random() * .2) - m.d.def * .35)); hitPet(m, v); fx.push({ k: 'hit', x: m.x, y: m.y, c: u.d.c, mk: m.key }); };
const show = (u: BU, how: 'atk' | 'sk', m: { x: number; y: number }, r?: number) => { u.atkA = MON_ATK_T * (how === 'sk' ? 1.6 : 1); u.how = how; u.fx = m.x - u.x; u.fy = m.y - u.y; fx.push({ k: 'merc', x: u.x, y: u.y, tx: m.x, ty: m.y, v: u.id, how, r }); };
const HIT = .3;
/** 기술. 쓸 곳이 없으면 false(다음에 다시) */
function skill(u: BU, t: Mon | null): boolean {
  const L = foes();
  switch (u.id) {
    case 'dorgan': { const N = L.filter(m => near(m, u) < 4.5); if (!N.length) return false; show(u, 'sk', N[0]); for (const m of N) { m.foe = u; m.foeT = BAND.taunt; } hooks.sfx('gate'); return true; }
    case 'aris': {
      let w: BU | null = null, r = P.hp / maxHp(); for (const o of band) if (!o.down && o.hp / o.mhp < r) { r = o.hp / o.mhp; w = o; } if (r > BAND.healAt) return false;
      const q = w ?? P; show(u, 'sk', q); hooks.sfx('heal'); later(HIT, () => { if (w) { w.hp = Math.min(w.mhp, w.hp + w.mhp * BAND.healM * mercGrow(u.g)); fx.push({ k: 'num', x: w.x, y: w.y, s: '+회복', c: '#8fffb0' }); } else if (!P.dead) { const v = Math.round(maxHp() * BAND.heal * mercGrow(u.g)); P.hp = Math.min(maxHp(), P.hp + v); fx.push({ k: 'num', x: P.x, y: P.y, s: '+' + v, c: '#8fffb0' }); } }); return true;
    }
    case 'ien': { if (!t) return false; const N = L.filter(m => near(m, u) < 7).sort((a, b) => near(a, u) - near(b, u)).slice(0, 3); if (!N.length) return false; N.forEach(m => { show(u, 'sk', m); later(HIT, () => strike(u, m, 1.3)); }); show(u, 'sk', N[0]); hooks.sfx('bow'); return true; }
    case 'kazel': { if (!t || near(t, u) > 6.5) return false; const x = t.x, y = t.y; show(u, 'sk', t, 2.2); hooks.sfx('meteor'); later(.45, () => { for (const m of foes()) if (near(m, { x, y }) < 2.2) strike(u, m, 1.9); }); return true; }
    case 'brant': { const N = L.filter(m => near(m, u) < 2.6); if (!N.length) return false; show(u, 'sk', N[0], 2.4); hooks.sfx('spin'); later(HIT, () => { for (const m of foes()) if (near(m, u) < 2.6) { strike(u, m, 1.5); m.slow = Math.max(m.slow, 2.5); } }); return true; }
    case 'nir': { const m = L.filter(m => near(m, u) < 8).sort((a, b) => b.d.hp - a.d.hp)[0]; if (!m) return false; const f = foeOf(m), dx = m.x - f.x, dy = m.y - f.y, l = Math.hypot(dx, dy) || 1, x = m.x + dx / l * .9, y = m.y + dy / l * .9; if (blocked(Math.floor(x), Math.floor(y))) return false; fx.push({ k: 'merc', x: u.x, y: u.y, tx: x, ty: y, v: 'nir', how: 'sk', r: 1 }); u.x = x; u.y = y; u.t = m; show(u, 'sk', m); hooks.sfx('slash'); later(HIT, () => strike(u, m, 2.6, 1)); return true; }
  }
}
function step(u: BU, tx: number, ty: number, stop: number, dt: number) {
  const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy); if (d <= stop + .02) return true;   /* 여유 없이는 소수 오차로 영영 '걷는 중'이 됨 */
  const s = Math.min(d - stop, MOVE.base * spd().mv * armMv() * 1.05 * dt), nx = u.x + dx / d * s, ny = u.y + dy / d * s;
  if (!blocked(Math.floor(nx), Math.floor(ny))) { u.x = nx; u.y = ny; } else if (!blocked(Math.floor(nx), Math.floor(u.y))) u.x = nx; else if (!blocked(Math.floor(u.x), Math.floor(ny))) u.y = ny;
  u.mv = true; u.fx = dx; u.fy = dy; return false;
}
export function bandTick(dt: number) {
  const L = foes();
  band.forEach((u, i) => {
    u.anim += dt; u.mv = false; u.cd -= dt; u.sk -= dt; u.hit = Math.max(0, u.hit - dt); u.atkA = Math.max(0, u.atkA - dt); u.think -= dt;
    if (u.down) { u.down = Math.max(0, u.down - dt); if (!u.down) { u.hp = u.mhp * .5; fx.push({ k: 'lvl', x: u.x, y: u.y, c: u.d.c }); } return; }
    for (const o of band) if (o !== u && !o.down) { const d = near(o, u); if (d < .8 && d > 1e-3) { const k = (.8 - d) * dt * 3, nx = u.x + (u.x - o.x) / d * k, ny = u.y + (u.y - o.y) / d * k; if (!blocked(Math.floor(nx), Math.floor(ny))) { u.x = nx; u.y = ny; } } }
    if (u.atkA > 0) return;   // 휘두르는 동안은 제자리
    if (!u.t || u.t.dead || u.think <= 0) {   // 상대: 도르간은 주인을 노리는 적, 나머지는 주인의 대상 먼저, 아니면 가까운 적
      u.think = 1.2; const own = P.tgt && !P.tgt.dead && P.tgt.inst ? P.tgt : null, N = L.filter(m => near(m, P) < 9).sort((a, b) => near(a, u) - near(b, u));
      u.t = u.id === 'dorgan' ? N.find(m => m.foe !== u && near(m, P) < 3) ?? N[0] ?? null : (own && near(own, P) < 9 ? own : N[0]) ?? null;
    }
    if (u.sk <= 0) { if (skill(u, u.t)) { u.sk = u.d.skCd; u.cd = Math.max(u.cd, .9); return; } u.sk = .8; }
    const t = u.t;
    if (!t) { const a = Math.PI * (.2 + i * .3); step(u, P.x + Math.cos(a) * 1.6, P.y + Math.sin(a) * 1.2, .5, dt); return; }
    if (!step(u, t.x, t.y, u.d.rng + t.d.sz / 60, dt)) return;
    u.fx = t.x - u.x; u.fy = t.y - u.y; if (u.cd > 0) return;
    u.cd = u.d.cd; show(u, 'atk', t, u.id === 'kazel' ? 1.3 : undefined); const m = t;
    if (u.id === 'kazel') { const x = m.x, y = m.y; later(HIT, () => { for (const o of foes()) if (o === m || near(o, { x, y }) < 1.3) strike(u, o, o === m ? 1 : .5); }); }
    else later(HIT, () => strike(u, m, 1, u.id === 'nir' ? .25 : 0));
    if (Math.random() < .6) hooks.sfx(u.id === 'ien' ? 'bow' : u.id === 'kazel' ? 'cast' : u.id === 'aris' ? 'zap' : 'swing');
  });
}
export { MERCS, BAND };

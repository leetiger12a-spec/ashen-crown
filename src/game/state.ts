// 게임 규칙과 상태: 플레이어, 몬스터, 전투, 아이템, 저장
import { IT, MD, DROP, COUNTS, type MonDef } from '../data/defs';
import { TC, findPath, solidAt, zoneOf, spawnPos, blocked } from '../world/map';

export interface Gear { id: string; e: number }
export interface Mon {
  key: string; d: MonDef; x: number; y: number; sx: number; sy: number; hp: number; mhp: number; dead: boolean;
  st: 'idle' | 'chase' | 'home'; cd: number; wt: number; tx: number | null; ty: number | null; f: number;
  hit: number; die: number; resp: number; br: number; atkA: number; anim: number; id: number;
}
export interface Loot { x: number; y: number; id?: string; gold?: number; t: number; uid: number }
export type Fx =
  | { k: 'num'; x: number; y: number; s: string; c: string; big?: boolean }
  | { k: 'lvl'; x: number; y: number } | { k: 'boom'; x: number; y: number } | { k: 'hit'; x: number; y: number; c: string }
  | { k: 'enchant'; x: number; y: number; ok: boolean } | { k: 'die'; x: number; y: number; c: string } | { k: 'warp'; x: number; y: number };
export interface Proj { x: number; y: number; z: number; m?: Mon; vx?: number; vy?: number; t: number; a?: number; enemy?: boolean }

const START = { x: TC.x + 2.5, y: TC.y + .5 };
export const NPC = { x: TC.x - 2.5, y: TC.y - 1.5 };
export const P = {
  x: START.x, y: START.y, lv: 1, xp: 0, hp: 100, mp: 30, gold: 60,
  wep: { id: 'dagger', e: 0 } as Gear | null, arm: null as Gear | null,
  inv: { red: 5, blue: 2, ret: 1 } as Record<string, number>, gear: [] as Gear[], boss: 0,
  dir: 0, path: [] as { x: number; y: number }[], tgt: null as Mon | null, cd: 0, qcd: 0, swing: 0, dead: 0,
  walk: 0, hitT: 0, cT: 0, rp: 0, zone: -1, npc: false, mv: false, auto: false, potCd: 0, autoT: 0,
};
export const maxHp = () => 80 + P.lv * 22, maxMp = () => 24 + P.lv * 6, need = (l: number) => Math.floor(22 * l ** 1.85);
export const atk = () => 6 + P.lv * 2.2 + (P.wep ? IT[P.wep.id].atk! + P.wep.e * 2 : 0);
export const def = () => P.lv * .6 + (P.arm ? IT[P.arm.id].def! + P.arm.e * 1.5 : 0);
export const gn = (x: Gear | null) => x ? `${x.e ? '+' + x.e + ' ' : ''}${IT[x.id].n}` : '없음';
export const sellVal = (x: Gear) => Math.floor(IT[x.id].price * .4 * (1 + x.e * .5));

export const mons: Mon[] = [], loots: Loot[] = [], fx: Fx[] = [], proj: Proj[] = [];
export const hooks = { msg: (_t: string, _c?: string) => { }, zone: (_z: number) => { }, shop: () => { }, dirty: () => { } };
export const input = { kx: 0, ky: 0, hold: null as { x: number; y: number } | null, holdT: 0 };
let uid = 1;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const roll = (a: number, d: number) => { let v = a * (.85 + Math.random() * .3) - d; const cr = Math.random() < .1; if (cr) v *= 1.6; return { v: Math.max(1, Math.round(v)), cr }; };
// 화면 기준 8방향(0=남동 화면아래 … ) — 아이소 좌표에서의 방향을 화면 각도로 바꿔 계산
export const dirOf = (dx: number, dy: number) => { const sx = dx - dy, sy = (dx + dy) * .5; return (Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) + 8) % 8; };

function place(m: Mon) {
  const p = m.d.boss ? { x: 73.5, y: 73.5 } : spawnPos(m.d.z);
  Object.assign(m, { x: p.x, y: p.y, sx: p.x, sy: p.y, hp: m.d.hp, mhp: m.d.hp, dead: false, st: 'idle', cd: 0, wt: Math.random() * 2, tx: null, ty: null, f: 1, hit: 0, die: 0, br: 3, atkA: 0, anim: Math.random() * 10 });
}
for (const k in COUNTS) for (let i = 0; i < COUNTS[k]; i++) { const m = { key: k, d: MD[k], id: uid++ } as Mon; place(m); mons.push(m); }

export function setPath(wx: number, wy: number) {
  const p = findPath(Math.floor(P.x), Math.floor(P.y), Math.floor(wx), Math.floor(wy));
  if (!p) return false;
  if (p.length) p[p.length - 1] = { x: wx, y: wy }; else p.push({ x: wx, y: wy });
  P.path = p; return true;
}
function step(dx: number, dy: number) {
  const r = .25;
  if (!solidAt(P.x + dx + Math.sign(dx) * r, P.y)) P.x += dx;
  if (!solidAt(P.x, P.y + dy + Math.sign(dy) * r)) P.y += dy;
}
function gainXp(v: number) {
  P.xp += v;
  while (P.xp >= need(P.lv)) {
    P.xp -= need(P.lv); P.lv++; P.hp = maxHp(); P.mp = maxMp();
    hooks.msg(`레벨 업! Lv ${P.lv} 달성`, '#4fd1a5'); fx.push({ k: 'lvl', x: P.x, y: P.y }); fx.push({ k: 'num', x: P.x, y: P.y, s: 'LEVEL UP', c: '#7fffd0', big: true }); save();
  }
}
function hitMon(m: Mon, r: { v: number; cr: boolean }) {
  if (m.dead) return;
  m.hp -= r.v; m.hit = .14; if (m.st !== 'chase') m.st = 'chase'; P.cT = 6;
  fx.push({ k: 'num', x: m.x, y: m.y, s: (r.cr ? '치명 ' : '') + r.v, c: r.cr ? '#ffd24a' : '#ffffff', big: r.cr });
  fx.push({ k: 'hit', x: m.x, y: m.y, c: r.cr ? '#ffd24a' : '#ffe9c0' });
  if (m.hp <= 0) kill(m);
}
function kill(m: Mon) {
  m.dead = true; m.die = 0; m.resp = m.d.boss ? 120 : 12; if (P.tgt === m) P.tgt = null; gainXp(m.d.xp);
  fx.push({ k: 'die', x: m.x, y: m.y, c: m.d.col });
  const sc = () => ({ x: m.x + (Math.random() - .5) * .9, y: m.y + (Math.random() - .5) * .9 });
  loots.push({ ...sc(), gold: m.d.gd[0] + Math.floor(Math.random() * (m.d.gd[1] - m.d.gd[0] + 1)), t: 0, uid: uid++ });
  for (const [id, p] of DROP[m.key]) if (Math.random() < p) loots.push({ ...sc(), id, t: 0, uid: uid++ });
  if (m.d.boss) { P.boss++; hooks.msg('잿불 와이번 카르각이 쓰러졌다! 협곡에 고요가 찾아온다.', '#ffb070'); fx.push({ k: 'num', x: m.x, y: m.y, s: '보스 처치', c: '#ffb070', big: true }); }
}
function hurtP(r: { v: number; cr: boolean }) {
  if (P.dead) return;
  P.hp -= r.v; P.hitT = .15; P.cT = 6; fx.push({ k: 'num', x: P.x, y: P.y, s: '-' + r.v, c: '#ff6b6b', big: r.cr });
  if (P.hp <= 0) {
    P.hp = 0; P.dead = 4; P.path = []; P.tgt = null;
    const l = Math.floor(need(P.lv) * .05); P.xp = Math.max(0, P.xp - l);
    hooks.msg(`쓰러졌다… 경험치 ${l} 손실. 마을에서 다시 일어난다.`, '#ff8080');
  }
}
export function toTown() { fx.push({ k: 'warp', x: P.x, y: P.y }); P.x = START.x; P.y = START.y; P.path = []; P.tgt = null; fx.push({ k: 'warp', x: P.x, y: P.y }); }

export function useItem(id: string) {
  if (P.dead) return;
  if (!(P.inv[id] > 0)) { hooks.msg(`${IT[id].n}이(가) 없다.`, '#a99fae'); return; }
  if ((id === 'red' || id === 'blue') && P.potCd > 0) return;
  if (id === 'red' || id === 'blue') P.potCd = .5;
  if (id === 'red') { if (P.hp >= maxHp()) return; const v = 50 + P.lv * 6; P.hp = Math.min(maxHp(), P.hp + v); fx.push({ k: 'num', x: P.x, y: P.y, s: '+' + v, c: '#7ee08a' }); }
  else if (id === 'blue') { if (P.mp >= maxMp()) return; P.mp = Math.min(maxMp(), P.mp + 40); }
  else if (id === 'ret') { toTown(); hooks.msg('귀환 주문서의 빛이 몸을 감싼다.', '#d8c8a0'); }
  else if (id === 'sw' || id === 'sa') {
    const slot = id === 'sw' ? 'wep' : 'arm', safe = id === 'sw' ? 6 : 4, it = P[slot];
    if (!it) { hooks.msg(`장착한 ${slot === 'wep' ? '무기' : '갑옷'}가 없다.`, '#a99fae'); return; }
    const nm = IT[it.id].n;
    if (it.e < safe || Math.random() < .34) { it.e++; hooks.msg(`${nm}이(가) 푸른 빛을 낸다 → +${it.e}`, '#7fd0ff'); fx.push({ k: 'enchant', x: P.x, y: P.y, ok: true }); fx.push({ k: 'num', x: P.x, y: P.y, s: `+${it.e} 성공`, c: '#7fd0ff', big: true }); }
    else { hooks.msg(`+${it.e} ${nm}이(가) 강렬하게 빛나더니 증발했다.`, '#ff8080'); P[slot] = null; fx.push({ k: 'enchant', x: P.x, y: P.y, ok: false }); fx.push({ k: 'num', x: P.x, y: P.y, s: '증발', c: '#ff8080', big: true }); }
  }
  P.inv[id]--; hooks.dirty(); save();
}
export function skill() {
  if (P.dead) return;
  const m = P.tgt;
  if (!m || m.dead) { hooks.msg('먼저 몬스터를 클릭해 대상을 정하세요.', '#a99fae'); return; }
  if (P.qcd > 0) return;
  if (P.mp < 12) { hooks.msg('마나가 부족하다.', '#a99fae'); return; }
  if (dist(P, m) > 8.5) { hooks.msg('대상이 너무 멀다.', '#a99fae'); return; }
  P.mp -= 12; P.qcd = 1.5; P.swing = .3; P.dir = dirOf(m.x - P.x, m.y - P.y);
  proj.push({ x: P.x, y: P.y, z: 40, m, t: 0 });
}
export function buy(id: string) {
  const it = IT[id];
  if (P.gold < it.price) { hooks.msg('골드가 부족하다.', '#a99fae'); return; }
  P.gold -= it.price;
  if (it.k === 'use') P.inv[id] = (P.inv[id] || 0) + 1; else P.gear.push({ id, e: 0 });
  hooks.msg(`${it.n} 구입 (-${it.price} 골드)`, '#e8c15a'); hooks.dirty(); save();
}
export function sell(i: number) {
  const x = P.gear[i]; if (!x) return;
  P.gold += sellVal(x); P.gear.splice(i, 1); hooks.msg(`${gn(x)} 판매 (+${sellVal(x)} 골드)`, '#e8c15a'); hooks.dirty(); save();
}
export function equip(i: number) {
  const x = P.gear[i]; if (!x) return;
  const slot = IT[x.id].k === 'wep' ? 'wep' : 'arm';
  P.gear.splice(i, 1); const old = P[slot]; if (old) P.gear.push(old); P[slot] = x;
  hooks.msg(`${gn(x)} 장착`); hooks.dirty(); save();
}
export function clickMon(m: Mon) { P.tgt = m; P.rp = 0; P.npc = false; }
export function clickNpc() { P.tgt = null; P.npc = true; setPath(NPC.x + .8, NPC.y + .8); }
// 자동 사냥: 손을 떼고 있을 때만 동작. 물약 → 전리품 → 가장 가까운 몬스터 순서
function autoHunt(dt: number) {
  if (P.hp < maxHp() * .35 && (P.inv.red || 0) > 0 && P.potCd <= 0) useItem('red');
  if (P.mp < 12 && (P.inv.blue || 0) > 0 && P.potCd <= 0 && P.cT > 0) useItem('blue');
  if (input.kx || input.ky || input.hold || P.npc || (P.tgt && !P.tgt.dead)) return;
  P.autoT -= dt; if (P.autoT > 0) return; P.autoT = .3;
  if (zoneOf(P.x, P.y) === 0) return;
  let bl: Loot | null = null, bd = 4;
  for (const l of loots) { const d = dist(P, l); if (d < bd) { bd = d; bl = l; } }
  if (bl) { if (!P.path.length) setPath(bl.x, bl.y); return; }
  if (P.path.length) return;
  let bm: Mon | null = null; bd = 11;
  for (const m of mons) { if (m.dead || (m.d.boss && P.lv < 18) || zoneOf(m.x, m.y) === 0) continue; const d = dist(P, m) + (m.st === 'chase' ? -2 : 0); if (d < bd) { bd = d; bm = m; } }
  if (bm) { clickMon(bm); return; }
  // 근처에 없으면 지역 안에서 조금씩 돌아다니며 찾는다
  const z = zoneOf(P.x, P.y);
  for (let i = 0; i < 12; i++) { const a = Math.random() * Math.PI * 2, x = P.x + Math.cos(a) * 6, y = P.y + Math.sin(a) * 6; if (zoneOf(x, y) === z && !solidAt(x, y) && setPath(x, y)) break; }
}
export function toggleAuto() { P.auto = !P.auto; P.autoT = 0; hooks.msg(P.auto ? '자동 사냥 시작 — 가까운 몬스터를 공격하고 체력 35% 아래에서 물약을 마신다.' : '자동 사냥 종료', P.auto ? '#4fd1a5' : '#a99fae'); hooks.dirty(); }
export function clickGround(x: number, y: number) { P.tgt = null; P.npc = false; setPath(x, y); }

let regen = 0;
function upPlayer(dt: number) {
  P.potCd -= dt;
  if (P.dead) { if (P.auto) { P.auto = false; hooks.msg('쓰러져서 자동 사냥이 꺼졌다.', '#a99fae'); hooks.dirty(); } P.dead -= dt; if (P.dead <= 0) { toTown(); P.hp = Math.round(maxHp() * .7); P.mp = maxMp(); } return; }
  P.cd -= dt; P.qcd -= dt; P.swing = Math.max(0, P.swing - dt); P.hitT -= dt; P.cT -= dt; P.mv = false;
  const SPD = 3.9;
  if (input.kx || input.ky) {
    P.path = []; P.tgt = null; P.npc = false;
    // 화면 방향키 → 아이소 좌표: 화면 오른쪽 = (+x,-y), 화면 아래 = (+x,+y)
    let wx = input.kx + input.ky, wy = input.ky - input.kx; const l = Math.hypot(wx, wy); wx /= l; wy /= l;
    step(wx * SPD * dt, wy * SPD * dt); P.dir = dirOf(wx, wy); P.mv = true;
  } else {
    if (input.hold && !P.tgt) { input.holdT -= dt; if (input.holdT <= 0) { input.holdT = .2; setPath(input.hold.x, input.hold.y); } }
    const m = P.tgt;
    if (m && !m.dead) {
      const r = .75 + m.d.sz / 40;
      if (dist(P, m) > r) { P.rp -= dt; if (P.rp <= 0 || !P.path.length) { P.rp = .35; setPath(m.x, m.y); } }
      else {
        P.path = []; P.dir = dirOf(m.x - P.x, m.y - P.y);
        if (P.cd <= 0) { P.cd = .85; P.swing = .35; setTimeout(() => { if (!m.dead && P.tgt === m) hitMon(m, roll(atk(), m.d.def)); }, 150); }
      }
    }
    if (P.path.length) {
      const w = P.path[0], dx = w.x - P.x, dy = w.y - P.y, d = Math.hypot(dx, dy), s = SPD * dt;
      if (d <= s) { P.x = w.x; P.y = w.y; P.path.shift(); } else { P.x += dx / d * s; P.y += dy / d * s; }
      if (d > .01) P.dir = dirOf(dx, dy); P.mv = true;
    }
  }
  if (P.mv) P.walk += dt;
  if (P.auto) autoHunt(dt);
  if (P.npc && dist(P, NPC) < 1.5) { P.npc = false; P.path = []; hooks.shop(); }
  for (let i = loots.length - 1; i >= 0; i--) {
    const l = loots[i];
    if (dist(P, l) < .6) {
      loots.splice(i, 1);
      if (l.gold) { P.gold += l.gold; fx.push({ k: 'num', x: l.x, y: l.y, s: '+' + l.gold + 'G', c: '#e8c15a' }); }
      else if (l.id) { if (IT[l.id].k === 'use') P.inv[l.id] = (P.inv[l.id] || 0) + 1; else P.gear.push({ id: l.id, e: 0 }); hooks.msg(`${IT[l.id].n} 획득`, IT[l.id].k === 'use' ? '#e9e3da' : '#7fd0ff'); }
      hooks.dirty();
    }
  }
  const z = zoneOf(P.x, P.y); if (z !== P.zone) { P.zone = z; hooks.zone(z); }
  regen += dt;
  if (regen >= 1) {
    regen = 0; const town = P.zone === 0;
    if (P.cT <= 0 || town) { P.hp = Math.min(maxHp(), P.hp + maxHp() * (town ? .08 : .025)); P.mp = Math.min(maxMp(), P.mp + maxMp() * (town ? .1 : .04)); }
    else P.mp = Math.min(maxMp(), P.mp + 1);
  }
}
function mvToward(m: Mon, tx: number, ty: number, s: number) {
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy); if (d < .01) return true;
  const k = Math.min(s, d) / d, nx = m.x + dx * k, ny = m.y + dy * k;
  const ok = (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y); return zoneOf(x, y) > 0 && (m.d.fly ? a > 0 && b > 0 && a < 79 && b < 79 : !blocked(a, b)); };
  if (ok(nx, m.y)) m.x = nx; if (ok(m.x, ny)) m.y = ny;
  const sdx = dx - dy; if (Math.abs(sdx) > .05) m.f = sdx > 0 ? 1 : -1;
  return d <= s;
}
function upMon(m: Mon, dt: number) {
  m.anim += dt;
  if (m.dead) { m.die += dt; m.resp -= dt; if (m.resp <= 0) place(m); return; }
  m.cd -= dt; m.hit = Math.max(0, m.hit - dt); m.atkA = Math.max(0, m.atkA - dt);
  const d = dist(m, P), home = Math.hypot(m.x - m.sx, m.y - m.sy), pz = zoneOf(P.x, P.y);
  if (m.st === 'chase') {
    if (P.dead || pz === 0 || home > 11.5) m.st = 'home';
    else if (d > .55 + m.d.sz / 40) mvToward(m, P.x, P.y, m.d.spd * 1.15 * dt);
    else if (m.cd <= 0) { m.cd = m.d.boss ? 1.6 : 1.4; m.atkA = .3; const dd = m.d; setTimeout(() => { if (!m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 1.6 + dd.sz / 40) hurtP(roll(dd.atk, def())); }, 160); }
    if (m.d.boss) {
      m.br -= dt;
      if (m.br <= 0 && d < 7 && d > 1.8) { m.br = 4.5; proj.push({ x: m.x, y: m.y, z: 70, vx: (P.x - m.x) / d * 6, vy: (P.y - m.y) / d * 6, t: 1.6, a: m.d.atk * .9, enemy: true }); }
    }
  } else if (m.st === 'home') {
    m.hp = Math.min(m.mhp, m.hp + m.mhp * dt * .4);
    if (mvToward(m, m.sx, m.sy, m.d.spd * 1.6 * dt) || home < .15) { m.st = 'idle'; m.hp = m.mhp; }
  } else {
    if (m.d.agg && !P.dead && pz !== 0 && d < 3.8) { m.st = 'chase'; return; }
    m.wt -= dt;
    if (m.wt <= 0) { m.wt = 2 + Math.random() * 3; m.tx = m.sx + (Math.random() - .5) * 4; m.ty = m.sy + (Math.random() - .5) * 4; }
    if (m.tx !== null && m.ty !== null && mvToward(m, m.tx, m.ty, m.d.spd * .4 * dt)) m.tx = null;
  }
}
export function moving(m: Mon) { return m.st !== 'idle' || m.tx !== null; }

export function update(dt: number) {
  upPlayer(dt);
  for (const m of mons) upMon(m, dt);
  for (let i = proj.length - 1; i >= 0; i--) {
    const p = proj[i]; p.t += dt;
    if (!p.enemy) {
      const m = p.m!; if (m.dead || p.t > 2) { proj.splice(i, 1); continue; }
      const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy), s = 13 * dt;
      p.z += (24 - p.z) * Math.min(1, dt * 6);
      if (d <= s + .1) { proj.splice(i, 1); hitMon(m, roll(atk() * 2.3, m.d.def * .5)); fx.push({ k: 'boom', x: m.x, y: m.y }); }
      else { p.x += dx / d * s; p.y += dy / d * s; }
    } else {
      p.x += p.vx! * dt; p.y += p.vy! * dt; p.z += (30 - p.z) * Math.min(1, dt * 3);
      if (Math.hypot(p.x - P.x, p.y - P.y) < .55) { hurtP(roll(p.a!, def() * .5)); fx.push({ k: 'boom', x: p.x, y: p.y }); proj.splice(i, 1); }
      else if (p.t > 1.6) proj.splice(i, 1);
    }
  }
  for (let i = loots.length - 1; i >= 0; i--) { loots[i].t += dt; if (loots[i].t > 90) loots.splice(i, 1); }
}

const KEY = 'ashen-crown-iso-v1';
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ lv: P.lv, xp: P.xp, hp: P.hp, mp: P.mp, gold: P.gold, wep: P.wep, arm: P.arm, inv: P.inv, gear: P.gear, boss: P.boss, x: P.x, y: P.y })); } catch { /* 저장 불가 환경 */ }
}
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.lv) { Object.assign(P, s); if (solidAt(P.x, P.y) || P.hp <= 0) { P.x = START.x; P.y = START.y; } if (P.hp <= 0) P.hp = maxHp(); return true; }
  } catch { /* 무시 */ }
  return false;
}
export function resetSave() { try { localStorage.removeItem(KEY); } catch { /* 무시 */ } }

// 175 지하던전 「가라앉은 왕들의 길」 규칙: 층 몬스터 채우기, 열쇠와 문, 함정, 횃대(돌아올 자리), 숨은 방, 드랍. 지도는 world/depths.ts
import { MD, IT, type MonDef } from '../data/defs';
import { DEPTH, TOWER, bountyReward } from '../data/balance';
import { DEPTHS, DEPTH_ZONE, shut, peril, type Floor } from '../world/depths';
import { W, blocked } from '../world/map';
import { P, loots, fx, hooks, addInst, clearInst, gainXp, save, maxHp, maxMp, trapHurt, dropAt, type Mon } from './state';
import { AR, nearKeys } from './arena';
import { today } from './progress';

/** 지금 층(-1 = 던전 밖)과 함정 시계. fall·hidT·open*: 3D 그림이 읽음 */
export const DP = { f: -1, t: 0, wait: 0, spikeHit: -1, gasT: 0, hidT: 0, hinted: 0, /** 무너진 칸 → 남은 초 */ hole: new Map<number, number>(), /** 금 간 칸 → 무너질 때까지 초 */ crack: new Map<number, number>(), say: 0, ver: 0 };
interface Slot { m: Mon | null; t: number; x: number; y: number; k: string; elite: boolean; use: number }
let slots: Slot[] = [], lit = '';
const bit = (n: number) => 1 << n, floorOf = (y: number) => DEPTHS.findIndex(f => y >= f.y0 && y < f.y0 + 60);
export const inDepth = () => floorOf(P.y) >= 0;
export const D = () => P.depth;
/** 저장된 문·숨은 방 상태를 지도에 맞춤 */
export function depthSync() { const s = `${P.depth.open},${P.depth.sec}`; if (s === lit) return; lit = s; DP.ver++; for (const [i, f] of DEPTHS.entries()) { for (const p of f.gate) shut[p.y * W + p.x] = P.depth.open & bit(i) ? 0 : 1; for (const p of f.secret) shut[p.y * W + p.x] = P.depth.sec & bit(i) ? 0 : 1; } }
export const brazId = (f: number, i: number) => f * 10 + i;
export const isLit = (f: number, i: number) => P.depth.lit.includes(brazId(f, i));
/** 돌아갈 자리: 마지막에 불붙인 횃대 옆, 없으면 1층 입구 */
export function depthHome(): { x: number; y: number } {
  const a = P.depth.at, f = DEPTHS[Math.floor(a / 10)], b = a >= 0 ? f?.braz[a % 10] : undefined; if (!b) return DEPTHS[0].start;
  for (const [dx, dy] of [[1, 1], [1, 0], [0, 1], [-1, 0], [0, -1], [-1, -1]]) if (!blocked(Math.floor(b.x + dx), Math.floor(b.y + dy))) return { x: b.x + dx, y: b.y + dy };
  return f.start;
}
export const depthLv = (f: number) => P.lv + DEPTH.step * f;
/** 층 몬스터 능력치: 겉모습·이름·걸음은 층의 것, 세기는 그 레벨 사냥터 몬스터에서 */
export function depthDef(k: string, f: number, elite: boolean, i = 0): MonDef {
  const lv = depthLv(f), nk = nearKeys(lv), src = MD[nk[i % nk.length]], r = lv / src.lv, b = MD[k], nm = DEPTH.look[`${f}:${k}`];
  return { ...b, lv, hp: Math.round(src.hp * r * (elite ? TOWER.eliteHp : DEPTH.hp)), atk: Math.round(src.atk * r * (elite ? TOWER.eliteAtk : 1)), def: Math.round(src.def * r), xp: Math.round(src.xp * (elite ? DEPTH.eliteXp : DEPTH.xp)), gd: [Math.round(src.gd[0] * DEPTH.gold), Math.round(src.gd[1] * DEPTH.gold)], agg: true, boss: undefined, sz: elite ? Math.round(b.sz * 1.18) : b.sz, n: elite ? DEPTHS[f].elite.n : nm?.n ?? b.n, col: nm?.c ?? b.col };
}
function put(s: Slot, i: number) { const m = addInst(s.k, depthDef(s.k, DP.f, s.elite, i), s.x, s.y); m.st = 'idle'; m.cd = 0; m.wt = Math.random() * 3; m.look = `${DP.f}:${s.k}${s.elite ? '*' : ''}`; m.keyer = s.elite; s.m = m; s.use = m.id; }
function fill(f: number) {
  if (!AR.mode) clearInst(); DP.f = f; DP.hole.clear(); DP.crack.clear(); if (f < 0) { slots = []; return; }
  const F = DEPTHS[f]; slots = [...F.mobs.map(m => ({ ...m, elite: false })), { ...F.elite, elite: true }].map(p => ({ m: null, t: 0, x: p.x, y: p.y, k: p.k, elite: p.elite, use: 0 })); slots.forEach(put);
  hooks.dirty();
}
/** 던전으로: 마지막 횃대에서 이어감 */
export function enterDepth(): boolean {
  if (P.dead || AR.mode) return false; if (P.lv < DEPTH.lv) { hooks.msg(`지하던전은 Lv ${DEPTH.lv}부터 들어갈 수 있다.`, '#ff8a7a'); return false; }
  depthSync(); fx.push({ k: 'warp', x: P.x, y: P.y }); Object.assign(P, depthHome()); P.path = []; P.tgt = null; P.npc = false; P.qAuto = false; fx.push({ k: 'warp', x: P.x, y: P.y }); hooks.sfx('portal'); hooks.msg('가라앉은 왕들의 길로 내려간다.', '#c8a8ff'); hooks.dirty(); return true;
}
/** 던전에서 쓰러졌을 때 일어날 곳(던전 밖이면 null) */
export const depthRise = () => inDepth() && P.depth.at >= 0 ? depthHome() : null;
const elDay = () => { const t = today(); if (P.depth.day !== t) { P.depth.day = t; P.depth.el = 0; } };
const near = (p: { x: number; y: number }, r: number) => Math.hypot(p.x + (Number.isInteger(p.x) ? .5 : 0) - P.x, p.y + (Number.isInteger(p.y) ? .5 : 0) - P.y) < r;
/** 층 몬스터 처치(state.kill 에서): 유물·영혼석 조각·열쇠 */
export function depthKill(m: Mon) {
  if (DP.f < 0 || !m.look) return; const f = DP.f, R = DEPTH.relic[f]; if (R && Math.random() < DEPTH.relicP) dropAt(m, R);
  if (m.keyer) {
    elDay(); if (!(P.depth.el & bit(f))) { P.depth.el |= bit(f); for (let i = 0; i < DEPTH.elShard; i++) dropAt(m, 'sshard'); }
    if (!(P.depth.open & bit(f)) && !(P.inv.dkey > 0) && !loots.some(l => l.id === 'dkey')) { dropAt(m, 'dkey'); hooks.msg('열쇠지기가 왕릉 열쇠를 떨어뜨렸다!', '#ffd27a'); }
  } else if (Math.random() < DEPTH.shardP) dropAt(m, 'sshard');
}
/** 가시 높이 0~1: 숨음 → 끝이 보임(경고) → 솟음 */
export const spikeAt = (o: number, t = DP.t) => { const q = ((t + o) % DEPTH.spike.T + DEPTH.spike.T) % DEPTH.spike.T, S = DEPTH.spike; return q < S.warn ? 0 : q < S.up ? .16 * Math.min(1, (q - S.warn) * 9) : q < S.up + .07 ? .16 + .84 * (q - S.up) / .07 : q < S.T - .25 ? 1 : (S.T - q) / .25; };
/** 독 안개가 뿜는 중인지 */
export const gasOn = (o: number, t = DP.t) => (t + o) % DEPTH.gas.T < DEPTH.gas.on;
/** 자동 이동이 이 칸 앞에서 기다려야 하는지: 다음 칸이 솟는 중인 가시 */
export function trapWait(x: number, y: number) { if (DP.f < 0) return false; const F = DEPTHS[DP.f], tx = Math.floor(x), ty = Math.floor(y); if (peril[ty * W + tx] !== 1 || peril[Math.floor(P.y) * W + Math.floor(P.x)] === 1) return false; const s = F.spikes.find(q => q.x === tx && q.y === ty); if (!s) return false; return [0, .25, .5].some(d => spikeAt(s.o, DP.t + d) > .3); }
function reward(min: number, shard: number, what: string) { const r = bountyReward(P.lv, min); P.gold += r.gold; gainXp(r.xp); P.inv.sshard = (P.inv.sshard || 0) + shard; hooks.msg(`${what} — 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 영혼석 조각 ${shard}개`, '#ffd27a'); hooks.sfx('quest'); save(); hooks.dirty(); }
function drop(F: Floor) {   // 바닥이 무너져 아래층으로
  const nx = P.x, ny = P.y + 60; if (!DEPTHS[F.n]) return; fx.push({ k: 'crumble', x: P.x, y: P.y, fall: true }); hooks.sfx('plunge'); trapHurt(Math.min(P.hp - 1, Math.round(maxHp() * DEPTH.pit.dmg)));
  let best = DEPTHS[F.n].start, bd = 1e9; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const x = Math.floor(nx) + dx, y = Math.floor(ny) + dy, d = Math.hypot(dx, dy); if (y >= F.y0 + 60 && !blocked(x, y) && !peril[y * W + x] && d < bd) { bd = d; best = { x: x + .5, y: y + .5 }; } }
  P.x = best.x; P.y = best.y; P.path = []; P.tgt = null; fx.push({ k: 'crumble', x: P.x, y: P.y }); hooks.msg(`바닥이 무너져 지하 ${F.n + 1}층으로 떨어졌다!`, '#ff9a6a'); hooks.dirty();
}
export function depthTick(dt: number) {
  depthSync(); const f = AR.mode ? -1 : floorOf(P.y); if (f !== DP.f) fill(f); if (f < 0) return;
  const F = DEPTHS[f], S = P.depth; DP.t += dt; if (S.best < f + 1) { S.best = f + 1; save(); }
  // 다시 나타나기: 쓰러진 지 respawn 초가 지났고 주인공이 가까이 없을 때(너무 오래 비면 그냥)
  slots.forEach((s, i) => { if (s.m && !s.m.dead && s.m.id === s.use) return; s.m = null; s.t += dt; const far = Math.hypot(s.x - P.x, s.y - P.y) > 9; if (s.t > (s.elite ? DEPTH.eliteResp : DEPTH.resp) * (far ? 1 : 2.4)) { s.t = 0; put(s, i); } });
  for (const [k, t] of DP.hole) { if (t - dt <= 0) DP.hole.delete(k); else DP.hole.set(k, t - dt); }
  for (const [k, t] of DP.crack) { if (t - dt > 0) { DP.crack.set(k, t - dt); continue; } DP.crack.delete(k); DP.hole.set(k, DEPTH.pit.back); const x = k % W, y = Math.floor(k / W); fx.push({ k: 'crumble', x: x + .5, y: y + .5 }); hooks.sfx('crumble', 0, undefined, { x, y }); }
  if (P.dead) return;
  // 횃대
  F.braz.forEach((b, i) => { if (S.at === brazId(f, i) || !near(b, 1.25)) return; const first = !isLit(f, i); if (first) { S.lit.push(brazId(f, i)); DP.ver++; fx.push({ k: 'kindle', x: b.x, y: b.y }); hooks.sfx('kindle'); P.hp = Math.min(maxHp(), P.hp + maxHp() * .3); P.mp = Math.min(maxMp(), P.mp + maxMp() * .3); } S.at = brazId(f, i); hooks.msg(first ? '횃대에 불을 붙였다. 쓰러지면 여기서 일어난다.' : '이 횃대를 돌아올 자리로 정했다.', '#ffb070'); save(); hooks.dirty(); });
  // 잠긴 문
  if (!(S.open & bit(f)) && F.gate.some(p => near(p, 1.7))) {
    if (P.inv.dkey > 0) { P.inv.dkey--; S.open |= bit(f); depthSync(); const c = F.gate[F.gate.length >> 1]; fx.push({ k: 'gate', x: c.x + .5, y: c.y + .5 }); hooks.sfx('gate'); reward(DEPTH.floorMin, DEPTH.floorShard, `지하 ${F.n}층의 문을 열었다`); }
    else if ((DP.say -= dt) <= 0) { DP.say = 6; hooks.msg('굳게 잠긴 문이다. 이 층의 열쇠지기가 열쇠를 지니고 있다.', '#c8a8ff'); }
  }
  // 금 간 벽 → 숨은 방
  if (!(S.sec & bit(f))) { const by = F.secret.some(p => near(p, 1.5)); if (F.secret.some(p => near(p, 4)) && DP.hinted !== f + 1) { DP.hinted = f + 1; hooks.msg('어디선가 찬바람이 샌다… 벽에 금이 가 있다.', '#9fb8d8'); }
    DP.hidT = by ? DP.hidT + dt : 0; if (DP.hidT > DEPTH.hide) { DP.hidT = 0; S.sec |= bit(f); depthSync(); const p = F.secret[0]; fx.push({ k: 'crumble', x: p.x + .5, y: p.y + .5 }); hooks.sfx('crumble', 0, undefined, p); hooks.msg('벽이 무너지고 숨은 방이 드러났다!', '#ffd27a'); save(); } }
  else if (!(S.box & bit(f)) && near(F.chest, 1.2)) { S.box |= bit(f); DP.ver++; fx.push({ k: 'chest', x: F.chest.x, y: F.chest.y }); hooks.sfx('chest'); P.inv.bsw = (P.inv.bsw || 0) + 1; P.inv.bsa = (P.inv.bsa || 0) + 1; reward(DEPTH.boxMin, DEPTH.boxShard, `숨은 상자: ${IT.bsw.n}·${IT.bsa.n} 1장씩`); }
  // 함정
  for (const p of F.spikes) if (Math.abs(p.x - P.x) + Math.abs(p.y - P.y) < 6) { const q = (DP.t + p.o) % DEPTH.spike.T; if (q >= DEPTH.spike.up && q - dt < DEPTH.spike.up) hooks.sfx('spikeup', 0, undefined, { x: p.x, y: p.y }); }
  const tx = Math.floor(P.x), ty = Math.floor(P.y), here = ty * W + tx, pr = peril[here];
  if (pr === 1) { const s = F.spikes.find(q => q.x === tx && q.y === ty)!, cyc = Math.floor((DP.t + s.o) / DEPTH.spike.T) + s.o * 100; if (spikeAt(s.o) > .5 && DP.spikeHit !== cyc) { DP.spikeHit = cyc; trapHurt(Math.round(maxHp() * DEPTH.spike.dmg)); hooks.sfx('spike'); fx.push({ k: 'hit', x: P.x, y: P.y, c: '#c04038' }); } }
  if (pr === 2) { if (DP.hole.has(here)) { drop(F); return; } if (!DP.crack.has(here)) { DP.crack.set(here, DEPTH.pit.wait); hooks.sfx('crack'); } }
  DP.gasT -= dt; if (DP.gasT <= 0 && F.vents.some(v => gasOn(v.o) && Math.hypot(v.x - P.x, v.y - P.y) < v.r)) { DP.gasT = .5; trapHurt(Math.round(maxHp() * DEPTH.gas.dmg)); }
}
/** 유물 바꾸기 */
export function relicSwap(i: number): boolean {
  const s = DEPTH.swap[i]; if (!s || s.c.some(([id, n]) => (P.inv[id] || 0) < n)) return false; for (const [id, n] of s.c) P.inv[id] -= n; P.inv[s.id] = (P.inv[s.id] || 0) + s.n;
  hooks.msg(`${IT[s.id].n} ${s.n}개로 바꾸었다.`, '#ffd27a'); hooks.sfx('gear', 1); save(); hooks.dirty(); return true;
}
export const swapOk = (i: number) => DEPTH.swap[i].c.every(([id, n]) => (P.inv[id] || 0) >= n);
export const floorName = (f: number) => DEPTHS[f]?.name ?? '';
export { DEPTHS, DEPTH_ZONE };

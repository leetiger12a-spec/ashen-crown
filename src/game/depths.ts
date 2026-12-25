// 175 지하던전 「가라앉은 왕들의 길」 규칙: 층 몬스터 채우기, 열쇠와 문, 함정, 횃대(돌아올 자리), 숨은 방, 드랍. 지도는 world/depths.ts
import { josa } from '../data/josa';
import { VG } from '../data/vargos';
import { MD, IT, type MonDef } from '../data/defs';
import { DEPTH, TOWER, BOSS, bountyReward } from '../data/balance';
import { DEPTHS, DEPTH_ZONE, shut, peril, type Floor } from '../world/depths';
import { W, blocked } from '../world/map';
import { P, loots, fx, hooks, addInst, clearInst, gainXp, save, maxHp, maxMp, trapHurt, dropAt, hazard, MINION, type Mon } from './state';
import { AR, nearKeys } from './arena';
import { today } from './progress';

/** 지금 층(-1 = 던전 밖)과 함정 시계. fall·hidT·open*: 3D 그림이 읽음 */
export const DP = { f: -1, t: 0, wait: 0, spikeHit: -1, gasT: 0, hidT: 0, hinted: 0, /** 무너진 칸 → 남은 초 */ hole: new Map<number, number>(), /** 금 간 칸 → 무너질 때까지 초 */ crack: new Map<number, number>(), /** 다가가서 건드린 것(부푼 버섯·고드름) → 지난 초 */ trig: new Map<number, number>(), say: 0, ver: 0 };
interface Slot { m: Mon | null; t: number; x: number; y: number; k: string; elite: boolean; boss: boolean; use: number }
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
/** 층 보스 능력치: 그 레벨에 가장 가까운 보스에서(첨탑 수호자와 같은 셈) */
export function bossDef(f: number): MonDef {
  const b = DEPTH.boss[f], lv = depthLv(f), d = MD[Object.keys(MD).filter(k => MD[k].boss).sort((p, q) => Math.abs(MD[p].lv - lv) - Math.abs(MD[q].lv - lv))[0]], src = MD[nearKeys(lv)[0]], r = lv / d.lv, body = MD[b.key];
  return { ...body, lv, n: b.n, col: b.c, agg: true, boss: true, hp: Math.round(d.hp * r * DEPTH.bossHp), atk: Math.round(d.atk * r), def: Math.round(d.def * r), xp: Math.round(src.xp * DEPTH.bossXp), gd: [Math.round(src.gd[0] * DEPTH.bossGold), Math.round(src.gd[1] * DEPTH.bossGold)] };
}
/** 보스가 부른 부하(보스가 쓰러지면 함께 무너짐) */
let minis: Mon[] = [];
/** 층 보스의 패턴: 부하 부르기 → 층마다 다른 공격 → 넓은 강타를 차례로 */
export function depthSpecial(m: Mon) {
  const f = +m.look!.split(':')[0], b = DEPTH.boss[f], n = m.sl = (m.sl || 0) + 1, rg = m.rage ? 1 : 0, a0 = Math.atan2(P.y - m.y, P.x - m.x);
  if (n % 4 === 1) { minis = minis.filter(o => !o.dead); const c = Math.min(2 + rg, BOSS.minionMax - minis.length); if (c > 0) { hooks.msg(b.call, b.c); hooks.sfx('summon'); for (let i = 0; i < c; i++) { const a = a0 + (i + .5) / c * Math.PI * 2, x = m.x + Math.cos(a) * 1.9, y = m.y + Math.sin(a) * 1.9; if (blocked(Math.floor(x), Math.floor(y))) continue; const d = depthDef(b.mini, f, false, i), o = addInst(b.mini, { ...d, hp: Math.round(d.hp * BOSS.minionHp), atk: Math.round(d.atk * BOSS.minionAtk), xp: Math.round(d.xp * BOSS.minionXp), gd: [0, 0], n: MINION + d.n }, x, y); o.look = `${f}:${b.mini}`; minis.push(o); fx.push({ k: 'warp', x, y }); } return; } }
  if (n % 4 === 0) { const S = BOSS.slam; hooks.msg(`${josa(b.n, '이')} 힘을 모은다! 멀리 피하라`, b.c); hooks.sfx('roar', 0, m.key, m); hazard(m, m.x, m.y, S.r, S.t, S.mul); return; }
  if (f === 2) { for (const d of rg ? [-.42, 0, .42] : [0]) for (let i = 0; i < 6; i++) hazard(m, m.x + Math.cos(a0 + d) * (1.5 + i * 1.35), m.y + Math.sin(a0 + d) * (1.5 + i * 1.35), .85, 1.15 + i * .13, 1.2); hooks.sfx('chainwhip', 0, undefined, m); return; }   // 사슬 후리기: 보스에서 뻗는 줄
  if (f === 6) {   // 왕의 심판: 십자로 솟는 칼 → 엇갈린 십자 / 옥좌의 물결: 보스에서 번지는 고리 셋(틈으로 빠져나감)
    if (n % 4 === 2) { const x = P.x, y = P.y; for (const [q, t] of [[0, 1.15], [Math.PI / 4, 1.95 - .25 * rg]]) for (let i = -3; i <= 3; i++) for (const s of i ? [0, Math.PI / 2] : [0]) hazard(m, x + Math.cos(q + s) * i * 1.3, y + Math.sin(q + s) * i * 1.3, .78, t, 1.1); hooks.sfx('bladesin', 0, undefined, m); return; }
    for (let k = 0; k < 2 + rg; k++) { const c = 7 + k * 5, g = Math.floor(Math.random() * c), r = 1.9 + k * 1.75; for (let i = 0; i < c; i++) { if (i === g || i === (g + 1) % c || k && i === (g + 2) % c) continue; const a = i / c * Math.PI * 2 + k * .3; hazard(m, m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, .85, 1.15 + k * .55, 1.1); } } return;
  }
  const gap = Math.floor(Math.random() * 8), x = P.x, y = P.y; for (let i = 0; i < 8; i++) { if (i === gap || i === (gap + 1) % 8) continue; const a = i / 8 * Math.PI * 2; hazard(m, x + Math.cos(a) * 2.3, y + Math.sin(a) * 2.3, .95, 1.2, 1.05); } hazard(m, x, y, 1.45, 2.0 - .3 * rg, 1.3);   // 얼음 꽃: 둘레가 먼저 얼고 가운데가 뒤에 터짐. 비어 있는 쪽으로 빠져나감
}
function put(s: Slot, i: number) { if (s.boss) { const m = addInst(s.k, bossDef(DP.f), s.x, s.y); Object.assign(m, { st: 'idle', cd: 0, look: `${DP.f}:${s.k}!`, keyer: false, rd: false, roar: 0, sl: 0, sp: 4, rage: false }); s.m = m; s.use = m.id; return; } const m = addInst(s.k, depthDef(s.k, DP.f, s.elite, i), s.x, s.y); m.st = 'idle'; m.cd = 0; m.wt = Math.random() * 3; m.look = `${DP.f}:${s.k}${s.elite ? '*' : ''}`; m.keyer = s.elite; s.m = m; s.use = m.id; }
function fill(f: number) {
  if (!AR.mode) clearInst(); DP.f = f; DP.hole.clear(); DP.crack.clear(); DP.trig.clear(); minis = []; if (f < 0) { slots = []; return; }
  const F = DEPTHS[f]; slots = [...F.mobs.map(m => ({ ...m, elite: false, boss: false })), { ...F.elite, elite: true, boss: false }, ...(F.boss && DEPTH.boss[f] ? [{ ...F.boss, k: DEPTH.boss[f].key, elite: false, boss: true }] : [])].map(p => ({ m: null, t: 0, x: p.x, y: p.y, k: p.k, elite: p.elite, boss: p.boss, use: 0 })); slots.forEach(put);
  hooks.dirty();
}
/** 던전으로: 마지막 횃대에서 이어감 */
export function enterDepth(): boolean {
  if (P.dead || AR.mode) return false; if (P.lv < DEPTH.lv) { hooks.msg(`지하던전은 Lv ${DEPTH.lv}부터 들어갈 수 있다.`, '#ff8a7a'); return false; }
  depthSync(); fx.push({ k: 'warp', x: P.x, y: P.y }); Object.assign(P, depthHome()); P.path = []; P.tgt = null; P.npc = false; P.qAuto = false; fx.push({ k: 'warp', x: P.x, y: P.y }); hooks.sfx('portal'); hooks.msg('가라앉은 왕들의 길로 내려간다.', '#c8a8ff'); hooks.dirty(); return true;
}
/** 던전에서 쓰러졌을 때 일어날 곳(던전 밖이면 null) */
export const depthRise = () => inDepth() && P.depth.at >= 0 ? depthHome() : null;
const elDay = () => { const t = today(); if (P.depth.day !== t) { P.depth.day = t; P.depth.el = 0; P.depth.bs = 0; } };
const near = (p: { x: number; y: number }, r: number) => Math.hypot(p.x + (Number.isInteger(p.x) ? .5 : 0) - P.x, p.y + (Number.isInteger(p.y) ? .5 : 0) - P.y) < r;
/** 층 몬스터 처치(state.kill 에서): 유물·영혼석 조각·열쇠 */
export function depthKill(m: Mon) {
  if (DP.f < 0 || !m.look) return; const f = DP.f, R = DEPTH.relic[f]; if (minis.includes(m)) return;
  if (m.d.boss) {
    for (const o of minis) if (!o.dead) { o.dead = true; o.die = 0; o.resp = 1e9; } minis = []; const b = DEPTH.boss[f]; hooks.msg(b.out, b.c); if (R) for (let i = 0; i < DEPTH.bossRelic; i++) dropAt(m, R);
    elDay(); if (!(P.depth.bs & bit(f))) { P.depth.bs |= bit(f); for (let i = 0; i < DEPTH.bossShard; i++) dropAt(m, 'sshard'); }
    if (f === VG.depth && P.lv >= VG.lv && !(P.inv[VG.token] > 0)) { dropAt(m, VG.token); hooks.msg('산의 비늘을 얻었다. 용병단 탭에서 바르고스에게 도전', '#ffb050'); }
    if (!(P.depth.bk & bit(f))) { P.depth.bk |= bit(f); dropAt(m, 'bsw'); dropAt(m, 'bsa'); reward(DEPTH.bossMin, DEPTH.floorShard, `지하 ${f + 1}층의 주인을 처음으로 쓰러뜨렸다`); } save(); return;
  }
  if (R && Math.random() < DEPTH.relicP) dropAt(m, R);
  if (m.keyer) {
    elDay(); if (!(P.depth.el & bit(f))) { P.depth.el |= bit(f); for (let i = 0; i < DEPTH.elShard; i++) dropAt(m, 'sshard'); }
    if (!(P.depth.open & bit(f)) && !(P.inv.dkey > 0) && !loots.some(l => l.id === 'dkey')) { dropAt(m, 'dkey'); hooks.msg('키마스터가 왕릉 열쇠를 떨어뜨렸다!', '#ffd27a'); }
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
  slots.forEach((s, i) => { if (s.m && !s.m.dead && s.m.id === s.use) return; s.m = null; s.t += dt; const far = Math.hypot(s.x - P.x, s.y - P.y) > 9; if (s.t > (s.boss ? DEPTH.bossResp : s.elite ? DEPTH.eliteResp : DEPTH.resp) * (far ? 1 : 2.4)) { s.t = 0; put(s, i); } });
  for (const [k, t] of DP.hole) { if (t - dt <= 0) DP.hole.delete(k); else DP.hole.set(k, t - dt); }
  for (const [k, t] of DP.crack) { if (t - dt > 0) { DP.crack.set(k, t - dt); continue; } DP.crack.delete(k); DP.hole.set(k, DEPTH.pit.back); const x = k % W, y = Math.floor(k / W); fx.push({ k: 'crumble', x: x + .5, y: y + .5 }); hooks.sfx('crumble', 0, undefined, { x, y }); }
  if (P.dead) return;
  // 횃대
  F.braz.forEach((b, i) => { if (S.at === brazId(f, i) || !near(b, 1.25)) return; const first = !isLit(f, i); if (first) { S.lit.push(brazId(f, i)); DP.ver++; fx.push({ k: 'kindle', x: b.x, y: b.y }); hooks.sfx('kindle'); P.hp = Math.min(maxHp(), P.hp + maxHp() * .3); P.mp = Math.min(maxMp(), P.mp + maxMp() * .3); } S.at = brazId(f, i); hooks.msg(first ? '횃대에 불을 붙였다. 쓰러지면 여기서 일어난다.' : '이 횃대를 돌아올 자리로 정했다.', '#ffb070'); save(); hooks.dirty(); });
  // 잠긴 문
  if (!(S.open & bit(f)) && F.gate.some(p => near(p, 1.7))) {
    if (P.inv.dkey > 0) { P.inv.dkey--; S.open |= bit(f); depthSync(); const c = F.gate[F.gate.length >> 1]; fx.push({ k: 'gate', x: c.x + .5, y: c.y + .5 }); hooks.sfx('gate'); reward(DEPTH.floorMin, DEPTH.floorShard, `지하 ${F.n}층의 문을 열었다`); }
    else if ((DP.say -= dt) <= 0) { DP.say = 6; hooks.msg('잠긴 문이다. 키마스터를 쓰러뜨려야 한다.', '#c8a8ff'); }
  }
  // 금 간 벽 → 숨은 방
  if (!(S.sec & bit(f))) { const by = F.secret.some(p => near(p, 1.5)); if (F.secret.some(p => near(p, 4)) && DP.hinted !== f + 1) { DP.hinted = f + 1; hooks.msg('어디선가 찬바람이 샌다… 벽에 금이 가 있다.', '#9fb8d8'); }
    DP.hidT = by ? DP.hidT + dt : 0; if (DP.hidT > DEPTH.hide) { DP.hidT = 0; S.sec |= bit(f); depthSync(); const p = F.secret[0]; fx.push({ k: 'crumble', x: p.x + .5, y: p.y + .5 }); hooks.sfx('crumble', 0, undefined, p); hooks.msg('벽이 무너지고 숨은 방이 드러났다!', '#ffd27a'); save(); } }
  else if (!(S.box & bit(f)) && near(F.chest, 1.2)) { S.box |= bit(f); DP.ver++; fx.push({ k: 'chest', x: F.chest.x, y: F.chest.y }); hooks.sfx('chest'); P.inv.bsw = (P.inv.bsw || 0) + 1; P.inv.bsa = (P.inv.bsa || 0) + 1; reward(DEPTH.boxMin, DEPTH.boxShard, `숨은 상자: ${IT.bsw.n}·${IT.bsa.n} 1장씩`); }
  // 다가가면 터지는 것: 부푼 버섯(독 안개)·고드름(맞으면 느려짐)
  const G = DEPTH.trig[f]; if (G) { F.trig.forEach((p, i) => { if (!DP.trig.has(i) && Math.hypot(p.x - P.x, p.y - P.y) < G.near) { DP.trig.set(i, 0); hooks.sfx(G.k + 'in', 0, undefined, p); } });
    for (const [i, t] of DP.trig) { const p = F.trig[i], n = t + dt, inn = Math.hypot(p.x - P.x, p.y - P.y) < G.r; if (n >= G.back) { DP.trig.delete(i); continue; } DP.trig.set(i, n); if (t < G.wait && n >= G.wait) { fx.push({ k: 'burst', x: p.x, y: p.y, v: G.k, r: G.r }); hooks.sfx(G.k, 0, undefined, p); if (inn) { trapHurt(Math.round(maxHp() * G.dmg)); if (G.slow) P.slowT = Math.max(P.slowT, G.slow); DP.gasT = .5; } } else if (G.on && n >= G.wait && n < G.wait + G.on && inn && DP.gasT <= 0) { DP.gasT = .5; trapHurt(Math.round(maxHp() * DEPTH.gas.dmg)); } } }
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

// 182 일곱 봉인의 지하묘지 규칙: 봉인석 모으기(모든 사냥터) → 열린 주에 켠 봉인의 방만 열림 → 옛 은화 → 떠돌이 상인 네브. 지도 world/tomb.ts, 수치 data/tomb.ts
import { MD, type MonDef } from '../data/defs';
import { bountyReward } from '../data/balance';
import { TB, SEALS, TSHOP, tombWeek, sealLit, litN, putStone, newTomb } from '../data/tomb';
import { TOMB, TOMB_ZONE, TOMB_ROWS } from '../world/tomb';
import { shut, peril } from '../world/depths';
import { W, blocked, zoneAt } from '../world/map';
import { P, fx, hooks, addInst, clearInst, gainXp, save, maxHp, trapHurt, dropAt, hazard, toTown, type Mon } from './state';
import { AR, nearKeys, weekKey } from './arena';
import { spikeAt } from './depths';

/** 지금 묘지 안인지와 시계. cast: 대사제의 몸짓 시계(3D 가 읽음), door: 문마다 열린 정도 */
export const TM = { on: false, t: 0, spikeHit: -1, door: Array(7).fill(0) as number[], say: 0, near: false, orven: null as Mon | null, cast: 0, castN: 0, ver: 0, blink: 0 };
type K = 'tguard' | 'tpriest' | 'twight' | 'torven';
interface Slot { m: Mon | null; id: number; t: number; x: number; y: number; k: K; room: number }
let slots: Slot[] = [], minis: Mon[] = [], lit = '';
export const inTomb = () => P.y >= TOMB.y0 && P.y < TOMB.y0 + TOMB_ROWS;
/** 바퀴가 바뀌면 봉인석과 산 물건을 비움 */
export function tombSync() {
  const w = tombWeek(weekKey()), T = P.tomb; if (T.cy !== w.cy) { const all = T.all, n = T.n, pick = T.pick; Object.assign(T, newTomb(), { cy: w.cy, all, n, pick }); }
  const s = T.st.map((_, i) => tombOpen() && sealLit(T, i) ? 1 : 0).join(''); if (s !== lit) { lit = s; TOMB.rooms.forEach((r, i) => { for (const p of r.gate) shut[p.y * W + p.x] = s[i] === '1' ? 0 : 1; }); TM.ver++; }
}
/** 시험·사진용으로 열린 주를 강제할 수 있음 */
export const TF = { open: null as boolean | null };
export const tombOpen = () => TF.open ?? tombWeek(weekKey()).open;
/** 열린 주가 시작·끝날 때까지 남은 날 */
export const tombDays = () => { const d = new Date(); return 7 - (d.getDay() + 6) % 7; };
const BODY: Record<K, { n: string; c: string; hp: number; atk: number; spd: number; rng: number; sz: number }> = {
  tguard: { n: '봉인을 지키는 석관 기사', c: '#c8bca4', hp: 1.35, atk: 1.05, spd: 1.45, rng: 0, sz: 25 }, tpriest: { n: '향로를 든 매장 사제', c: '#d8c090', hp: .85, atk: 1, spd: 1.5, rng: 5.5, sz: 23 },
  twight: { n: '촛불을 인 망자', c: '#e8d0a0', hp: .85, atk: .95, spd: 2, rng: 0, sz: 22 }, torven: { n: '잠들지 않는 대사제 오르벤', c: '#ffd890', hp: 1, atk: 1, spd: 1.7, rng: 0, sz: 30 },
};
export function tombDef(k: K, i = 0): MonDef {
  const b = BODY[k], lv = P.lv, nk = nearKeys(lv), src = MD[nk[i % nk.length]], r = lv / src.lv, base = { ...MD.dknight, lv, n: b.n, col: b.c, spd: b.spd, rng: b.rng || undefined, sz: b.sz, agg: true, gb: undefined } as MonDef;
  if (k === 'torven') { const B = MD[Object.keys(MD).filter(q => MD[q].boss).sort((p, q) => Math.abs(MD[p].lv - lv) - Math.abs(MD[q].lv - lv))[0]], q = lv / B.lv, G = TB.boss; return { ...base, boss: true, hp: Math.round(B.hp * q * G.hp), atk: Math.round(B.atk * q * G.atk), def: Math.round(B.def * q), xp: Math.round(src.xp * G.xp), gd: [Math.round(src.gd[0] * G.gold), Math.round(src.gd[1] * G.gold)] }; }
  return { ...base, boss: undefined, hp: Math.round(src.hp * r * TB.hp * b.hp), atk: Math.round(src.atk * r * TB.atk * b.atk), def: Math.round(src.def * r), xp: Math.round(src.xp * TB.xp), gd: [Math.round(src.gd[0] * TB.gold), Math.round(src.gd[1] * TB.gold)] };
}
function put(s: Slot, i: number) { const m = addInst('dknight', tombDef(s.k, i), s.x, s.y); Object.assign(m, { look: 'tb:' + s.k, st: 'idle', cd: 0, wt: Math.random() * 3, keyer: false, rd: false, roar: 0, sl: 0, sp: 4, rage: false }); s.m = m; s.id = m.id; if (s.k === 'torven') { TM.orven = m; for (const o of slots) if (guard(o) && o.m && !o.m.dead) { o.m.dead = true; o.m.die = 0; o.m.resp = 1e9; } } }
/** 대사제 곁의 경비: 그가 깨어 있는 동안은 물러남(원거리 직업이 경비에게 둘러싸여 지던 문제) */
const guard = (s: Slot) => s.room === 6 && s.k !== 'torven';
function fill() {
  clearInst(); minis = []; TM.orven = null; TM.door = P.tomb.st.map((_, i) => lit[i] === '1' ? 1 : 0); slots = TOMB.hubMobs.map(([k, x, y]) => ({ m: null, id: 0, t: 0, x: x + .5, y: y + .5 + TOMB.y0, k, room: -1 }));
  TOMB.rooms.forEach((r, i) => { if (lit[i] === '1') for (const q of r.mobs) slots.push({ m: null, id: 0, t: 0, x: q.x, y: q.y, k: q.k, room: i }); });
  if (lit[6] === '1' && litN(P.tomb) === 7) slots.push({ m: null, id: 0, t: 0, x: TOMB.boss.x, y: TOMB.boss.y + TOMB.y0, k: 'torven', room: 6 }); slots.forEach((s, i) => { if (!guard(s) || litN(P.tomb) < 7) put(s, i); }); hooks.dirty();
}
export function enterTomb(): boolean {
  tombSync(); if (P.dead || AR.mode) return false; if (P.lv < TB.lv) { hooks.msg(`지하묘지는 Lv ${TB.lv}부터 들어갈 수 있다.`, '#ff8a7a'); return false; }
  if (!tombOpen()) { hooks.msg(`묘지는 아직 봉인되어 있다. ${tombDays()}일 뒤에 열린다.`, '#ffb070'); return false; }
  fx.push({ k: 'warp', x: P.x, y: P.y }); P.x = TOMB.start.x; P.y = TOMB.start.y + TOMB.y0; P.path = []; P.tgt = null; P.npc = false; P.qAuto = false; P.hz = 0; fx.push({ k: 'warp', x: P.x, y: P.y }); hooks.sfx('portal'); hooks.msg(`봉인의 지하묘지로 내려간다. 켜진 봉인 ${litN(P.tomb)}/7 — 그 방들만 열려 있다.`, '#ffd890'); hooks.dirty(); return true;
}
/** 봉인석: 묘지 밖 사냥터·지하던전의 몬스터가 지님(state.kill 에서) */
export function stoneKill(m: Mon) {
  if (P.lv < TB.lv || AR.mode || m.tmp || m.look?.startsWith('tb:') || m.d.lv < P.lv - TB.under) return; tombSync(); if (Math.random() >= TB.p[tombOpen() ? 1 : 0] * (m.d.boss ? 6 : 1)) return; const r = putStone(P.tomb); if (r === -2) return;
  fx.push({ k: 'num', x: m.x, y: m.y, s: '봉인석', c: '#ffd890' }); hooks.sfx('coin'); if (r >= 0) { const s = SEALS[r]; hooks.msg(`「${s.n}」의 봉인이 켜졌다! ${tombOpen() ? `${s.room}이(가) 열렸다` : `묘지가 열리는 주에 ${s.room}에 들어갈 수 있다`} (${litN(P.tomb)}/7)`, '#ffd890'); hooks.sfx('quest'); if (litN(P.tomb) === 7) { P.tomb.all++; hooks.msg('일곱 봉인이 모두 켜졌다! 깊은 방에서 대사제 오르벤이 눈을 뜬다.', '#ffb050'); } save(); } hooks.dirty();
}
/** 묘지 몬스터 처치 */
export function tombKill(m: Mon) {
  if (minis.includes(m)) return; if (m === TM.orven) {
    TM.orven = null; for (const o of minis) if (!o.dead) { o.dead = true; o.die = 0; o.resp = 1e9; } minis = []; for (let i = 0; i < TB.boss.coin; i++) P.inv.ocoin = (P.inv.ocoin || 0) + 1; hooks.msg(`대사제 오르벤이 다시 잠들었다. 옛 은화 ${TB.boss.coin}개`, '#ffd890'); P.tomb.n++;
    if (!P.tomb.boss) { P.tomb.boss = true; const r = bountyReward(P.lv, TB.boss.min); P.gold += r.gold; gainXp(r.xp); P.inv.sshard = (P.inv.sshard || 0) + TB.boss.shard; hooks.msg(`이번 바퀴 첫 승리 — 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 영혼석 조각 ${TB.boss.shard}개`, '#ffd27a'); hooks.sfx('quest'); } save(); return;
  }
  if (Math.random() < TB.coin + TB.coinUp * litN(P.tomb)) dropAt(m, 'ocoin');
}
/** 대사제의 패턴: 촛불 망자 부르기 → 일곱 봉인(틈이 하나인 고리) → 묘비 줄 → 큰 울림 */
export function tombSpecial(m: Mon) {
  const n = m.sl = (m.sl || 0) + 1, rg = m.rage ? 1 : 0, a0 = Math.atan2(P.y - m.y, P.x - m.x), at = (r: number, a: number, t: number, sz = .9, mul = 1.1, o: { x: number; y: number } = m) => hazard(m, o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, sz, t, mul); TM.cast = 1.5; TM.castN = n % 4;
  if (n % 4 === 1) { minis = minis.filter(o => !o.dead); hooks.msg('오르벤이 촛불을 인 망자들을 깨운다!', '#ffd890'); hooks.sfx('summon'); for (let i = 0; i < Math.min(2 + rg, 4 - minis.length); i++) { const a = a0 + 1.2 + i * 2, x = m.x + Math.cos(a) * 2.2, y = m.y + Math.sin(a) * 2.2; if (blocked(Math.floor(x), Math.floor(y))) continue; const d = tombDef('twight', i), o = addInst('dknight', { ...d, hp: Math.round(d.hp * .55), atk: Math.round(d.atk * .6), xp: Math.round(d.xp * .3), gd: [0, 0] }, x, y); o.look = 'tb:twight'; o.keyer = false; minis.push(o); fx.push({ k: 'zap', x, y, c: '#ffd890' }); } return; }
  if (n % 4 === 2) { const o = { x: P.x, y: P.y }, gap = Math.floor(Math.random() * 7); for (let i = 0; i < 7; i++) if (i !== gap) at(2.2, i / 7 * Math.PI * 2, 1.15 + i * .06, .98, 1.05, o); hazard(m, o.x, o.y, 1.4, 1.95 - .2 * rg, 1.25); hooks.sfx('bladesin', 0, undefined, m); return; }
  if (n % 4 === 3) { for (const d of rg ? [-.5, 0, .5] : [-.28, .28]) for (let i = 0; i < 6; i++) at(1.5 + i * 1.35, a0 + d, 1.1 + i * .12, .85, 1.15); return; }
  hooks.msg('오르벤이 향을 피워 올린다! 멀리 피하라', '#ffd890'); hooks.sfx('roar', 0, 'dknight', m); hazard(m, m.x, m.y, 3.1, 1.6, 1.35); for (let i = 0; i < 7; i++) at(4.6, i / 7 * Math.PI * 2 + n, 2.3, 1, 1.05);
}
export function tombTick(dt: number) {
  tombSync(); const on = !AR.mode && inTomb(); if (on !== TM.on) { TM.on = on; if (on) fill(); else { if (!AR.mode) clearInst(); slots = []; minis = []; TM.orven = null; } } if (!on) return;
  TM.t += dt; if (TM.cast > 0) TM.cast -= dt; if (!tombOpen()) { hooks.msg('묘지가 다시 봉인된다. 밖으로 밀려났다.', '#ffb070'); toTown(); return; }
  TM.door.forEach((v, i) => { const o = lit[i] === '1' ? 1 : 0; if (v !== o) TM.door[i] = o > v ? Math.min(o, v + dt * .55) : 0; });
  if (lit.split('').some((c, i) => c === '1' && !slots.some(s => s.room === i))) fill();   // 안에 있는 동안 새 봉인이 켜짐
  slots.forEach((s, i) => { if (s.m && !s.m.dead && s.m.id === s.id) return; s.m = null; if (guard(s) && TM.orven) { s.t = 0; return; } s.t += dt; const far = Math.hypot(s.x - P.x, s.y - P.y) > 9; if (s.t > (s.k === 'torven' ? TB.boss.resp : TB.resp) * (far ? 1 : 2.2)) { s.t = 0; put(s, i); } });
  if (P.dead) return;
  TOMB.rooms.forEach((r, i) => { if (lit[i] !== '1' && r.gate.some(p => Math.hypot(p.x + .5 - P.x, p.y + .5 - P.y) < 1.7) && (TM.say -= dt) <= 0) { TM.say = 6; hooks.msg(`「${SEALS[i].n}」의 봉인이 켜지지 않아 문이 열리지 않는다. (봉인석 ${P.tomb.st[i]}/${TB.need})`, '#c8a8ff'); } });
  const nb = Math.hypot(P.x - TOMB.shop.x, P.y - TOMB.shop.y - TOMB.y0) < 2.6; if (nb !== TM.near) { TM.near = nb; if (nb) hooks.msg('네브: 옛 은화가 있나? 미션 창의 도전 탭에 물건을 펼쳐 두었네.', '#e8d6a8'); hooks.dirty(); }
  const tx = Math.floor(P.x), ty = Math.floor(P.y); if (peril[ty * W + tx] === 1) { const s = TOMB.spikes.find(q => q.x === tx && q.y === ty); if (s) { const cyc = Math.floor((TM.t + s.o) / 3.4) + s.o * 100; if (spikeAt(s.o, TM.t) > .5 && TM.spikeHit !== cyc) { TM.spikeHit = cyc; trapHurt(Math.round(maxHp() * TB.spikeDmg)); hooks.sfx('spike'); fx.push({ k: 'hit', x: P.x, y: P.y, c: '#c04038' }); } } }
}
/** 자동 이동이 가시 앞에서 기다림 */
export function tombWait(x: number, y: number) { if (!TM.on) return false; const tx = Math.floor(x), ty = Math.floor(y); if (peril[ty * W + tx] !== 1 || peril[Math.floor(P.y) * W + Math.floor(P.x)] === 1) return false; const s = TOMB.spikes.find(q => q.x === tx && q.y === ty); return !!s && [0, .25, .5].some(d => spikeAt(s.o, TM.t + d) > .3); }
/** 자동 사냥: 가까운 적이 없으면 살아 있는 적이 있는 방으로. 대사제의 방은 스스로 들어갔을 때만 */
export function tombGoal(): { x: number; y: number } | null { const R = TOMB.rooms[6], deep = P.y < R.y0 + R.h + 1 && P.x > R.x0 && P.x < R.x0 + R.w; let b: Slot | null = null, d = 1e9; for (const s of slots) if (s.m && !s.m.dead && (s.room !== 6 || deep)) { const q = Math.hypot(s.x - P.x, s.y - P.y); if (q < d) { d = q; b = s; } } return b && { x: b.x, y: b.y }; }
export const shopOk = (i: number) => { const s = TSHOP[i]; return TM.on && tombOpen() && P.tomb.buy[i] < s.max && (P.inv.ocoin || 0) >= s.c; };
export function tombBuy(i: number): boolean {
  if (!TSHOP[i] || !shopOk(i)) return false; const s = TSHOP[i]; P.inv.ocoin -= s.c; P.tomb.buy[i]++; if (s.id === 'seal') P.band.seal += s.n; else P.inv[s.id] = (P.inv[s.id] || 0) + s.n; hooks.sfx('coin'); save(); hooks.dirty(); return true;
}
export function tombPick(i: number) { if (i >= 0 && i < 7) { P.tomb.pick = i; save(); hooks.dirty(); } }
export { TOMB_ZONE, zoneAt };

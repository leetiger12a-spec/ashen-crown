// 236 레전드: 사냥하다 보면 예전 변신이 보스로 나타남. 언제 나타나고 떠나는지, 공격 열아홉 가지, 보상.
import { IT } from '../data/defs.ts';
import { LEGENDS, LG, LG_BY, LG_STEP, isLegend, legendDef, legendNext, legendWon, type Legend, type Move } from '../data/legend.ts';
import { bountyReward } from '../data/balance.ts';
import { josa } from '../data/josa.ts';
import { findPath, solidAt, zoneOf, worldOf } from '../world/map.ts';
import { P, addInst, clickMon, fx, hazard, hazards, hooks, later, levelGear, mons, save, wander, type Mon } from './state.ts';

/** 지금 나온 레전드와 남은 시간, 나타나기 직전(t 초 뒤 l) */
export const LS = { m: null as Mon | null, left: 0, soon: 0, l: null as Legend | null };
const TAU = Math.PI * 2, K = 1.1;
/* ---------- 공격 ---------- */
const put = (m: Mon, x: number, y: number, r: number, t: number, k: number) => { if (!solidAt(x, y) || r > 1.5) hazard(m, x, y, r, t, k * K); };
const at = (m: Mon, a: number, d: number, r: number, t: number, k: number) => put(m, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, r, t, k);
const alive = (m: Mon, f: () => void) => () => { if (!m.dead && m.st === 'chase' && !P.dead) f(); };
/** 길 위에 막힌 칸이 없는 데까지의 거리 */
const run = (x: number, y: number, a: number, far: number) => { let d = 0; while (d < far && !solidAt(x + Math.cos(a) * (d + .5), y + Math.sin(a) * (d + .5))) d += .25; return d; };
type Cast = (m: Mon, a0: number, rg: number) => void;
export const MOVES: Record<Move, Cast> = {
  /** 등 뒤로 옮겨 와 벰. 격노하면 두 번 */
  blink: (m, _a, rg) => { for (let k = 0; k <= rg; k++) later(.01 + k * 1.5, alive(m, () => { const a = Math.atan2(P.y - m.y, P.x - m.x), d = run(P.x, P.y, a, 1.6), x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; fx.push({ k: 'warp', x: m.x, y: m.y }); m.x = x; m.y = y; m.roar = 1.05; fx.push({ k: 'warp', x, y }); hooks.sfx('bladesin', 0, undefined, m); hazard(m, x, y, 2.2, 1.1, 1.7 * K); })); },
  /** 한 줄로 내달림: 줄 밖으로 비켜서기 */
  dash: (m, a0, rg) => { const far = Math.max(2, run(m.x, m.y, a0, 7.5)), n = Math.ceil(far / 1.2); m.roar = 1.25; for (let i = 0; i <= n; i++) at(m, a0, i * far / n, .95, 1 + i * .05, 1.35); const x = m.x, y = m.y; for (let i = 1; i <= 8; i++) later(1 + i * .05, alive(m, () => { m.x = x + Math.cos(a0) * far * i / 8; m.y = y + Math.sin(a0) * far * i / 8; })); if (rg) later(1.6, alive(m, () => { for (let i = 0; i < 6; i++) at(m, i / 6 * TAU, 1.9, .9, .95, 1); })); },
  /** 서 있던 자리마다 뒤따라 터짐 */
  chase: (m, _a, rg) => { for (let i = 0; i < 4 + rg * 2; i++) later(.02 + i * .6, alive(m, () => hazard(m, P.x, P.y, 1.2, 1, 1.1 * K))); },
  /** 부채꼴로 쓸어 감: 시작한 쪽으로 거슬러 가기 */
  fan: (m, a0, rg) => { const s = Math.random() < .5 ? 1 : -1, w = 1.15 + .25 * rg, c = 8; hooks.sfx('breath'); for (let i = 0; i < c; i++) for (const d of [1.8, 3.6, 5.5]) at(m, a0 + s * (i / (c - 1) * 2 - 1) * w, d, .7 + .11 * d, .95 + i * .16, 1.25); },
  /** 둘레를 크게 내려침: 멀리 */
  quake: (m, a0, rg) => { hazard(m, m.x, m.y, 2.9, 1.7, 2 * K); if (rg) for (let i = 0; i < 9; i++) at(m, a0 + i / 9 * TAU, 4, .95, 2.3, 1.1); },
  /** 앞으로 뻗는 갈래: 틈으로 비켜서기 */
  lanes: (m, a0, rg) => { for (const q of rg ? [-.75, -.25, .25, .75] : [-.52, 0, .52]) for (let i = 0; i < 6; i++) at(m, a0 + q, 1.5 + i * 1.2, .8, 1.05 + i * .13, 1.2); },
  /** 몸에 바짝 붙어야 안전 */
  nova: (m, a0, rg) => { hooks.msg(`${josa(m.d.n, '이')} 힘을 터뜨린다! 곁으로 파고들라`, m.d.col); for (const [d, c, t] of [[3.7, 11, 1.8], [5.9, 16, 2.05]]) for (let i = 0; i < c; i++) at(m, a0 + (i + .5) / c * TAU, d, 1.25, t, 1.6); if (rg) for (let i = 0; i < 6; i++) at(m, a0 + i / 6 * TAU, 7.6, 1.4, 2.3, 1.2); },
  /** 넓게 흩뿌림 */
  rain: (m, _a, rg) => { const x = P.x, y = P.y; put(m, x, y, 1.05, 1.05, 1.1); for (let i = 0; i < 9 + rg * 4; i++) { const a = i * 2.4, d = 1.3 + 3.4 * Math.sqrt((i + 1) / 13); put(m, x + Math.cos(a) * d, y + Math.sin(a) * d, .9, 1.1 + i * .1, 1.1); } },
  /** 두 팔 소용돌이가 밖으로 풀려 나감 */
  spiral: (m, a0, rg) => { const s = Math.random() < .5 ? 1 : -1; for (let q = 0; q < 2 + rg; q++) for (let i = 0; i < 9; i++) at(m, a0 + .9 + q / (2 + rg) * TAU + s * i * .42, 1.3 + i * .62, .82, 1 + i * .15, 1.15); },
  /** 밖에서 안으로 좁혀 오는 고리: 빈 틈으로 */
  rings: (m, _a, rg) => { const x = P.x, y = P.y, g = Math.random() * TAU; for (let k = 0; k < 2 + rg; k++) { const d = 3.7 - k * 1.35, c = Math.max(5, Math.round(d * 3.6)); for (let i = 2; i < c; i++) { const a = g + i / c * TAU; put(m, x + Math.cos(a) * d, y + Math.sin(a) * d, .82, 1.15 + k * .5, 1.1); } } put(m, x, y, 1.2, 1.15 + (2 + rg) * .5, 1.2); },
  /** 도는 빛살 */
  spokes: (m, a0, rg) => { for (let k = 0; k < 2; k++) for (let j = 0; j < 3 + rg; j++) for (let i = 0; i < 5; i++) at(m, a0 + .5 + k * .62 + j / (3 + rg) * TAU, 1.6 + i * 1.3, .82, 1.2 + k * .85, 1.15); },
  /** 가둔 뒤 가운데가 터짐: 한쪽이 열려 있음 */
  cage: (m, _a, rg) => { const x = P.x, y = P.y, g = Math.random() * TAU; for (let i = 1; i < 9; i++) { const a = g + i / 9 * TAU; put(m, x + Math.cos(a) * 2.3, y + Math.sin(a) * 2.3, .85, .95, 1); } put(m, x, y, 1.6, 1.8, 1.7); if (rg) later(.9, alive(m, () => hazard(m, P.x, P.y, 1.1, 1, 1.1 * K))); },
  /** 틈이 하나 있는 벽이 밀려옴 */
  wall: (m, a0, rg) => { const px = -Math.sin(a0), py = Math.cos(a0), bx = m.x, by = m.y; for (let k = 0; k < 3 + rg; k++) { const gap = Math.floor(Math.random() * 5) - 2, d = 1.8 + k * 1.75; for (let i = -3; i <= 3; i++) if (i !== gap) put(m, bx + Math.cos(a0) * d + px * i * 1.5, by + Math.sin(a0) * d + py * i * 1.5, .85, 1.05 + k * .42, 1.15); } },
  /** 터진 자리에서 조각이 튐 */
  shards: (m, a0, rg) => { const x = P.x, y = P.y; put(m, x, y, 1.25, 1.1, 1.15); later(1.1, alive(m, () => { for (let i = 0; i < 6; i++) { const a = a0 + (i + .5) / 6 * TAU; put(m, x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, .9, .9, 1); if (rg) put(m, x + Math.cos(a + .5) * 4.2, y + Math.sin(a + .5) * 4.2, .9, 1.3, 1); } })); },
  /** 끌어당긴 뒤 내려침 */
  pull: (m, _a, rg) => { hooks.msg(`${josa(m.d.n, '이')} 끌어당긴다! 멀리 달아나라`, m.d.col); const x = m.x, y = m.y; m.roar = 2.2; later(.5, alive(m, () => { const l = Math.hypot(P.x - x, P.y - y); if (l < 7.5 && l > 1.4) { hazards.push({ x: P.x, y: P.y, r: .9, t: .01, a: 0, c: m.d.col, mk: m.key, kb: { x, y, d: -Math.min(2.2, l - 1.2) } }); } })); hazard(m, x, y, 2.6 + .3 * rg, 2.1, 1.9 * K); },
  /** 번갈아 터지는 바둑판 */
  checker: (m, _a, rg) => { const x = P.x, y = P.y; for (let k = 0; k < 2 + rg; k++) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i + j + k & 1) === 0) put(m, x + i * 1.55, y + j * 1.55, .74, 1.1 + k * .95, 1.05); },
  /** 발밑에 열십자, 이어서 비스듬한 열십자 */
  cross: (m, _a, rg) => { const x = P.x, y = P.y, g = Math.random() * 1.57; for (let k = 0; k < 2 + rg; k++) for (let q = 0; q < 4; q++) for (let i = q ? 1 : 0; i < 5; i++) put(m, x + Math.cos(g + k * .785 + q * 1.571) * i * 1.15, y + Math.sin(g + k * .785 + q * 1.571) * i * 1.15, .72, 1.05 + k * .85, 1.1); },
  /** 아홉 불꽃이 둘레를 돌다 차례로 떨어짐 */
  orbs: (m, a0, rg) => { for (let i = 0; i < 9; i++) later(.02 + i * .22, alive(m, () => { const a = a0 + i / 9 * TAU, b = i % 3 === 0; b ? hazard(m, P.x, P.y, 1.05, .95, 1.1 * K) : at(m, a, 2.6 + (i % 2) * 1.4, 1.05 + .1 * rg, .95, 1.1); })); },
  /** 북소리에 맞춰 퍼지는 세 고리: 지나간 자리로 들어가기 */
  drum: (m, a0, rg) => { for (let k = 0; k < 3 + rg; k++) { const d = 1.6 + k * 1.7, c = Math.round(d * 3.4); later(.6 * k + .5, alive(m, () => hooks.sfx('roarh', 0, m.key, m))); for (let i = 0; i < c; i++) at(m, a0 + i / c * TAU, d, .95, 1 + k * .6, 1.25); } },
};
export function legendSpecial(m: Mon) {
  const l = LG_BY[m.key], n = m.sl = (m.sl || 0) + 1, rg = m.rage ? 1 : 0; MOVES[l.mv[(n - 1) % 3]](m, Math.atan2(P.y - m.y, P.x - m.x), rg);
}
/** 피닉스 모나크: 처음 쓰러질 때 한 번 되살아남 */
export function legendRise(m: Mon): boolean {
  if (m.key !== 'lg_phnx' || (m.sum || 0) > 0) return false; m.sum = 1; m.hp = m.mhp * LG.reborn; m.roar = 1.2; m.rage = true;
  fx.push({ k: 'num', x: m.x, y: m.y, s: '부활', c: m.d.col, big: true }); hooks.msg('피닉스 모나크가 재 속에서 다시 일어선다!', m.d.col); hooks.sfx('roar', 0, m.key, m); MOVES.quake(m, 0, 0); return true;
}
/* ---------- 만남 ---------- */
export const legendNeed = () => LG.need * P.lgd.w;
/** 다음 레전드까지(0~1) */
export const legendNear = () => Math.min(1, P.lgd.m / legendNeed());
/** 사냥터 몬스터 하나를 잡을 때마다 */
export function legendCount(m: Mon) { if (P.lgd.off || LS.m || m.inst || m.tmp || m.d.boss || m.d.lv < P.lv - LG.under || P.lv < LEGENDS[0].lv) return; P.lgd.m = Math.min(legendNeed(), P.lgd.m + 1); }
export const busy = () => P.dead > 0 || !wander() || zoneOf(P.x, P.y) <= 0 || !!P.tgt?.d.boss && !P.tgt.dead || mons.some(m => !m.dead && m.d.boss && worldOf(m.y) === worldOf(P.y) && Math.hypot(m.x - P.x, m.y - P.y) < 15);
export function spot(): { x: number; y: number } | null {
  const z = zoneOf(P.x, P.y); for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r = 5 + Math.random() * 2.5, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (zoneOf(x, y) !== z || solidAt(x, y) || solidAt(x + .8, y) || solidAt(x - .8, y) || solidAt(x, y + .8) || solidAt(x, y - .8)) continue; const p = findPath(Math.floor(P.x), Math.floor(P.y), Math.floor(x), Math.floor(y)); if (p && p.length < 14) return { x, y }; }
  return null;
}
/** 바로 나타나게(시험·촬영에서도 씀) */
export function legendCome(l: Legend, p = spot()): Mon | null {
  if (!p) return null; const m = addInst(l.k, legendDef(l, P.lv), p.x, p.y); Object.assign(m, { roar: 0, rd: false, sl: 0, sum: 0, sp: 3, rage: false });
  LS.m = m; LS.left = LG.stay; LS.soon = 0; LS.l = null; fx.push({ k: 'warp', x: p.x, y: p.y }); hooks.msg(`레전드 ${josa(l.n, '이')} 나타났다!`, l.c); hooks.dirty(); return m;
}
function gone(m: Mon) { fx.push({ k: 'warp', x: m.x, y: m.y }); m.dead = true; m.die = 9; m.resp = 1e9; if (P.tgt === m) P.tgt = null; LS.m = null; }
export function legendTick(dt: number) {
  const m = LS.m;
  if (m) {
    if (m.dead) { LS.m = null; return; }
    if (P.dead > 0) { P.lgd.w = LG.fear; P.lgd.m = 0; hooks.msg(`${josa(m.d.n, '이')} 등을 돌려 떠났다.`, '#a99fae'); gone(m); return; }
    const far = Math.hypot(m.x - P.x, m.y - P.y); m.sx = m.x; m.sy = m.y; if (m.st === 'home') m.st = 'chase';   // 따라오는 보스라 제자리로 돌아가지 않음
    if (far > 22 || !wander() || zoneOf(P.x, P.y) <= 0 || (LS.left -= dt) <= 0) { hooks.msg(`${josa(m.d.n, '이')} 떠났다.`, '#a99fae'); P.lgd.m = Math.round(legendNeed() / 2); gone(m); return; }
    if (P.auto && far < 14 && !P.tgt?.d.boss) clickMon(m); return;
  }
  if (LS.soon > 0) { if (P.lgd.off || busy()) { LS.soon = 0; LS.l = null; return; } if ((LS.soon -= dt) <= 0 && LS.l) { P.lgd.m = 0; if (!legendCome(LS.l)) P.lgd.m = legendNeed() - 5; } return; }
  if (P.lgd.off || P.lgd.m < legendNeed() || P.lv < LEGENDS[0].lv || busy()) return;
  const l = legendNext(P.lgd, P.lv); if (!l) return; LS.l = l; LS.soon = LG.warn; hooks.msg(l.say + '…', l.c); hooks.sfx('roarh');
}
/* ---------- 보상 ---------- */
export function legendKill(m: Mon, drop: (id: string, g?: number) => void) {
  const l = LG_BY[m.key], R = P.lgd, first = !R.n[l.id]; R.n[l.id] = (R.n[l.id] || 0) + 1; R.w = 1; R.m = 0; P.boss++; LS.m = null;
  if (Math.random() < LG.gear) { const id = levelGear(P.lv); if (id) drop(id, 3); } if (Math.random() < LG.scroll) drop(Math.random() < .5 ? 'sw' : 'sa');
  if (first) {
    const g = bountyReward(P.lv, LG.first).gold, b = LEGENDS.indexOf(l) % 2 ? 'bsa' : 'bsw'; P.gold += g; P.inv[b] = (P.inv[b] || 0) + 1; hooks.msg(`레전드 ${l.n} 첫 격파! ${g.toLocaleString()} 골드 · ${IT[b].n} 1장 (${legendWon(R)}/${LEGENDS.length})`, '#ffd27a'); hooks.sfx('quest');
  } else hooks.msg(`레전드 ${l.n} 격파! ${R.n[l.id]}번째`, '#ffd27a');
  save(); hooks.dirty();
}
/** 서로 다른 레전드를 모은 단계 보상 */
export const legendStep = () => { const s = LG_STEP[P.lgd.s]; return s && legendWon(P.lgd) >= s[0] ? 1 : 0; };
export function claimLegend(): boolean {
  if (!legendStep()) return false; const [c, n] = LG_STEP[P.lgd.s]; P.lgd.s++; P.inv.bsw = (P.inv.bsw || 0) + n; P.inv.bsa = (P.inv.bsa || 0) + n; hooks.msg(`레전드 ${c}종 격파 보상: ${IT.bsw.n} ${n}장 · ${IT.bsa.n} ${n}장`, '#ffd27a'); hooks.sfx('quest'); save(); hooks.dirty(); return true;
}
export const legendOff = (v: boolean) => { P.lgd.off = v; save(); hooks.dirty(); };
export { isLegend };

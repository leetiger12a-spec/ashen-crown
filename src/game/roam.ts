// 258 들판에서 만나는 일의 진행: 언제 나타나고 떠나는지, 미믹의 도망, 별 줍기, 상인의 물건
import { RO, ROAM_ORDER, rollGoods, roamGold, type Good, type RoamKind } from '../data/roam.ts';
import { IT, type MonDef } from '../data/defs.ts';
import { GRADE } from '../data/content.ts';
import { bountyReward } from '../data/balance.ts';
import { solidAt, zoneOf, worldOf } from '../world/map.ts';
import { P, addGear, addInst, atk, clickMon, fx, gainXp, gn, hooks, later, levelGear, loots, mvToward, nextUid, save, setPath, speedOfMe, type Mon } from './state.ts';
import { LS, busy, spot } from './legend.ts';

/** 지금 들판에 나온 것. t 지난 초, left 남은 초 */
export const RS = { k: null as RoamKind | null, x: 0, y: 0, t: 0, left: 0, m: null as Mon | null, goods: [] as Good[], /** 상인에게 가는 중 */ go: false };
export const MIMIC = 'gmimic';
const TAU = Math.PI * 2;
export const mimicDef = (lv: number, a: number): MonDef => { const g = roamGold(lv) * (1 - RO.gob.spill); return { n: '골드 미믹', lv, hp: Math.max(20, Math.round(a * RO.gob.hits * (1 + Math.max(0, lv - 80) / RO.gob.grow))), atk: 0, def: 0, xp: bountyReward(lv, RO.gob.xp).xp, gd: [Math.round(g * .9), Math.round(g * 1.1)], spd: 3, sz: 26, col: '#ffd23c', agg: false, z: 0, sh: 'box' } as MonDef; };
/** 사냥터 몬스터 하나를 잡을 때마다 */
export function roamCount(m: Mon) { if (RS.k || m.inst || m.tmp || m.d.boss || m.d.lv < P.lv - RO.under || P.lv < RO.lv) return; P.roam.m = Math.min(RO.need, P.roam.m + 1); }
export const roamNear = () => P.roam.m / RO.need;
/** 나무나 바위에 가리지 않는 자리: 여덟 번 골라 둘레(화면에서 앞이 되는 쪽은 더 멀리)가 가장 트인 곳 */
export const hid = (x: number, y: number) => { let n = 0; for (let i = -1; i <= 3; i++) for (let j = -1; j <= 3; j++) if (Math.abs(i - j) < 3 && solidAt(x + i, y + j)) n += i + j > 0 ? 2 : 1; return n; };
function openSpot() { let b: ReturnType<typeof spot> = null, bn = 1e9; for (let i = 0; i < 8 && bn; i++) { const p = spot(); if (!p) continue; const n = hid(p.x, p.y); if (n < bn) { b = p; bn = n; } } return b; }
/** 바로 나타나게(시험·촬영에서도 씀) */
export function roamCome(k: RoamKind, p = openSpot()): boolean {
  if (!p || RS.k) return false; Object.assign(RS, { k, x: p.x, y: p.y, t: 0, m: null, goods: [], go: false }); P.roam.m = 0; P.roam.i++;
  if (k === 'gob') { const m = RS.m = addInst(MIMIC, mimicDef(P.lv, atk()), p.x, p.y); Object.assign(m, { st: 'chase', br: 1, sum: 0, wt: RO.gob.run, tx: null, ty: null, rage: false }); RS.left = RO.gob.stay; fx.push({ k: 'warp', x: p.x, y: p.y }); hooks.msg('보물 상자가… 달아난다! 골드 미믹을 잡아라!', '#ffd23c'); hooks.sfx('coin'); hooks.sfx('legend', 1); }
  else if (k === 'star') { RS.left = RO.star.stay + RO.star.fall; fx.push({ k: 'starfall', x: p.x, y: p.y, t: RO.star.fall }); hooks.msg('하늘에서 별 하나가 떨어진다! 식기 전에 주우라.', '#ffe6a0'); later(RO.star.fall, () => { if (RS.k === 'star') hooks.sfx('quake'); }); }
  else { RS.left = RO.mer.stay; RS.goods = rollGoods(P.lv, () => levelGear(P.lv)); fx.push({ k: 'warp', x: p.x, y: p.y }); hooks.msg('떠돌이 페들러가 짐을 풀었다. 눌러서 물건을 보라.', '#ffc860'); hooks.sfx('talk'); }
  hooks.dirty(); return true;
}
function gone(say = '') { if (RS.k && RS.k !== 'star') fx.push({ k: 'warp', x: RS.x, y: RS.y }); const m = RS.m; if (m && !m.dead) { m.dead = true; m.die = 9; m.resp = 1e9; if (P.tgt === m) P.tgt = null; } RS.k = null; RS.m = null; RS.go = false; if (say) hooks.msg(say, '#a99fae'); hooks.dirty(); }
/** 별이 다 떨어져 주울 수 있음 */
export const starDown = () => RS.k === 'star' && RS.t >= RO.star.fall;
/** 자동 사냥이 별을 주우러 가는 중인가(보스와 싸우지 않을 때) */
export const roamHold = () => starDown() && P.auto && !P.dead && !(P.tgt?.d.boss && !P.tgt.dead);
export function roamTick(dt: number) {
  if (RS.k) {
    RS.t += dt; if (P.dead > 0 || !worldOk() || Math.hypot(RS.x - P.x, RS.y - P.y) > 26) { gone(RS.k === 'gob' ? '골드 미믹이 달아났다.' : ''); return; }
    if ((RS.left -= dt) <= 0) { gone(RS.k === 'gob' ? '골드 미믹이 금화를 짤랑이며 달아났다.' : RS.k === 'star' ? '별이 식어 돌이 되었다.' : '페들러가 짐을 꾸려 길을 떠났다.'); return; }
    if (RS.k === 'gob') { const m = RS.m!; if (m.dead) { RS.k = null; RS.m = null; return; } RS.x = m.x; RS.y = m.y; if (P.auto && P.tgt !== m && !(P.tgt?.d.boss && !P.tgt.dead)) clickMon(m); }
    else if (RS.k === 'star') { if (!starDown()) return; const d = Math.hypot(RS.x - P.x, RS.y - P.y); if (d < RO.star.r) { take(); return; } if (roamHold() && !P.path.length) setPath(RS.x, RS.y); }
    else if (RS.go && Math.hypot(RS.x - P.x, RS.y - P.y) < RO.mer.r) { RS.go = false; P.path = []; hooks.roam?.(); }
    return;
  }
  if (P.roam.m < RO.need || P.lv < RO.lv || LS.m || LS.soon > 0 || busy()) return;
  if (!roamCome(ROAM_ORDER[P.roam.i % 3])) P.roam.m = RO.need - 5;
}
const worldOk = () => zoneOf(P.x, P.y) > 0 && worldOf(P.y) === worldOf(RS.y);
/* ---------- 골드 미믹 ---------- */
/** 달아나다 잠깐 멈춰 혀를 내밂. 나에게서 멀고 막히지 않은 쪽으로 */
export function mimicTick(m: Mon, dt: number) {
  if ((m.wt -= dt) <= 0) { const run = !m.br; m.br = run ? 1 : 0; m.wt = run ? RO.gob.run : RO.gob.rest; m.tx = m.ty = null; if (!run && Math.random() < .6) hooks.sfx('coin'); }
  m.st = m.br ? 'chase' : 'idle';
  if (!m.br) { m.tx = null; if (Math.hypot(m.x - P.x, m.y - P.y) < 1.2 && m.wt < RO.gob.rest * .45) m.wt = 0; return; }
  if (m.tx === null || m.ty === null || Math.hypot(m.x - m.tx, m.y - m.ty) < .3) {
    let b = -1e9; const z = zoneOf(m.x, m.y); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = Math.cos(a), s = Math.sin(a); let d = 0; while (d < 4 && !solidAt(m.x + c * (d + .5), m.y + s * (d + .5)) && zoneOf(m.x + c * (d + .5), m.y + s * (d + .5)) === z) d += .5; if (d < 1) continue; const x = m.x + c * d, y = m.y + s * d, v = Math.hypot(x - P.x, y - P.y) * 1.3 - Math.hypot(x - m.sx, y - m.sy) * .55 + d * .4 + Math.random() * 1.6; if (v > b) { b = v; m.tx = x; m.ty = y; } }
  }
  if (m.tx !== null && m.ty !== null && mvToward(m, m.tx, m.ty, speedOfMe() * RO.gob.spd * dt * (m.slow > 0 ? .5 : 1))) m.tx = null;
}
/** 맞을 때마다 금화를 흘림: 체력 10% 마다 한 닢 더미 */
export function mimicHit(m: Mon) {
  const n = Math.min(9, Math.floor((1 - Math.max(0, m.hp) / m.mhp) * 10)); while ((m.sum || 0) < n) { m.sum = (m.sum || 0) + 1; const g = Math.max(1, Math.round(roamGold(P.lv) * RO.gob.spill / 9)); loots.push({ x: m.x + (Math.random() - .5) * 1.2, y: m.y + (Math.random() - .5) * 1.2, gold: g, t: 0, uid: nextUid() }); hooks.sfx('coin'); }
}
export function mimicKill(m: Mon, drop: (id: string, g?: number) => void) {
  mimicHit(m); P.roam.n.gob++; RS.k = null; RS.m = null; if (Math.random() < RO.gob.gear) { const id = levelGear(P.lv); if (id) drop(id, 3); } if (Math.random() < RO.gob.scroll) drop(Math.random() < .5 ? 'bsw' : 'bsa'); drop('sshard'); hooks.msg(`골드 미믹을 잡았다! ${P.roam.n.gob}번째`, '#ffd23c'); hooks.sfx('quest'); save(); hooks.dirty();
}
/* ---------- 떨어진 별 ---------- */
function take() {
  const r = bountyReward(P.lv, RO.star.now); P.roam.n.star++; P.bufs.star = RO.star.dur; fx.push({ k: 'lvl', x: RS.x, y: RS.y, c: '#ffe6a0' }); fx.push({ k: 'num', x: P.x, y: P.y, s: '별의 기운', c: '#ffe6a0', big: true }); RS.k = null; gainXp(r.xp);
  hooks.msg(`별의 기운이 스민다. ${RO.star.dur / 60}분 동안 사냥 경험치 +${Math.round((RO.star.xp - 1) * 100)}%`, '#ffe6a0'); hooks.sfx('quest'); save(); hooks.dirty();
}
export const starXp = () => (P.bufs.star || 0) > 0 ? RO.star.xp : 1;
/* ---------- 떠돌이 페들러 ---------- */
export function tapRoam() {
  if (RS.k === 'gob' && RS.m) { clickMon(RS.m); return; } if (!RS.k) return; if (RS.k === 'mer' && Math.hypot(RS.x - P.x, RS.y - P.y) < RO.mer.r) { P.path = []; hooks.roam?.(); return; }
  P.tgt = null; RS.go = RS.k === 'mer'; const d = Math.hypot(P.x - RS.x, P.y - RS.y) || 1, o = RS.k === 'mer' ? 1.3 : 0; setPath(RS.x + (P.x - RS.x) / d * o, RS.y + (P.y - RS.y) / d * o);
}
export function buyRoam(i: number): boolean {
  const g = RS.k === 'mer' ? RS.goods[i] : undefined; if (!g || g.sold) return false; if (P.gold < g.cost) { hooks.msg('골드가 모자라다.', '#d04a4a'); return false; }
  P.gold -= g.cost; g.sold = true; P.roam.n.mer++; if (IT[g.id].k === 'use') { P.inv[g.id] = (P.inv[g.id] || 0) + g.n; hooks.msg(`${IT[g.id].n} ${g.n}개 구입`, '#ffc860'); } else { const x = addGear(g.id, g.g); hooks.msg(`[${GRADE[g.g].n}] ${gn(x)} 구입`, GRADE[g.g].c); }
  hooks.sfx('coin'); save(); hooks.dirty(); return true;
}

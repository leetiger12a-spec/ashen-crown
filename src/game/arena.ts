// 04 반복 콘텐츠: 도전 전장(지도 180~199행) 하나를 잿불 첨탑(층 오르기)과 잿불 균열(일일)이 함께 쓴다
import { MD, IT, CPOT, DROP, type MonDef } from '../data/defs';
import { BOSS, TOWER, TOWER_TOPS, towerHi, RIFT, HARD, RAID, BEACON, DUSK, RSHOP, beaconAt, towerLv, towerGold, towerScroll, riftReward, riftPar, bountyReward, huntGoldMin } from '../data/balance';
import { ARENA, zoneOf } from '../world/map';
import { P, mons, fx, hooks, hazards, addInst, clearInst, gainXp, save, toTown, maxHp, maxMp, addGear } from './state';
import { today } from './progress';
import { hiAt, isHi } from '../data/high';
import { CO, FAM, famOk } from '../data/scale';
import { FR, coInv, coOn, coStart, famEnd, famStart, famTick, type CoKind } from './fam';
import { band, bandOn, bandOff, bandTick, flag } from './band';
import { BAND, MERCS } from '../data/band';
import { VG } from '../data/vargos';
import { SG, siegeKind, siegeHeld } from '../data/siege';
import { SS, siegeOn, siegeOff, siegeTick } from './siege';
import { CASTLE, SIEGE_ZONE, at } from '../world/siege';
import { VS, vargosOn, vargosOff, nestIn } from './vargos';
import { TS, trialLose, trialOff, trialOn, trialTick, trialWeek, trialWin } from './trial';
import { TR } from '../data/trial';
import { SE } from '../data/season'; import { ST, seasonEnd, seasonMonth, seasonOff, seasonOn, seasonTick } from './season';
import { RS, rushEnd, rushOff, rushOn, rushTick } from './rush';
import { RU } from '../data/rush';
import { DU, duelEnd, duelTick } from './duel';
import { DL1 } from '../data/duel';

export const AR = { mode: '' as '' | 'tower' | 'rift' | 'hard' | 'raid' | 'beacon' | 'dusk' | 'band' | 'vargos' | 'siege' | 'fam' | 'trial' | 'season' | 'rush' | 'duel', floor: 0, t: 0, kills: 0, next: 0, refill: 0, keys: [] as string[], lv: 0 };
const ENTRY = { x: ARENA.x, y: ARENA.y + ARENA.ry - 1.6 };
const POOL = Object.keys(MD).filter(k => !MD[k].boss);
/** 레벨 lv 에 가장 가까운 일반 몬스터 2종 */
export const nearKeys = (lv: number) => [...POOL].sort((a, b) => Math.abs(MD[a].lv - lv) - Math.abs(MD[b].lv - lv) || MD[a].lv - MD[b].lv).slice(0, 2);
/** 원본을 레벨 lv 에 맞춰 늘이거나 줄인 능력치(경험치는 그대로), 전장 몬스터는 모두 선공 */
export function scaled(k: string, lv: number, elite = false): MonDef {
  const t = AR.mode === 'tower' && isHi(k), d = t ? hiAt(k, lv) : MD[k], r = lv / d.lv;   // 244 첨탑의 고레벨 식구는 내 레벨이 아니라 층 레벨로
  return { ...d, lv, hp: Math.round(d.hp * r * (elite ? TOWER.eliteHp : AR.mode === 'tower' ? TOWER.mobHp : 1)), atk: Math.round(d.atk * r * (elite ? TOWER.eliteAtk : AR.mode === 'rift' ? RIFT.atk : 1)), def: Math.round(d.def * r), agg: true, sz: elite ? Math.round(d.sz * 1.25) : d.sz, n: (elite ? '엘리트 ' : '') + d.n };
}
export const spot = () => { for (let i = 0; i < 40; i++) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * .8, x = ARENA.x + Math.cos(a) * ARENA.rx * r, y = ARENA.y - ARENA.ry * .25 + Math.sin(a) * ARENA.ry * .55 * r; if (Math.hypot(x - ENTRY.x, y - ENTRY.y) > 4) return { x, y }; } return { x: ARENA.x, y: ARENA.y - 2 }; };
const alive = () => mons.filter(m => m.inst && !m.dead).length;
const inArena = () => AR.mode !== '';
function enter() { P.path = []; P.tgt = null; P.npc = false; P.qAuto = false; fx.push({ k: 'warp', x: P.x, y: P.y }); P.x = ENTRY.x; P.y = ENTRY.y; fx.push({ k: 'warp', x: P.x, y: P.y }); P.hp = maxHp(); P.mp = maxMp(); }

/* ---------- 잿불 첨탑 ---------- */
export const towerNext = () => Math.min(TOWER.floors, P.tower.best + 1);
/** 70 타워 패스로 다시 시작할 수 있는 층: 1층과 이미 돌파한 수호자 층 */
export const towerStarts = () => [1, ...Array.from({ length: Math.floor(P.tower.best / TOWER.bossEvery) }, (_, i) => (i + 1) * TOWER.bossEvery)];
/** f 없으면 다음 층. 이미 오른 층(f ≤ 최고)은 타워 패스 1장 */
export function enterTower(f?: number): boolean {
  if (inArena() || P.dead) return false;
  const at = f ?? P.tower.best + 1;
  if (at > TOWER.floors) { hooks.msg('타워 꼭대기다. 더 오를 층이 없다.', '#a99fae'); return false; }
  if (at < 1 || at > P.tower.best + 1) return false;
  if (at <= P.tower.best) { if (!((P.inv.tpt || 0) > 0)) { hooks.msg('타워 패스가 없다.', '#a99fae'); return false; } P.inv.tpt--; }
  enter(); startFloor(at); return true;
}
/** 70 층 수호자: 층 레벨에 가장 가까운 보스를 층 레벨로 맞춤 */
export const towerBoss = (f: number) => { const h = towerHi(f); if (h) return h[2]; const lv = towerLv(f); return Object.keys(MD).filter(k => MD[k].boss).sort((a, b) => Math.abs(MD[a].lv - lv) - Math.abs(MD[b].lv - lv) || MD[a].lv - MD[b].lv)[0]; };
/** again: 이미 넘은 층. 200: 150층 위 수호자는 더 단단하고(hiHp·hiAtk), 어느 층이든 다시 잡으면 경험치·골드가 again 배(부적으로 되풀이하는 것이 사냥보다 낫지 않게. 150층까지는 12-25 사용자 "10%로 줄이기") */
export const towerBossDef = (f: number, again = false): MonDef => { const k = towerBoss(f), lv = towerLv(f), d = towerHi(f) ? hiAt(k, lv) : MD[k], r = lv / d.lv, hi = f > TOWER.hi, w = again ? TOWER.again : 1; return { ...d, lv, xp: Math.round(d.xp * r * w), gd: [Math.round(d.gd[0] * w), Math.round(d.gd[1] * w)], hp: Math.round(d.hp * r * (hi ? TOWER.hiHp : TOWER.bossHp)), atk: Math.round(d.atk * r * (hi ? TOWER.hiAtk : 1)), def: Math.round(d.def * r), n: '타워 가디언 ' + d.n }; };
function startFloor(f: number) {
  const boss = f % TOWER.bossEvery === 0, time = boss ? TOWER.bossTime : TOWER.time;
  clearInst(); Object.assign(AR, { mode: 'tower', floor: f, t: time, kills: 0, next: 0, lv: towerLv(f), keys: towerHi(f)?.slice(0, 2) ?? nearKeys(towerLv(f)) });
  for (let i = 0; i < (boss ? TOWER.bossMobs : f % 5 ? TOWER.mobs : TOWER.eliteMobs); i++) { const k = AR.keys[i % 2], p = spot(); addInst(k, scaled(k, AR.lv), p.x, p.y); }
  if (boss) addInst(towerBoss(f), towerBossDef(f, f <= P.tower.best), ARENA.x, ARENA.y - ARENA.ry * .45);
  else if (f % 5 === 0) { const p = spot(); addInst(AR.keys[0], scaled(AR.keys[0], AR.lv, true), p.x, p.y, true); }
  hooks.msg(`타워 ${f}층 (Lv ${AR.lv}) · ${time}초${boss ? ` · ${towerBossDef(f).n} 출현` : f % 5 === 0 ? ' · 엘리트 출현' : ''}`, '#ffb070'); hooks.dirty();
}
function clearFloor() {
  hooks.event('tower');   // 28 일일 미션
  const f = AR.floor, first = f > P.tower.best;
  if (first) {
    P.tower.best = f; const g = towerGold(f), sc = towerScroll(f); P.gold += g; if (sc) { P.inv[sc] = (P.inv[sc] || 0) + 1; P.inv[CPOT[P.cls]] = (P.inv[CPOT[P.cls]] || 0) + 1; }   // 14c: 5층마다 직업 물약 1개
    const tp = f % TOWER.bossEvery === 0 ? TOWER.tpt : 0; if (tp) P.inv.tpt = (P.inv.tpt || 0) + tp;   // 70 수호자 첫 돌파: 타워 패스
    const st = tp && f > TOWER.star ? (f / TOWER.bossEvery) % 2 ? 'gsw' : 'gsa' : ''; if (st) P.inv[st] = (P.inv[st] || 0) + 1;   // 71 51층 이후 수호자: 스타라이트 스크롤
    hooks.msg(`${f}층 돌파! +${g.toLocaleString()} 골드${sc ? ` · ${IT[sc].n} 1장 · ${IT[CPOT[P.cls]].n} 1개` : ''}${tp ? ` · 타워 패스 ${tp}장` : ''}${st ? ` · ${IT[st].n} 1장` : ''}`, '#ffd27a');
  } else { const g = Math.round(towerGold(f) * TOWER.recl); P.gold += g; hooks.msg(`${f}층 다시 돌파 +${g.toLocaleString()} 골드`, '#e8d6a8'); }   // 70 다시 오르기 보상
  fx.push({ k: 'num', x: P.x, y: P.y, s: `${f}층 돌파`, c: '#ffd27a', big: true }); hooks.sfx('quest'); save();
  const M = TOWER_TOPS.find(x => x[0] === f);
  if (M) {   // 104 150층 · 200 180층 · 244 정상(210층): 첫 도달 보상(한 번) + 날짜·최고 기록(초, 1초 아래도 1초: 0 은 기록 없음)
    const [, day, rec, R] = M, end = f === TOWER.floors, T = P.tower, name = end ? '정상' : `${f}층`, used = Math.max(1, Math.round((f % TOWER.bossEvery === 0 ? TOWER.bossTime : TOWER.time) - AR.t)), prev = T[rec] || 0, best = !prev || used < prev;
    if (best) T[rec] = used;
    if (!T[day]) { T[day] = today(); P.gold += R.gold; P.inv.bsw = (P.inv.bsw || 0) + R.bsw; P.inv.bsa = (P.inv.bsa || 0) + R.bsa; hooks.msg(`타워 ${name} 돌파! +${R.gold.toLocaleString()} 골드 · ${IT.bsw.n} ${R.bsw}장 · ${IT.bsa.n} ${R.bsa}장 · 기록 ${used}초`, '#ffb070'); }
    else hooks.msg(`엠버 타워 ${name} ${used}초${best ? ` · 최고 기록 경신 (이전 ${prev}초)` : ` · 최고 ${prev}초`}`, '#ffb070');
    save(); if (end) { leave(); return; }
  }
  AR.next = TOWER.next; hooks.dirty();
}

/* ---------- 잿불 균열 ---------- */
const riftReset = () => { const t = today(); if (P.rift.date !== t) P.rift = { date: t, n: 0 }; };
export const riftLeft = () => { riftReset(); return Math.max(0, RIFT.perDay - P.rift.n); };
export function enterRift(): boolean {
  if (inArena() || P.dead) return false;
  if (!riftLeft()) { hooks.msg('엠버 리프트는 내일 다시 열린다.', '#a99fae'); return false; }
  P.rift.n++; save(); enter(); clearInst();
  Object.assign(AR, { mode: 'rift', floor: 0, t: RIFT.time, kills: 0, next: 0, refill: 0, lv: P.lv, keys: nearKeys(P.lv) });
  hooks.msg(`엠버 리프트 · ${RIFT.time}초 (오늘 ${riftLeft()}회 남음)`, '#ffb070'); hooks.dirty(); return true;
}
function riftFill() { let i = 0; while (alive() < RIFT.alive) { const k = AR.keys[i++ % 2], p = spot(); addInst(k, scaled(k, AR.lv), p.x, p.y); } }
function riftEnd() {
  hooks.event('rift');   // 28 일일 미션
  const r = riftReward(AR.lv, AR.kills); P.gold += r.gold; gainXp(r.xp);
  const pot = AR.kills >= riftPar(AR.lv); if (pot) P.inv.haste = (P.inv.haste || 0) + 1;   // 14c: 기준 처치 달성 시 스피드 포션 1개
  hooks.msg(`리프트 정산: ${AR.kills}마리 처치 — 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드${pot ? ' · 스피드 포션 1개' : ''}`, '#ffd27a'); save();
}

/* ---------- 18 보스 하드 모드 ---------- */
const hardReset = () => { const t = today(); if (P.hard.date !== t) P.hard = { date: t, done: {}, clr: P.hard.clr || {} }; };
/** 하드 모드로 도전할 수 있는 보스: 한 번이라도 잡은 보스, 레벨 순 */
export const hardList = () => Object.keys(MD).filter(k => MD[k].boss && (P.bossK[k] || 0) > 0).sort((a, b) => MD[a].lv - MD[b].lv);
export const hardDone = (k: string) => { hardReset(); return !!P.hard.done[k]; };
export const hardReady = () => hardList().filter(k => !hardDone(k)).length;
/** 강화판 보스 능력치 */
/** 208 고레벨 보스는 사냥터에서도 체력 배율(BOSS.hpMul)로 오래 버티므로, 도전판도 같은 배율 */
const hm = (k: string) => MD[k].hi !== undefined ? BOSS.hpMul[k] || 1 : 1;
export const hardDef = (k: string): MonDef => { const d = MD[k]; return { ...d, lv: d.lv + HARD.lv, hp: Math.round(d.hp * hm(k) * HARD.hp), atk: Math.round(d.atk * HARD.atk), def: Math.round(d.def * HARD.def), xp: Math.round(d.xp * HARD.hp), n: '강화 ' + d.n }; };
export const hardReward = (k: string) => bountyReward(MD[k].lv + HARD.lv, HARD.rewMin);
const hardScroll = (k: string) => Object.keys(MD).filter(x => MD[x].boss).indexOf(k) % 2 ? 'bsa' : 'bsw';
export function enterHard(k: string): boolean {
  if (inArena() || P.dead || !hardList().includes(k)) return false;
  enter(); clearInst(); Object.assign(AR, { mode: 'hard', floor: 0, t: HARD.time, kills: 0, next: 0, lv: MD[k].lv + HARD.lv, keys: [k] });
  addInst(k, hardDef(k), ARENA.x, ARENA.y - ARENA.ry * .45);
  hooks.msg(`강화 ${MD[k].n} (Lv ${AR.lv}) · ${HARD.time}초${hardDone(k) ? ' (오늘 보상은 이미 받음)' : ''}`, '#ff9a6a'); hooks.dirty(); return true;
}
function hardWin() {
  hooks.event('hard');   // 28 일일 미션
  const k = AR.keys[0]; hardReset();
  if (!P.hard.done[k]) {
    P.hard.done[k] = true; const first = !P.hard.clr[k]; P.hard.clr[k] = true;
    const r = hardReward(k), sc = hardScroll(k); P.gold += r.gold; gainXp(r.xp); P.inv[sc] = (P.inv[sc] || 0) + 1;
    if (first) { const o = sc === 'bsw' ? 'bsa' : 'bsw'; P.inv[o] = (P.inv[o] || 0) + 1; }
    hooks.msg(`강화 ${MD[k].n} 격파! 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · ${IT[sc].n}${first ? ' · 첫 돌파 보너스 블레스드 스크롤 1장' : ''}`, '#ffd27a');
  } else hooks.msg(`강화 ${MD[k].n} 격파 (오늘 보상은 이미 받음)`, '#e8d6a8');
  fx.push({ k: 'num', x: P.x, y: P.y, s: '강화 보스 격파', c: '#ffd27a', big: true }); hooks.sfx('quest'); save(); leave();
}
/* ---------- 39 주간 보스 레이드 ---------- */
/** 주 번호(월요일 시작, 현지 시각) */
export const weekKey = (d = new Date()) => String(Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5 + 3) / 7));
const raidReset = () => { const w = weekKey(); if (P.raid.wk !== w) P.raid = { wk: w, done: false, n: P.raid.n || 0, tok: P.raid.tok || 0, pick: P.raid.pick || '', fam: P.raid.fam || '' }; };
/** 이번 주 레이드 보스: 잡아 본 보스 중 레벨이 가장 높은 보스 */
/** 78 레이드 보스 고르기: 고른 보스(잡아 본 보스 중)가 없으면 가장 높은 보스. 주간 보상은 어느 보스든 주 1번 */
export const raidBoss = () => { const L = hardList(); return P.raid.pick && L.includes(P.raid.pick) ? P.raid.pick : L.at(-1) || ''; };
export function raidPick(k: string): boolean { if (inArena() || !hardList().includes(k)) return false; P.raid.pick = k; save(); hooks.dirty(); return true; }
export const raidDone = () => { raidReset(); return P.raid.done; };
export const raidReady = () => raidBoss() && !raidDone() ? 1 : 0;
export const raidDef = (k: string): MonDef => { const d = MD[k]; return { ...d, lv: d.lv + RAID.lv, hp: Math.round(d.hp * hm(k) * RAID.hp), atk: Math.round(d.atk * RAID.atk), def: Math.round(d.def * RAID.def), xp: Math.round(d.xp * RAID.hp), n: '레이드 ' + d.n }; };
export const raidReward = (k: string) => bountyReward(MD[k].lv + RAID.lv, RAID.rewMin);
export function enterRaid(): boolean {
  const k = raidBoss(); if (inArena() || P.dead || !k) return false;
  enter(); clearInst(); Object.assign(AR, { mode: 'raid', floor: 0, t: RAID.time, kills: 0, next: 0, lv: MD[k].lv + RAID.lv, keys: [k] });
  addInst(k, raidDef(k), ARENA.x, ARENA.y - ARENA.ry * .45);
  hooks.msg(`주간 레이드: ${raidDef(k).n} (Lv ${AR.lv}) · ${RAID.time}초${raidDone() ? ' (이번 주 보상은 이미 받음)' : ''}`, '#ff9a6a'); hooks.dirty(); return true;
}
function raidWin() {
  const k = AR.keys[0]; raidReset(); hooks.event('raid');   // 85 일일 미션
  if (!P.raid.done) {
    P.raid.done = true; P.raid.n = (P.raid.n || 0) + 1;
    const r = raidReward(k), tok = RAID.tok + (AR.t >= RAID.time * RAID.fast ? RAID.tokFast : 0); P.gold += r.gold; gainXp(r.xp); P.inv.bsw = (P.inv.bsw || 0) + RAID.bs; P.inv.bsa = (P.inv.bsa || 0) + RAID.bs; P.raid.tok = (P.raid.tok || 0) + tok;
    hooks.msg(`레이드 ${MD[k].n} 격파! 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 블레스드 스크롤 2종 ×${RAID.bs} · 레이드 토큰 ${tok}개${tok > RAID.tok ? ' (빠른 격파 +' + RAID.tokFast + ')' : ''}`, '#ffd27a');
  } else hooks.msg(`레이드 ${MD[k].n} 격파 (이번 주 보상은 이미 받음)`, '#e8d6a8');
  fx.push({ k: 'num', x: P.x, y: P.y, s: '레이드 격파', c: '#ffd27a', big: true }); hooks.sfx('quest'); save(); leave();
}
/** 49 레이드 상점: 품목 id 풀이(ring/neck → 레이드 보스 드롭의 반지·목걸이, 59 wep/arm → 무기·갑옷, cpot → 직업 물약) */
export const rshopId = (id: string) => { if (id === 'cpot') return CPOT[P.cls] || 'red'; const gear = id === 'wep' || id === 'arm'; if (!gear && id !== 'ring' && id !== 'neck') return id; const k = raidBoss(); return k ? (DROP[k] || []).map(d => d[0]).find(x => gear ? IT[x]?.k === id : x.startsWith(id)) || '' : ''; };
export function raidBuy(i: number) {
  const s = RSHOP[i], id = s ? rshopId(s.id) : ''; if (!s || !id || !IT[id] || (P.raid.tok || 0) < s.c) return false;
  P.raid.tok = (P.raid.tok || 0) - s.c;
  if (IT[id].k === 'use') P.inv[id] = (P.inv[id] || 0) + 1; else addGear(id, s.g || 0);
  hooks.msg(`레이드 상점: ${IT[id].n} 구입 (토큰 −${s.c})`, '#ffd27a'); hooks.sfx('gear', s.g || 0); save(); hooks.dirty(); return true;
}
const clearTmp = () => { for (const m of mons) if (m.tmp && !m.dead) { m.dead = true; m.die = 9; m.resp = 1e9; } };

/* ---------- 69 황혼 사냥터 ---------- */
const duskReset = () => { const t = today(); if (P.dusk.date !== t) P.dusk = { date: t, used: 0, tot: P.dusk.tot || 0 }; };   // 93 tot: 누적 초(업적)
/** 오늘 남은 초 */
export const duskLeft = () => { duskReset(); return Math.max(0, DUSK.min * 60 - P.dusk.used); };
export const duskReady = () => duskLeft() >= 60 ? 1 : 0;
/** 황혼 사냥터 적: 내 레벨 원본 그대로(공격 약화 없음), 경험치·골드만 늘림 */
export const duskDef = (k: string, lv: number): MonDef => { const d = scaled(k, lv); return { ...d, xp: Math.round(MD[k].xp * DUSK.xp), gd: [Math.round(d.gd[0] * DUSK.gold), Math.round(d.gd[1] * DUSK.gold)], n: '더스크 ' + d.n }; };
export function enterDusk(): boolean {
  if (inArena() || P.dead) return false;
  if (duskLeft() < 1) { hooks.msg('더스크 필드는 내일 다시 열린다.', '#a99fae'); return false; }
  enter(); clearInst(); Object.assign(AR, { mode: 'dusk', floor: 0, t: duskLeft(), kills: 0, next: 0, refill: 0, lv: P.lv, keys: nearKeys(P.lv) });
  hooks.msg(`더스크 필드 · 남은 ${Math.ceil(duskLeft() / 60)}분`, '#ffb070'); hooks.dirty(); return true;
}
function duskEnd() { if (AR.kills) hooks.msg(`더스크 필드: ${AR.kills}마리 처치 · 오늘 남은 ${Math.floor(duskLeft() / 60)}분`, '#ffd27a'); AR.kills = 0; }
function duskFill() { let i = 0; while (alive() < DUSK.alive) { const k = AR.keys[i++ % 2], p = spot(); addInst(k, duskDef(k, AR.lv), p.x, p.y); } }

/* ---------- 68 봉화 보스 ---------- */
/** 봉화 보스: 잡아 본 보스 중 내 레벨에 가장 가까운 보스 */
export const beaconBoss = () => [...hardList()].filter(k => MD[k].lv >= BEACON.minLv).sort((a, b) => Math.abs(MD[a].lv - P.lv) - Math.abs(MD[b].lv - P.lv) || MD[b].lv - MD[a].lv)[0] || '';
export const beaconDef = (k: string): MonDef => { const d = MD[k]; return { ...d, lv: d.lv + BEACON.lv, hp: Math.round(d.hp * hm(k) * BEACON.hp), atk: Math.round(d.atk * BEACON.atk), def: Math.round(d.def * BEACON.def), xp: Math.round(d.xp * BEACON.hp), sz: Math.round(d.sz * BEACON.sz), n: '봉화 ' + d.n }; };
export const beaconReward = (k: string) => bountyReward(MD[k].lv + BEACON.lv, BEACON.rewMin);
/** 지금 열린 봉화의 보상을 이미 받았는지 */
export const beaconDone = () => { const b = beaconAt(); return b.open && P.beacon.key === b.key; };
export const beaconReady = () => beaconAt().open && beaconBoss() && !beaconDone() ? 1 : 0;
/** force: 시각과 상관없이 연습(시뮬·시험용, 보상 없음) */
export function enterBeacon(force = false): boolean {
  const k = beaconBoss(); if (inArena() || P.dead || !k || (!force && !beaconAt().open)) return false;
  enter(); clearInst(); Object.assign(AR, { mode: 'beacon', floor: 0, t: BEACON.time, kills: 0, next: 0, lv: MD[k].lv + BEACON.lv, keys: [k] });
  addInst(k, beaconDef(k), ARENA.x, ARENA.y - ARENA.ry * .45);
  hooks.msg(`봉화 보스: ${beaconDef(k).n} (Lv ${AR.lv}) · ${BEACON.time / 60}분${beaconDone() || !beaconAt().open ? ' (보상 없이 연습)' : ''}`, '#ff9a6a'); hooks.dirty(); return true;
}
function beaconWin() {
  const k = AR.keys[0], b = beaconAt(); hooks.event('beacon');   // 85 일일 미션
  if (b.open && P.beacon.key !== b.key) {
    P.beacon.key = b.key; P.beacon.n = (P.beacon.n || 0) + 1;
    const r = beaconReward(k); P.gold += r.gold; gainXp(r.xp); P.inv.bsw = (P.inv.bsw || 0) + BEACON.bs; P.inv.bsa = (P.inv.bsa || 0) + BEACON.bs;
    hooks.msg(`봉화 ${MD[k].n} 격파! 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 블레스드 스크롤 2종 ×${BEACON.bs}`, '#ffd27a');
  } else hooks.msg(`봉화 ${MD[k].n} 격파 (이번 봉화 보상은 이미 받음)`, '#e8d6a8');
  fx.push({ k: 'num', x: P.x, y: P.y, s: '봉화 보스 격파', c: '#ffd27a', big: true }); hooks.sfx('quest'); save(); leave();
}
let bWatch = 0, bAnn = '';
/** 봉화가 오르면 한 번 알림 */
/* ---------- 179 깃발 임무 ---------- */
export const bandDone = () => P.band.day === today();
export const bandReady = () => P.lv >= BAND.lv && !bandDone() && P.band.p.length ? 1 : 0;
export function enterBand(): boolean {
  if (inArena() || P.dead || P.lv < BAND.lv || !P.band.p.length) return false;
  enter(); clearInst(); Object.assign(AR, { mode: 'band', floor: 0, t: BAND.time, kills: 0, next: 0, lv: P.lv, keys: nearKeys(P.lv) }); bandOn(); bandWave();
  hooks.msg(`깃발 임무: 약탈대를 몰아내라 — ${BAND.time}초${bandDone() ? ' (오늘 보상은 이미 받음)' : ''}`, '#ffb070'); return true;
}
const bandMob = (k: string, elite = false) => { const d = scaled(k, AR.lv, elite); return { ...d, atk: Math.round(d.atk * BAND.mobAtk), hp: Math.round(d.hp * BAND.mobHp) }; };
function bandWave() {
  const w = ++AR.floor, last = w > BAND.waves;
  for (let i = 0; i < (last ? BAND.cap : BAND.mobs + w - 1); i++) { const k = AR.keys[i % 2], p = spot(); addInst(k, bandMob(k), p.x, p.y); }
  if (last) { const k = AR.keys[0], d = bandMob(k, true); addInst(k, { ...d, n: '밴딧 캡틴 ' + MD[k].n, hp: d.hp * 3, atk: Math.round(d.atk * 1.15) }, ARENA.x, ARENA.y - ARENA.ry * .45, true); hooks.sfx('roarh'); }
  fx.push({ k: 'num', x: P.x, y: P.y, s: last ? '밴딧 캡틴 출현' : `${w}번째 물결`, c: '#ffb070', big: true }); hooks.dirty();
}
function bandWin() {
  P.band.win++; const was = P.band.day === today(), nw = MERCS.find(m => m.win === P.band.win && m.win);
  if (!was) { P.band.day = today(); const r = bountyReward(P.lv, BAND.min); P.gold += r.gold; gainXp(r.xp); P.band.seal += BAND.reward; hooks.msg(`깃발 임무 성공! 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 배너 씰 ${BAND.reward}개`, '#ffd27a'); }
  else hooks.msg('깃발 임무 성공 (오늘 보상은 이미 받음)', '#e8d6a8');
  if (nw) hooks.msg(`${nw.n}(${nw.job})이(가) 잿불 깃발 아래로 들어왔다!`, nw.c);
  fx.push({ k: 'num', x: P.x, y: P.y, s: '임무 성공', c: '#ffd27a', big: true }); hooks.sfx('quest'); save(); leave();
}
/* ---------- 180 마운틴 드래곤 바르고스 ---------- */
const vReset = () => { const w = weekKey(); if (P.vargos.wk !== w) { P.vargos.wk = w; P.vargos.done = false; } };
export const vargosDone = () => { vReset(); return P.vargos.done; };
/** 증표가 있거나, 이번 주에 이미 이겼으면 연습으로 */
export const vargosOpen = () => P.lv >= VG.lv && (vargosDone() || (P.inv[VG.token] || 0) > 0);
export const vargosReady = () => P.lv >= VG.lv && !vargosDone() && (P.inv[VG.token] || 0) > 0 ? 1 : 0;
export function enterVargos(): boolean {
  if (inArena() || P.dead || !vargosOpen()) return false;
  enter(); clearInst(); Object.assign(AR, { mode: 'vargos', floor: 0, t: VG.time, kills: 0, next: 0, lv: P.lv, keys: [] }); bandOn(); vargosOn(ARENA.x, ARENA.y - ARENA.ry * .42);
  hooks.msg(`산이 눈을 뜬다 — 마운틴 드래곤 바르고스 (Lv ${P.lv})${vargosDone() ? ' · 이번 주 보상은 이미 받음' : ''}`, '#ffb050'); hooks.dirty(); return true;
}
function vargosWin() {
  vReset(); const V = P.vargos, used = Math.round(VG.time - AR.t), first = !V.n; V.n++; if (!V.best || used < V.best) V.best = used;
  if (!V.done) { V.done = true; if (P.inv[VG.token] > 0) P.inv[VG.token]--; const r = bountyReward(P.lv, VG.min); P.gold += r.gold; gainXp(r.xp); P.band.seal += VG.seal; for (const [k, n] of [['sshard', VG.shard], ['bsw', VG.bs], ['bsa', VG.bs]] as const) P.inv[k] = (P.inv[k] || 0) + n; hooks.msg(`바르고스 격파! 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 배너 씰 ${VG.seal} · 스피릿 샤드 ${VG.shard} · 블레스드 스크롤 2종 ×${VG.bs}`, '#ffd27a'); }
  else hooks.msg('바르고스 격파 (이번 주 보상은 이미 받음)', '#e8d6a8');
  if (first) hooks.msg('산을 잠재운 깃발: 새 무늬 「용」을 쓸 수 있다', '#ffb050');
  fx.push({ k: 'num', x: P.x, y: P.y, s: '산이 잠들다', c: '#ffd27a', big: true }); hooks.sfx('quest'); save(); leave();
}
/* ---------- 181 공성전 「로웬 성」 ---------- */
export const siegeNow = () => siegeKind(P.siege.wk, weekKey());
export const siegeMine = () => siegeHeld(P.siege.wk, weekKey());
export const siegeReady = () => P.lv >= SG.lv && siegeNow() !== 'done' ? 1 : 0;
/** 세금 상자: 성이 내 것인 동안 하루 한 번 */
export const taxReady = () => siegeMine() && P.siege.tax !== today();
export const taxGold = () => huntGoldMin(P.lv) * SG.tax;
export function siegeTax(): boolean { if (!taxReady()) return false; P.siege.tax = today(); const g = taxGold(); P.gold += g; hooks.msg(`로웬 캐슬 세금 상자: ${g.toLocaleString()} 골드`, '#ffd27a'); hooks.sfx('coin'); save(); hooks.dirty(); return true; }
export function enterSiege(): boolean {
  if (inArena() || P.dead || P.lv < SG.lv) return false; const k = siegeNow(), def = k === 'def', held = siegeMine();
  enter(); clearInst(); const s = at(CASTLE.start); P.x = s.x; P.y = s.y; Object.assign(AR, { mode: 'siege', floor: 0, t: def ? SG.defTime : SG.time, kills: 0, next: 0, lv: P.lv, keys: [] }); siegeOn(def, held); bandOn(); if (def) flag.on = false;
  hooks.msg(def ? '로웬 캐슬 방어전: 안뜰의 깃대가 꺾이지 않게 지켜라' : `로웬 캐슬 공성전: 투석기가 성문을 두드린다. 성문을 부숴라${k === 'done' ? ' (이번 주 보상은 이미 받음)' : ''}`, '#ffb050'); hooks.dirty(); return true;
}
function siegeWin() {
  const G = P.siege, k = siegeNow(), used = Math.round(SS.t), def = SS.def; if (def) G.d++; else { G.n++; if (!G.best || used < G.best) G.best = used; }
  if (k !== 'done') { G.wk = weekKey(); const r = bountyReward(P.lv, SG.min); P.gold += r.gold; gainXp(r.xp); P.band.seal += SG.seal; for (const [i, n] of [['sshard', SG.shard], ['bsw', SG.bs], ['bsa', SG.bs]] as const) P.inv[i] = (P.inv[i] || 0) + n; hooks.msg(`${def ? '로웬 캐슬을 지켜 냈다!' : '로웬 캐슬을 차지했다!'} 경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 배너 씰 ${SG.seal} · 스피릿 샤드 ${SG.shard} · 블레스드 스크롤 무기·갑옷 ${SG.bs}장씩`, '#ffd27a'); hooks.msg('성을 얻었다. 세금 상자는 하루 한 번', '#ffb050'); }
  else hooks.msg('공성전 승리 (이번 주 보상은 이미 받음)', '#e8d6a8');
  fx.push({ k: 'num', x: P.x, y: P.y, s: def ? '성을 지켰다' : '성을 차지했다', c: '#ffd27a', big: true }); hooks.sfx('quest'); save();
}
function beaconWatch(dt: number) {
  if ((bWatch -= dt) > 0) return; bWatch = 5;
  const b = beaconAt(); if (!b.open || bAnn === b.key) return; bAnn = b.key;
  if (beaconBoss() && P.beacon.key !== b.key) { hooks.msg(`봉화가 올랐다! 도전 탭 · ${b.left}분`, '#ff9a6a'); hooks.sfx('roar'); hooks.dirty(); }
}

/* ---------- 219 가족 보스 레이드 ---------- */
/** 내가 열 때의 보스: 레이드 창에서 고른 보스(잡아 본 보스 중), 없으면 첫 보스 */
export const famBoss = () => { const k = raidBoss(); return famOk(k) ? k : hardList().filter(famOk).at(-1) || 'wyrm'; };
export function enterFam(k: string): boolean {
  if (inArena() || P.dead || !famOk(k)) return false; const d = raidDef(k);
  enter(); clearInst(); clearTmp(); Object.assign(AR, { mode: 'fam', floor: 0, t: FAM.time, kills: 0, next: 0, lv: d.lv, keys: [k] });
  const m = addInst(k, d, ARENA.x, ARENA.y - ARENA.ry * .45); famStart(m, k); hooks.msg(`${d.n}: ${FAM.wait}초 뒤 움직인다`, '#ff9a6a'); hooks.dirty(); return true;
}
/** 보상: 주간 레이드 보상을 함께 씀(주 1번). 이미 받았으면 하루 1번 증표 1개 */
function famWin() {
  const k = AR.keys[0]; raidReset(); hooks.event('raid'); let s = '오늘 보상은 이미 받음';
  if (!P.raid.done) { P.raid.done = true; P.raid.n = (P.raid.n || 0) + 1; const r = bountyReward(Math.min(P.lv, AR.lv), RAID.rewMin); P.gold += r.gold; gainXp(r.xp); P.inv.bsw = (P.inv.bsw || 0) + RAID.bs; P.inv.bsa = (P.inv.bsa || 0) + RAID.bs; P.raid.tok = (P.raid.tok || 0) + RAID.tok; P.raid.fam = today(); s = `경험치 ${r.xp.toLocaleString()} · ${r.gold.toLocaleString()} 골드 · 블레스드 스크롤 2종 ×${RAID.bs} · 레이드 토큰 ${RAID.tok}개`; }
  else if (P.raid.fam !== today()) { P.raid.fam = today(); P.raid.tok = (P.raid.tok || 0) + 1; s = '오늘의 레이드 토큰 1개'; }
  hooks.msg(`가족이 함께 ${MD[k].n} 격파! ${s}`, '#ffd27a'); fx.push({ k: 'num', x: P.x, y: P.y, s: '레이드 격파', c: '#ffd27a', big: true }); hooks.sfx('quest'); save(); leave();
}

/* ---------- 246 크루서블 ---------- */
export function enterTrial(): boolean {
  if (inArena() || P.dead) return false; if (P.lv < TR.lv) { hooks.msg(`Lv ${TR.lv}부터 들어갈 수 있다.`, '#a99fae'); return false; } const T = trialWeek(); if (T.wb >= TR.max) { hooks.msg('이번 주 크루서블은 끝까지 넘었다. 월요일에 새 조건이 온다.', '#a99fae'); return false; }
  enter(); clearInst(); Object.assign(AR, { mode: 'trial', floor: T.at, t: TR.time, kills: 0, next: 0, lv: P.lv, keys: [] }); trialOn(T.at); return true;
}

/* ---------- 254 가족과 함께 크루서블·건틀릿 ---------- */
export function enterCo(k: CoKind): boolean {
  if (inArena() || P.dead) return false; const v = coInv()?.co, C = v?.k === k ? v : null, lv = C ? CO.lv : k === 'trial' ? TR.lv : RU.lv; if (P.lv < lv) { hooks.msg(`Lv ${lv}부터 들어갈 수 있다.`, '#a99fae'); return false; }
  const n = C?.n || trialWeek().at; enter(); clearInst(); Object.assign(AR, { mode: k, floor: k === 'trial' ? n : 0, t: k === 'trial' ? TR.time : RU.start, kills: 0, next: 0, lv: P.lv, keys: [] }); coStart(k);
  if (k === 'trial') trialOn(n, C ? { keys: [C.c[0], C.c[1]], boss: C.c[2] } : undefined); else rushOn(C?.c); hooks.dirty(); return true;
}

/* ---------- 260 시즌 타워 ---------- */
export function enterSeason(): boolean {
  if (inArena() || P.dead) return false; if (P.lv < SE.lv) { hooks.msg(`Lv ${SE.lv}부터 들어갈 수 있다.`, '#a99fae'); return false; }
  seasonMonth(); enter(); clearInst(); Object.assign(AR, { mode: 'season', floor: 1, t: SE.t0, kills: 0, next: 0, lv: P.lv, keys: [] }); seasonOn(); return true;
}

/* ---------- 249 가족 대전 ---------- */
export function enterDuel(side: number) { enter(); clearInst(); P.x = ARENA.x + (side ? 1 : -1) * DL1.side; P.y = ARENA.y; Object.assign(AR, { mode: 'duel', floor: 0, t: DL1.time, kills: 0, next: 0, lv: P.lv, keys: [] }); }

/* ---------- 247 챔피언 건틀릿 ---------- */
export function enterRush(): boolean {
  if (inArena() || P.dead) return false; if (P.lv < RU.lv) { hooks.msg(`Lv ${RU.lv}부터 들어갈 수 있다.`, '#a99fae'); return false; }
  enter(); clearInst(); Object.assign(AR, { mode: 'rush', floor: 0, t: RU.start, kills: 0, next: 0, lv: P.lv, keys: [] }); rushOn(); return true;
}

/* ---------- 공통 ---------- */
export function leave() { if (!inArena()) return; const m = AR.mode; if (RS.on) { rushEnd(); rushOff(); } if (m === 'duel' || DU.ph === 'on') duelEnd(); if (m === 'fam' || FR.co) { famEnd(); hazards.length = 0; } if (m === 'dusk') duskEnd(); if (band.length) bandOff(); if (VS.m) vargosOff(); if (SS.on) siegeOff(); if (TS.on) { trialOff(); hazards.length = 0; } if (ST.on) { seasonEnd(); seasonOff(); hazards.length = 0; } clearInst(); clearTmp(); AR.mode = ''; if (!P.dead) toTown(); hooks.dirty(); if (m) save(); }
/** 전장 몬스터 처치 알림(state.kill 에서 호출) */
export function arenaKill() { if (inArena()) { AR.kills++; if (AR.mode === 'dusk') hooks.event('dusk'); } }   // 85 황혼 미션
export function arenaTick(dt: number) {
  beaconWatch(dt); if (band.length) { if (AR.mode !== 'band' && AR.mode !== 'vargos' && AR.mode !== 'siege') bandOff(); else bandTick(dt); }
  if (!inArena()) return;
  if (AR.mode === 'fam') {
    famTick(dt); if (zoneOf(P.x, P.y) !== 8) { hooks.msg('가족 레이드에서 물러났다', '#ff8080'); leave(); return; }
    if (FR.m!.dead) { if ((AR.next += dt) > 1.2) { P.dead = 0; if (P.hp <= 0) P.hp = Math.round(maxHp() * .4); famWin(); } return; }   // 쓰러지는 모습을 보고 나감. 쓰러져 있어도 함께 이김
    if (!FR.m!.rem) AR.t -= dt; if (AR.t <= 0) { hooks.msg('시간 초과 — 가족 레이드 실패', '#ff8080'); leave(); } return;
  }
  if (AR.mode === 'duel') { if (zoneOf(P.x, P.y) !== 8) { leave(); return; } duelTick(dt); return; }
  if (AR.mode === 'rush') {
    if (P.dead && !coOn() || zoneOf(P.x, P.y) !== 8) { leave(); return; } if (coOn()) { famTick(dt); if (!FR.s) return; }
    if (AR.next <= 0) AR.t -= dt; rushTick(dt); if (AR.t <= 0) leave(); return;
  }
  if (AR.mode === 'season') { if (P.dead || zoneOf(P.x, P.y) !== 8 || seasonTick(dt) === 'end' || AR.t <= 0) leave(); return; }
  if (AR.mode === 'trial') {
    if (P.dead && !coOn() || zoneOf(P.x, P.y) !== 8) { trialLose(); leave(); return; } if (coOn()) { famTick(dt); if (!FR.s) return; }
    AR.t -= dt; if (trialTick(dt) === 'win') { trialWin(); leave(); return; }
    if (AR.t <= 0) { trialLose(); leave(); } return;
  }
  if (P.dead || zoneOf(P.x, P.y) !== (AR.mode === 'siege' ? SIEGE_ZONE : 8)) { if (AR.mode === 'rift') riftEnd(); else if (AR.mode === 'dusk') duskEnd(); else hooks.msg(AR.mode === 'hard' ? `강화 ${MD[AR.keys[0]].n} 도전 실패` : AR.mode === 'beacon' ? `봉화 ${MD[AR.keys[0]].n} 도전 실패` : AR.mode === 'band' ? '깃발 임무 실패' : AR.mode === 'vargos' ? '바르고스가 다시 잠든다. 바르고스 스케일은 남았다' : AR.mode === 'siege' ? (SS.def ? '성을 빼앗겼다. 이번 주 안에 다시 지킬 수 있다' : '공성전 실패 — 성문은 다시 닫혔다') : AR.mode === 'raid' ? `레이드 ${MD[AR.keys[0]].n} 도전 실패` : `타워 ${AR.floor}층 도전 실패`, '#ff8080'); if (SS.on) siegeOff(); clearInst(); clearTmp(); AR.mode = ''; hooks.dirty(); return; }
  if (AR.mode === 'band') {
    AR.t -= dt;
    if (alive() === 0) { if (AR.floor > BAND.waves) bandWin(); else if (AR.next > 0) { AR.next -= dt; if (AR.next <= 0) bandWave(); } else AR.next = 1.6; return; }
    if (AR.t <= 0) { hooks.msg('시간 초과 — 깃발 임무 실패', '#ff8080'); leave(); }
    return;
  }
  if (AR.mode === 'vargos') {
    AR.t -= dt; nestIn(P); band.forEach(nestIn); if (!VS.m || VS.m.dead) { for (const m of mons) if (m.inst && !m.dead) { m.dead = true; m.die = 0; } if (AR.next <= 0) AR.next = 5; else if ((AR.next -= dt) <= 0) vargosWin(); return; }   // 쓰러지는 모습을 보고 나감
    if (AR.t <= 0) { hooks.msg('시간 초과 — 바르고스가 다시 잠든다', '#ff8080'); leave(); }
    return;
  }
  if (AR.mode === 'siege') {
    if (AR.next > 0) { if ((AR.next -= dt) <= 0) leave(); return; }   // 깃발이 오르는 모습을 보고 나감
    AR.t -= dt; const r = siegeTick(dt); if (r === 'win') { siegeWin(); for (const m of mons) if (m.inst && !m.dead) { m.dead = true; m.die = 0; m.resp = 1e9; } SS.win = true; AR.next = 6; return; }
    if (r === 'lose') { hooks.msg('방어전 실패. 이번 주에 다시 할 수 있다', '#ff8080'); leave(); return; }
    if (AR.t <= 0) { hooks.msg(`시간 초과 — ${SS.def ? '방어전' : '공성전'} 실패`, '#ff8080'); leave(); }
    return;
  }
  if (AR.mode === 'raid') {
    AR.t -= dt;
    if (alive() === 0) { raidWin(); return; }
    if (AR.t <= 0) { hooks.msg(`시간 초과 — 레이드 ${MD[AR.keys[0]].n} 도전 실패`, '#ff8080'); leave(); }
    return;
  }
  if (AR.mode === 'dusk') {
    duskReset(); P.dusk.used += dt; P.dusk.tot = (P.dusk.tot || 0) + dt; AR.t = duskLeft(); AR.refill -= dt;
    if (AR.refill <= 0) { AR.refill = DUSK.refill; duskFill(); }
    if (AR.t <= 0) { hooks.msg('오늘 더스크 필드 시간이 끝났다.', '#e8d6a8'); leave(); }
    return;
  }
  if (AR.mode === 'beacon') {
    AR.t -= dt;
    if (alive() === 0) { beaconWin(); return; }
    if (AR.t <= 0) { hooks.msg(`시간 초과 — 봉화 ${MD[AR.keys[0]].n} 도전 실패`, '#ff8080'); leave(); }
    return;
  }
  if (AR.mode === 'hard') {
    AR.t -= dt;
    if (alive() === 0) { hardWin(); return; }
    if (AR.t <= 0) { hooks.msg(`시간 초과 — 강화 ${MD[AR.keys[0]].n} 도전 실패`, '#ff8080'); leave(); }
    return;
  }
  if (AR.mode === 'tower') {
    if (AR.next > 0) { AR.next -= dt; if (AR.next <= 0) { P.hp = maxHp(); P.mp = maxMp(); startFloor(AR.floor + 1); } return; }
    AR.t -= dt;
    if (alive() === 0) { clearFloor(); return; }
    if (AR.t <= 0) { hooks.msg(`시간 초과 — 타워 ${AR.floor}층 도전 실패`, '#ff8080'); leave(); }
  } else {
    AR.t -= dt; AR.refill -= dt;
    if (AR.refill <= 0) { AR.refill = RIFT.refill; riftFill(); }
    if (AR.t <= 0) { riftEnd(); leave(); }
  }
}

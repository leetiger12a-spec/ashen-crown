// 밸런스 기준표 계산기: npm run balance [-- --check]
// 게임 코드의 수치(src/data/*.ts)와 능력치 함수(src/data/stats.ts)를 직접 읽어 계산한다.
// 가정은 docs/design/01-balance.md, 02-equipment.md 0장 참고.
import { MD, IT, DROP } from '../src/data/defs.ts';
import { CLS, COLS } from '../src/data/content.ts';
import { wepTempo } from '../src/data/heft.ts';
import { calcStats, setBonusOf, type Equip, type Gear as GearObj } from '../src/data/stats.ts';
import { need, needV0, POT, OFFLINE, BOSS, SIM_FACTOR, huntXpMin, huntGoldMin } from '../src/data/balance.ts';

type G = [string, number, number];   // [아이템, 강화, 등급]
type C = keyof typeof CLS;
const MOVE = 3;          // 마리당 이동·줍기(초) 가정
const RANGED_HIT = .4;   // 원거리 직업이 받는 피해 비율 가정
const CRIT = 1.06;       // 치명타 10% × 1.6 평균 배율
const g = (x: G): GearObj => ({ id: x[0], e: x[1], g: x[2] });

// 장비 단계: 컬렉션 가정과 세트 판정에 쓴다
const TIER: Record<string, number> = { dagger: 1, leather: 1, sword: 2, chain: 2, ring1: 2, neck1: 2, great: 3, plate: 3, ring2: 3, neck2: 3, ember: 4, ashen: 4, ring3: 4, neck3: 4, tide: 5, tidep: 5, ring4: 5, neck4: 5, ignw: 6, obsp: 6, ring5: 6, neck5: 6, rimeb: 7, rimep: 7, ring6: 7, neck6: 7, stormb: 8, stormp: 8, ring7: 8, neck7: 8, voidb: 9, voidp: 9, ring8: 9, neck8: 9, starb: 10, starp: 10, ring9: 10, neck9: 10, originb: 11, originp: 11, ring11: 12, neck11: 12, silentb: 12, silentp: 12, ring10: 11, neck10: 11, silentb: 12, silentp: 12, ring11: 12, neck11: 12, flameb: 13, flamep: 13, ring12: 13, neck12: 13, dawnb: 14, dawnp: 14, ring13: 14, neck13: 14, sunb: 15, sunp: 15, ring14: 15, neck14: 15, halob: 16, haloa: 16, ring15: 16, neck15: 16, noerab: 17, noeraa: 17, ring16: 17, neck16: 17, iserb: 18, isera: 18, ring17: 18, neck17: 18, kairb: 19, kaira: 19, ring18: 19, neck18: 19, veyb: 20, veya: 20, ring19: 20, neck19: 20, orwb: 21, orwa: 21, ring20: 21, neck20: 21, eilb: 22, eila: 22, ring21: 22, neck21: 22, tesb: 23, tesa: 23, ring22: 23, neck22: 23, urvb: 24, urvp: 24, ring23: 24, neck23: 24, arvb: 25, arvp: 25, ring24: 25, neck24: 25, hesb: 26, hesa: 26, ring25: 26, neck25: 26 };
/** 그 단계 장비로 고급 이하로 만들 수 있는 컬렉션은 완료했다고 가정 (희귀 이상이 필요한 것은 제외) */
function expectedCol(tier: number, withNew: boolean): string[] {
  const out: string[] = [];
  COLS.forEach((c, i) => {
    if (!withNew && i >= 9) return;
    if (c.req.every(([id, gr]) => TIER[id] <= tier && gr <= 1)) c.req.forEach((_, j) => out.push(`${i}:${j}`));
  });
  return out;
}

interface Band { a: number; b: number; k: string; lv: number; w: G; ar: G; acc?: [G, G] }
const BAND: Band[] = [
  { a: 1, b: 3, k: 'rat', lv: 3, w: ['dagger', 0, 0], ar: ['leather', 0, 0] },
  { a: 3, b: 6, k: 'rat', lv: 4, w: ['dagger', 0, 0], ar: ['leather', 0, 0] },
  { a: 6, b: 9, k: 'wolf', lv: 7, w: ['sword', 0, 0], ar: ['leather', 2, 0] },
  { a: 9, b: 12, k: 'gob', lv: 10, w: ['sword', 2, 0], ar: ['leather', 3, 0] },
  { a: 12, b: 15, k: 'skel', lv: 13, w: ['sword', 4, 1], ar: ['chain', 2, 0], acc: [['ring1', 0, 0], ['neck1', 0, 0]] },
  { a: 15, b: 18, k: 'wraith', lv: 16, w: ['great', 3, 1], ar: ['chain', 3, 0], acc: [['ring1', 0, 0], ['neck1', 0, 0]] },
  { a: 18, b: 21, k: 'imp', lv: 19, w: ['great', 4, 1], ar: ['chain', 4, 1], acc: [['ring1', 0, 1], ['neck1', 0, 1]] },
  { a: 21, b: 24, k: 'ghoul', lv: 22, w: ['great', 6, 1], ar: ['plate', 3, 1], acc: [['ring2', 0, 0], ['neck2', 0, 0]] },
  { a: 24, b: 28, k: 'dknight', lv: 25, w: ['great', 6, 2], ar: ['plate', 4, 1], acc: [['ring2', 0, 1], ['neck2', 0, 1]] },
];
const bandTier = (b: Band) => Math.max(TIER[b.w[0]], TIER[b.ar[0]]);
/** 01 기준(장신구·컬렉션 없음) / 02 전체 */
const eqOld = (b: Band): Equip => ({ wep: g(b.w), arm: g(b.ar) });
const eqNew = (b: Band): Equip => ({ ...eqOld(b), ring: b.acc ? g(b.acc[0]) : null, neck: b.acc ? g(b.acc[1]) : null });

/** noSet: 세트 효과를 뺀 능력치(01 기준 비교용) */
function statsOf(c: C, lv: number, eq: Equip, col: string[], noSet = false) {
  const s = calcStats(lv, c, eq, col);
  if (noSet) { const b = setBonusOf(eq); s.atk -= b.atk; s.def -= b.def; s.hp -= b.hp; }
  return s;
}
function hunt(c: C, key: string, lv: number, eq: Equip, col: string[], noSet = false) {
  const m = MD[key], s = statsOf(c, lv, eq, col, noSet), k = CLS[c], ranged = !!k.range;
  const t = ranged ? 1 : wepTempo(eq.wep?.id);   // 근접은 무기 빠르기 배율: 주기 ×t, 한 번 피해 ×t (15 설계서)
  const hits = Math.ceil(m.hp / (Math.max(1, s.atk - m.def) * CRIT * t)), ttk = hits * k.cd * t;
  const taken = Math.max(1, m.atk - s.def) * CRIT * (ttk / 1.4) * (ranged ? RANGED_HIT : 1);
  const per = ttk + MOVE;
  return { ttk, takenPct: taken / s.hp, xpMin: m.xp * 60 / per, goldMin: (m.gd[0] + m.gd[1]) / 2 * 60 / per, killMin: 60 / per, atk: s.atk };
}
const sumNeed = (f: (l: number) => number, a: number, b: number) => { let t = 0; for (let l = a; l < b; l++) t += f(l); return t; };
const n = (v: number) => Math.round(v).toLocaleString('en-US');

console.log('## 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치(01 가정→02 가정) | 필요 경험치(01 곡선→현재) | 소요 분(01 가정→02 가정) | 누적 시간(02 가정) |');
console.log('|---|---|---|---|---|---|');
let tot = 0, totOld = 0, tot0 = 0;
for (const b of BAND) {
  const t = bandTier(b);
  const h0 = hunt('knight', b.k, b.lv, eqOld(b), [], true), h1 = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(t, true));
  const n0 = sumNeed(needV0, b.a, b.b), n1 = sumNeed(need, b.a, b.b);
  tot0 += n0 / h0.xpMin; totOld += n1 / h0.xpMin; tot += n1 / h1.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h0.xpMin)}→${n(h1.xpMin)} | ${n(n0)}→${n(n1)} | ${n(n1 / h0.xpMin)}→${n(n1 / h1.xpMin)} | ${(tot / 60).toFixed(1)} |`);
}
const TARGET = 8 * 60, real = tot / SIM_FACTOR, okLv = Math.abs(real - TARGET) / TARGET <= .15;
console.log(`\nLv 28 도달 (계산값, 스킬 제외): 01 가정(장신구·컬렉션 없음) ${(totOld / 60).toFixed(1)}시간 → 02 가정(예상 컬렉션·세트·장신구 포함) ${(tot / 60).toFixed(1)}시간 (이전 곡선 ${(tot0 / 60).toFixed(1)}시간)`);
console.log(`Lv 28 도달 (실측 보정 ÷${SIM_FACTOR}): 01 가정 ${(totOld / SIM_FACTOR / 60).toFixed(1)}시간 → 02 가정 ${(real / 60).toFixed(1)}시간 (목표 ${TARGET / 60}시간 ±15%: ${okLv ? '통과' : '미달'})\n`);

console.log('## 새 장비가 더하는 공격력 (기사, 같은 레벨대)\n\n| Lv | 기준(장신구·세트 없음, 기존 컬렉션 0~8) | 02(장신구·세트·새 컬렉션 9~13 포함) | 증가 |\n|---|---|---|---|');
let maxUp = 0;
for (const b of BAND) {
  const t = bandTier(b), a0 = statsOf('knight', b.lv, eqOld(b), expectedCol(t, false), true).atk, a1 = calcStats(b.lv, 'knight', eqNew(b), expectedCol(t, true)).atk;
  maxUp = Math.max(maxUp, a1 / a0 - 1);
  console.log(`| ${b.lv} | ${n(a0)} | ${n(a1)} | +${((a1 / a0 - 1) * 100).toFixed(1)}% |`);
}
const okUp = maxUp <= .15;
console.log(`\n최대 증가 +${(maxUp * 100).toFixed(1)}% (목표 +15% 이내: ${okUp ? '통과' : '미달'})\n`);

console.log('## 장신구 획득 주기 (한 부위를 처음 얻는 평균 사냥 시간, 직업 기사)\n\n| 단계 | 부위 | 드롭 몬스터 | 평균 드롭률 | 분당 처치(보정 후) | 평균 획득(분) |\n|---|---|---|---|---|---|');
let okAcq = true;
for (const [tier, pieces] of [[2, ['ring1', 'neck1']], [3, ['ring2', 'neck2']]] as [number, string[]][]) {
  for (const id of pieces) {
    const mons = Object.keys(DROP).filter(k => DROP[k].some(([i]) => i === id));
    const rows = mons.map(k => ({ k, p: DROP[k].find(([i]) => i === id)![1], band: BAND.find(b => b.k === k)! }));
    const p = rows.reduce((a, r) => a + r.p, 0) / rows.length;
    const rate = rows.reduce((a, r) => a + hunt('knight', r.k, r.band.lv, eqNew(r.band), expectedCol(bandTier(r.band), true)).killMin, 0) / rows.length * SIM_FACTOR;
    const min = 1 / (rate * p);
    if (min < 30 || min > 90) okAcq = false;
    console.log(`| ${tier} | ${IT[id].n} | ${mons.map(k => MD[k].n).join('·')} | ${(p * 100).toFixed(2)}% | ${rate.toFixed(1)} | ${n(min)} |`);
  }
}
console.log(`\n목표 30~90분: ${okAcq ? '통과' : '미달'}\n`);

console.log('## 직업별 사냥 효율 (02 가정)\n\n| 몬스터 | Lv | 직업 | 처치(초) | 1마리당 받는 피해 | 분당 경험치 | 분당 골드 |\n|---|---|---|---|---|---|---|');
for (const b of BAND) for (const c of Object.keys(CLS) as C[]) {
  const h = hunt(c, b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true));
  console.log(`| ${MD[b.k].n} | ${b.lv} | ${CLS[c].n} | ${h.ttk.toFixed(1)} | ${Math.round(h.takenPct * 100)}% | ${n(h.xpMin)} | ${n(h.goldMin)} |`);
}

console.log('\n## 휴식 보상 (분당, 실사냥의 ' + OFFLINE.ratio * 100 + '%)\n\n| Lv | 실사냥 추정 경험치/골드 | 휴식 보상 경험치/골드 | 최대 휴식(' + OFFLINE.maxMin / 60 + '시간) 시 오르는 레벨 |\n|---|---|---|---|');
for (const lv of [1, 5, 10, 15, 20, 25, 30, 50, 100, 150, 200, 250, 300, 400, 500, 600]) {
  const x = huntXpMin(lv) * OFFLINE.ratio, gd = huntGoldMin(lv) * OFFLINE.ratio;
  let left = x * OFFLINE.maxMin, l = lv; while (left >= need(l)) { left -= need(l); l++; }
  console.log(`| ${lv} | ${n(huntXpMin(lv))} / ${n(huntGoldMin(lv))} | ${n(x)} / ${n(gd)} | +${(l - lv + left / need(l)).toFixed(1)} |`);
}

console.log('\n## 보스 (기본 공격만, 장판·소환·스킬 제외)\n\n| 보스 | 직업 | Lv | 처치(초) | 보스 평타 초당 피해 | 물약 1개 회복 | 물약 없이 버팀(초) | 필요 물약(추정) |\n|---|---|---|---|---|---|---|---|');
for (const [k, lv, w, a] of [['wyrm', 22, ['great', 6, 1], ['plate', 3, 1]], ['lich', 28, ['great', 7, 2], ['plate', 4, 2]], ['queen', 40, ['ember', 8, 2], ['tidep', 5, 2]], ['ignar', 50, ['tide', 8, 2], ['obsp', 5, 2]], ['halv', 60, ['ignw', 8, 2], ['rimep', 5, 2]], ['aurel', 70, ['rimeb', 8, 2], ['stormp', 5, 2]], ['nyx', 80, ['stormb', 8, 2], ['voidp', 5, 2]], ['elion', 90, ['voidb', 8, 2], ['starp', 5, 2]], ['orden', 100, ['starb', 8, 2], ['originp', 5, 2]], ['velas', 110, ['originb', 8, 2], ['silentp', 5, 2]], ['ashara', 120, ['silentb', 8, 2], ['flamep', 5, 2]], ['riel', 130, ['flameb', 8, 2], ['dawnp', 5, 2]], ['solen', 140, ['dawnb', 8, 2], ['sunp', 5, 2]], ['seraph', 150, ['sunb', 8, 2], ['haloa', 5, 2]], ['noera', 160, ['halob', 8, 2], ['noeraa', 5, 2]], ['iseren', 170, ['noerab', 8, 2], ['isera', 5, 2]], ['kairen', 180, ['iserb', 8, 2], ['kaira', 5, 2]], ['veyra', 190, ['kairb', 8, 2], ['veya', 5, 2]], ['orwin', 200, ['veyb', 8, 2], ['orwa', 5, 2]], ['eil', 210, ['orwb', 8, 2], ['eila', 5, 2]], ['tesra', 220, ['eilb', 8, 2], ['tesa', 5, 2]], ['urva', 230, ['tesb', 8, 2], ['urvp', 5, 2]], ['arven', 240, ['urvb', 8, 2], ['arvp', 5, 2]], ['hesrin', 250, ['arvb', 8, 2], ['hesa', 5, 2]]] as [string, number, G, G][]) {
  for (const c of Object.keys(CLS) as C[]) {
    const m = MD[k], s = calcStats(lv, c, { wep: g(w), arm: g(a) }, []), kk = CLS[c], hp = m.hp * (BOSS.hpMul[k] || 1);
    const ttk = hp / (Math.max(1, s.atk - m.def) * CRIT / kk.cd * (c === 'mage' ? BOSS.mageRes : 1)), inc = Math.max(1, m.atk - s.def) * CRIT / BOSS.melee[0] * (kk.range ? RANGED_HIT : 1);
    const pot = Math.round(s.hp * POT.redPct), needPot = Math.max(0, Math.ceil((inc * ttk - s.hp * .6) / pot));
    console.log(`| ${m.n} | ${kk.n} | ${lv} | ${Math.round(ttk)} | ${Math.round(inc)} | ${pot} | ${Math.round(s.hp / inc)} | ${needPot} |`);
  }
}
// ---- 03 2장: Lv 28→40 (가라앉은 왕도). 설계서 03-region2.md 3장, 목표 10시간 ±15%
const BAND2: Band[] = [
  { a: 28, b: 31, k: 'leech', lv: 29, w: ['ember', 6, 2], ar: ['ashen', 4, 2], acc: [['ring3', 0, 1], ['neck3', 0, 1]] },
  { a: 31, b: 34, k: 'golem', lv: 32, w: ['ember', 7, 2], ar: ['ashen', 5, 2], acc: [['ring3', 0, 1], ['neck3', 0, 1]] },
  { a: 34, b: 37, k: 'drown', lv: 35, w: ['ember', 7, 2], ar: ['tidep', 4, 1], acc: [['ring3', 0, 2], ['neck3', 0, 2]] },
  { a: 37, b: 40, k: 'priest', lv: 38, w: ['ember', 8, 2], ar: ['tidep', 5, 2], acc: [['ring4', 0, 1], ['neck4', 0, 1]] },
];
console.log('## 2장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot2 = 0;
for (const b of BAND2) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot2 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot2 / 60).toFixed(1)} |`);
}
const T2 = 10 * 60, real2 = tot2 / SIM_FACTOR, ok2 = Math.abs(real2 - T2) / T2 <= .15;
console.log(`\nLv 28→40 (실측 보정 ÷${SIM_FACTOR}): ${(real2 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok2 ? '통과' : '미달'})\n`);

// ---- 12 3장: Lv 40→50 (잿불의 근원). 설계서 12-region3.md 3장, 목표 10시간 ±15%
const BAND3: Band[] = [
  { a: 40, b: 43, k: 'scale', lv: 41, w: ['tide', 6, 2], ar: ['tidep', 5, 2], acc: [['ring4', 0, 2], ['neck4', 0, 2]] },
  { a: 43, b: 46, k: 'obsid', lv: 44, w: ['tide', 7, 2], ar: ['tidep', 6, 2], acc: [['ring5', 0, 1], ['neck5', 0, 1]] },
  { a: 46, b: 48, k: 'pilgr', lv: 47, w: ['tide', 7, 2], ar: ['obsp', 4, 1], acc: [['ring5', 0, 1], ['neck5', 0, 1]] },
  { a: 48, b: 50, k: 'pyre', lv: 49, w: ['tide', 8, 2], ar: ['obsp', 5, 2], acc: [['ring5', 0, 2], ['neck5', 0, 2]] },
];
console.log('## 3장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot3 = 0;
for (const b of BAND3) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot3 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot3 / 60).toFixed(1)} |`);
}
const real3 = tot3 / SIM_FACTOR, ok3 = Math.abs(real3 - T2) / T2 <= .15;
console.log(`\nLv 40→50 (실측 보정 ÷${SIM_FACTOR}): ${(real3 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok3 ? '통과' : '미달'})\n`);

// ---- 16 4장: Lv 50→60 (잿눈 설원). 설계서 16-region4.md 3장, 목표 10시간 ±15%
const BAND4: Band[] = [
  { a: 50, b: 52, k: 'frwolf', lv: 51, w: ['ignw', 6, 2], ar: ['obsp', 5, 2], acc: [['ring5', 0, 2], ['neck5', 0, 2]] },
  { a: 52, b: 54, k: 'frost', lv: 53, w: ['ignw', 7, 2], ar: ['obsp', 6, 2], acc: [['ring6', 0, 1], ['neck6', 0, 1]] },
  { a: 54, b: 56, k: 'yeti', lv: 55, w: ['ignw', 7, 2], ar: ['obsp', 6, 2], acc: [['ring6', 0, 1], ['neck6', 0, 1]] },
  { a: 56, b: 58, k: 'rimek', lv: 57, w: ['ignw', 8, 2], ar: ['rimep', 4, 1], acc: [['ring6', 0, 1], ['neck6', 0, 1]] },
  { a: 58, b: 60, k: 'witch', lv: 59, w: ['ignw', 8, 2], ar: ['rimep', 5, 2], acc: [['ring6', 0, 2], ['neck6', 0, 2]] },
];
console.log('## 4장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot4 = 0;
for (const b of BAND4) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot4 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot4 / 60).toFixed(1)} |`);
}
const real4 = tot4 / SIM_FACTOR, ok4 = Math.abs(real4 - T2) / T2 <= .15;
console.log(`\nLv 50→60 (실측 보정 ÷${SIM_FACTOR}): ${(real4 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok4 ? '통과' : '미달'})\n`);

// ---- 17 5장: Lv 60→70 (폭풍 절벽). 설계서 17-region5.md 3장, 목표 10시간 ±15%
const BAND5: Band[] = [
  { a: 60, b: 62, k: 'stgob', lv: 61, w: ['rimeb', 6, 2], ar: ['rimep', 5, 2], acc: [['ring6', 0, 2], ['neck6', 0, 2]] },
  { a: 62, b: 64, k: 'spark', lv: 63, w: ['rimeb', 7, 2], ar: ['rimep', 6, 2], acc: [['ring7', 0, 1], ['neck7', 0, 1]] },
  { a: 64, b: 66, k: 'stgol', lv: 65, w: ['rimeb', 7, 2], ar: ['rimep', 6, 2], acc: [['ring7', 0, 1], ['neck7', 0, 1]] },
  { a: 66, b: 68, k: 'crownk', lv: 67, w: ['rimeb', 8, 2], ar: ['stormp', 4, 1], acc: [['ring7', 0, 1], ['neck7', 0, 1]] },
  { a: 68, b: 70, k: 'herald', lv: 69, w: ['rimeb', 8, 2], ar: ['stormp', 5, 2], acc: [['ring7', 0, 2], ['neck7', 0, 2]] },
];
console.log('## 5장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot5 = 0;
for (const b of BAND5) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot5 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot5 / 60).toFixed(1)} |`);
}
const real5 = tot5 / SIM_FACTOR, ok5 = Math.abs(real5 - T2) / T2 <= .15;
console.log(`\nLv 60→70 (실측 보정 ÷${SIM_FACTOR}): ${(real5 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok5 ? '통과' : '미달'})\n`);

// ---- 20 6장: Lv 70→80 (공허 해안). 설계서 20-region6.md, 목표 10시간 ±15%
const BAND6: Band[] = [
  { a: 70, b: 72, k: 'vhound', lv: 71, w: ['stormb', 6, 2], ar: ['stormp', 5, 2], acc: [['ring7', 0, 2], ['neck7', 0, 2]] },
  { a: 72, b: 74, k: 'vwraith', lv: 73, w: ['stormb', 7, 2], ar: ['stormp', 6, 2], acc: [['ring8', 0, 1], ['neck8', 0, 1]] },
  { a: 74, b: 76, k: 'vgiant', lv: 75, w: ['stormb', 7, 2], ar: ['stormp', 6, 2], acc: [['ring8', 0, 1], ['neck8', 0, 1]] },
  { a: 76, b: 78, k: 'vknight', lv: 77, w: ['stormb', 8, 2], ar: ['voidp', 4, 1], acc: [['ring8', 0, 1], ['neck8', 0, 1]] },
  { a: 78, b: 80, k: 'oracle', lv: 79, w: ['stormb', 8, 2], ar: ['voidp', 5, 2], acc: [['ring8', 0, 2], ['neck8', 0, 2]] },
];
console.log('## 6장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot6 = 0;
for (const b of BAND6) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot6 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot6 / 60).toFixed(1)} |`);
}
const real6 = tot6 / SIM_FACTOR, ok6 = Math.abs(real6 - T2) / T2 <= .15;
console.log(`\nLv 70→80 (실측 보정 ÷${SIM_FACTOR}): ${(real6 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok6 ? '통과' : '미달'})\n`);

// ---- 21 7장: Lv 80→90 (유리 사막). 설계서 21-region7.md, 목표 10시간 ±15%
const BAND7: Band[] = [
  { a: 80, b: 82, k: 'glskel', lv: 81, w: ['voidb', 6, 2], ar: ['voidp', 5, 2], acc: [['ring8', 0, 2], ['neck8', 0, 2]] },
  { a: 82, b: 84, k: 'crystal', lv: 83, w: ['voidb', 7, 2], ar: ['voidp', 6, 2], acc: [['ring9', 0, 1], ['neck9', 0, 1]] },
  { a: 84, b: 86, k: 'mirage', lv: 85, w: ['voidb', 7, 2], ar: ['voidp', 6, 2], acc: [['ring9', 0, 1], ['neck9', 0, 1]] },
  { a: 86, b: 88, k: 'starkn', lv: 87, w: ['voidb', 8, 2], ar: ['starp', 4, 1], acc: [['ring9', 0, 1], ['neck9', 0, 1]] },
  { a: 88, b: 90, k: 'astro', lv: 89, w: ['voidb', 8, 2], ar: ['starp', 5, 2], acc: [['ring9', 0, 2], ['neck9', 0, 2]] },
];
console.log('## 7장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot7 = 0;
for (const b of BAND7) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot7 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot7 / 60).toFixed(1)} |`);
}
const real7 = tot7 / SIM_FACTOR, ok7 = Math.abs(real7 - T2) / T2 <= .15;
console.log(`\nLv 80→90 (실측 보정 ÷${SIM_FACTOR}): ${(real7 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok7 ? '통과' : '미달'})\n`);

// ---- 23 8장: Lv 90→100 (잿하늘 고원). 설계서 23-region8.md, 목표 10시간 ±15%
const BAND8: Band[] = [
  { a: 90, b: 92, k: 'ashwg', lv: 91, w: ['starb', 6, 2], ar: ['starp', 5, 2], acc: [['ring9', 0, 2], ['neck9', 0, 2]] },
  { a: 92, b: 94, k: 'cinder', lv: 93, w: ['starb', 7, 2], ar: ['starp', 6, 2], acc: [['ring10', 0, 1], ['neck10', 0, 1]] },
  { a: 94, b: 96, k: 'husk', lv: 95, w: ['starb', 7, 2], ar: ['starp', 6, 2], acc: [['ring10', 0, 1], ['neck10', 0, 1]] },
  { a: 96, b: 98, k: 'crowng', lv: 97, w: ['starb', 8, 2], ar: ['originp', 4, 1], acc: [['ring10', 0, 1], ['neck10', 0, 1]] },
  { a: 98, b: 100, k: 'seer', lv: 99, w: ['starb', 8, 2], ar: ['originp', 5, 2], acc: [['ring10', 0, 2], ['neck10', 0, 2]] },
];
console.log('## 8장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot8 = 0;
for (const b of BAND8) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot8 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot8 / 60).toFixed(1)} |`);
}
const real8 = tot8 / SIM_FACTOR, ok8 = Math.abs(real8 - T2) / T2 <= .15;
console.log(`\nLv 90→100 (실측 보정 ÷${SIM_FACTOR}): ${(real8 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok8 ? '통과' : '미달'})\n`);

// ---- 35 9장: Lv 100→110 (재빛 해협). 설계서 35-region9.md, 표 기준 10시간 ±15% (실측은 약 8시간, 33)
const BAND9: Band[] = [
  { a: 100, b: 102, k: 'ashhd', lv: 101, w: ['originb', 6, 2], ar: ['originp', 5, 2], acc: [['ring10', 0, 2], ['neck10', 0, 2]] },
  { a: 102, b: 104, k: 'saltw', lv: 103, w: ['originb', 7, 2], ar: ['originp', 6, 2], acc: [['ring11', 0, 1], ['neck11', 0, 1]] },
  { a: 104, b: 106, k: 'reefg', lv: 105, w: ['originb', 7, 2], ar: ['originp', 6, 2], acc: [['ring11', 0, 1], ['neck11', 0, 1]] },
  { a: 106, b: 108, k: 'silkn', lv: 107, w: ['originb', 8, 2], ar: ['silentp', 4, 1], acc: [['ring11', 0, 1], ['neck11', 0, 1]] },
  { a: 108, b: 110, k: 'keeper', lv: 109, w: ['originb', 8, 2], ar: ['silentp', 5, 2], acc: [['ring11', 0, 2], ['neck11', 0, 2]] },
];
console.log('## 9장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot9 = 0;
for (const b of BAND9) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot9 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot9 / 60).toFixed(1)} |`);
}
const real9 = tot9 / SIM_FACTOR, ok9 = Math.abs(real9 - T2) / T2 <= .15;
console.log(`\nLv 100→110 (실측 보정 ÷${SIM_FACTOR}): ${(real9 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok9 ? '통과' : '미달'})\n`);

// ---- 36 10장: Lv 110→120 (부서진 하늘길). 설계서 36-region10.md
const BAND10: Band[] = [
  { a: 110, b: 112, k: 'skyhk', lv: 111, w: ['silentb', 6, 2], ar: ['silentp', 5, 2], acc: [['ring11', 0, 2], ['neck11', 0, 2]] },
  { a: 112, b: 114, k: 'emberw', lv: 113, w: ['silentb', 7, 2], ar: ['silentp', 6, 2], acc: [['ring12', 0, 1], ['neck12', 0, 1]] },
  { a: 114, b: 116, k: 'skygol', lv: 115, w: ['silentb', 7, 2], ar: ['silentp', 6, 2], acc: [['ring12', 0, 1], ['neck12', 0, 1]] },
  { a: 116, b: 118, k: 'flamek', lv: 117, w: ['silentb', 8, 2], ar: ['flamep', 4, 1], acc: [['ring12', 0, 1], ['neck12', 0, 1]] },
  { a: 118, b: 120, k: 'pyrem', lv: 119, w: ['silentb', 8, 2], ar: ['flamep', 5, 2], acc: [['ring12', 0, 2], ['neck12', 0, 2]] },
];
console.log('## 10장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot10 = 0;
for (const b of BAND10) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot10 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot10 / 60).toFixed(1)} |`);
}
const real10 = tot10 / SIM_FACTOR, ok10 = Math.abs(real10 - T2) / T2 <= .15;
console.log(`\nLv 110→120 (실측 보정 ÷${SIM_FACTOR}): ${(real10 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok10 ? '통과' : '미달'})\n`);

// ---- 47 11장: Lv 120→130 (불씨의 정원). 설계서 47-region11.md
const BAND11: Band[] = [
  { a: 120, b: 122, k: 'embrg', lv: 121, w: ['flameb', 6, 2], ar: ['flamep', 5, 2], acc: [['ring12', 0, 2], ['neck12', 0, 2]] },
  { a: 122, b: 124, k: 'dawnw', lv: 123, w: ['flameb', 7, 2], ar: ['flamep', 6, 2], acc: [['ring13', 0, 1], ['neck13', 0, 1]] },
  { a: 124, b: 126, k: 'ashtr', lv: 125, w: ['flameb', 7, 2], ar: ['flamep', 6, 2], acc: [['ring13', 0, 1], ['neck13', 0, 1]] },
  { a: 126, b: 128, k: 'dawnk', lv: 127, w: ['flameb', 8, 2], ar: ['dawnp', 4, 1], acc: [['ring13', 0, 1], ['neck13', 0, 1]] },
  { a: 128, b: 130, k: 'choir', lv: 129, w: ['flameb', 8, 2], ar: ['dawnp', 5, 2], acc: [['ring13', 0, 2], ['neck13', 0, 2]] },
];
console.log('## 11장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot11 = 0;
for (const b of BAND11) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot11 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot11 / 60).toFixed(1)} |`);
}
const real11 = tot11 / SIM_FACTOR, ok11 = Math.abs(real11 - T2) / T2 <= .15;
console.log(`\nLv 120→130 (실측 보정 ÷${SIM_FACTOR}): ${(real11 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok11 ? '통과' : '미달'})\n`);

// ---- 48 12장: Lv 130→140 (빛바랜 성벽 길). 설계서 48-region12.md
const BAND12: Band[] = [
  { a: 130, b: 132, k: 'lightb', lv: 131, w: ['dawnb', 6, 2], ar: ['dawnp', 5, 2], acc: [['ring13', 0, 2], ['neck13', 0, 2]] },
  { a: 132, b: 134, k: 'sunw', lv: 133, w: ['dawnb', 7, 2], ar: ['dawnp', 6, 2], acc: [['ring14', 0, 1], ['neck14', 0, 1]] },
  { a: 134, b: 136, k: 'brgol', lv: 135, w: ['dawnb', 7, 2], ar: ['dawnp', 6, 2], acc: [['ring14', 0, 1], ['neck14', 0, 1]] },
  { a: 136, b: 138, k: 'dawng', lv: 137, w: ['dawnb', 8, 2], ar: ['sunp', 4, 1], acc: [['ring14', 0, 1], ['neck14', 0, 1]] },
  { a: 138, b: 140, k: 'sunpr', lv: 139, w: ['dawnb', 8, 2], ar: ['sunp', 5, 2], acc: [['ring14', 0, 2], ['neck14', 0, 2]] },
];
console.log('## 12장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot12 = 0;
for (const b of BAND12) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot12 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot12 / 60).toFixed(1)} |`);
}
const real12 = tot12 / SIM_FACTOR, ok12 = Math.abs(real12 - T2) / T2 <= .15;
console.log(`\nLv 130→140 (실측 보정 ÷${SIM_FACTOR}): ${(real12 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok12 ? '통과' : '미달'})\n`);

// ---- 58 13장: Lv 140→150 (빛고리 고원). 설계서 58-region13.md
const BAND13: Band[] = [
  { a: 140, b: 142, k: 'halow', lv: 141, w: ['sunb', 6, 2], ar: ['sunp', 5, 2], acc: [['ring14', 0, 2], ['neck14', 0, 2]] },
  { a: 142, b: 144, k: 'mistw', lv: 143, w: ['sunb', 7, 2], ar: ['sunp', 6, 2], acc: [['ring15', 0, 1], ['neck15', 0, 1]] },
  { a: 144, b: 146, k: 'crgol', lv: 145, w: ['sunb', 7, 2], ar: ['sunp', 6, 2], acc: [['ring15', 0, 1], ['neck15', 0, 1]] },
  { a: 146, b: 148, k: 'halok', lv: 147, w: ['sunb', 8, 2], ar: ['haloa', 4, 1], acc: [['ring15', 0, 1], ['neck15', 0, 1]] },
  { a: 148, b: 150, k: 'halopr', lv: 149, w: ['sunb', 8, 2], ar: ['haloa', 5, 2], acc: [['ring15', 0, 2], ['neck15', 0, 2]] },
];
console.log('## 13장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot13 = 0;
for (const b of BAND13) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot13 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot13 / 60).toFixed(1)} |`);
}
const real13 = tot13 / SIM_FACTOR, ok13 = Math.abs(real13 - T2) / T2 <= .15;
console.log(`\nLv 140→150 (실측 보정 ÷${SIM_FACTOR}): ${(real13 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok13 ? '통과' : '미달'})\n`);

// ---- 60 14장: Lv 150→160 (운해의 계단). 설계서 60-region14.md
const BAND14: Band[] = [
  { a: 150, b: 152, k: 'cloudw', lv: 151, w: ['halob', 6, 2], ar: ['haloa', 5, 2], acc: [['ring15', 0, 2], ['neck15', 0, 2]] },
  { a: 152, b: 154, k: 'ringw', lv: 153, w: ['halob', 7, 2], ar: ['haloa', 6, 2], acc: [['ring16', 0, 1], ['neck16', 0, 1]] },
  { a: 154, b: 156, k: 'clgol', lv: 155, w: ['halob', 7, 2], ar: ['haloa', 6, 2], acc: [['ring16', 0, 1], ['neck16', 0, 1]] },
  { a: 156, b: 158, k: 'apexk', lv: 157, w: ['halob', 8, 2], ar: ['noeraa', 4, 1], acc: [['ring16', 0, 1], ['neck16', 0, 1]] },
  { a: 158, b: 160, k: 'weaver', lv: 159, w: ['halob', 8, 2], ar: ['noeraa', 5, 2], acc: [['ring16', 0, 2], ['neck16', 0, 2]] },
];
console.log('## 14장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot14 = 0;
for (const b of BAND14) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot14 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot14 / 60).toFixed(1)} |`);
}
const real14 = tot14 / SIM_FACTOR, ok14 = Math.abs(real14 - T2) / T2 <= .15;
console.log(`\nLv 150→160 (실측 보정 ÷${SIM_FACTOR}): ${(real14 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok14 ? '통과' : '미달'})\n`);

// ---- 74 15장: Lv 160→170 (떠도는 하늘섬). 설계서 74-region15.md
const BAND15: Band[] = [
  { a: 160, b: 162, k: 'isleh', lv: 161, w: ['noerab', 6, 2], ar: ['noeraa', 5, 2], acc: [['ring16', 0, 2], ['neck16', 0, 2]] },
  { a: 162, b: 164, k: 'driftw', lv: 163, w: ['noerab', 7, 2], ar: ['noeraa', 6, 2], acc: [['ring17', 0, 1], ['neck17', 0, 1]] },
  { a: 164, b: 166, k: 'islgol', lv: 165, w: ['noerab', 7, 2], ar: ['noeraa', 6, 2], acc: [['ring17', 0, 1], ['neck17', 0, 1]] },
  { a: 166, b: 168, k: 'gatek', lv: 167, w: ['noerab', 8, 2], ar: ['isera', 4, 1], acc: [['ring17', 0, 1], ['neck17', 0, 1]] },
  { a: 168, b: 170, k: 'farsr', lv: 169, w: ['noerab', 8, 2], ar: ['isera', 5, 2], acc: [['ring17', 0, 2], ['neck17', 0, 2]] },
];
console.log('## 15장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot15 = 0;
for (const b of BAND15) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot15 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot15 / 60).toFixed(1)} |`);
}
const real15 = tot15 / SIM_FACTOR, ok15 = Math.abs(real15 - T2) / T2 <= .15;
console.log(`\nLv 160→170 (실측 보정 ÷${SIM_FACTOR}): ${(real15 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok15 ? '통과' : '미달'})\n`);

// ---- 76 16장: Lv 170→180 (잿빛 왕관의 들). 설계서 76-region16.md
const BAND16: Band[] = [
  { a: 170, b: 172, k: 'ashcr', lv: 171, w: ['iserb', 6, 2], ar: ['isera', 5, 2], acc: [['ring17', 0, 2], ['neck17', 0, 2]] },
  { a: 172, b: 174, k: 'crownw', lv: 173, w: ['iserb', 7, 2], ar: ['isera', 6, 2], acc: [['ring18', 0, 1], ['neck18', 0, 1]] },
  { a: 174, b: 176, k: 'ashgnt', lv: 175, w: ['iserb', 7, 2], ar: ['isera', 6, 2], acc: [['ring18', 0, 1], ['neck18', 0, 1]] },
  { a: 176, b: 178, k: 'kaigd', lv: 177, w: ['iserb', 8, 2], ar: ['kaira', 4, 1], acc: [['ring18', 0, 1], ['neck18', 0, 1]] },
  { a: 178, b: 180, k: 'ashsg', lv: 179, w: ['iserb', 8, 2], ar: ['kaira', 5, 2], acc: [['ring18', 0, 2], ['neck18', 0, 2]] },
];
console.log('## 16장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot16 = 0;
for (const b of BAND16) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot16 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot16 / 60).toFixed(1)} |`);
}
const real16 = tot16 / SIM_FACTOR, ok16 = Math.abs(real16 - T2) / T2 <= .15;
console.log(`\nLv 170→180 (실측 보정 ÷${SIM_FACTOR}): ${(real16 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok16 ? '통과' : '미달'})\n`);

// ---- 82 17장: Lv 180→190 (잿풀 골짜기). 설계서 82-region17.md
const BAND17: Band[] = [
  { a: 180, b: 182, k: 'sprtw', lv: 181, w: ['kairb', 6, 2], ar: ['kaira', 5, 2], acc: [['ring18', 0, 2], ['neck18', 0, 2]] },
  { a: 182, b: 184, k: 'rootw', lv: 183, w: ['kairb', 7, 2], ar: ['kaira', 6, 2], acc: [['ring19', 0, 1], ['neck19', 0, 1]] },
  { a: 184, b: 186, k: 'mossg', lv: 185, w: ['kairb', 7, 2], ar: ['kaira', 6, 2], acc: [['ring19', 0, 1], ['neck19', 0, 1]] },
  { a: 186, b: 188, k: 'rootk', lv: 187, w: ['kairb', 8, 2], ar: ['veya', 4, 1], acc: [['ring19', 0, 1], ['neck19', 0, 1]] },
  { a: 188, b: 190, k: 'seedp', lv: 189, w: ['kairb', 8, 2], ar: ['veya', 5, 2], acc: [['ring19', 0, 2], ['neck19', 0, 2]] },
];
console.log('## 17장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot17 = 0;
for (const b of BAND17) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot17 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot17 / 60).toFixed(1)} |`);
}
const real17 = tot17 / SIM_FACTOR, ok17 = Math.abs(real17 - T2) / T2 <= .15;
console.log(`\nLv 180→190 (실측 보정 ÷${SIM_FACTOR}): ${(real17 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok17 ? '통과' : '미달'})\n`);

// ---- 90 18장: Lv 190→200 (첫 잎의 숲). 설계서 90-region18.md
const BAND18: Band[] = [
  { a: 190, b: 192, k: 'leafw', lv: 191, w: ['veyb', 6, 2], ar: ['veya', 5, 2], acc: [['ring19', 0, 2], ['neck19', 0, 2]] },
  { a: 192, b: 194, k: 'thornw', lv: 193, w: ['veyb', 7, 2], ar: ['veya', 6, 2], acc: [['ring20', 0, 1], ['neck20', 0, 1]] },
  { a: 194, b: 196, k: 'barkg', lv: 195, w: ['veyb', 7, 2], ar: ['veya', 6, 2], acc: [['ring20', 0, 1], ['neck20', 0, 1]] },
  { a: 196, b: 198, k: 'seedk', lv: 197, w: ['veyb', 8, 2], ar: ['orwa', 4, 1], acc: [['ring20', 0, 1], ['neck20', 0, 1]] },
  { a: 198, b: 200, k: 'leafpr', lv: 199, w: ['veyb', 8, 2], ar: ['orwa', 5, 2], acc: [['ring20', 0, 2], ['neck20', 0, 2]] },
];
console.log('## 18장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot18 = 0;
for (const b of BAND18) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot18 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot18 / 60).toFixed(1)} |`);
}
const real18 = tot18 / SIM_FACTOR, ok18 = Math.abs(real18 - T2) / T2 <= .15;
console.log(`\nLv 190→200 (실측 보정 ÷${SIM_FACTOR}): ${(real18 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok18 ? '통과' : '미달'})\n`);

// ---- 98 19장: Lv 200→210 (바람 잎 고원). 설계서 98-region19.md
const BAND19: Band[] = [
  { a: 200, b: 202, k: 'windw', lv: 201, w: ['orwb', 6, 2], ar: ['orwa', 5, 2], acc: [['ring20', 0, 2], ['neck20', 0, 2]] },
  { a: 202, b: 204, k: 'galew', lv: 203, w: ['orwb', 7, 2], ar: ['orwa', 6, 2], acc: [['ring21', 0, 1], ['neck21', 0, 1]] },
  { a: 204, b: 206, k: 'cliffg', lv: 205, w: ['orwb', 7, 2], ar: ['orwa', 6, 2], acc: [['ring21', 0, 1], ['neck21', 0, 1]] },
  { a: 206, b: 208, k: 'windk', lv: 207, w: ['orwb', 8, 2], ar: ['eila', 4, 1], acc: [['ring21', 0, 1], ['neck21', 0, 1]] },
  { a: 208, b: 210, k: 'windpr', lv: 209, w: ['orwb', 8, 2], ar: ['eila', 5, 2], acc: [['ring21', 0, 2], ['neck21', 0, 2]] },
];
console.log('## 19장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot19 = 0;
for (const b of BAND19) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot19 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot19 / 60).toFixed(1)} |`);
}
const real19 = tot19 / SIM_FACTOR, ok19 = Math.abs(real19 - T2) / T2 <= .15;
console.log(`\nLv 200→210 (실측 보정 ÷${SIM_FACTOR}): ${(real19 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok19 ? '통과' : '미달'})\n`);

// ---- 107 20장: Lv 210→220 (구름 바람 협곡). 설계서 107-region20.md
const BAND20: Band[] = [
  { a: 210, b: 212, k: 'stormw', lv: 211, w: ['eilb', 6, 2], ar: ['eila', 5, 2], acc: [['ring21', 0, 2], ['neck21', 0, 2]] },
  { a: 212, b: 214, k: 'squallw', lv: 213, w: ['eilb', 7, 2], ar: ['eila', 6, 2], acc: [['ring22', 0, 1], ['neck22', 0, 1]] },
  { a: 214, b: 216, k: 'canyg', lv: 215, w: ['eilb', 7, 2], ar: ['eila', 6, 2], acc: [['ring22', 0, 1], ['neck22', 0, 1]] },
  { a: 216, b: 218, k: 'gustk', lv: 217, w: ['eilb', 8, 2], ar: ['tesa', 4, 1], acc: [['ring22', 0, 1], ['neck22', 0, 1]] },
  { a: 218, b: 220, k: 'gustpr', lv: 219, w: ['eilb', 8, 2], ar: ['tesa', 5, 2], acc: [['ring22', 0, 2], ['neck22', 0, 2]] },
];
console.log('## 20장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot20 = 0;
for (const b of BAND20) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot20 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot20 / 60).toFixed(1)} |`);
}
const real20 = tot20 / SIM_FACTOR, ok20 = Math.abs(real20 - T2) / T2 <= .15;
console.log(`\nLv 210→220 (실측 보정 ÷${SIM_FACTOR}): ${(real20 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok20 ? '통과' : '미달'})\n`);

// ---- 115 21장: Lv 220→230 (번개 구름 고개). 설계서 115-region21.md
const BAND21: Band[] = [
  { a: 220, b: 222, k: 'sparkw', lv: 221, w: ['tesb', 6, 2], ar: ['tesa', 5, 2], acc: [['ring22', 0, 2], ['neck22', 0, 2]] },
  { a: 222, b: 224, k: 'thunsh', lv: 223, w: ['tesb', 7, 2], ar: ['tesa', 6, 2], acc: [['ring23', 0, 1], ['neck23', 0, 1]] },
  { a: 224, b: 226, k: 'passg', lv: 225, w: ['tesb', 7, 2], ar: ['tesa', 6, 2], acc: [['ring23', 0, 1], ['neck23', 0, 1]] },
  { a: 226, b: 228, k: 'thunk', lv: 227, w: ['tesb', 8, 2], ar: ['urvp', 4, 1], acc: [['ring23', 0, 1], ['neck23', 0, 1]] },
  { a: 228, b: 230, k: 'thunpr', lv: 229, w: ['tesb', 8, 2], ar: ['urvp', 5, 2], acc: [['ring23', 0, 2], ['neck23', 0, 2]] },
];
console.log('## 21장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot21 = 0;
for (const b of BAND21) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot21 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot21 / 60).toFixed(1)} |`);
}
const real21 = tot21 / SIM_FACTOR, ok21 = Math.abs(real21 - T2) / T2 <= .15;
console.log(`\nLv 220→230 (실측 보정 ÷${SIM_FACTOR}): ${(real21 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok21 ? '통과' : '미달'})\n`);

// ---- 122 22장: Lv 230→240 (맑은 하늘 들판). 설계서 122-region22.md
const BAND22: Band[] = [
  { a: 230, b: 232, k: 'skyw', lv: 231, w: ['urvb', 6, 2], ar: ['urvp', 5, 2], acc: [['ring23', 0, 2], ['neck23', 0, 2]] },
  { a: 232, b: 234, k: 'clrsh', lv: 233, w: ['urvb', 7, 2], ar: ['urvp', 6, 2], acc: [['ring24', 0, 1], ['neck24', 0, 1]] },
  { a: 234, b: 236, k: 'meadg', lv: 235, w: ['urvb', 7, 2], ar: ['urvp', 6, 2], acc: [['ring24', 0, 1], ['neck24', 0, 1]] },
  { a: 236, b: 238, k: 'skyk', lv: 237, w: ['urvb', 8, 2], ar: ['arvp', 4, 1], acc: [['ring24', 0, 1], ['neck24', 0, 1]] },
  { a: 238, b: 240, k: 'skypr', lv: 239, w: ['urvb', 8, 2], ar: ['arvp', 5, 2], acc: [['ring24', 0, 2], ['neck24', 0, 2]] },
];
console.log('## 22장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot22 = 0;
for (const b of BAND22) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot22 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot22 / 60).toFixed(1)} |`);
}
const real22 = tot22 / SIM_FACTOR, ok22 = Math.abs(real22 - T2) / T2 <= .15;
console.log(`\nLv 230→240 (실측 보정 ÷${SIM_FACTOR}): ${(real22 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok22 ? '통과' : '미달'})\n`);

// ---- 198 23장: Lv 240→250 (노을 갈대 벌판). 설계서 198-region23.md
const BAND23: Band[] = [
  { a: 240, b: 242, k: 'duskf', lv: 241, w: ['arvb', 6, 2], ar: ['arvp', 5, 2], acc: [['ring24', 0, 2], ['neck24', 0, 2]] },
  { a: 242, b: 244, k: 'lanmo', lv: 243, w: ['arvb', 7, 2], ar: ['arvp', 6, 2], acc: [['ring25', 0, 1], ['neck25', 0, 1]] },
  { a: 244, b: 246, k: 'reedg', lv: 245, w: ['arvb', 7, 2], ar: ['arvp', 6, 2], acc: [['ring25', 0, 1], ['neck25', 0, 1]] },
  { a: 246, b: 248, k: 'lantk', lv: 247, w: ['arvb', 8, 2], ar: ['hesa', 4, 1], acc: [['ring25', 0, 1], ['neck25', 0, 1]] },
  { a: 248, b: 250, k: 'lantp', lv: 249, w: ['arvb', 8, 2], ar: ['hesa', 5, 2], acc: [['ring25', 0, 2], ['neck25', 0, 2]] },
];
console.log('## 23장 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치 | 처치 초 | 받는 피해(체력%) | 소요 분 | 누적 시간 |');
console.log('|---|---|---|---|---|---|---|---|');
let tot23 = 0;
for (const b of BAND23) {
  const h = hunt('knight', b.k, b.lv, eqNew(b), expectedCol(bandTier(b), true)), nd = sumNeed(need, b.a, b.b);
  tot23 += nd / h.xpMin;
  console.log(`| ${b.a}→${b.b} | ${MD[b.k].n} | ${n(h.xpMin)} | ${n(nd)} | ${h.ttk.toFixed(1)} | ${(h.takenPct * 100).toFixed(0)}% | ${n(nd / h.xpMin)} | ${(tot23 / 60).toFixed(1)} |`);
}
const real23 = tot23 / SIM_FACTOR, ok23 = Math.abs(real23 - T2) / T2 <= .15;
console.log(`\nLv 240→250 (실측 보정 ÷${SIM_FACTOR}): ${(real23 / 60).toFixed(1)}시간 (목표 ${T2 / 60}시간 ±15%: ${ok23 ? '통과' : '미달'})\n`);

if (process.argv.includes('--check') && !(okLv && okUp && okAcq && ok2 && ok3 && ok4 && ok5 && ok6 && ok7 && ok8 && ok9 && ok10 && ok11 && ok12 && ok13 && ok14 && ok15 && ok16 && ok17 && ok18 && ok19 && ok20 && ok21 && ok22 && ok23)) process.exit(1);

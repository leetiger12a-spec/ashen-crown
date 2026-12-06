// 밸런스 기준표 계산기: npm run balance
// 게임 코드의 수치(src/data/*.ts)를 직접 읽어 계산한다. 가정은 docs/design/01-balance.md 0장 참고.
import { MD, IT } from '../src/data/defs.ts';
import { CLS, GRADE } from '../src/data/content.ts';
import { need, needV0, POT, OFFLINE, BOSS, SIM_FACTOR, huntXpMin, huntGoldMin } from '../src/data/balance.ts';

type Gear = [string, number, number];   // [아이템, 강화, 등급]
type C = keyof typeof CLS;
const MOVE = 3;          // 마리당 이동·줍기(초) 가정
const RANGED_HIT = .4;   // 원거리 직업이 받는 피해 비율 가정
const CRIT = 1.06;       // 치명타 10% × 1.6 평균 배율

function stat(c: C, lv: number, w: Gear, a: Gear) {
  const k = CLS[c];
  const atk = (6 + lv * 2.2 + IT[w[0]].atk! * GRADE[w[2]].m + w[1] * 2) * k.atk;
  const def = (lv * .6 + IT[a[0]].def! * GRADE[a[2]].m + a[1] * 1.5) * k.def;
  return { atk, def, hp: Math.round((80 + lv * 22) * k.hp), cd: k.cd, ranged: !!k.range };
}
function hunt(c: C, key: string, lv: number, w: Gear, a: Gear) {
  const m = MD[key], s = stat(c, lv, w, a);
  const hits = Math.ceil(m.hp / (Math.max(1, s.atk - m.def) * CRIT)), ttk = hits * s.cd;
  const taken = Math.max(1, m.atk - s.def) * CRIT * (ttk / 1.4) * (s.ranged ? RANGED_HIT : 1);
  const per = ttk + MOVE;
  return { ttk, takenPct: taken / s.hp, xpMin: m.xp * 60 / per, goldMin: (m.gd[0] + m.gd[1]) / 2 * 60 / per };
}

// 레벨 구간별 사냥터 · 장비 (설계서 1-2와 동일)
const BAND: [number, number, string, number, Gear, Gear][] = [
  [1, 3, 'rat', 3, ['dagger', 0, 0], ['leather', 0, 0]], [3, 6, 'rat', 4, ['dagger', 0, 0], ['leather', 0, 0]],
  [6, 9, 'wolf', 7, ['sword', 0, 0], ['leather', 2, 0]], [9, 12, 'gob', 10, ['sword', 2, 0], ['leather', 3, 0]],
  [12, 15, 'skel', 13, ['sword', 4, 1], ['chain', 2, 0]], [15, 18, 'wraith', 16, ['great', 3, 1], ['chain', 3, 0]],
  [18, 21, 'imp', 19, ['great', 4, 1], ['chain', 4, 1]], [21, 24, 'ghoul', 22, ['great', 6, 1], ['plate', 3, 1]],
  [24, 28, 'dknight', 25, ['great', 6, 2], ['plate', 4, 1]],
];
const sumNeed = (f: (l: number) => number, a: number, b: number) => { let t = 0; for (let l = a; l < b; l++) t += f(l); return t; };
const n = (v: number) => Math.round(v).toLocaleString('en-US');

console.log('## 레벨업 소요 (기사, 스킬 제외)\n');
console.log('| 구간 | 사냥터 | 분당 경험치 | 필요 경험치(이전→현재) | 소요 분(이전→현재) | 누적 시간 |');
console.log('|---|---|---|---|---|---|');
let tot = 0, tot0 = 0;
for (const [a, b, k, lv, w, ar] of BAND) {
  const h = hunt('knight', k, lv, w, ar), n0 = sumNeed(needV0, a, b), n1 = sumNeed(need, a, b);
  tot0 += n0 / h.xpMin; tot += n1 / h.xpMin;
  console.log(`| ${a}→${b} | ${MD[k].n} | ${n(h.xpMin)} | ${n(n0)}→${n(n1)} | ${n(n0 / h.xpMin)}→${n(n1 / h.xpMin)} | ${(tot / 60).toFixed(1)} |`);
}
const TARGET = 8 * 60, real = tot / SIM_FACTOR, okLv = Math.abs(real - TARGET) / TARGET <= .15;
console.log(`\nLv 28 도달 (계산값, 스킬 제외): 이전 ${(tot0 / 60).toFixed(1)}시간 → 현재 ${(tot / 60).toFixed(1)}시간`);
console.log(`Lv 28 도달 (실측 보정 ÷${SIM_FACTOR}): 이전 ${(tot0 / SIM_FACTOR / 60).toFixed(1)}시간 → 현재 ${(real / 60).toFixed(1)}시간 (목표 ${TARGET / 60}시간 ±15%: ${okLv ? '통과' : '미달'})\n`);

console.log('## 직업별 사냥 효율 (현재 수치)\n\n| 몬스터 | Lv | 직업 | 처치(초) | 1마리당 받는 피해 | 분당 경험치 | 분당 골드 |\n|---|---|---|---|---|---|---|');
for (const [, , k, lv, w, a] of BAND) for (const c of Object.keys(CLS) as C[]) {
  const h = hunt(c, k, lv, w, a);
  console.log(`| ${MD[k].n} | ${lv} | ${CLS[c].n} | ${h.ttk.toFixed(1)} | ${Math.round(h.takenPct * 100)}% | ${n(h.xpMin)} | ${n(h.goldMin)} |`);
}

console.log('\n## 휴식 보상 (분당, 실사냥의 ' + OFFLINE.ratio * 100 + '%)\n\n| Lv | 실사냥 추정 경험치/골드 | 휴식 보상 경험치/골드 | 최대 휴식(' + OFFLINE.maxMin / 60 + '시간) 시 오르는 레벨 |\n|---|---|---|---|');
for (const lv of [5, 10, 15, 20, 25]) {
  const x = huntXpMin(lv) * OFFLINE.ratio, g = huntGoldMin(lv) * OFFLINE.ratio;
  let left = x * OFFLINE.maxMin, l = lv; while (left >= need(l)) { left -= need(l); l++; }
  console.log(`| ${lv} | ${n(huntXpMin(lv))} / ${n(huntGoldMin(lv))} | ${n(x)} / ${n(g)} | +${(l - lv + left / need(l)).toFixed(1)} |`);
}

console.log('\n## 보스 (기본 공격만, 장판·소환·스킬 제외)\n\n| 보스 | 직업 | Lv | 처치(초) | 보스 평타 초당 피해 | 물약 1개 회복 | 물약 없이 버팀(초) | 필요 물약(추정) |\n|---|---|---|---|---|---|---|---|');
for (const [k, lv, w, a] of [['wyrm', 22, ['great', 6, 1], ['plate', 3, 1]], ['lich', 28, ['great', 7, 2], ['plate', 4, 2]]] as [string, number, Gear, Gear][]) {
  for (const c of Object.keys(CLS) as C[]) {
    const m = MD[k], s = stat(c, lv, w, a), hp = m.hp * (BOSS.hpMul[k] || 1);
    const ttk = hp / (Math.max(1, s.atk - m.def) * CRIT / s.cd), inc = Math.max(1, m.atk - s.def) * CRIT / BOSS.melee[0] * (s.ranged ? RANGED_HIT : 1);
    const pot = Math.round(s.hp * POT.redPct), needPot = Math.max(0, Math.ceil((inc * ttk - s.hp * .6) / pot));
    console.log(`| ${m.n} | ${CLS[c].n} | ${lv} | ${Math.round(ttk)} | ${Math.round(inc)} | ${pot} | ${Math.round(s.hp / inc)} | ${needPot} |`);
  }
}
if (process.argv.includes('--check') && !okLv) process.exit(1);

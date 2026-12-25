// 보스 시뮬레이션(08 직업 밸런스): 직업 4 × 보스 3, 실제 게임 로직으로 자동 전투 → 처치 시간·물약 사용·사망
// 장비 가정은 tools/balance.ts 보스 표와 같다. 사용: npm run build && node tests/sim/boss.ts   (환경 변수 N=시행 횟수, 기본 3)
import { CLS } from '../../src/data/content.ts';
import { MD, IT, CPOT } from '../../src/data/defs.ts';
import { startServer, stopServer, launch, open, saveOf, formSave } from '../e2e/helpers.ts';

type G = [string, number, number];
const BOSSES: [string, number, G, G][] = [['wyrm', 22, ['great', 6, 1], ['plate', 3, 1]], ['lich', 28, ['great', 7, 2], ['plate', 4, 2]], ['queen', 40, ['ember', 8, 2], ['tidep', 5, 2]], ['ignar', 50, ['tide', 8, 2], ['obsp', 5, 2]], ['halv', 60, ['ignw', 8, 2], ['rimep', 5, 2]], ['aurel', 70, ['rimeb', 8, 2], ['stormp', 5, 2]], ['nyx', 80, ['stormb', 8, 2], ['voidp', 5, 2]], ['elion', 90, ['voidb', 8, 2], ['starp', 5, 2]], ['orden', 100, ['starb', 8, 2], ['originp', 5, 2]], ['velas', 110, ['originb', 8, 2], ['silentp', 5, 2]], ['ashara', 120, ['silentb', 8, 2], ['flamep', 5, 2]], ['riel', 130, ['flameb', 8, 2], ['dawnp', 5, 2]], ['solen', 140, ['dawnb', 8, 2], ['sunp', 5, 2]], ['seraph', 150, ['sunb', 8, 2], ['haloa', 5, 2]], ['noera', 160, ['halob', 8, 2], ['noeraa', 5, 2]], ['iseren', 170, ['noerab', 8, 2], ['isera', 5, 2]], ['kairen', 180, ['iserb', 8, 2], ['kaira', 5, 2]], ['veyra', 190, ['kairb', 8, 2], ['veya', 5, 2]], ['orwin', 200, ['veyb', 8, 2], ['orwa', 5, 2]], ['eil', 210, ['orwb', 8, 2], ['eila', 5, 2]], ['tesra', 220, ['eilb', 8, 2], ['tesa', 5, 2]], ['urva', 230, ['tesb', 8, 2], ['urvp', 5, 2]], ['arven', 240, ['urvb', 8, 2], ['arvp', 5, 2]], ['hesrin', 250, ['arvb', 8, 2], ['hesa', 5, 2]]];
// 14c 가속 A/B: HASTE=0(없음) · 1(1단 상시) · 2(1단+직업 2단 상시)
const HST = +(process.env.HASTE || 0), bufsOf = (cls: string): Record<string, number> => HST ? { h1: 1e5, ...(HST > 1 ? { [IT[CPOT[cls]].buf!]: 1e5 } : {}) } : {};
const RAIDM = !!process.env.RAID;   // RAID=1: 39 주간 레이드판으로 (제한 600초)
const BEAM = !!process.env.BEACON, HARDM = !!process.env.HARD;   // HARD=1: 18 보스 하드 모드판으로 (제한 360초, 101)   // BEACON=1: 68 봉화 보스판으로 (제한 300초)
const N = +(process.env.N || 3), LIMIT = RAIDM ? 600 : HARDM ? 360 : 300, ONLY = process.env.ONLY?.split(','), FM = !!ONLY?.includes('form');   // ONLY 에 form 을 넣으면 레벨에 맞는 변신을 켠 채로(201)
   // ONLY=lich,queen: 일부 보스만
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
await startServer();
const b = await launch(), rows: { cls: string; k: string; t: number; pots: number; deaths: number; kills: number; errs: number; src: string; minHp: string }[] = [];
try {
  for (const [k, lv, w, a] of BOSSES.filter(x => !ONLY || ONLY.includes(x[0]))) for (const cls of Object.keys(CLS).filter(c => !process.env.CLASS || process.env.CLASS.split(',').includes(c))) {   // CLASS=lord: 일부 직업만
    const T: number[] = [], Pt: number[] = [], SRC: Record<string, number> = {}; let deaths = 0, kills = 0, errsN = 0, rageLow = 0; const MH: number[] = [];
    for (let i = 0; i < N; i++) {
      const { page, errs } = await open(b, saveOf({ cls, lv, wep: { id: w[0], e: w[1], g: w[2] }, arm: { id: a[0], e: a[1], g: a[2] }, inv: { red: 500, blue: 500 }, opt: { hp: .5, ret: false }, bufs: { ...bufsOf(cls), ...formSave(FM, lv).bufs }, form: formSave(FM, lv).form, ...(RAIDM || BEAM || HARDM ? { bossK: { [k]: 1 } } : {}) }));
      const r = await page.evaluate(async ([k, LIMIT, RAIDM, BEAM, HARDM]) => {
        const { S, AR } = (window as any).__game, P = S.P; if (RAIDM) AR.enterRaid(); if (BEAM) AR.enterBeacon(true); if (HARDM) AR.enterHard(k); const boss = S.mons.find((m: any) => m.key === k && (!(RAIDM || BEAM || HARDM) || m.inst));
        P.x = boss.x - 3; P.y = boss.y + 3; P.hp = S.maxHp(); P.mp = S.maxMp(); P.auto = true; P.tgt = boss;
        const red0 = P.inv.red, tr: string[] = []; let t = 0, dead = false, minHp = 1, minRage = false; for (const k2 in S.dmgStat) delete S.dmgStat[k2];
        for (; t < (LIMIT as number); t += .05) {
          const h0 = P.hp, r0 = P.inv.red, m0 = P.mp; S.update(.05);
          if (h0 !== P.hp || r0 !== P.inv.red) tr.push(`${t.toFixed(2)} hp ${Math.round(h0)}→${Math.round(P.hp)}/${S.maxHp()} mp ${Math.round(m0)} pot ${r0 - P.inv.red} bossD ${Math.hypot(boss.x - P.x, boss.y - P.y).toFixed(1)}`);
          if (P.hp / S.maxHp() < minHp) { minHp = P.hp / S.maxHp(); minRage = !!boss.rage; }
          if (P.dead) { dead = true; break; }
          if (boss.dead) break;
          if (Math.round(t * 20) % 400 === 0) await new Promise(r => setTimeout(r, 0));
        }
        const tot = Object.values(S.dmgStat as Record<string, number>).reduce((a, b) => a + b, 0) || 1;
        return { minHp, minRage, tot, tr: dead ? tr.slice(-25) : [], t, pots: red0 - P.inv.red, dead, kill: boss.dead, src: Object.fromEntries(Object.entries(S.dmgStat as Record<string, number>).map(([k2, v]) => [k2, v / tot])) as Record<string, number> };
      }, [k, LIMIT, RAIDM, BEAM, HARDM] as const);
      if (process.env.DPS) console.error(cls, k, 'taken/s', Math.round(r.tot / r.t), 't', Math.round(r.t), 'pots', r.pots, r.dead ? 'DEAD' : '');
      if (process.env.TRACE && r.tr.length) console.error(cls, k, '\n' + r.tr.join('\n'));
      T.push(r.t); Pt.push(r.pots); for (const [k2, v] of Object.entries(r.src)) SRC[k2] = (SRC[k2] || 0) + v / N; deaths += +r.dead; MH.push(r.minHp); rageLow += +r.minRage; kills += +r.kill; errsN += errs.length;
      await page.context().close();
    }
    rows.push({ minHp: `${Math.round(median(MH) * 100)}% (하위 25% ${Math.round([...MH].sort((x, y) => x - y)[MH.length >> 2] * 100)}%) 분노 ${rageLow}`, cls, k, t: Math.round(median(T)), pots: median(Pt), deaths, kills, errs: errsN, src: Object.entries(SRC).sort((x, y) => y[1] - x[1]).map(([k2, v]) => `${k2} ${Math.round(v * 100)}%`).join(' · ') });
    console.error(JSON.stringify(rows.at(-1)));
  }
} finally { await b.close(); stopServer(); }
console.log(`\n| 보스 | 직업 | 처치 시간(초, 중앙값) | 물약 사용(중앙값) | 사망/${N} | 처치/${N} | 오류 | 받은 피해 출처 | 최저 체력(중앙값·하위 25%, 분노 중 최저 횟수) |\n|---|---|---|---|---|---|---|---|---|`);
for (const r of rows) console.log(`| ${MD[r.k].n} | ${CLS[r.cls as 'knight'].n} | ${r.t} | ${r.pots} | ${r.deaths} | ${r.kills} | ${r.errs} | ${r.src} | ${r.minHp} |`);

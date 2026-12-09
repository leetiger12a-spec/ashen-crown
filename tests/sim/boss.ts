// 보스 시뮬레이션(08 직업 밸런스): 직업 4 × 보스 3, 실제 게임 로직으로 자동 전투 → 처치 시간·물약 사용·사망
// 장비 가정은 tools/balance.ts 보스 표와 같다. 사용: npm run build && node tests/sim/boss.ts   (환경 변수 N=시행 횟수, 기본 3)
import { CLS } from '../../src/data/content.ts';
import { MD } from '../../src/data/defs.ts';
import { startServer, stopServer, launch, open, saveOf } from '../e2e/helpers.ts';

type G = [string, number, number];
const BOSSES: [string, number, G, G][] = [['wyrm', 22, ['great', 6, 1], ['plate', 3, 1]], ['lich', 28, ['great', 7, 2], ['plate', 4, 2]], ['queen', 40, ['ember', 8, 2], ['tidep', 5, 2]]];
const N = +(process.env.N || 3), LIMIT = 300, ONLY = process.env.ONLY?.split(',');   // ONLY=lich,queen: 일부 보스만
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
await startServer();
const b = await launch(), rows: { cls: string; k: string; t: number; pots: number; deaths: number; kills: number; errs: number }[] = [];
try {
  for (const [k, lv, w, a] of BOSSES.filter(x => !ONLY || ONLY.includes(x[0]))) for (const cls of Object.keys(CLS)) {
    const T: number[] = [], Pt: number[] = []; let deaths = 0, kills = 0, errsN = 0;
    for (let i = 0; i < N; i++) {
      const { page, errs } = await open(b, saveOf({ cls, lv, wep: { id: w[0], e: w[1], g: w[2] }, arm: { id: a[0], e: a[1], g: a[2] }, inv: { red: 500, blue: 500 }, opt: { hp: .5, ret: false } }));
      const r = await page.evaluate(async ([k, LIMIT]) => {
        const { S } = (window as any).__game, P = S.P, boss = S.mons.find((m: any) => m.key === k);
        P.x = boss.x - 3; P.y = boss.y + 3; P.hp = S.maxHp(); P.mp = S.maxMp(); P.auto = true; P.tgt = boss;
        const red0 = P.inv.red; let t = 0, dead = false;
        for (; t < (LIMIT as number); t += .05) {
          S.update(.05);
          if (P.dead) { dead = true; break; }
          if (boss.dead) break;
          if (Math.round(t * 20) % 400 === 0) await new Promise(r => setTimeout(r, 0));
        }
        return { t, pots: red0 - P.inv.red, dead, kill: boss.dead };
      }, [k, LIMIT] as const);
      T.push(r.t); Pt.push(r.pots); deaths += +r.dead; kills += +r.kill; errsN += errs.length;
      await page.context().close();
    }
    rows.push({ cls, k, t: Math.round(median(T)), pots: median(Pt), deaths, kills, errs: errsN });
    console.error(JSON.stringify(rows.at(-1)));
  }
} finally { await b.close(); stopServer(); }
console.log(`\n| 보스 | 직업 | 처치 시간(초, 중앙값) | 물약 사용(중앙값) | 사망/${N} | 처치/${N} | 오류 |\n|---|---|---|---|---|---|---|`);
for (const r of rows) console.log(`| ${MD[r.k].n} | ${CLS[r.cls as 'knight'].n} | ${r.t} | ${r.pots} | ${r.deaths} | ${r.kills} | ${r.errs} |`);

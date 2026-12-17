// 04 반복 콘텐츠 시뮬레이션: 직업 4 × 첨탑 층(적정 레벨) · 균열 120초, 실제 게임 로직 자동 전투
// 사용: npm run build && node tests/sim/arena.ts   (N=시행 횟수 기본 3, ONLY=tower|rift)
import { CLS } from '../../src/data/content.ts';
import { towerLv, RIFT } from '../../src/data/balance.ts';
import { startServer, stopServer, launch, open, saveOf } from '../e2e/helpers.ts';

type G = [string, number, number];
// 70: Lv50 이후는 사냥 시뮬과 같은 장비 단계(레벨 10마다 무기·갑옷 한 단계)
const HI: [number, string, string][] = [[50, 'tide', 'obsp'], [60, 'ignw', 'rimep'], [70, 'rimeb', 'stormp'], [80, 'stormb', 'voidp'], [90, 'voidb', 'starp'], [100, 'starb', 'originp'], [110, 'originb', 'silentp'], [120, 'silentb', 'flamep'], [130, 'flameb', 'dawnp'], [140, 'dawnb', 'sunp'], [150, 'sunb', 'haloa']];
const GEAR = (lv: number): [G, G] => { const h = HI.filter(x => lv >= x[0]).at(-1); return h ? [[h[1], 8, 2], [h[2], 6, 2]] : lv < 20 ? [['sword', 4, 0], ['chain', 3, 0]] : lv < 34 ? [['great', 7, 2], ['plate', 4, 2]] : [['ember', 8, 2], ['tidep', 5, 2]]; };
const FLOORS = process.env.FLOORS ? process.env.FLOORS.split(',').map(Number) : [9, 10, 19, 20, 29, 30], RLV = [16, 28, 40], N = +(process.env.N || 3), ONLY = process.env.ONLY;
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
await startServer();
const b = await launch(), out: string[] = [];
const run = async (cls: string, lv: number, fn: string, arg: number) => {
  const [w, a] = GEAR(lv);
  const { page, errs } = await open(b, saveOf({ cls, lv, wep: { id: w[0], e: w[1], g: w[2] }, arm: { id: a[0], e: a[1], g: a[2] }, inv: { red: 500, blue: 500 }, opt: { hp: .5, ret: false }, tower: { best: Math.max(0, arg - 1) } }));
  const r = await page.evaluate(async ([fn, arg]) => {
    const { S, AR } = (window as any).__game, P = S.P;
    if (fn === 'tower') AR.enterTower(); else AR.enterRift();
    P.auto = true; let t = 0, dead = false; const red0 = P.inv.red;
    for (; t < (fn === 'tower' && (arg as number) % 10 === 0 ? 200 : 130); t += .05) {
      S.update(.05);
      if (P.dead) { dead = true; break; }
      if (fn === 'tower' && (P.tower.best >= (arg as number) || AR.AR.mode === '')) break;
      if (fn === 'rift' && AR.AR.mode === '') break;
      if (Math.round(t * 20) % 400 === 0) await new Promise(r => setTimeout(r, 0));
    }
    return { t, dead, ok: fn === 'tower' ? P.tower.best >= (arg as number) : true, kills: AR.AR.kills, pots: red0 - P.inv.red };
  }, [fn, arg] as const);
  await page.context().close(); return { ...r, errs: errs.length };
};
try {
  if (ONLY !== 'rift') {
    out.push('| 층 | 적 Lv | 직업 | 돌파 시간(초, 중앙값) | 돌파/N | 사망/N | 물약 | 오류 |', '|---|---|---|---|---|---|---|---|');
    for (const f of FLOORS) for (const cls of Object.keys(CLS).filter(c => !process.env.CLASS || c === process.env.CLASS)) {
      const R = []; for (let i = 0; i < N; i++) R.push(await run(cls, towerLv(f), 'tower', f));
      const ok = R.filter(r => r.ok);
      out.push(`| ${f} | ${towerLv(f)} | ${CLS[cls as 'knight'].n} | ${ok.length ? Math.round(med(ok.map(r => r.t))) : '-'} | ${ok.length}/${N} | ${R.filter(r => r.dead).length}/${N} | ${med(R.map(r => r.pots))} | ${R.reduce((s, r) => s + r.errs, 0)} |`);
      console.error(out.at(-1));
    }
  }
  if (ONLY !== 'tower') {
    out.push('', `| 균열 Lv | 직업 | 처치(중앙값, ${RIFT.time}초) | 사망/N | 물약 | 오류 |`, '|---|---|---|---|---|---|');
    for (const lv of RLV) for (const cls of Object.keys(CLS)) {
      const R = []; for (let i = 0; i < N; i++) R.push(await run(cls, lv, 'rift', 0));
      out.push(`| ${lv} | ${CLS[cls as 'knight'].n} | ${med(R.map(r => r.kills))} | ${R.filter(r => r.dead).length}/${N} | ${med(R.map(r => r.pots))} | ${R.reduce((s, r) => s + r.errs, 0)} |`);
      console.error(out.at(-1));
    }
  }
} finally { await b.close(); stopServer(); }
console.log(out.join('\n'));

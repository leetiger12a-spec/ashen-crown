// 로딩 후 긴 작업(50ms 넘는 것) 목록: 언제, 얼마나, 그때 무엇이 막 불러와졌는지(리소스 응답)
// 사용: npm run build && node tools/perf/longtask.ts
import { devices } from 'playwright';
import { startServer, stopServer, launch, URL } from '../../tests/e2e/helpers.ts';
await startServer();
const b = await launch();
try {
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage();
  const res: { t: number; u: string }[] = []; let t0 = 0;
  page.on('response', r => res.push({ t: Date.now() - t0, u: r.url().replace(/.*\//, '') }));
  await page.addInitScript(() => { (window as any).__lt = []; new PerformanceObserver(l => { for (const e of l.getEntries()) (window as any).__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); });
  t0 = Date.now(); await page.goto(URL);
  await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const ready = await page.evaluate(() => Math.round(performance.now()));
  await page.evaluate(() => { const g = (window as any).__game, P = g.S.P; P.x = g.S.START.x; P.y = g.S.START.y; P.auto = true; });
  await page.waitForTimeout(10000);
  const lt: [number, number][] = await page.evaluate(() => (window as any).__lt);
  console.log('ready', ready);
  for (const [s, d] of lt) console.log(`${s >= ready ? 'AFTER ' : 'load  '} t=${s} ${d}ms  ← ${res.filter(r => r.t <= s && r.t > s - 1500).map(r => r.u).slice(-4).join(', ')}`);
} finally { await b.close(); stopServer(); }

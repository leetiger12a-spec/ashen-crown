// 바닥 스트리밍 점검(휴대폰 흉내 CPU 4배 느림, 자동 사냥 30초): 강제 굽기·남은 굽기·텍스처 수·가장 긴 굽기 단계
// 사용: npm run build && node tests/metrics/stream.ts
import { devices } from 'playwright';
import { startServer, stopServer, launch, URL } from '../e2e/helpers.ts';
await startServer(); const b = await launch();
try { for (let i = 0; i < 2; i++) {
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage(); const cd = await ctx.newCDPSession(page); await cd.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.goto(URL); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  console.log(await page.evaluate(() => new Promise(res => { const g = (window as any).__game, P = g.S.P; P.x = g.S.START.x; P.y = g.S.START.y; P.auto = true; const L: any[] = [];
    new PerformanceObserver(l => { for (const e of l.getEntries()) L.push(Math.round(e.duration)); }).observe({ type: 'longtask' });
    setTimeout(() => res(JSON.stringify({ ...g.scene.chunkStat(), long: L })), 30000); })));
  await ctx.close(); } } finally { await b.close(); stopServer(); }

// 바닥 스트리밍 점검(휴대폰 흉내 CPU 4배 느림, 자동 사냥 30초): 강제 굽기·남은 굽기·텍스처 수·가장 긴 굽기 단계
// 사용: npm run build && node tests/metrics/stream.ts
import { devices } from 'playwright';
import { startServer, stopServer, launch, URL } from '../e2e/helpers.ts';
await startServer(); const b = await launch();
try { for (let i = 0; i < 2; i++) {
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage(); const cd = await ctx.newCDPSession(page); await cd.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU || 4) });
  await page.goto(URL); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const out = await page.evaluate(() => new Promise(res => { const g = (window as any).__game, P = g.S.P; P.x = g.S.START.x; P.y = g.S.START.y; P.auto = true; const W = (window as any).__w = {} as any, F = () => g.scene.chunkStat().forced;
    setTimeout(() => { W.f0 = F(); P.auto = false; P.path = []; P.x = g.S.START.x; P.y = g.S.START.y; }, 12000);   // 귀환(마을은 미리 구워 둠)
    setTimeout(() => { W.town = F() - W.f0; const po = g.M.portals.find((q: any) => Math.hypot(q.x - P.x, q.y - P.y) > 40) || g.M.portals[0]; P.x = po.x + 1.5; P.y = po.y + 1.5; W.po = po; W.f1 = F(); }, 14000);   // 먼 포털 앞으로(이건 미리 못 구움)
    setTimeout(() => { W.toPortal = F() - W.f1; W.f2 = F(); P.x = W.po.to.x; P.y = W.po.to.y; }, 19000);   // 5초 기다린 뒤 포털 통과
    setTimeout(() => { W.portal = F() - W.f2; P.auto = true; }, 21000); const L: any[] = [];
    new PerformanceObserver(l => { for (const e of l.getEntries()) L.push(Math.round(e.duration)); }).observe({ type: 'longtask' });
    setTimeout(() => res(JSON.stringify({ ...g.scene.chunkStat(), warp: { town: W.town, farJump: W.toPortal, portal: W.portal }, long: L })), 30000); }));
  console.log(String(out).replace(/"long":\[([^\]]*)\]/, (_m, l) => `"longMax":${Math.max(...l.split(',').map(Number))},"longOver200":${l.split(',').filter((v: string) => +v > 200).join('/')}`));
  await ctx.close(); } } finally { await b.close(); stopServer(); }

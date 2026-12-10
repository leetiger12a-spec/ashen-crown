// 로딩 구간 JS 프로파일: 페이지 요청~로딩 화면 제거까지 함수별 자기 시간 상위 25개
// 사용: npx vite build --minify false && node tests/metrics/loadprof.ts
import { devices } from 'playwright';
import { startServer, stopServer, launch, URL } from '../e2e/helpers.ts';
await startServer(); const b = await launch();
try {
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage(), c = await ctx.newCDPSession(page);
  await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start');
  const t0 = Date.now(); await page.goto(URL);
  await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000, polling: 50 });
  console.log('로딩(ms)', Date.now() - t0);
  const { profile } = await c.send('Profiler.stop') as any;
  const dt = profile.timeDeltas as number[], self = new Map<number, number>();
  profile.samples.forEach((id: number, i: number) => self.set(id, (self.get(id) || 0) + (dt[i] || 0)));
  const agg = new Map<string, number>(); let tot = 0;
  for (const n of profile.nodes) { const t = (self.get(n.id) || 0) / 1000; const f = n.callFrame; const k = `${f.functionName || '(anon)'} ${(f.url || '').split('/').pop()}:${f.lineNumber + 1}`; agg.set(k, (agg.get(k) || 0) + t); if (f.functionName !== '(idle)' && f.functionName !== '(program)') tot += t; }
  console.log('JS 합계(ms, idle·program 제외)', Math.round(tot));
  [...agg].sort((a, b) => b[1] - a[1]).slice(0, 25).forEach(([k, v]) => console.log(Math.round(v), k));
} finally { await b.close(); stopServer(); }

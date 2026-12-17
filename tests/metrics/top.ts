// 첫 화면에서 받는 리소스 큰 순서(용량 점검용): node tests/metrics/top.ts
import { devices } from 'playwright';
import { startServer, stopServer, launch, URL } from '../e2e/helpers.ts';
await startServer();
const b = await launch(), ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage(), got: [string, number][] = [];
page.on('response', async r => { try { got.push([r.url().replace(URL, ''), (await r.body()).length]); } catch { /* 무시 */ } });
await page.goto(URL);
await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
await page.waitForTimeout(2000);
got.sort((a, c) => c[1] - a[1]);
console.log('합계 KB', (got.reduce((a, x) => a + x[1], 0) / 1024).toFixed(1));
for (const [u, n] of got.slice(0, 12)) console.log((n / 1024).toFixed(1).padStart(8), u);
await b.close(); await stopServer();

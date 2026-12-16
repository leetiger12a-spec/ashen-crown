// 첫 화면(로딩 끝까지) 리소스를 종류별·큰 순으로: 무엇이 로딩을 무겁게 하는지
// 사용: npm run build && node tools/perf/firstload.ts
import { startServer, stopServer, launch, URL } from '../../tests/e2e/helpers.ts';
await startServer();
const b = await launch();
try {
  const page = await (await b.newContext()).newPage(), got: { u: string; n: number }[] = [];
  page.on('response', async r => { try { got.push({ u: r.url(), n: (await r.body()).length }); } catch { /* 무시 */ } });
  await page.goto(URL);
  await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const by: Record<string, [number, number]> = {};
  for (const g of got) { const k = (g.u.split('?')[0].match(/\.(\w+)$/)?.[1] || 'other') + (/\/mx_/.test(g.u) ? '(동작)' : ''); by[k] = by[k] || [0, 0]; by[k][0]++; by[k][1] += g.n; }
  for (const [k, [c, n]] of Object.entries(by).sort((a, b) => b[1][1] - a[1][1])) console.log(k.padEnd(14), String(c).padStart(4), (n / 1024).toFixed(0).padStart(7), 'KB');
  console.log('--- 큰 파일 10');
  for (const g of got.sort((a, b) => b.n - a.n).slice(0, 10)) console.log((g.n / 1024).toFixed(0).padStart(6), 'KB', g.u.replace(/.*\/(?=[^/]+$)/, ''));
} finally { await b.close(); stopServer(); }

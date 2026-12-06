// 용량·로딩 기준값 측정 → docs/metrics.md 에 한 줄 추가 (06 그래픽 시험의 비교 기준)
// 사용: npm run build && npm run metrics
import fs from 'node:fs';
import path from 'node:path';
import { devices } from 'playwright';
import { startServer, stopServer, launch, URL } from '../e2e/helpers.ts';

const files = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]);
const dist = files('dist'), size = (f: string) => fs.statSync(f).size;
const total = dist.reduce((a, f) => a + size(f), 0);
const js = dist.filter(f => f.endsWith('.js')).reduce((a, f) => a + size(f), 0);
const mainJs = Math.max(...dist.filter(f => /assets\/index-.*\.js$/.test(f)).map(size));
const img = dist.filter(f => /\.(png|webp|jpg|ktx2)$/.test(f)).reduce((a, f) => a + size(f), 0);

// 네트워크 제한(직접 정한 값): 다운로드 4Mbps, 업로드 1.5Mbps, 지연 80ms
const SLOW = { offline: false, downloadThroughput: 4e6 / 8, uploadThroughput: 1.5e6 / 8, latency: 80 };
const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

await startServer();
const b = await launch();
async function loadOnce(slow: boolean) {
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage();
  let bytes = 0;
  page.on('response', async r => { try { bytes += (await r.body()).length; } catch { /* 무시 */ } });
  if (slow) { const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW); }
  const t0 = Date.now();
  await page.goto(URL);
  await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const ms = Date.now() - t0;
  await ctx.close();
  return { ms, bytes };
}
const fast: number[] = [], slow: number[] = []; let bytes = 0;
try {
  for (let i = 0; i < 3; i++) { const r = await loadOnce(false); fast.push(r.ms); bytes = r.bytes; }
  for (let i = 0; i < 3; i++) slow.push((await loadOnce(true)).ms);
} finally { await b.close(); stopServer(); }

const kb = (n: number) => (n / 1024).toFixed(1);
const commit = (() => { try { return fs.readFileSync('.git/HEAD', 'utf8').startsWith('ref:') ? fs.readFileSync('.git/' + fs.readFileSync('.git/HEAD', 'utf8').slice(5).trim(), 'utf8').trim().slice(0, 7) : '-'; } catch { return '-'; } })();
const row = `| ${new Date().toISOString().slice(0, 10)} | ${commit} | ${kb(total)} | ${kb(js)} | ${kb(mainJs)} | ${kb(img)} | ${kb(bytes)} | ${median(fast)} | ${median(slow)} |`;
const out = 'docs/metrics.md';
if (!fs.existsSync(out)) fs.writeFileSync(out, `# 용량·로딩 기준값\n\n\`npm run build && npm run metrics\`로 측정해 한 줄씩 추가한다. 로딩 = 페이지 요청부터 로딩 화면이 사라질 때까지(ms, 3회 중앙값). 휴대폰 화면 = Pixel 7 가로 에뮬레이션, 개발 환경(소프트웨어 렌더링) 기준이라 실제 휴대폰과 다를 수 있다. 제한 네트워크 = 다운로드 4Mbps · 업로드 1.5Mbps · 지연 80ms(직접 정한 값).\n\n| 날짜 | 커밋 | dist 전체(KB) | JS 합계(KB) | 메인 JS(KB) | 이미지(KB) | 첫 화면 리소스 합계(KB, 압축 해제 기준) | 로딩(ms) | 로딩·제한 네트워크(ms) |\n|---|---|---|---|---|---|---|---|---|\n`);
fs.appendFileSync(out, row + '\n');
console.log(row);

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
// 휴대폰 CPU 흉내: 4배 느리게(CDP). js = 자동 사냥 6초 동안 1초당 JS 실행 시간(ms, CPU 제한 없이 측정; 그리기는 소프트웨어 렌더링이라 제외)
async function loadOnce(slow: boolean, cpu = 1, js = false) {
  const ctx = await b.newContext({ ...devices['Pixel 7 landscape'] }), page = await ctx.newPage();
  const c = await ctx.newCDPSession(page); if (cpu > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  let bytes = 0;
  page.on('response', async r => { try { bytes += (await r.body()).length; } catch { /* 무시 */ } });
  if (slow) { const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', SLOW); }
  const t0 = Date.now();
  await page.goto(URL);
  await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const ms = Date.now() - t0;
  const run = { long: 0, holes: 0, js: 0, tex: 0, bake: 0, heap: 0, geo: 0 };
  if (js) {   // 로딩 후 자동 사냥(마을 → 사냥터 걷기): 10초 동안 가장 긴 작업·바닥 구멍 프레임, 이후 굽기가 끝난 뒤 6초 JS 시간
    await c.send('Performance.enable');
    const sd = async () => (await c.send('Performance.getMetrics')).metrics.find((m: { name: string }) => m.name === 'ScriptDuration')!.value as number;
    const r = await page.evaluate(() => new Promise<{ long: number; holes: number }>(res => {
      const g = (window as any).__game, P = g.S.P; P.x = g.S.START.x; P.y = g.S.START.y; P.auto = true;
      let long = 0, holes = 0; const t0 = performance.now();
      new PerformanceObserver(l => { for (const e of l.getEntries()) long = Math.max(long, e.duration); }).observe({ type: 'longtask' });
      const f0 = g.scene.chunkStat().forced; setTimeout(() => res({ long: Math.round(long), holes: g.scene.chunkStat().forced - f0 }), 10000);
    }));
    run.long = r.long; run.holes = r.holes;
    await page.waitForFunction(() => !(window as any).__game.scene.chunkStat().pending, null, { timeout: 120000, polling: 500 });
    const bk = () => page.evaluate(() => (window as any).__game.scene.chunkStat().bakeMs as number);
    const a = await sd(), b0 = await bk(); await page.waitForTimeout(6000); run.js = Math.round((await sd() - a) / 6 * 1000); run.bake = Math.round((await bk() - b0) / 6);
    run.tex = await page.evaluate(() => (window as any).__game.scene.chunkStat().tex);
    run.geo = await page.evaluate(() => (window as any).__game.scene.chunkStat().geo ?? 0);   // 64 GPU 모양 수(3D)
    run.heap = Math.round((await c.send('Performance.getMetrics')).metrics.find((m: { name: string }) => m.name === 'JSHeapUsedSize')!.value / 1048576);   // 64 JS 메모리(MB), 자동 사냥 16초 뒤
  }
  await ctx.close();
  return { ms, bytes, ...run };
}
const fast: number[] = [], slow: number[] = [], cpuMs: number[] = [], R: { long: number; holes: number; js: number; tex: number; bake: number; heap: number; geo: number }[] = []; let bytes = 0;
try {
  for (let i = 0; i < 3; i++) { const r = await loadOnce(false); fast.push(r.ms); bytes = r.bytes; }
  for (let i = 0; i < 3; i++) slow.push((await loadOnce(true)).ms);
  for (let i = 0; i < 3; i++) { cpuMs.push((await loadOnce(false, 4)).ms); R.push(await loadOnce(false, 1, true)); }
} finally { await b.close(); stopServer(); }

const kb = (n: number) => (n / 1024).toFixed(1);
const commit = (() => { try { return fs.readFileSync('.git/HEAD', 'utf8').startsWith('ref:') ? fs.readFileSync('.git/' + fs.readFileSync('.git/HEAD', 'utf8').slice(5).trim(), 'utf8').trim().slice(0, 7) : '-'; } catch { return '-'; } })();
const row = `| ${new Date().toISOString().slice(0, 10)} | ${commit} | ${kb(total)} | ${kb(js)} | ${kb(mainJs)} | ${kb(img)} | ${kb(bytes)} | ${median(fast)} | ${median(slow)} | ${median(cpuMs)} | ${median(R.map(r => r.long))} | ${median(R.map(r => r.holes))} | ${median(R.map(r => r.js))} (굽기 ${median(R.map(r => r.bake))}) | ${median(R.map(r => r.tex))} | ${median(R.map(r => r.heap))} | ${median(R.map(r => r.geo))} |`;
const out = 'docs/metrics.md';
if (!fs.existsSync(out)) fs.writeFileSync(out, `# 용량·로딩 기준값\n\n\`npm run build && npm run metrics\`로 측정해 한 줄씩 추가한다. 로딩 = 페이지 요청부터 로딩 화면이 사라질 때까지(ms, 3회 중앙값). 휴대폰 화면 = Pixel 7 가로 에뮬레이션, 개발 환경(소프트웨어 렌더링) 기준이라 실제 휴대폰과 다를 수 있다. 제한 네트워크 = 다운로드 4Mbps · 업로드 1.5Mbps · 지연 80ms(직접 정한 값). CPU 4배 느림 = 휴대폰 흉내(CDP), 2026-12-09부터.\n\n| 날짜 | 커밋 | dist 전체(KB) | JS 합계(KB) | 메인 JS(KB) | 이미지(KB) | 첫 화면 리소스 합계(KB, 압축 해제 기준) | 로딩(ms) | 로딩·제한 네트워크(ms) | 로딩·CPU 4배 느림(ms) | 가장 긴 작업(ms, 로딩 후 10초) | 화면 청크 강제 굽기(회, 10초) | 굽기 후 JS(ms/초) | 바닥 텍스처 수 |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`);
fs.appendFileSync(out, row + '\n');
console.log(row);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, row + '\n');

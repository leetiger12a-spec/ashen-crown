// 바닥 그림이 바뀌지 않았는지: 모든 청크 픽셀 해시 (굽기 방식 변경 전후 비교)
// 사용: npm run build && node tests/metrics/groundhash.ts
import { startServer, stopServer, launch, URL } from '../e2e/helpers.ts';
await startServer(); const b = await launch();
try {
  const page = await (await b.newContext()).newPage();
  await page.goto(URL); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  console.log(await page.evaluate(() => { const L: [number, number][] = []; for (let cy = 0; cy <= 9; cy++) for (let cx = -12; cx <= 4; cx++) L.push([cx, cy]); return (window as any).__game.scene.groundHash(L); }));
} finally { await b.close(); stopServer(); }

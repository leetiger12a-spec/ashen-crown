// 몬스터 시트 점검: 와이번(폭 5376px) 조각 나눔 + 오래 안 보인 시트 해제
// 사용: npm run build && node tests/metrics/sheets.ts
import { startServer, stopServer, launch, URL } from '../e2e/helpers.ts';
await startServer(); const b = await launch();
try {
  const page = await (await b.newContext()).newPage(); const errs: string[] = [];
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
  await page.goto(URL); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const r = await page.evaluate(async () => {
    const g = (window as any).__game, S = g.S, P = S.P, sc = g.scene, wait = (ms: number) => new Promise(r => setTimeout(r, ms));
    const w = S.mons.find((m: any) => m.key === 'wyrm'); P.x = w.x - 3; P.y = w.y + 3; P.hp = S.maxHp();
    for (let i = 0; i < 40 && !sc.sheets.wyrm; i++) await wait(250);
    const sh = sc.sheets.wyrm, info = sh ? { parts: sh.parts?.map((t: any) => t.source.width + 'x' + t.source.height), frames: sh.fr[0].length } : null;
    const keys0 = Object.keys(sc.sheets).sort().join(',');
    P.x = S.START.x; P.y = S.START.y; await wait(72000);   // 마을에서 1분 넘게 → 사냥터 시트 해제
    const keys1 = Object.keys(sc.sheets).sort().join(',');
    P.x = w.x - 3; P.y = w.y + 3; for (let i = 0; i < 40 && !sc.sheets.wyrm; i++) await wait(250);   // 다시 가면 다시 불러옴
    return { info, keys0, keys1, reload: !!sc.sheets.wyrm };
  });
  console.log(JSON.stringify(r), errs.slice(0, 5));
} finally { await b.close(); stopServer(); }

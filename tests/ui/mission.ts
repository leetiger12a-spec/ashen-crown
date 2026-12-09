import { launch, open, saveOf, startServer, stopServer } from '../e2e/helpers.ts';
// 미션 창 크기 점검: 휴대폰 가로(844x390)에서 내용이 한 화면에 다 들어오고 가로로 넘치지 않는지
// 사용: npm run build && node tests/ui/mission.ts
await startServer(); const b = await launch(); let bad = 0;
try {
  for (const [w, h] of [[844, 390], [667, 375], [1280, 720]]) {
    const { page } = await open(b, saveOf({ lv: 30 }), true);
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400);
    await page.click(`.menu button[data-v="mission"]`); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const p = document.getElementById('panel')!; const o: string[] = [];
      p.querySelectorAll('*').forEach(e => { const el = e as HTMLElement; if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') o.push(el.tagName + '.' + el.className + ' ' + el.scrollWidth + '>' + el.clientWidth); });
      const q = p.getBoundingClientRect(); return { sw: p.scrollWidth, cw: p.clientWidth, sh: p.scrollHeight, ch: p.clientHeight, top: q.top, bot: q.bottom, vh: innerHeight, o }; });
    console.log(w, h, JSON.stringify(r));
    if (w === 844 && (r.sh > r.ch + 2 || r.sw > r.cw)) bad++; await page.context().close();
  }
} finally { await b.close(); stopServer(); }
process.exit(bad ? 1 : 0);

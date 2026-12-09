// 패널 스크롤 점검: 오른쪽 위 메뉴 패널마다 휴대폰(가로)에서 손가락 끌기로 내용이 내려가는지
// 사용: npm run build && node tests/ui/scroll.ts
import { launch, open, saveOf, startServer, stopServer } from '../e2e/helpers.ts';
await startServer(); const b = await launch(); let bad = 0;
try {
  const { page } = await open(b, saveOf({ lv: 30, inv: { red: 50, blue: 50, sword: 3, dagger: 2 } }), true);
  const cdp = await page.context().newCDPSession(page);
  for (const v of ['mission', 'col', 'skill', 'inv', 'sound', 'help']) {
    await page.click(`.menu button[data-v="${v}"]`); await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const p = document.getElementById('panel')!, q = p.getBoundingClientRect(); return { sh: p.scrollHeight, ch: p.clientHeight, x: q.x + q.width / 2, y: q.y + q.height * .7, y2: q.y + q.height * .2 }; });
    const t = (type: string, y: number) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: r.x, y }] });
    await t('touchStart', r.y); for (let i = 1; i <= 8; i++) await t('touchMove', r.y + (r.y2 - r.y) * i / 8); await t('touchEnd', 0);
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => document.getElementById('panel')!.scrollTop), need = r.sh > r.ch + 2;
    const ok = !need || st > 0; if (!ok) bad++;
    console.log(`${v.padEnd(8)} 내용 ${r.sh} / 보이는 ${r.ch}  끌기 후 scrollTop ${st}  ${need ? (ok ? '통과' : '실패') : '스크롤 불필요'}`);
    await page.evaluate(() => { const p = document.getElementById('panel')!; p.scrollTop = 0; }); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    if (await page.evaluate(() => !document.getElementById('panel')!.hidden)) await page.click(`.menu button[data-v="${v}"]`).catch(() => {});
  }
} finally { await b.close(); stopServer(); }
process.exit(bad ? 1 : 0);

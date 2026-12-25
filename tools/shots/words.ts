// 202 창 글자 수·사진: 휴대폰 가로·세로에서 창마다 보이는 글자 수(설명 글 / 전체), 창 높이(화면 몇 개), 넘침·잘림을 세고 찍음
// 실행: npm run build && node tools/shots/words.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=words, mode=w,h,hud (비우면 모두)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
import { PANES, richSave, longSave, measure, openPane } from '../../tests/ui/panes.ts';

const [out = 'shots', only = process.env.MODE || 'w,h,low,long'] = process.argv.slice(2), on = (k: string) => only.split(',').includes(k);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
await startServer(); const b = await launch();
try {
  for (const [m, ph, save] of [['w', true, richSave(saveOf)], ['h', 'portrait', richSave(saveOf)], ['low', true, saveOf({ lv: 12, gold: 5000, q: { i: 8, c: 0 } })], ['long', true, longSave(saveOf)]] as const) if (on(m)) {
    const R: Record<string, unknown> = {}; log[m] = R;
    try {
      const { page, errs } = await open(b, save, ph, m === 'w' ? '?3d' : '?2d');
      if (m === 'w') await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
      await page.keyboard.press('Escape'); await page.waitForTimeout(6000); await page.screenshot({ path: `${out}/${m}_0hud.png`, timeout: 120000 });
      if (m !== 'w') await page.evaluate(() => (window as any).__game.scene.app?.ticker?.stop?.());
      if (m === 'w') await page.evaluate(() => { const s = (window as any).__game.scene; s.app.ticker.draw = () => { }; s.app.ticker.fns.length = 0; });   // 게임 고리를 세워 창만 빠르게
      if (m === 'long') {   // 긴 창은 끝까지, 설명을 편 모습도
        for (const [k, tip] of [['chal', 'tower'], ['band', 'siege'], ['skill', 'form'], ['inv', 'craft'], ['hunt', 'zones'], ['help', 'ench'], ['sound', 'olow']]) { const p = PANES.find(p => p.k === k)!; await openPane(page, p);
          R[k + '_m'] = await page.evaluate(measure);
          const n = await page.evaluate(() => { const q = document.getElementById('panel')!; return Math.ceil(q.scrollHeight / (q.clientHeight * .9)); });
          for (let i = 0; i < Math.min(n, 11); i++) { await page.evaluate(i => { const q = document.getElementById('panel')!; q.scrollTop = q.clientHeight * .9 * i; }, i); await page.waitForTimeout(120); await page.screenshot({ path: `${out}/long_${k}_${String(i).padStart(2, '0')}.png` }); }
          R[k] = await page.evaluate(t => { const b = document.querySelector<HTMLElement>(`#panel [data-a=tip][data-v=${t}]`); if (!b) return 'no ?'; b.click(); document.querySelector(`#panel [data-a=tip][data-v=${t}]`)!.scrollIntoView({ block: 'start' }); return 'ok'; }, tip); await page.waitForTimeout(150); await page.screenshot({ path: `${out}/long_${k}_tip.png` }); }
        R.errs = errs; await page.context().close(); continue;
      }
      const quick = process.env.MODE?.includes('quick'); for (const p of PANES) try {
        await openPane(page, p); const r = await page.evaluate(measure); R[p.k] = { n: p.n, ...r };
        if (!quick) await page.screenshot({ path: `${out}/${m}_${p.k}.png`, timeout: 120000 });
        if (!quick && m === 'w' && r.pages > 1.3) { await page.evaluate(() => { const q = document.getElementById('panel')!; q.scrollTop = q.clientHeight * .9; }); await page.waitForTimeout(200); await page.screenshot({ path: `${out}/${m}_${p.k}_2.png`, timeout: 120000 }); }
      } catch (e) { R[p.k] = { n: p.n, err: String((e as Error).message || e).slice(0, 300) }; }
      R.errs = errs; await page.context().close();
    } catch (e) { R.err = String((e as Error).message || e).slice(0, 400); }
    flush();
  }
} finally { await b.close(); stopServer(); flush(); }
console.log(JSON.stringify(log).slice(0, 6000));

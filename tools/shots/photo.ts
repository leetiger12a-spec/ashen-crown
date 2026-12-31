// 284 사진 모드 촬영: 여러 각도·자세·색으로 찍은 사진과 창(폰 가로·세로)
// 실행: npm run build && node tools/shots/photo.ts [출력 폴더]   ·  GitHub: Screenshots → set=photo
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
const [out = 'shots'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
await startServer(); const b = await launch();
const sh: [string, string, [number, number], string, number, [number, number, number, number]][] = [['1_town', 'knight', [0, 0], 'idle', 0, [0, 0, 1, 0]], ['2_low', 'knight', [0, 0], 'atk', 1, [.25, -.12, 1.5, .05]], ['3_back', 'lord', [0, 0], '', 2, [.9, -.05, 1, 0]], ['4_close', 'mage', [0, 0], 'cast', 5, [-.15, -.1, 2.2, .3]], ['5_bow', 'archer', [0, 0], 'atk', 4, [.45, 0, 1.4, 0]]];
try {
  let cur = '', page: Awaited<ReturnType<typeof open>>['page'] | null = null;
  for (const [n, cls, , pose, tone, [dx, dy, k, lift]] of sh) try {
    if (cls !== cur) { await page?.context().close(); cur = cls; const o = await open(b, saveOf({ lv: 620, cls, gold: 1, wep: { id: 'immb', e: 9, g: 4 }, arm: { id: 'imma', e: 9, g: 4 }, pet: { lv: 12, on: true } } as never), true, '?3d'); page = o.page; log['errs_' + cls] = o.errs; await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape'); await page.waitForTimeout(2500); }
    const p = page!; if (!await p.locator('#photo').count()) { await p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'photo'; document.body.append(b); b.click(); b.remove(); }); await p.waitForSelector('#photo', { timeout: 30000 }); }
    await p.click(`#photo [data-k="p:${pose}"]`); await p.click(`#photo [data-k="t:${tone}"]`); await p.evaluate(([a, b, c, d]) => { (window as any).__game.scene.photoMove(a, b, c, d); }, [dx, dy, k, lift]); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${n}_ui.png` });
    await p.click('#photo .snap'); await p.waitForSelector('#photo .out:not([hidden]) img[src^="blob:"]', { timeout: 60000 }); await p.waitForTimeout(600); const u = await p.evaluate(async () => { const r = await fetch((document.querySelector('#photo .out img') as HTMLImageElement).src), a = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); }); writeFileSync(`${out}/${n}.jpg`, Buffer.from(u, 'base64'));
    if (n === '1_town') { await p.screenshot({ path: `${out}/0_out.png` }); } await p.click('#photo [data-k=again]'); await p.click('#photo [data-k=x]');
    log[n] = await p.evaluate(() => { const { S, scene: s } = (window as any).__game; return { closed: !document.getElementById('photo'), ph: s.ph === null, cur: s.me.cur, hp: S.P.hp }; });
  } catch (e) { log['err_' + n] = String((e as Error).message || e).slice(0, 400); } finally { flush(); }
  await page?.context().close(); { const { page: p } = await open(b, saveOf({ lv: 300, cls: 'mage', gold: 1 } as never), 'portrait', '?3d'); await p.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await p.keyboard.press('Escape'); await p.evaluate(() => { const b = document.createElement('button'); b.dataset.a = 'photo'; document.body.append(b); b.click(); b.remove(); }); await p.waitForSelector('#photo'); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/0_tall.png` }); await p.click('#photo .snap'); await p.waitForTimeout(3000); await p.screenshot({ path: `${out}/0_tallout.png` }); }
} finally { await b.close(); stopServer(); flush(); }

// 293 휴대폰 속도 재기 촬영: 설정의 단추 → 재는 중 → 결과(폰 가로·세로). 저장이 그대로인지도 log.json 에 적음
// 실행: npm run build && node tools/shots/speed.ts [출력 폴더]
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
const [out = 'shots'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
await startServer(); const b = await launch();
try {
  const { page: p, errs } = await open(b, saveOf({ lv: 320, cls: 'knight', gold: 12345, x: 17.5, y: 41.5, wep: { id: 'immb', e: 9, g: 4 }, arm: { id: 'imma', e: 9, g: 4 } } as never), true, '?3d'); log.errs = errs;
  await p.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await p.keyboard.press('Escape');
  await p.click('[data-a="p"][data-v="sound"]', { timeout: 120000 }); await p.locator('[data-a="speed"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/1_button.png`, timeout: 150000 });
  await p.evaluate(() => { (document.querySelector('[data-a="speed"]') as HTMLElement).click(); }); await p.waitForFunction(() => location.search.includes('speed'), null, { timeout: 120000 }); await p.waitForSelector('#speed', { timeout: 180000 }); const all = () => p.evaluate(() => JSON.stringify(Object.entries(localStorage).sort())), s0 = await all();
  let last = ''; for (let n = 2, t = Date.now(); Date.now() - t < 14 * 60e3;) { if (await p.locator('#speed.done').count()) break; const w = await p.locator('#speed b').first().textContent({ timeout: 5000 }).catch(() => ''); if (w && w !== last) { last = w; await p.waitForTimeout(3500); const near = await p.evaluate(() => { const { S, scene: s } = (window as any).__game, P = S.P; return { x: +P.x.toFixed(1), y: +P.y.toFixed(1), z: P.zone, tgt: P.tgt?.key ?? '', near: S.mons.filter((m: any) => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 9).length, q: s.q, panel: !document.getElementById('panel')!.hidden }; }).catch(e => String(e).slice(0, 100)); log[`${n}`] = { w, near }; if (n < 12) await p.screenshot({ path: `${out}/${n}_run.png`, timeout: 150000 }).catch(() => { }); n++; flush(); } await p.waitForTimeout(500); }
  await p.waitForSelector('#speed.done', { timeout: 60000 }); log.same = s0 === await all(); await p.screenshot({ path: `${out}/20_result.png`, timeout: 150000 }); log.text = await p.locator('#speed textarea').inputValue();
  await p.setViewportSize({ width: 412, height: 839 }); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/21_tall.png`, timeout: 150000 });
  await p.click('#speed [data-k=copy]'); await p.waitForTimeout(500); log.copy = await p.locator('#speed [data-k=copy]').textContent(); await p.click('#speed [data-k=back]'); await p.waitForFunction(() => !location.search.includes('speed') && !!(window as any).__game?.scene?.me, null, { timeout: 180000 });
  log.back = await p.evaluate(() => { const P = (window as any).__game.S.P; return { gold: P.gold, lv: P.lv, xp: P.xp, rest: P.rest, x: P.x, y: P.y, panel: document.getElementById('panel')?.textContent?.slice(0, 80) }; });
} catch (e) { log.err = String((e as Error).message || e).slice(0, 600); } finally { flush(); await b.close(); stopServer(); }

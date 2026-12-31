// 289 첫걸음 촬영: 왼쪽 줄(가로·세로 휴대폰), 채운 순간, 미션 창 목록
// 실행: npm run build && node tools/shots/nove.ts [출력 폴더]   ·  GitHub: Screenshots → set=nove
import { mkdirSync, writeFileSync } from 'node:fs';
import { still } from './still.ts';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
const [out = 'shots'] = process.argv.slice(2); mkdirSync(out, { recursive: true }); const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
await startServer(); const b = await launch();
const go = async (phone: true | 'portrait', tag: string) => {
  const { page: p, errs } = await open(b, saveOf({ lv: 9, hp: 300, q: { i: 6, c: 0 }, kills: 112, nv: { d: ['k1', 'k2'] }, x: 50.5, y: 24 } as never), phone, '?3d'); log['errs_' + tag] = errs;
  await p.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); await p.evaluate(() => { (window as any).__game.scene.setQuality(2, true); }); for (let i = 0; i < 3; i++) await p.keyboard.press('Escape'); await p.waitForTimeout(1500);
  await still(p, `${out}/${tag}_1_hud.png`); flush(); await p.evaluate(() => { (window as any).__game.S.P.kills = 140; }); await p.waitForTimeout(1700); await still(p, `${out}/${tag}_2_done.png`); await p.evaluate(() => document.getElementById('nvB')?.click()); await p.waitForTimeout(700); await still(p, `${out}/${tag}_3_list.png`); flush(); await p.context().close();
};
try { await go(true, 'wide'); await go('portrait', 'tall'); } catch (e) { log.err = String((e as Error).stack || e).slice(0, 800); } finally { await b.close(); stopServer(); flush(); }

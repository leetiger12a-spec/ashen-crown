// 첨탑 181~210층 촬영(200·244): 일반 층·정예 층·수호자 셋, 휴대폰 크기 전투 화면과 도전 창. 게임 고리를 세우고 한 장씩 그려 찍음.
// 실행: npm run build && node tools/shots/tower.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=tower, mode=floor,boss,phone (비우면 모두)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.MODE || 'floor,boss,phone'] = process.argv.slice(2), on = (k: string) => only.split(',').includes(k);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
await startServer(); const b = await launch();
async function ready(phone: boolean) {
  const { page, errs } = await open(b, saveOf({ lv: 640, cls: 'knight', inv: { red: 50, blue: 50, tpt: 9 }, gold: 9e6, wep: { id: 'hesb', e: 7, g: 3 }, arm: { id: 'hesa', e: 7, g: 3 }, tower: { best: 180, top: '2026-12-18', rec: 85 } }), phone, '?3d'); if (!phone) await page.setViewportSize({ width: 960, height: 540 });
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as any, { S, AR, scene: s } = w.__game, P = S.P; s.app.ticker.draw = () => { }; s.app.ticker.fns.length = 0; s.setQuality(0, true);
    w.step = (n: number) => { for (let i = 0; i < n; i++) s.update(1 / 60); };
    /** f 층에 서서 적을 보기 좋은 자리에 세움 */ w.floor = (f: number, zoom: number) => { if (AR.AR.mode) AR.leave(); P.tower.best = f - 1; AR.enterTower(); s.zoom = zoom; const L = S.mons.filter((m: any) => m.inst && !m.dead); w.L = L; w.pose = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, hp: S.maxHp(), mp: S.maxMp(), x: 41.6, y: 191.6 }); L.forEach((m: any, i: number) => { const boss = m.d.boss; m.x = boss ? 40 : 38.4 + i * 1.5 + (i % 2) * .4; m.y = boss ? 189 : 190.6 - i * 1.1 + (i % 2) * .9; m.path = []; m.atkA = 0; if (boss) P.tgt = m; }); }; w.pose(); w.step(20); return L.map((m: any) => `${m.d.n} Lv${m.d.lv} 체력 ${m.mhp}`); };
    w.shot = () => { w.pose(); w.step(30); s.r.render(s.sc, s.cam); return s.r.domElement.toDataURL('image/webp', .92); };
  });
  return { page, errs };
}
const run = async (name: string, f: () => Promise<unknown>) => { const t0 = Date.now(); try { log[name] = { ok: true, r: await f(), ms: Date.now() - t0 }; } catch (e) { log[name] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
try {
  if (on('floor') || on('boss')) await run('desk', async () => {
    const { page, errs } = await ready(false), r: Record<string, unknown> = {};
    for (const [f, k, z] of [[185, 'floor', 1], [195, 'floor', 1], [205, 'floor', 1], [190, 'boss', 1], [200, 'boss', 1], [210, 'boss', 1], [210, 'boss', 1.6]] as const) if (on(k)) {
      const n = `${f}${z > 1 ? '_near' : ''}`; r[n] = await page.evaluate(([f, z]) => (window as any).floor(f, z), [f, z] as const); await page.waitForTimeout(9000); await page.evaluate(() => (window as any).shot()); await page.waitForTimeout(2500); save(`floor_${n}`, await page.evaluate(() => (window as any).shot()));
    }
    await page.context().close(); return { r, errs };
  });
  if (on('phone')) await run('phone', async () => {
    const { page, errs } = await ready(true);
    await page.evaluate(() => (window as any).floor(210, 1)); await page.waitForTimeout(9000); await page.evaluate(() => { (window as any).shot(); }); await page.waitForTimeout(1500);
    save('phone_210', await page.evaluate(() => (window as any).shot())); await page.evaluate(() => (window as any).shot()); await page.screenshot({ path: `${out}/phone_210_full.png`, timeout: 120000 });
    for (const [best, n] of [[180, 'a'], [210, 'b']] as const) {
      await page.evaluate(best => { const { S, AR } = (window as any).__game, P = S.P; if (AR.AR.mode) AR.leave(); P.tower.best = best; P.tower.top2 = '2026-12-25'; P.tower.rec2 = 44; if (best === 210) { P.tower.top3 = '2026-12-31'; P.tower.rec3 = 51; } }, best);
      await page.evaluate(() => { document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()); document.querySelector<HTMLButtonElement>('button[data-v=mission]')!.click(); document.querySelector<HTMLButtonElement>('button[data-a=tab][data-v=chal]')!.click(); [...document.querySelectorAll('#panel h3')].find(h => h.textContent!.includes('엠버 타워'))!.scrollIntoView({ block: 'start' }); });
      await page.waitForTimeout(1000); await page.screenshot({ path: `${out}/phone_panel_${n}.png`, timeout: 120000 });
      await page.evaluate(() => document.querySelector('li.twr')!.scrollIntoView({ block: 'center' })); await page.waitForTimeout(800); await page.screenshot({ path: `${out}/phone_panel_${n}2.png`, timeout: 120000 });
    }
    await page.context().close(); return errs;
  });
} finally { await b.close(); stopServer(); flush(); }
console.log(JSON.stringify(log).slice(0, 3000));

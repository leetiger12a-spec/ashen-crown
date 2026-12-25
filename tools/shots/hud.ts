// 209 화면(HUD) 겹침 재기·사진: 네 직업 × 휴대폰 크기 아홉 × 붐비는 상태를 실제 자리로 재서 log.json 에 겹친 쌍을 적고, 사용자 휴대폰 크기로 몇 장 찍음.
// 실행: npm run build && node tools/shots/hud.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=hud, mode=lap,pic (비우면 모두)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
import { SIZES, PORT, PC, BUFS, LOGS, freeze, resize, look, states } from '../../tests/ui/hudlap.ts';
const [out = 'shots', only = process.env.MODE || 'lap,pic'] = process.argv.slice(2), on = (k: string) => only.split(',').includes(k); mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const run = async (name: string, f: () => Promise<unknown>) => { const t0 = Date.now(); try { log[name] = { r: await f(), ms: Date.now() - t0 }; } catch (e) { log[name] = { err: String((e as Error).message || e).slice(0, 500), ms: Date.now() - t0 }; } flush(); };
await startServer(); const b = await launch();
const ready = async (cls: string, ph: boolean | 'portrait' = true) => { const o = await open(b, saveOf({ lv: 614, cls, inv: { red: 3750, blue: 3421, ret: 17 }, gold: 36588837, q: { i: 158, c: 0 } }), ph, '?3d'); for (let i = 0; i < 3; i++) await o.page.keyboard.press('Escape'); await o.page.evaluate(() => (window as any).__game.scene.setPerf(true)); return o; };
try {
  const jobs = [...Object.keys(BUFS).map(c => [c, true, SIZES] as const), ['mage', 'portrait', PORT] as const, ['mage', false, PC] as const], lap = ([cls, ph, L]: typeof jobs[number]) => run(`lap_${cls}_${ph}`, async () => {
    const { page, errs } = await ready(cls, ph); await freeze(page); await page.waitForTimeout(1200); const all: Record<string, string[]> = {}; let n = 0;
    for (const [i, z] of L.entries()) { await resize(page, z); await page.waitForTimeout(150); for (const [s, h] of states(cls)) { const r = await look(page, h); n++; for (const x of [...r.lap, ...r.out.map(o => '화면 밖 ' + o)]) { const m = /^(.*?)( [\d.]+)?$/.exec(x)!; (all[m[1]] ??= []).push(`${i} ${s}${m[2] ?? ''}`); } } }
    await page.context().close(); return { n, errs, all: Object.fromEntries(Object.entries(all).map(([k, v]) => [k, [v.length, ...v.slice(0, 4)]])) };
  });
  if (on('lap')) for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(lap));   // 셋씩 함께
  if (on('pic')) await run('pic', async () => {
    const { page, errs } = await ready('mage'); await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing(); }, null, { timeout: 180000 }).catch(() => { }); await page.waitForTimeout(6000); await freeze(page);
    const P: [string, number, Parameters<typeof look>[1]][] = [['1_버프넷', 0, { bufs: BUFS.mage, zone: 60, log: LOGS.slice(0, 3), gold: 36588837 }], ['2_보스', 0, { bufs: BUFS.mage, tgt: 'bazelas', streak: 128, log: LOGS.slice(0, 3), gold: 36588837 }], ['3_둔화_긴퀘스트', 0, { bufs: BUFS.mage, slow: true, quest: 161, log: LOGS }], ['4_첨탑', 1, { bufs: BUFS.mage, mode: 'tower', tgt: 'bazelas', log: LOGS }], ['5_작은화면', 4, { bufs: BUFS.mage, tgt: 'bazelas', log: LOGS }], ['6_아이폰', 5, { bufs: BUFS.mage, zone: 26, log: LOGS }], ['7_보스이름', 0, { bufs: BUFS.mage, banner: ['프리즘 하이드라 바젤라스', '프리즘 필드', ''], log: LOGS }]];
    for (const [n, z, h] of P) { await resize(page, SIZES[z]); await page.evaluate(() => { const w = window as any, a = document.getElementById('again')!; a.id = ''; w.__game.scene.app.ticker.draw = w.draw0; setTimeout(() => { a.id = 'again'; }, 2500); }); await page.waitForTimeout(5000); await look(page, h); if (h.zone !== undefined) await page.evaluate(() => { const z = document.getElementById('zone')!, t = setInterval(() => z.classList.add('on'), 30); setTimeout(() => clearInterval(t), 20000); }); await page.waitForTimeout(400); await page.screenshot({ path: `${out}/${n}.png` }); }
    await page.context().close(); return errs;
  });
} finally { await b.close(); stopServer(); flush(); }
console.log(JSON.stringify(log).slice(0, 6000));

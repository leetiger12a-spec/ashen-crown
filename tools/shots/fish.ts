// 286 낚시 촬영: 던지기·기다림·입질·끌어올리기·낚은 물고기(흔한 것부터 전설까지), 도감 창(폰)
// 실행: npm run build && node tools/shots/fish.ts [출력 폴더]   ·  GitHub: Screenshots → set=fish
import { mkdirSync, writeFileSync } from 'node:fs';
import { still } from './still.ts';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
const [out = 'shots'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
await startServer(); const b = await launch(); const { page, errs } = await open(b, saveOf({ lv: 120, cls: 'knight', gold: 1000, pet: { lv: 5, on: true } } as never), true, '?3d'); log.errs = errs;
const run = async (n: string, f: () => Promise<unknown>) => { try { log[n] = { ok: true, r: await f() }; } catch (e) { log[n] = { ok: false, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
try {
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => { const w = window as any, { S, FU, scene } = w.__game, P = S.P; setInterval(() => { P.hp = S.maxHp(); P.dead = 0; for (const m of S.mons) if (Math.hypot(m.x - P.x, m.y - P.y) < 12) m.stun = 9; }, 50); P.x = S.START.x; P.y = S.START.y; FU.goBank(); const e = P.path.at(-1); P.x = e.x; P.y = e.y; P.path = []; scene.zoom = 1.25; scene.setQuality(2, true); });
  await run('button', async () => { await page.waitForSelector('#fishB:not([hidden])', { timeout: 20000 }); await page.waitForTimeout(1500); await still(page, `${out}/1_button.png`); await page.click('#fishB'); });
  const ph = async (n: string, p: string, set: string, wait = 400) => run(n, async () => { await page.evaluate(([p, set]) => { const w = window as any, F = w.__game.FU.FS, D = w.__game.fishBy; clearInterval(w.hold); const f = JSON.parse(set); w.hold = setInterval(() => { Object.assign(F, { ph: p, t: f.t ?? 5, ...f, ...(f.id ? { fish: D[f.id] } : {}) }); }, 16); }, [p, set]); await page.waitForTimeout(wait); await still(page, `${out}/${n}.png`); });
  await page.waitForTimeout(700); await still(page, `${out}/2_cast.png`);
  await page.waitForFunction(() => !!(window as any).__game.scene.fishS, null, { timeout: 30000 });
  await ph('3_wait', 'wait', '{"t":4,"nib":-1}', 2500); await ph('4_bite', 'bite', '{"t":0.6,"id":"carp","cm":60}', 900); await ph('5_reel', 'reel', '{"id":"koi","cm":80,"f":0.55,"z":0.38,"prog":0.6}', 2000);
  for (const [i, [id, cm]] of ([['trout', 40], ['puffer', 38], ['angler', 90], ['king', 200], ['sail', 300], ['levia', 480], ['dragon', 440], ['moon', 250]] as const).entries()) await ph(`6_${i}_${id}`, 'show', JSON.stringify({ t: .4, id, cm, neu: i % 2 === 0, n: i }), 1500);
  await page.evaluate(() => { const w = window as any; clearInterval(w.hold); w.__game.FU.stopFish(); });
  await page.context().close(); const n: Record<string, [number, number]> = {}; for (const id of ['dace', 'trout', 'perch', 'carp', 'pike', 'catfish', 'koi', 'king', 'puffer', 'eel', 'tang', 'moon', 'smelt', 'char', 'horn', 'sturgeon']) n[id] = [3, 42.5];
  const o = await open(b, saveOf({ lv: 120, cls: 'mage', gold: 1, fish: { n, day: '', got: 0, set: [] } } as never), 'portrait', '?3d'), p = o.page; await run('dex', async () => { await p.waitForTimeout(3000); for (let i = 0; i < 3; i++) await p.keyboard.press('Escape'); await p.keyboard.press('c'); await p.click('[data-a=tab][data-v=dex]'); await p.click('[data-a=dcat][data-v=fish]'); await p.waitForTimeout(1500); await still(p, `${out}/7_dex.png`); return p.evaluate(() => { const e = document.getElementById('panel')!; return [e.scrollWidth, e.clientWidth]; }); });
} finally { await b.close(); stopServer(); flush(); }

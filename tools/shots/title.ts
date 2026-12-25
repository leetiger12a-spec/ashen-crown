// 첫 화면들(203): 불러오기·캐릭터 선택·직업 선택·휴식 보상 창을 휴대폰 가로 크기로 찍고, 첫 화면이 뜨는 시간과 받은 용량을 잰다.
// 실행: npm run build && MODE=load,cls node tools/shots/title.ts <폴더>. MODE 를 비우면 모두. art = 불러오기 그림에 쓸 뒷모습 오려 찍기(직업 모델이 바뀌면 다시)
import { mkdirSync, writeFileSync } from 'node:fs';
import type { BrowserContext, Page } from 'playwright';
import { startServer, stopServer, launch, saveOf, KEY, URL } from '../../tests/e2e/helpers.ts';

const out = process.argv[2] || 'shots', M = (process.env.MODE || 'load,cls,slot,off,small,lite,ms').split(','), on = (k: string) => M.includes(k);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const BIG = { width: 932, height: 430 }, SMALL = { width: 640, height: 360 };
const S3 = [saveOf({ cls: 'lord', lv: 247, wep: { id: 'hesb', e: 15, g: 4 }, arm: { id: 'hesa', e: 12, g: 4 }, q: { i: 160, c: 0 } }), saveOf({ cls: 'archer', lv: 92, wep: { id: 'stormb', e: 9, g: 3 }, arm: { id: 'stormp', e: 7, g: 2 }, q: { i: 70, c: 0 }, ts: Date.now() - 86e5 }), null];

await startServer();
const b = await launch();
async function start(name: string, vp: { width: number; height: number }, saves: (object | null)[], o: { q?: string; reduce?: boolean; wait?: boolean; dsf?: number } = {}) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: o.dsf ?? 2, hasTouch: true, isMobile: true, reducedMotion: o.reduce ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  await ctx.addInitScript(([key, s, q]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); (s as (object | null)[]).forEach((x, i) => { if (x) localStorage.setItem(key + (i ? `-s${i}` : ''), JSON.stringify(x)); }); if (q) localStorage.setItem('ac3d.q', q as string); }, [KEY, saves, o.q ?? ''] as const);
  const page = await ctx.newPage(), errs: string[] = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (/Shader Error|INVALID_/.test(m.text())) errs.push(m.text().slice(0, 400)); });
  log[name] = { errs }; if (o.wait !== false) { await page.goto(URL + '?3d'); await ready(page); }
  return { ctx, page };
}
const ready = (p: Page) => p.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 180000 });
const snap = async (p: Page, n: string) => { await p.screenshot({ path: `${out}/${n}.png`, timeout: 180000 }); };
/** 3D 무대가 다 차려질 때까지(예전 화면에는 무대가 없으니 그냥 지나감) */
const staged = async (p: Page) => { await p.waitForFunction(() => { const s = (window as any).__game.scene; return !s.stage || s.stage.ready; }, null, { timeout: 180000 }); await p.waitForTimeout(2500); };
async function one(name: string, f: () => Promise<BrowserContext | void>) { const t = Date.now(); let c: BrowserContext | void; try { c = await f(); log[name] = { ...(log[name] as object ?? {}), ok: true, ms: Date.now() - t }; } catch (e) { log[name] = { ...(log[name] as object ?? {}), ok: false, err: String((e as Error).message || e).slice(0, 400) }; } finally { await c?.close().catch(() => {}); console.log(name, JSON.stringify(log[name])); } }
/** 불러오기 화면: 3D 뼈대 파일을 붙잡아 두고 그동안 찍음 */
async function loading(name: string, vp: typeof BIG, saves: (object | null)[], o: { q?: string; reduce?: boolean } = {}) {
  const { ctx, page } = await start(name, vp, saves, { ...o, wait: false }); let go = () => {}; const hold = new Promise<void>(r => { go = r; });
  await page.route('**/rig.glb*', async r => { await hold; await r.continue(); }); await page.goto(URL + '?3d', { waitUntil: 'commit' });
  await page.waitForSelector('#loading'); await page.waitForTimeout(900); await snap(page, `${name}_a`); await page.waitForTimeout(6000); await snap(page, `${name}_b`); go();
  await ready(page).catch(() => {}); return ctx;
}
try {
  if (on('load')) { await one('1_load', () => loading('1_load', BIG, S3)); await one('1_load_new', () => loading('1_load_new', BIG, [])); }
  if (on('slot')) await one('2_slot', async () => { const { ctx, page } = await start('2_slot', BIG, S3); await staged(page); await snap(page, '2_slot_a'); const c = page.locator('[data-a="ssel"][data-v="1"]'); if (await c.count()) { await c.click(); await staged(page); await snap(page, '2_slot_b'); const e = page.locator('[data-a="ssel"][data-v="2"]'); await e.click(); await staged(page); await snap(page, '2_slot_c'); } return ctx; });
  if (on('cls')) await one('3_cls', async () => { const { ctx, page } = await start('3_cls', BIG, []); await staged(page); await snap(page, '3_cls_knight'); for (const id of ['archer', 'mage', 'lord']) { await page.click(`.cpick [data-v=${id}]`); await page.waitForTimeout(700); if (on('move')) await snap(page, `3_cls_${id}_move`); await staged(page); await snap(page, `3_cls_${id}`); } return ctx; });
  if (on('off')) await one('4_off', async () => { const { ctx, page } = await start('4_off', BIG, [{ ...S3[0]!, ts: Date.now() - 4.2 * 36e5 }]); await page.waitForTimeout(1500); await snap(page, '4_off'); return ctx; });
  if (on('small')) { await one('5_small_load', () => loading('5_small_load', SMALL, S3)); await one('5_small_slot', async () => { const { ctx, page } = await start('5_small_slot', SMALL, S3); await staged(page); await snap(page, '5_small_slot'); return ctx; }); await one('5_small_cls', async () => { const { ctx, page } = await start('5_small_cls', SMALL, []); await staged(page); await snap(page, '5_small_cls'); return ctx; }); }
  if (on('lite')) { await one('6_lite', async () => { const { ctx, page } = await start('6_lite', BIG, [], { q: '3', reduce: true }); await staged(page); await snap(page, '6_lite_cls'); return ctx; }); await one('6_lite_load', () => loading('6_lite_load', BIG, S3, { q: '3', reduce: true })); }
  // 첫 화면 그림이 뜬 때·게임에 들어간 때·받은 용량(처음 여는 사람, 캐시 없음). 3번 재어 가운데 값
  if (on('ms')) await one('ms', async () => {
    const R: number[][] = []; for (let i = 0; i < 3; i++) {
      const { ctx, page } = await start('ms', BIG, [S3[0]], { wait: false, dsf: 1 }); let bytes = 0, before = 0, done = false; const cdp = await ctx.newCDPSession(page); await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; if (!done) before = bytes; });
      await page.goto(URL + '?3d', { waitUntil: 'commit' }); await ready(page); done = true; const t = await page.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, img: Math.max(0, ...(performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(r => /title|key|bg|castle|knight|lord|mage|archer|sky/.test(r.name.split('/').pop()!) && /webp/.test(r.name)).map(r => r.responseEnd)), now: performance.now() }));
      R.push([t.fcp, t.img, t.now, before / 1024]); await ctx.close();
    }
    log.ms = Object.fromEntries(['처음그림ms', '첫화면그림다받음ms', '들어감ms', '받은KB'].map((k, i) => [k, Math.round(R.map(r => r[i]).sort((a, b) => a - b)[1])]));
  });
  // 불러오기 그림(title_layers.py party)에 쓸 네 직업의 뒷모습: 검은·흰 배경으로 두 번 찍어 투명도를 구함
  if (on('art')) for (const [cls, w, a, turn] of [['knight', 'starb', 'starp', 2.75], ['archer', 'sunb', 'sunp', 3.5], ['mage', 'rimeb', 'rimep', 2.8], ['lord', 'kairb', 'kaira', 3.55]] as const) await one(`art_${cls}`, async () => {
    const { ctx, page } = await start(`art_${cls}`, { width: 1240, height: 960 }, [saveOf({ lv: 200, cls, wep: { id: w, e: 0, g: 4 }, arm: { id: a, e: 0, g: 4 } })], { dsf: 1 }); await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me?.wk && !s.dressing(); }, null, { timeout: 120000 });
    const r = await page.evaluate(([turn, far]) => { const { S, scene: s } = (window as any).__game, P = S.P, G = s.r, sc = G.setClearColor.bind(G); P.auto = false; s.app.ticker.draw = () => {}; P.mv = false; P.tgt = null; S.mons.length = 0; P.hitT = 0; for (let i = 0; i < 12; i++) s.update(1 / 30); s.shot(64, 64, true); return [0x000000, 0xffffff].map(c => { G.setClearColor = (k: any, al: number) => sc(al === 1 ? c : k, al); const u = s.shot(1200, 940, false, turn, far); G.setClearColor = sc; return u; }); }, [turn, cls === 'mage' ? 1.42 : 1.2]);
    r.forEach((u: string, i: number) => writeFileSync(`${out}/back_${cls}_${i}.webp`, Buffer.from(u.split(',')[1], 'base64'))); return ctx;
  });
} finally { await b.close(); stopServer(); }
writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
console.log(JSON.stringify(log));

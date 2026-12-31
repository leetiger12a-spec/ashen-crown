// 290 살아 움직이는 마을 촬영과 재기: 하루의 네 때(앞뒤 비교용, 같은 자리), 가까이(MODE=near), 그리기 횟수·시간
// 실행: npm run build && node tools/shots/village.ts [출력 폴더]   ·  GitHub: Screenshots → set=village, mode=near|phone|perf (없으면 네 때와 재기)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
const [out = 'shots'] = process.argv.slice(2); mkdirSync(out, { recursive: true }); const MODE = process.env.MODE || 'day,perf';
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
await startServer(); const b = await launch();
const start = async (phone: true | 'portrait') => {
  const { page: p, errs } = await open(b, saveOf({ lv: 60, cls: 'knight', gold: 1000, x: 17.5, y: 41.5, opt: {} } as never), phone, '?3d'); (log.errs ??= [] as string[]) && (log.errs = errs);
  await p.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX && s.folkU.length > 8; }, null, { timeout: 240000 }); for (let i = 0; i < 3; i++) await p.keyboard.press('Escape'); await p.waitForTimeout(3000);
  await p.evaluate(() => { const w = window as any, { S, scene: s } = w.__game, P = S.P, t = s.app.ticker; t.draw = () => { }; t.stop?.(); S.mons.length = 0; s.setQuality(0, true); s.update0 = s.update.bind(s); s.update = () => { };
    /** 게임 시각을 그 때로 하고 sec 초 흘림 */ w.at = (ph: number, sec: number, x = 17.5, y = 41.5, z = 1) => { P.x = x; P.y = y; P.path = []; P.auto = P.qAuto = false; P.hp = 1e5; s.zoom = z; if (ph >= 0) s.time = 240 * (4 + ph); for (let i = 0; i < sec * 30; i++) s.update0(1 / 30); };
    w.shot = () => { s.r.render(s.sc, s.cam); s.post?.(); return ''; }; });
  return { p };
};
const snap = async (p: Awaited<ReturnType<typeof start>>['p'], n: string) => { await p.evaluate(() => { const w = window as any, s = w.__game.scene, t = s.app.ticker; delete t.draw; if (!t.draw || t.draw.toString().length < 12) s.r.render(s.sc, s.cam); else t.draw(); const g = s.r.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); t.draw = () => { }; }); await p.screenshot({ path: `${out}/${n}.png`, timeout: 150000 }); };
const one = async (n: string, f: () => Promise<unknown>) => { try { log[n] = await f() ?? true; } catch (e) { log['err_' + n] = String((e as Error).message || e).slice(0, 400); } flush(); };
try {
  if (MODE.includes('day')) await one('day', async () => { const { p } = await start(true); for (const [n, ph] of [['1_morning', .08], ['2_day', .36], ['3_dusk', .5], ['4_night', .72]] as const) { await p.evaluate(([ph]) => (window as any).at(ph, 8, 17.5, 41.5, .8), [ph]); await snap(p, n); } await p.context().close(); });
  if (MODE.includes('perf')) await one('perf', async () => { const { p } = await start(true); const r = await p.evaluate(() => { const w = window as any, s = w.__game.scene, gl = s.r.getContext(), px = new Uint8Array(4), mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2), o: any = {};
    for (const q of [0, 3]) { s.setQuality(q, true); const U: number[] = [], D: number[] = [], C: number[] = [], T: number[] = []; for (let k = 0; k < 10; k++) { w.at(.03 + k / 10, 3, 16.5, 41.5, .8); let t = performance.now(); for (let i = 0; i < 40; i++) s.update0(1 / 30); U.push((performance.now() - t) / 40); s.r.info.autoReset = false; for (let i = 0; i < 3; i++) { s.r.info.reset(); t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i) D.push(performance.now() - t); } C.push(s.r.info.render.calls); T.push(s.r.info.render.triangles); } o['q' + q] = { update_ms: mid(U), draw_ms: mid(D), calls: [Math.min(...C), mid([...C]), Math.max(...C)], tris: mid(T) }; }
    return o; }); await p.context().close(); return r; });
  if (MODE.includes('near')) await one('near', async () => { const { p } = await start(true); const L = await p.evaluate(() => ((window as any).__game.scene.villageShots?.() ?? []) as { n: string; ph: number; x: number; y: number; z: number; s?: number }[]); for (const q of L) { await p.evaluate(q => (window as any).at(q.ph, q.s ?? 10, q.x, q.y, q.z), q); await snap(p, 'n_' + q.n); } await p.context().close(); return L.length; });
  if (MODE.includes('phone')) await one('phone', async () => { const { p } = await start('portrait'); await p.evaluate(() => (window as any).at(.3, 8, 17.5, 41.5, 1)); await snap(p, 'p_day'); await p.evaluate(() => (window as any).at(.72, 8, 17.5, 41.5, 1)); await snap(p, 'p_night'); await p.context().close(); });
} finally { await b.close(); stopServer(); flush(); }

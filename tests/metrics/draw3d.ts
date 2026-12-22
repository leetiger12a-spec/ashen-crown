// 3D 화면 그리기 부담: 자리·직업마다 그리기 호출 수·면 수·장면 갱신 JS 시간(CPU 4배 느리게). GPU 없는 곳에서도 비교 가능(FPS 는 아님)
// 사용: npm run build && PORT=4300 node tests/metrics/draw3d.ts [직업...]   다른 판과 비교하려면 그 판 폴더에서 같은 파일을 실행
import { startServer, stopServer, launch, open, saveOf } from '../e2e/helpers.ts';
const CLS = process.argv.length > 2 ? process.argv.slice(2) : ['knight', 'archer', 'mage']; await startServer(); const b = await launch();
try { for (const cls of CLS) {
  const { page, errs } = await open(b, saveOf({ lv: 100, cls, wep: { id: 'great', e: 7, g: 2 } }), true, '?3d');
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me?.mk && s.MX; }, null, { timeout: 60000 }); await page.waitForTimeout(2500); await page.evaluate(() => { (window as any).__draw = (window as any).__game.scene.app.ticker.draw; (window as any).__game.scene.app.ticker.draw = () => {}; });   // 재는 동안 자동 그리기 끔(소프트웨어 GPU 는 한 장에 몇 초)
  const c = await page.context().newCDPSession(page);
  for (const [n, k] of [['마을', ''], ['사냥', 'mob'], ['보스', 'boss']]) {
    const r = await page.evaluate(async k => { const { S, scene } = (window as any).__game, P = S.P; P.auto = false; P.tgt = null; P.path = []; P.hp = S.maxHp();
      if (!k) { P.x = S.START.x; P.y = S.START.y; } else { const L = S.mons.filter((m: any) => !m.dead && (k === 'boss') === !!m.d.boss), N = (m: any) => S.mons.filter((x: any) => !x.dead && Math.hypot(x.x - m.x, x.y - m.y) < 12).length; const m = k === 'boss' ? L[0] : L.reduce((a: any, q: any) => N(q) > N(a) ? q : a); P.x = m.x - 2; P.y = m.y; }
      for (let i = 0; i < 6; i++) { S.update(.016); scene.update(.016); await new Promise(f => setTimeout(f, 120)); }
      scene.r.render(scene.sc, scene.cam); const I = scene.r.info.render; return { calls: I.calls, tri: I.triangles, n: S.mons.filter((m: any) => !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 22).length }; }, k);
    await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const js = await page.evaluate(() => { const { S, scene } = (window as any).__game, T: number[] = []; for (let i = 0; i < 90; i++) { const t = performance.now(); scene.update(.016); T.push(performance.now() - t); S.P.hp = S.maxHp(); } T.sort((a, b) => a - b); return [T[45], T[85]].map(v => +v.toFixed(1)); });
    await c.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    console.log(`${cls} ${n}: 호출 ${r.calls} 면 ${(r.tri / 1000).toFixed(0)}천 근처몹 ${r.n} 갱신 ${js[0]}ms(느린 5% ${js[1]}ms)`, errs.length ? errs : '');
  }
  await page.context().close();
} } finally { await b.close(); stopServer(); }

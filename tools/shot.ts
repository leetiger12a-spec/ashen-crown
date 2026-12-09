// 게임 화면 자동 촬영: node tools/shot.ts <출력.png> [x] [y] [확대] [시간초] [해골수]
// 예: node tools/shot.ts /tmp/a.png water 0 1.15 60 3   (x=water 이면 1지역 물가를 자동으로 찾음)
import { startServer, stopServer, launch, URL, KEY, saveOf } from '../tests/e2e/helpers.ts';
const [out, xs = 'water', ys = '0', zs = '1.15', ts = '60', ns = '3', ks = 'skel'] = process.argv.slice(2);
await startServer(); const b = await launch();
try {
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(([k, s]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.clear(); localStorage.setItem(k as string, JSON.stringify(s)); }, [KEY, saveOf({ lv: 30, hp: 99999, cls: process.env.CLS || 'knight' })] as const);
  const page = await ctx.newPage(); await page.goto(URL + (process.env.QS ? (URL.includes('?') ? '&' : '?') + process.env.QS : ''));   // QS=nopaint 등 주소 옵션
  await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  await page.evaluate(([xs, ys, zs, ts, ns, ks]) => {
    const { S, scene } = (window as any).__game, P = S.P;
    let x = +xs, y = +ys;
    if (xs === 'water') {   // 물 타일이 주변 반경 6에 30~60% 인 걷기 가능 지점
      const { M } = (window as any).__game; let best = 0;
      for (let ty = 2; ty < 78; ty++) for (let tx = 2; tx < 78; tx++) {
        if (M.map[ty * M.W + tx] !== M.Tl.G) continue; let w = 0;
        for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (M.map[(ty + dy) * M.W + tx + dx] === M.Tl.WA) w++;
        const sc = -Math.abs(w / 169 - .4); if (!best || sc > best) { best = sc; x = tx + .5; y = ty + .5; }
      }
    }
    if (xs.startsWith('find:')) {   // find:lamp | find:torch | find:portal | find:<장식 종류>(bones·vent·deadtree…)  [ys = 몇 번째]
      const { M } = (window as any).__game, k = xs.slice(5), n = +ys || 0;
      const L = k === 'lamp' ? M.lamps : k === 'torch' ? M.torches : k === 'portal' ? M.portals : M.decos.filter((d: any) => d.kind === k);
      const o = L[Math.min(n, L.length - 1)]; x = o.x + (k === 'torch' ? 1.5 : .8); y = o.y + (k === 'torch' ? 1.5 : .8);
    }
    P.x = x; P.y = y; scene.zoom = +zs; scene.time = +ts;
    const sk = S.mons.filter((m: any) => ks.split(',').includes(m.key)).slice(0, +ns);
    sk.forEach((m: any, i: number) => { const a = i / Math.max(1, sk.length) * Math.PI * 2 + .5; m.x = m.sx = P.x + Math.cos(a) * 2.5; m.y = m.sy = P.y + Math.sin(a) * 2.5; m.st = 'idle'; });
    for (let i = 0; i < 40; i++) { S.update(.05); scene.update(.05); }
    scene.time = +ts;
  }, [xs, ys, zs, ts, ns, ks]);
  if (process.env.HIDE) await page.evaluate(h => { const sc = (window as any).__game.scene; for (const k of h.split(',')) sc[k].visible = false; }, process.env.HIDE);
  if (process.env.NOUI) await page.addStyleTag({ content: 'body > *:not(#game) { display: none !important } #game > *:not(canvas) { display: none !important }' });
  await page.waitForTimeout(2500);   // 지면 청크 굽기 대기
  await page.screenshot({ path: out });
} finally { await b.close(); stopServer(); }

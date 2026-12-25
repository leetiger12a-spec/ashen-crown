// 강화 성공·실패 연출 촬영(194): 단계(열) × 지난 시간(행)을 한 장에 모아 찍고, 창을 띄운 실제 화면(휴대폰 가로·세로, PC)에서 보이는지, 터지는 순간 한 장 그리는 시간을 잼.
// 실행: npm run build && node tools/shots/enchant.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=enchant, mode 에 묶음(knight·archer·mage·lord·panel·ms, 쉼표로 여럿. 비우면 knight,panel,ms)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.MODE || 'knight,panel,ms'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
const flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const INV = { sw: 99, sa: 99, bsw: 99 };

await startServer(); const b = await launch();
/** 게임을 열고 도우미(w.*)를 심음 */
async function ready(cls: string, phone: boolean | 'portrait', size?: { width: number; height: number }) {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls, inv: INV, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), phone, '?3d'); if (size) await page.setViewportSize(size);
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P, D = 1 / 60;
    const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;   // 풀밭 가운데 나무가 카메라를 안 가리는 곳(glow.ts 와 같음)
    for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
    w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; };
    w.pose = () => { const u = s.me, a = Math.atan2(s.cam.position.x - P.x, s.cam.position.z - P.y); u.yaw = a + (u.bow ? -.7 : .35); u.o.rotation.y = u.yaw; };
    w.step = (n: number) => { for (let i = 0; i < n; i++) { s.update(D); w.pose(); } };
    w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
    /** 정해진 결과로 주문서 한 장: ok 성공, 아니면 실패 */
    w.luck = (ok: boolean, f: () => void) => { const r = Math.random; Math.random = () => ok ? 0 : .99; try { f(); } finally { Math.random = r; } };
    w.crop = (g: CanvasRenderingContext2D, i: number, j: number, W: number, H: number, up = 1.45) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth, v = s.me.o.position.clone(); v.y += up; v.project(s.cam); const cx = (v.x * .5 + .5) * c.width, cy = (.5 - v.y * .5) * c.height; g.drawImage(c, cx - W / 2 * pr, cy - H / 2 * pr, W * pr, H * pr, i * W, j * H, W, H); };
  });
  return { page, errs };
}
try {
  for (const cls of ['knight', 'archer', 'mage', 'lord'].filter(c => only.split(',').includes(c))) {
    const t0 = Date.now(); try {
      const { page, errs } = await ready(cls, false, { width: 500, height: 540 });
      await page.evaluate(() => { const w = window as any, s = w.__game.scene; s.setQuality(0, true); s.app.ticker.draw = () => { }; w.still(); w.step(5); }); await page.waitForTimeout(4000);
      for (const [name, how, night] of [['1_ok_day', 'ok', false], ['2_ok_night', 'ok', true], ['3_lost', 'lost', false]] as const) {
        const u = await page.evaluate(({ how, night }) => {
          const w = window as any, { S, scene: s } = w.__game, P = S.P, W = 300, H = 400, T = [.1, .25, .5, .85], L = how === 'ok' ? [1, 5, 7, 9, 10, 12, 15] : [6, 7, 9, 10, 12, 14, -10], cv = document.createElement('canvas'); cv.width = W * L.length; cv.height = H * T.length; const g = cv.getContext('2d')!; s.zoom = 1.9;
          L.forEach((e, i) => {
            const n = Math.abs(e); w.still(); P.wep = { id: 'sword', e: how === 'ok' ? n - 1 : n, g: 0 }; w.when(night); w.step(110); w.luck(how === 'ok', () => S.useItem(e < 0 ? 'bsw' : 'sw')); let at = 0;
            T.forEach((t, j) => { w.step(Math.round((t - at) * 60)); at = t; w.crop(g, i, j, W, H); }); g.fillStyle = '#fff'; g.font = '700 20px sans-serif'; g.fillText(how === 'ok' ? `+${n - 1}→+${n}` : e < 0 ? `+${n} 축복 −1` : `+${n} 증발`, i * W + 8, 24);
          }); return cv.toDataURL('image/webp', .9);
        }, { how, night });
        save(`${cls}_${name}`, u); log[`${cls}_${name}`] = { ok: true, ms: Date.now() - t0 }; flush();
      }
      log[cls] = { ms: Date.now() - t0, errs }; await page.context().close();
    } catch (e) { log[cls] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 300) }; } flush();
  }
  // 창을 띄운 채 단추로 강화: 휴대폰 가로·세로(돌린 화면), PC 큰 창·작은 창
  if (only.includes('panel')) for (const [name, phone, size, ok] of [['phone', true, undefined, true], ['phone_lost', true, undefined, false], ['portrait', 'portrait', undefined, true], ['pc1280', false, { width: 1280, height: 720 }, true], ['pc1000', false, { width: 1000, height: 640 }, true]] as const) {
    const t0 = Date.now(); try {
      const { page, errs } = await ready('knight', phone, size);
      await page.evaluate(() => { const w = window as any, P = w.__game.S.P, q = (x: string) => document.querySelector<HTMLElement>(x)!; w.still(); P.wep = { id: 'sword', e: 9, g: 0 }; q('[data-a="p"][data-v="inv"]').click(); q('.cells [data-v="i:sw"]').click(); });
      await page.waitForFunction(() => (window as any).__game.scene.side > 0, null, { timeout: 20000 }).catch(() => { });   // 창 옆으로 비키기는 게임 고리에서 일어남(예전 판에는 없음)
      const r = await page.evaluate(ok => {
        const w = window as any, { S, scene: s } = w.__game, P = S.P, q = (x: string) => document.querySelector<HTMLElement>(x)!; w.still(); w.step(60);
        w.luck(ok, () => q('[data-a="use"][data-v="sw"]').click()); w.step(16); s.update = () => { };   // 터지는 순간에 멈춰 둠
        const v = s.me.o.position.clone(); v.y += 1; v.project(s.cam); const p = q('#panel').getBoundingClientRect(); return { e: P.wep?.e ?? null, hero: [+((v.x + 1) / 2).toFixed(3), +((1 - v.y) / 2).toFixed(3)], panel: [p.left, p.top, p.width, p.height].map(Math.round), view: [innerWidth, innerHeight] };
      }, ok);
      await page.waitForTimeout(6000); await page.screenshot({ path: `${out}/panel_${name}.png`, scale: 'css', timeout: 150000 }); log[`panel_${name}`] = { ms: Date.now() - t0, ...r, errs }; await page.context().close();
    } catch (e) { log[`panel_${name}`] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 300) }; } flush();
  }
  // 속도: 가만히 ↔ +15 성공이 터지는 순간 ↔ +14 증발 순간. 한 장 그리는 시간(장치가 다 그릴 때까지)과 계산 시간의 가운데 값(ms)
  if (only.includes('ms')) try {
    const { page } = await ready('knight', true);
    log.ms = await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, P = S.P, gl = s.r.getContext(), px = new Uint8Array(4), out: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2); s.app.ticker.draw = () => { };
      for (const q of [0, 3]) { s.setQuality(q, true); w.still(); w.step(30); const R: any = { idle: [], ok15: [], lost14: [] }, C: any = { idle: [], ok15: [], lost14: [] }, N: any = {};
        for (let k = 0; k < 9; k++) for (const h of k % 2 ? ['idle', 'ok15', 'lost14'] : ['lost14', 'ok15', 'idle']) {
          w.still(); P.wep = { id: 'sword', e: 14, g: 0 }; w.step(100); if (h !== 'idle') w.luck(h === 'ok15', () => S.useItem('sw')); w.step(6); let t = performance.now(); for (let i = 0; i < 8; i++) s.update(1 / 60); C[h].push((performance.now() - t) / 8);
          t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) R[h].push(performance.now() - t); N[h] = [s.r.info.render.calls, s.r.info.render.triangles]; }
        out['q' + q] = Object.fromEntries(Object.keys(R).map(h => [h, { draw: mid(R[h]), upd: mid(C[h]), n: N[h] }])); }
      return out; });
    await page.context().close();
  } catch (e) { log.ms = { err: String((e as Error).message || e).slice(0, 300) }; } flush();
} finally { await b.close(); stopServer(); }
flush(); console.log(JSON.stringify(log));

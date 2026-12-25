// 23장(198) 촬영: 벌판·못·석등·회랑, 몬스터 다섯과 보스, 새 변신·인형, 새 장비를 입은 네 직업. 게임 고리를 세우고 한 장씩 그려 찍음.
// 실행: npm run build && node tools/shots/region23.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=region23, mode=land,mobs,boss,form,gear,icons,ms (비우면 icons 빼고 모두)
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.MODE || 'land,mobs,boss,form,gear,ms'] = process.argv.slice(2), on = (k: string) => only.split(',').includes(k);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64')), flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
if (on('icons')) { for (const c of ['knight', 'archer', 'mage']) { const r = spawnSync('node', ['tools/art/icons_stick.ts', out, c], { env: { ...process.env, ONLY: 'hesb' }, encoding: 'utf8', timeout: 240000 }); log['icons_' + c] = { code: r.status, out: (r.stdout + r.stderr).slice(-400) }; } flush(); }

if (['land', 'mobs', 'boss', 'form', 'gear', 'ms'].some(on)) {
  await startServer(); const b = await launch();
  async function ready(cls: string, size = { width: 960, height: 540 }) {
    const { page, errs } = await open(b, saveOf({ lv: 248, cls, inv: { red: 50, blue: 50, poly: 9 }, gold: 9e9, wep: { id: 'hesb', e: 7, g: 3 }, arm: { id: 'hesa', e: 7, g: 3 } }), false, '?3d'); await page.setViewportSize(size);
    await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
    await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, P = S.P; s.app.ticker.draw = () => { }; s.setQuality(0, true);
      w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; };
      w.go = (x: number, y: number) => { P.x = x; P.y = y; for (let i = 0; i < 6; i++) S.update(1 / 60); w.still(); P.x = x; P.y = y; };
      /** 찍을 것만 남기고 다른 몬스터는 벌판 구석으로 */ w.only = (keep: any[]) => { for (const m of S.mons) if (!keep.includes(m) && Math.hypot(m.x - P.x, m.y - P.y) < 26) { m.x = m.sx = 6; m.y = m.sy = 20; } };
      w.step = (n: number) => { for (let i = 0; i < n; i++) s.update(1 / 60); };
      w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
      w.grab = (g: CanvasRenderingContext2D, x: number, y: number, W: number, H: number, at?: any, up = 1) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth; if (!at) return void g.drawImage(c, 0, 0, c.width, c.height, x, y, W, H); const v = at.position.clone(); v.y += up; v.project(s.cam); g.drawImage(c, ((v.x + 1) / 2) * c.width - W / 2 * pr, ((1 - v.y) / 2) * c.height - H / 2 * pr, W * pr, H * pr, x, y, W, H); };
      w.sheet = (W: number, H: number) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!; g.font = '700 22px sans-serif'; g.fillStyle = '#101010'; g.fillRect(0, 0, W, H); return [cv, g]; };
    });
    return { page, errs };
  }
  const run = async (name: string, f: () => Promise<unknown>) => { const t0 = Date.now(); try { log[name] = { ok: true, r: await f(), ms: Date.now() - t0 }; } catch (e) { log[name] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
  try {
    if (on('land') || on('mobs') || on('boss') || on('form') || on('ms')) await run('knight', async () => {
      const { page, errs } = await ready('knight');
      const load = async (keys: string[]) => { await page.evaluate(keys => { const w = window as any, { S } = w.__game, P = S.P; const L = keys.map(k => S.mons.find((m: any) => m.key === k)); for (const m of L) { m.dead = false; m.hp = m.mhp; } void P; }, keys); };
      if (on('land')) for (const [n, x, y, night, zoom] of [['1_field', 44, 1950, false, 1], ['2_pond', 33, 1957, false, 1], ['3_dusk', 58, 1962, true, 1], ['4_hall', 40.5, 1981, false, 1], ['5_lamp', 45, 1957.5, false, 1.7]] as const) {
        await page.evaluate(({ x, y, night, zoom }) => { const w = window as any, s = w.__game.scene; s.zoom = zoom; w.go(x, y); if (zoom > 1) w.only([]); w.when(night); w.step(20); }, { x, y, night, zoom }); await page.waitForTimeout(5000);
        save('land_' + n, await page.evaluate(night => { const w = window as any; w.when(night); w.step(30); const [cv, g] = w.sheet(1280, 720); w.grab(g, 0, 0, 1280, 720); return cv.toDataURL('image/webp', .92); }, night));
      }
      if (on('mobs') || on('boss')) {
        await load(['duskf', 'lanmo', 'reedg', 'lantk', 'lantp', 'hesrin']);
        await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game; w.go(44, 1953); s.zoom = 1.6; const K = ['duskf', 'lanmo', 'reedg', 'lantk', 'lantp']; w.L = K.map(k => S.mons.find((m: any) => m.key === k)); for (const m of S.mons) if (!w.L.includes(m)) { m.ox = m.x; } w.pin = () => { w.L.forEach((m: any, i: number) => { m.x = 41.5 + i * 1.3; m.y = 1950.5 + (i % 2) * .9; m.dead = false; m.path = []; }); }; w.pin(); w.step(30); }); await page.waitForTimeout(9000);
        if (on('mobs')) save('mobs', await page.evaluate(() => {
          const w = window as any, { scene: s } = w.__game, [cv, g] = w.sheet(400 * 5, 460 * 2); w.when(false); s.zoom = 2.4;
          w.L.forEach((m: any, i: number) => { for (const [j, yaw] of [[0, .35], [1, 2.4]] as const) { w.L.forEach((o: any, q: number) => { o.x = q === i ? 45.5 : 60; o.y = q === i ? 1951 : 1948; }); w.go(46.3, 1953.4); w.only(w.L); w.L.forEach((o: any, q: number) => { o.x = q === i ? 46.1 : 70; o.y = q === i ? 1949.6 : 1944; }); w.step(24); const u = s.mu.get(m); if (!u) continue; const a = Math.atan2(s.cam.position.x - u.o.position.x, s.cam.position.z - u.o.position.z); s.update(1 / 60); u.o.rotation.y = a + yaw; u.o.updateMatrixWorld(true); w.grab(g, i * 400, j * 460, 400, 460, u.o, 1.15); if (!j) { g.fillStyle = '#fff'; g.fillText(m.d.n, i * 400 + 8, 30); } } });
          return cv.toDataURL('image/webp', .92);
        }));
        if (on('boss')) { await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game; s.zoom = 1; w.B = S.mons.find((m: any) => m.key === 'hesrin'); w.go(w.B.x - 1.5, w.B.y + 4); w.step(40); }); await page.waitForTimeout(8000);
          save('boss', await page.evaluate(() => { const w = window as any, { scene: s } = w.__game, [cv, g] = w.sheet(1280 + 520, 720), m = w.B; w.still(); w.step(30); w.grab(g, 0, 0, 1280, 720); s.zoom = 1.9; w.step(30); const u = s.mu.get(m), a = Math.atan2(s.cam.position.x - u.o.position.x, s.cam.position.z - u.o.position.z); u.o.rotation.y = a + .3; u.o.updateMatrixWorld(true); w.grab(g, 1280, 0, 520, 720, u.o, 1.9); return cv.toDataURL('image/webp', .92); })); }
      }
      if (on('form')) { await page.evaluate(() => { const w = window as any, { S, scene: s, DL } = w.__game, P = S.P; S.transform('dusk'); for (let i = 0; i < 2; i++) DL.dollUp('dusk'); P.doll.cur = 'dusk'; s.zoom = 2.2; w.go(44.5, 1960); w.only([]); w.step(30); }); await page.waitForTimeout(8000);
        save('form', await page.evaluate(() => {
          const w = window as any, { S, scene: s } = w.__game, P = S.P, [cv, g] = w.sheet(440 * 4, 460); w.when(false); w.still(); w.only([]); w.step(40); const f = (i: number, t: string, o: any, up = .8) => { w.grab(g, i * 440, 0, 440, 460, o, up); g.fillStyle = '#fff'; g.fillText(t, i * 440 + 8, 26); }, face = (u: any, yaw: number) => { const a = Math.atan2(s.cam.position.x - u.o.position.x, s.cam.position.z - u.o.position.z); u.o.rotation.y = a + yaw; u.o.updateMatrixWorld(true); };
          const u = s.formU ?? s.me; f(0, '변신(게임 자세)', u.o ?? s.me.o); if (u?.o) { face(u, .5); f(1, '변신 앞', u.o); face(u, 2.3); f(2, '변신 뒤', u.o); }
          S.untransform(); s.zoom = 2.6; w.step(150); f(3, '인형', s.doll ?? s.me.o, .35); void P; return cv.toDataURL('image/webp', .92);
        })); }
      if (on('ms')) log.ms = await page.evaluate(() => {   // 여러 지역의 그리기 양(면·묶음)을 최고 화질(0)과 휴대폰용 가벼운 화질(3)로 견줌. 몬스터·소품을 숨겨 몫을 나눔(소프트웨어 GPU 라 시간 대신)
        const w = window as any, { S, scene: s, M } = w.__game, out: Record<string, unknown> = {}; S.untransform(); s.zoom = 1;
        const cnt = () => { s.r.info.autoReset = false; s.r.info.reset(); s.r.render(s.sc, s.cam); const q = [s.r.info.render.triangles, s.r.info.render.calls]; s.r.info.autoReset = true; return q; };
        for (const Q of [0, 3]) { s.setQuality(Q, true); for (const [k, y0, y1] of [['4장 설원(늑대)', 262, 292], ['20장 협곡', 1222, 1252], ['22장 들판', 1342, 1374], ['23장 벌판', 1942, 1974], ['22장 왕좌', 1379, 1397], ['23장 회랑', 1979, 1997]] as const) {
          const A = [0, 0], B = [0, 0], C = [0, 0], n = 8; let top = 0; for (let i = 0; i < n; i++) { let x = 10 + i * 8, y = y0 + ((i * 7) % (y1 - y0)); for (let q = 0; q < 80 && [2, 3, 5, 9, 11, 13].includes(M.map[y * M.W + x]); q++) x = 8 + (x * 7 + 3) % 64; w.go(x + .5, y + .5); w.step(3); const add = (T: number[], q: number[]) => { T[0] += q[0] / n; T[1] += q[1] / n; }, a = cnt(); add(A, a); top = Math.max(top, a[0]); const L = [...s.mu.values()].filter((u: any) => u.o.visible); for (const u of L) u.o.visible = false; add(B, cnt()); const N = s.deco.near.sets.map((q: any) => q.im).filter((q: any) => q.visible); for (const q of N) q.visible = false; add(C, cnt()); for (const q of N) q.visible = true; for (const u of L) u.o.visible = true; }
          out[`${k} 화질${Q}`] = { 만면: +(A[0] / 1e4).toFixed(1), 최고: +(top / 1e4).toFixed(1), 몬스터: +((A[0] - B[0]) / 1e4).toFixed(1), 소품: +((B[0] - C[0]) / 1e4).toFixed(1), 나머지: +(C[0] / 1e4).toFixed(1), 묶음: Math.round(A[1]) }; } }
        return out;
      });
      await page.context().close(); return errs;
    });
    if (on('gear')) for (const cls of ['knight', 'archer', 'mage', 'lord']) await run('gear_' + cls, async () => {
      const { page, errs } = await ready(cls, { width: 720, height: 620 }); await page.evaluate(() => { const w = window as any; w.__game.scene.zoom = 2.5; w.go(44.5, 1960); w.step(30); }); await page.waitForTimeout(5000);
      save('gear_' + cls, await page.evaluate(() => { const w = window as any, { scene: s } = w.__game, [cv, g] = w.sheet(400 * 2, 520); w.when(false); w.still(); w.step(60); for (const [i, yaw] of [[0, .4], [1, 2.7]] as const) { const u = s.me, a = Math.atan2(s.cam.position.x - u.o.position.x, s.cam.position.z - u.o.position.z); s.update(1 / 60); u.o.rotation.y = a + yaw; u.o.updateMatrixWorld(true); w.grab(g, i * 400, 0, 400, 520, u.o, 1.1); } return cv.toDataURL('image/webp', .92); }));
      await page.context().close(); return errs;
    });
  } finally { await b.close(); stopServer(); flush(); }
}
console.log(JSON.stringify(log).slice(0, 3000));

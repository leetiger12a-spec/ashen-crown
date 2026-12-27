// 갑옷 강화 빛 단계별 촬영(196): 직업마다 강화 단계(열) × 낮·밤·무기도 같은 단계·달리기(행)를 한 장에, 뒷모습·쓰러짐·변신·기본 거리를 또 한 장에 모아 찍고, 강화 0 과 견줘 한 장 그리는 시간을 잼.
// 실행: npm run build && node tools/shots/armor.ts [출력 폴더] [직업,…]   ·  GitHub: Screenshots → Run workflow, set=armor, mode 에 직업(knight, 빨리는 knight:fast = 단계 한 장만)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.MODE || 'knight,archer,mage,lord'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const LV = [0, 5, 7, 9, 10, 12, 15], ARMS = [['plate', '판금'], ['leather', '가죽'], ['arvp', '후반']] as const;
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
const flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const tryIt = async (k: string, f: () => Promise<unknown>) => { const t = Date.now(); try { log[k] = { ok: true, ...(await f() as object ?? {}), ms: Date.now() - t }; } catch (e) { log[k] = { ok: false, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };

await startServer(); const b = await launch();
try {
  for (const one of only.split(',')) { const [cls, fast] = one.split(':'), t0 = Date.now();
    await tryIt(cls, async () => {
      const { page, errs } = await open(b, saveOf({ lv: 60, cls, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), false, '?3d'); await page.setViewportSize({ width: 500, height: 540 });
      await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
      for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const w = window as any, { S, scene: s } = w.__game, P = S.P, D = 1 / 30; s.setQuality(0, true); s.app.ticker.draw = () => { };
        const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;   // 풀밭 가운데 나무가 카메라를 안 가리는 곳(glow.ts 와 같음)
        for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
        w.turn = .35; w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; };
        w.pose = () => { const u = s.me, a = Math.atan2(s.cam.position.x - P.x, s.cam.position.z - P.y); u.yaw = a + w.turn; u.o.rotation.y = u.yaw; };
        w.step = (n: number, f?: () => void) => { for (let i = 0; i < n; i++) { f?.(); s.update(D); w.pose(); } };
        w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
        w.wear = (arm: string, a: number, e: number) => { P.arm = { id: arm, e: a, g: 0 }; P.wep = { id: 'sword', e, g: 0 }; };
        w.run = (n: number) => { P.mv = true; w.step(n, () => { P.x += .03; P.y += .03; }); };
        w.crop = (g: CanvasRenderingContext2D, i: number, j: number, W: number, H: number, up = 1.15) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth, v = s.me.o.position.clone(); v.y += up; v.project(s.cam); const cx = (v.x * .5 + .5) * c.width, cy = (.5 - v.y * .5) * c.height; g.drawImage(c, cx - W / 2 * pr, cy - H / 2 * pr, W * pr, H * pr, i * W, j * H, W, H); };
      });
      for (const [n, [arm]] of (fast ? ARMS.slice(0, 1) : ARMS).entries()) await tryIt(`${cls}_${n + 1}_${arm}`, async () => {
        await page.evaluate(id => { const w = window as any; w.still(); w.wear(id, 0, 0); w.step(5); }, arm); await page.waitForTimeout(n ? 2500 : 5000);
        const u = await page.evaluate(({ LV, arm, R }) => {
          const w = window as any, s = w.__game.scene, W = 270, H = 380, cv = document.createElement('canvas'); cv.width = W * LV.length; cv.height = H * R; const g = cv.getContext('2d')!; s.zoom = 2.4;
          LV.forEach((e, i) => {
            w.still(); w.wear(arm, e, 0); w.when(false); w.step(20); w.crop(g, i, 0, W, H); w.when(true); w.step(14); w.crop(g, i, 1, W, H);
            if (R > 2) { w.wear(arm, e, e); w.when(false); w.step(14); w.crop(g, i, 2, W, H); w.when(true); w.step(10); w.crop(g, i, 3, W, H); }
            g.fillStyle = '#fff'; g.font = '700 20px sans-serif'; g.fillText('+' + e, i * W + 8, 24);
          });
          return cv.toDataURL('image/webp', .9);
        }, { LV, arm, R: n ? 2 : 4 });
        save(`${cls}_${n + 1}_${arm}`, u); return {};
      });
      if (!fast) {
        await tryIt(`${cls}_4_more`, async () => {   // 줄 1 낮·줄 2 밤: 뒷모습·달리기·쓰러지는 중·쓰러짐·일어서는 중·변신, 단계는 +9 와 +15
          const u = await page.evaluate(async () => {
            const w = window as any, { S, scene: s } = w.__game, P = S.P, W = 300, H = 380, cv = document.createElement('canvas'); cv.width = W * 6; cv.height = H * 2; const g = cv.getContext('2d')!; s.zoom = 2.1;
            for (const [j, e] of [9, 15].entries()) { w.still(); w.wear('plate', e, e); w.when(!!j); w.turn = Math.PI + .3; w.step(20); w.crop(g, 0, j, W, H); w.turn = .9; w.run(14); w.crop(g, 1, j, W, H); w.still(); w.turn = .35; w.step(8); P.dead = 5; w.step(16); w.crop(g, 2, j, W, H, .8); w.step(60); w.crop(g, 3, j, W, H, .5); P.dead = 0; w.step(14); w.crop(g, 4, j, W, H, .8); w.step(50);
              S.formFree.on = true; const f0 = P.form; P.form = 'guard'; P.bufs.form = 99; w.step(4); await new Promise(f => setTimeout(f, 4000)); w.step(10); w.crop(g, 5, j, W, H, .9); P.bufs.form = 0; P.form = f0; w.step(4); }
            return cv.toDataURL('image/webp', .9); });
          save(`${cls}_4_more`, u); return {};
        });
        await tryIt(`${cls}_5_far`, async () => { await page.setViewportSize({ width: 960, height: 760 }); await page.waitForTimeout(500);
          const u = await page.evaluate(() => { const w = window as any, s = w.__game.scene, W = 480, H = 380, L = [0, 7, 10, 15], cv = document.createElement('canvas'); cv.width = W * 4; cv.height = H * 2; const g = cv.getContext('2d')!; w.turn = .35; L.forEach((e, i) => { for (const j of [0, 1]) { w.still(); w.wear('plate', e, e); s.zoom = 1; w.when(!!j); w.step(16); w.crop(g, i, j, W, H, 1); } }); return cv.toDataURL('image/webp', .9); });
          save(`${cls}_5_far`, u); return {}; });
        // 속도: 같은 자리에서 갑옷 강화 0 ↔ 15 를 번갈아 재어 가운데 값(ms). 그리기 = 장치가 다 그릴 때까지, 계산 = scene.update
        await tryIt(`${cls}_ms`, () => page.evaluate(async () => {
          const w = window as any, s = w.__game.scene, gl = s.r.getContext(), px = new Uint8Array(4), out: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2); s.zoom = 1;
          for (const q of [0, 3, 4]) { s.setQuality(q, true); w.still(); w.wear('plate', 15, 0); w.step(30); const R: Record<number, number[]> = { 0: [], 15: [] }, C: Record<number, number[]> = { 0: [], 15: [] }, N: any = {};
            for (let k = 0; k < 12; k++) for (const e of k % 2 ? [0, 15] : [15, 0]) { w.wear('plate', e, 0); w.step(2); let t = performance.now(); for (let i = 0; i < 10; i++) s.update(1 / 30); C[e].push((performance.now() - t) / 10); t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) R[e].push(performance.now() - t); N[e] = [s.r.info.render.calls, s.r.info.render.triangles]; }
            out['q' + q] = { draw0: mid(R[0]), draw15: mid(R[15]), upd0: mid(C[0]), upd15: mid(C[15]), n0: N[0], n15: N[15] }; }
          return out; }));
      }
      await page.context().close(); return { errs, all: Date.now() - t0 };
    });
  }
} finally { await b.close(); stopServer(); }
flush(); console.log(JSON.stringify(log));

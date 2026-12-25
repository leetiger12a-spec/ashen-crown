// 무기 강화 빛 단계별 촬영(193): 직업마다 강화 단계(열) × 낮·밤·휘두르는 순간(행)을 한 장에 모아 찍고, 화질 높음·절약에서 한 장 그리는 시간을 강화 0 과 견줌.
// 실행: npm run build && node tools/shots/glow.ts [출력 폴더] [직업,…]   ·  GitHub: Screenshots → Run workflow, set=glow (shots 브랜치에 올라옴). mode 에 직업 이름(knight, 빨리는 knight:fast)을 넣으면 그 직업만(넷을 따로 돌리면 빨리 끝남)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.CLS || process.env.MODE || 'knight,archer,mage,lord'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const LV = [0, 5, 7, 9, 10, 12, 15], WEPS: [string, string][] = [['sword', '기본'], ['voidb', '보스 무기'], ['great', '큰 무기']];
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
const flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));

await startServer(); const b = await launch();
try {
  for (const one of only.split(',')) { const [cls, fast] = one.split(':');   // knight:fast = 기본 무기 한 장만(다듬을 때)
    const t0 = Date.now();
    try {
      const { page, errs } = await open(b, saveOf({ lv: 60, cls, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), false, '?3d'); await page.setViewportSize({ width: 500, height: 540 });
      await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
      for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const w = window as any, { S, scene: s } = w.__game, P = S.P, D = 1 / 30; s.setQuality(0, true); s.app.ticker.draw = () => { };
        const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;   // 풀밭 가운데 나무가 카메라를 안 가리는 곳: 밝은 땅에서도 보이는지
        for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
        w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; };
        w.step = (n: number, f?: () => void) => { for (let i = 0; i < n; i++) { f?.(); s.update(D); w.pose(); } };
        // 무기 든 쪽이 보이게 카메라 쪽으로 비스듬히 섬
        w.pose = () => { const u = s.me, a = Math.atan2(s.cam.position.x - P.x, s.cam.position.z - P.y); u.yaw = a + (u.bow ? -.7 : .35); u.o.rotation.y = u.yaw; };
        w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
        w.wear = (id: string, e: number) => { P.wep = { id, e, g: 0 }; };
        // 휘두르기 시작해 k(0~1) 만큼 지난 자세
        w.swing = (k: number) => { P.swT = P.swing = .5; P.cd = .8; const d = 1 / 60; for (let i = 0; i < Math.max(1, Math.round(k * .5 / d)); i++) { P.swing = Math.max(.01, P.swing - d); s.update(d); w.pose(); } };
        w.crop = (g: CanvasRenderingContext2D, i: number, j: number, W: number, H: number, up = 1.35) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth, v = s.me.o.position.clone(); v.y += up; v.project(s.cam); const cx = (v.x * .5 + .5) * c.width, cy = (.5 - v.y * .5) * c.height; g.drawImage(c, cx - W / 2 * pr, cy - H / 2 * pr, W * pr, H * pr, i * W, j * H, W, H); };
      });
      for (const [wi, [wep]] of (fast ? WEPS.slice(0, 1) : WEPS).entries()) {
        const t1 = Date.now(), name = `${cls}_${wi + 1}_${wep}`; try {
          await page.evaluate(id => { const w = window as any; w.still(); w.wear(id, 0); w.step(5); }, wep); await page.waitForTimeout(wi ? 2500 : 5000);
          const r = await page.evaluate(({ LV, wep }) => {
            const w = window as any, s = w.__game.scene, W = 300, H = 400, cv = document.createElement('canvas'), R = 4; cv.width = W * LV.length; cv.height = H * R; const g = cv.getContext('2d')!; s.zoom = 2.7; const info: any = {};
            LV.forEach((e, i) => {
              w.still(); w.wear(wep, e); w.when(false); w.step(24); w.crop(g, i, 0, W, H); w.when(true); w.step(16); w.crop(g, i, 1, W, H);
              w.swing(.44); w.crop(g, i, 2, W, H); w.when(false); w.still(); w.step(30); w.swing(.56); w.crop(g, i, 3, W, H); g.fillStyle = '#fff'; g.font = '700 20px sans-serif'; g.fillText('+' + e, i * W + 8, 24);
            });
            info.cur = s.me.cur; info.bl = !!s.me.bl?.visible; w.still(); w.step(20); return { u: cv.toDataURL('image/webp', .9), info };
          }, { LV, wep });
          save(name, r.u); log[name] = { ok: true, ms: Date.now() - t1, ...r.info };
        } catch (e) { log[name] = { ok: false, ms: Date.now() - t1, err: String((e as Error).message || e).slice(0, 300) }; } flush();
      }
      if (!fast) {
      // 가까이(낮·밤)와 게임 기본 거리
      try {
        await page.setViewportSize({ width: 960, height: 760 }); await page.waitForTimeout(500);
        const u = await page.evaluate(() => { const w = window as any, s = w.__game.scene, W = 480, H = 620, L = [5, 7, 10, 15], cv = document.createElement('canvas'); cv.width = W * 4; cv.height = H + 380; const g = cv.getContext('2d')!; L.forEach((e, i) => { w.still(); w.wear('sword', e); s.zoom = 3.6; w.when(true); w.step(24); w.crop(g, i, 0, W, H, 1.5); s.zoom = 1; w.when(false); w.step(10); s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth; g.drawImage(c, c.width / 2 - 240 * pr, c.height / 2 - 190 * pr, 480 * pr, 380 * pr, i * W, H, W, 380); }); return cv.toDataURL('image/webp', .9); });
        save(`${cls}_4_near`, u); log[`${cls}_4_near`] = { ok: true };
      } catch (e) { log[`${cls}_4_near`] = { ok: false, err: String((e as Error).message || e).slice(0, 300) }; } flush();
      // 속도: 같은 자리에서 강화 0 ↔ 15 를 번갈아 재어 가운데 값(ms). 그리기 = 장치가 다 그릴 때까지, 계산 = scene.update
      try {
        log[`${cls}_ms`] = await page.evaluate(async () => {
          const w = window as any, s = w.__game.scene, gl = s.r.getContext(), px = new Uint8Array(4), out: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2); s.zoom = 1;
          for (const q of [0, 3]) { s.setQuality(q, true); w.still(); w.wear('sword', 15); w.step(30); const R: Record<number, number[]> = { 0: [], 15: [] }, C: Record<number, number[]> = { 0: [], 15: [] }, N: any = {};
            for (let k = 0; k < 12; k++) for (const e of k % 2 ? [0, 15] : [15, 0]) { w.wear('sword', e); w.step(2); let t = performance.now(); for (let i = 0; i < 10; i++) s.update(1 / 30); C[e].push((performance.now() - t) / 10); t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) R[e].push(performance.now() - t); N[e] = [s.r.info.render.calls, s.r.info.render.triangles]; }
            out['q' + q] = { draw0: mid(R[0]), draw15: mid(R[15]), upd0: mid(C[0]), upd15: mid(C[15]), n0: N[0], n15: N[15] }; }
          return out; });
      } catch (e) { log[`${cls}_ms`] = { err: String((e as Error).message || e).slice(0, 300) }; }
      }
      log[cls] = { ms: Date.now() - t0, errs }; flush(); await page.context().close();
    } catch (e) { log[cls] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 300) }; }
  }
} finally { await b.close(); stopServer(); }
flush(); console.log(JSON.stringify(log));

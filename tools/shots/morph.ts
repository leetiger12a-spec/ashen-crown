// 변신 연출 촬영(199): 변신 모습(열) × 지난 시간(행)을 한 장에 모아 찍고, 변신·풀림 순간에 한 장 그리는 시간을 가만히 있을 때와 견줌. 모습 목록은 FORMS 에서 읽어 새 변신도 저절로 찍힘.
// 실행: npm run build && node tools/shots/morph.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=morph, mode 에 묶음(arr 직업마다 등장(237)·in·night·swap·out·cls·ms, 쉼표로 여럿. 비우면 in,out,ms)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
import { FORMS, FORM_SET } from '../../src/data/balance.ts';

const [out = 'shots', only = process.env.MODE || 'in,out,ms'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, on = (m: string) => only.split(',').includes(m);
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
const flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const ids = FORMS.map(f => f.id), LV = Math.max(...FORMS.map(f => f.lv));

await startServer(); const b = await launch();
async function ready(cls: string, phone: boolean, want: string[], size?: { width: number; height: number }, q?: number) {
  const { page, errs } = await open(b, saveOf({ lv: LV, cls, inv: { poly: 999 }, wep: { id: 'sword', e: 9, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), phone, '?3d'); if (size) await page.setViewportSize(size);
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P, D = 1 / 60; s.app.ticker.draw = () => { };
    const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;   // 풀밭 가운데 나무가 카메라를 안 가리는 곳(glow.ts 와 같음)
    for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
    w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; };
    w.pose = () => { for (const u of [s.me, s.formU]) { if (!u) continue; const a = Math.atan2(s.cam.position.x - P.x, s.cam.position.z - P.y); u.yaw = a + (u.bow ? -.7 : .35); u.o.rotation.y = u.yaw; } };
    w.step = (n: number) => { for (let i = 0; i < n; i++) { w.still(); s.update(D); w.pose(); } };
    w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
    w.crop = (g: CanvasRenderingContext2D, i: number, j: number, W: number, H: number, up = 1.25) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth, v = s.me.o.position.clone(); v.y += up; v.project(s.cam); const cx = (v.x * .5 + .5) * c.width, cy = (.5 - v.y * .5) * c.height; g.drawImage(c, cx - W / 2 * pr, cy - H / 2 * pr, W * pr, H * pr, i * W, j * H, W, H); };
  });
  if (q !== undefined) { await page.evaluate(q => (window as any).__game.scene.setQuality(q, true), q); await page.waitForTimeout(3000); }
  for (const id of want) {   // 몸 모델을 미리 받아 둠
    await page.evaluate(i => { const w = window as any; w.still(); w.__game.S.formFree.on = true; w.__game.S.transform(i); }, id);
    await page.waitForFunction(i => { const w = window as any, s = w.__game.scene; w.step(4); return s.formU?.o.visible && s.formU.mid !== undefined && !s.me.o.visible && s.formU.key === w.__game.S.curForm()?.mon; }, id, { timeout: 120000 }).catch(e => { log['wait_' + id] = String(e).slice(0, 120); });
    await page.waitForTimeout(700);
  }
  await page.evaluate(() => { const w = window as any; w.__game.S.untransform(); w.step(150); });
  return { page, errs };
}
/** 모습마다 한 줄씩. how: in 변신, swap 앞 모습에서 바꾸기, out 풀기 */
const sheet = (page: any, L: string[], how: string, night: boolean, T: number[]) => page.evaluate(({ L, how, night, T }: { L: string[]; how: string; night: boolean; T: number[] }) => {
  const w = window as any, { S, scene: s } = w.__game, W = 260, H = 330, cv = document.createElement('canvas'); cv.width = W * L.length; cv.height = H * T.length; const g = cv.getContext('2d')!; s.zoom = 1.9; const st: any[] = [];
  L.forEach((id, i) => {
    S.untransform(); w.step(130); w.when(night); if (how !== 'in') { S.transform(how === 'swap' ? L[(i + L.length - 1) % L.length] : id); w.step(130); w.when(night); }
    if (how === 'out') S.untransform(); else S.transform(id); let at = 0;
    T.forEach((t, j) => { w.step(Math.round((t - at) * 60)); at = t; w.crop(g, i, j, W, H); st.push([id, t, +s.me.o.visible, +!!s.formU?.o.visible, s.fx.active().shapes, how === 'in' && s.formU ? [s.formU.cur, ...['idle', 'atk', 'walk'].map(k => { const a = s.formU.ac[k]; return a ? [+a.time.toFixed(2), +a.getEffectiveWeight().toFixed(2), +a.enabled, +a.getClip().duration.toFixed(2)] : 0; })] : 0]); if (!i) { g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(t + '초', 8, H * (j + 1) - 8); } }); g.fillStyle = '#fff'; g.font = '700 18px sans-serif'; g.fillText(id, i * W + 8, 22);
  }); return { u: cv.toDataURL('image/webp', .9), st };
}, { L, how, night, T });
try {
  if (on('arr')) for (const [cls, L] of Object.entries(FORM_SET)) if (!process.env.CLS || process.env.CLS === cls) try {   // 237 직업마다 다섯~여섯 단계의 등장: 판이 모임 → 번쩍 → 떨어짐 → 쿵 → 가라앉음
    const { page, errs } = await ready(cls, false, L.map(f => f[1]), { width: 500, height: 540 }, 0); for (const night of [false, true]) { const r = await sheet(page, L.map(f => f[1]), 'in', night, night ? [.3, .5] : [.12, .24, .36, .46, .52, .62, .9]); save(`arr_${cls}${night ? '_night' : ''}`, r.u); } log['arr_' + cls] = errs; flush(); await page.context().close();
  } catch (e) { log['arr_' + cls] = String((e as Error).message || e).slice(0, 300); }
  const S1: [string, string, boolean, number[]][] = [['hold', 'in', false, [.6, 1.2, 1.8, 2.3, 3]], ['in', 'in', false, [.08, .18, .28, .45, .8]], ['night', 'in', true, [.18, .28, .45]], ['swap', 'swap', false, [.08, .18, .3, .6]], ['out', 'out', false, [.06, .14, .25, .45]]];
  if (S1.some(q => on(q[0]))) try {
    const { page, errs } = await ready('knight', false, ids, { width: 500, height: 540 }, 0);
    for (const [name, how, night, T] of S1) if (on(name)) for (let k = 0; k < ids.length; k += 7) { const t0 = Date.now(), r = await sheet(page, ids.slice(k, k + 7), how, night, T); save(`${name}_${k / 7 + 1}`, r.u); log[`${name}_${k / 7 + 1}`] = { ms: Date.now() - t0, st: r.st }; flush(); }
    log.errs = errs; await page.context().close();
  } catch (e) { log.sheet = String((e as Error).message || e).slice(0, 300); }
  if (on('cls')) for (const cls of ['archer', 'mage', 'lord']) try {
    const L = ['wolf', 'star', 'thunder'], { page, errs } = await ready(cls, false, L, { width: 500, height: 540 }, 0);
    const r = await sheet(page, L, 'in', false, [.08, .16, .28, .45]), r2 = await sheet(page, L, 'out', false, [.06, .14, .3]); save(`cls_${cls}_in`, r.u); save(`cls_${cls}_out`, r2.u); log['cls_' + cls] = { st: r.st, errs }; flush(); await page.context().close();
  } catch (e) { log['cls_' + cls] = String((e as Error).message || e).slice(0, 300); }
  // 속도: 가만히(변신한 채) ↔ 변신하는 순간 ↔ 풀리는 순간. 한 장 그리는 시간(장치가 다 그릴 때까지)과 계산 시간의 가운데 값(ms)
  if (on('ms')) try {
    const { page } = await ready('knight', true, ['giant', 'thunder']);
    log.ms = await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, gl = s.r.getContext(), px = new Uint8Array(4), out: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2);
      for (const q of [0, 3]) { s.setQuality(q, true); w.step(30); const R: any = {}, C: any = {}, N: any = {}, H = ['idle', 'in', 'out'];
        for (let k = 0; k < 9; k++) for (const h of k % 2 ? H : [...H].reverse()) {
          S.untransform(); w.step(120); if (h !== 'in') { S.transform('thunder'); w.step(120); } if (h === 'in') S.transform('thunder'); else if (h === 'out') S.untransform(); w.step(8); let t = performance.now(); for (let i = 0; i < 8; i++) s.update(1 / 60); (C[h] ??= []).push((performance.now() - t) / 8);
          t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) (R[h] ??= []).push(performance.now() - t); N[h] = [s.r.info.render.calls, s.r.info.render.triangles]; }
        out['q' + q] = Object.fromEntries(H.map(h => [h, { draw: mid(R[h]), upd: mid(C[h]), n: N[h] }])); }
      return out; });
    await page.context().close();
  } catch (e) { log.ms = { err: String((e as Error).message || e).slice(0, 300) }; } flush();
} finally { await b.close(); stopServer(); }
flush(); console.log(JSON.stringify(log));

// 변신 모습 촬영(201): 모습마다 보통 거리 · 가까이 앞·뒤 · 동작(걷기·공격) · 휴대폰, 그리고 그리는 양과 시간. 목록은 FORMS 에서 읽어 새 변신도 저절로 찍힘.
// 실행: npm run build && node tools/shots/forms.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=forms, mode 에 묶음(far·near·line·act·sil(까만 윤곽)·phone·menu(변신 창)·night·ms, 쉼표로). 뒤에 :guard+flame 처럼 붙이면 그 모습만
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
import { FORMS } from '../../src/data/balance.ts';

const [out = 'shots', arg = process.env.MODE || 'far,near'] = process.argv.slice(2), [only, pick] = arg.split(':'), on = (m: string) => only.split(',').includes(m);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64')), flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const ids = FORMS.map(f => f.id).filter(i => !pick || pick.split('+').includes(i)), LV = Math.max(...FORMS.map(f => f.lv)), names = Object.fromEntries(FORMS.map(f => [f.id, `${f.n} ${f.lv}`]));

await startServer(); const b = await launch();
async function ready(phone: boolean, size?: { width: number; height: number }, q = 0) {
  const { page, errs } = await open(b, saveOf({ lv: LV, cls: 'knight', inv: { poly: 999 }, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), phone, '?3d'); if (size) await page.setViewportSize(size);
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 90000 }).catch(e => { throw new Error(`${String(e).slice(0, 80)} · ${errs.join(' / ').slice(0, 900)}`); });
  log.errs = errs; for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(({ q, names }) => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P, D = 1 / 60; w.names = names; S.formFree.on = true; s.app.ticker.draw = () => { }; s.setQuality(q, true); if (P.pet) P.pet.on = false; s.petOff = true;
    const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;   // 풀밭 가운데 나무가 카메라를 안 가리는 곳(glow.ts 와 같음)
    for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
    w.yaw = .35;
    w.clear = () => { for (const m of S.mons) if (Math.hypot(m.x - at[0], m.y - at[1]) < 24) { m.x = m.sx = 4; m.y = m.sy = 4; m.path = []; } };
    w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; };
    w.pose = () => { for (const u of [s.me, s.formU]) { if (!u) continue; u.yaw = Math.atan2(s.cam.position.x - P.x, s.cam.position.z - P.y) + w.yaw; u.o.rotation.y = u.yaw; u.o.updateMatrixWorld(true); } };
    w.step = (n: number) => { w.clear(); for (let i = 0; i < n; i++) { w.still(); s.update(D); w.pose(); } };
    w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
    /** 동작 k 를 t 비율에 세움. 이동 동작이면 빠르기 v(m/초)로 달리는 셈 */
    w.act = (k: string, t: number) => { const u = s.formU, a = u.ac[k]; if (!a) return false; u.mx.stopAllAction(); a.reset(); a.setEffectiveWeight(1); a.play(); a.paused = false; a.time = a.getClip().duration * t; u.mx.update(0); u.cur = k; s.formPose?.(u, k, t); u.o.updateMatrixWorld(true); return true; };
    w.crop = (g: CanvasRenderingContext2D, i: number, j: number, W: number, H: number, up = 1.1, txt = '') => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth, v = s.me.o.position.clone(); v.y += up; v.project(s.cam); const cx = (v.x * .5 + .5) * c.width, cy = (.5 - v.y * .5) * c.height; g.drawImage(c, cx - W / 2 * pr, cy - H / 2 * pr, W * pr, H * pr, i * W, j * H, W, H); if (txt) { g.font = '700 17px sans-serif'; g.fillStyle = '#000a'; g.fillRect(i * W, j * H, g.measureText(txt).width + 14, 26); g.fillStyle = '#fff'; g.fillText(txt, i * W + 7, j * H + 19); } };
  }, { q, names }); await page.waitForTimeout(3000);
  for (const id of ids) {   // 몸 모델을 미리 받아 둠
    await page.evaluate(i => { const w = window as any; w.still(); w.__game.S.transform(i); }, id);
    await page.waitForFunction(i => { const w = window as any, s = w.__game.scene; w.step(4); return s.formU?.o.visible && !s.me.o.visible && s.formU.key === w.__game.S.curForm()?.mon && w.__game.S.curForm()?.id === i; }, id, { timeout: 120000 }).catch(e => { log['wait_' + id] = String(e).slice(0, 120); });
    await page.waitForTimeout(900);
  }
  await page.evaluate(() => { const w = window as any; w.__game.S.untransform(); w.step(150); }); return { page, errs };
}
const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const run = async (n: string, f: () => Promise<unknown>) => { const t0 = Date.now(); try { log[n] = { r: await f(), ms: Date.now() - t0 }; } catch (e) { log[n] = { err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
/** rows: [보는 쪽, 동작, 비율, 높이] */
const sheet = (page: any, L: string[], zoom: number, W: number, H: number, rows: [number, string, number, number][], night = false) => page.evaluate(({ L, zoom, W, H, rows, night }: any) => {
  const w = window as any, { S, scene: s } = w.__game, cv = document.createElement('canvas'); cv.width = W * L.length; cv.height = H * rows.length; const g = cv.getContext('2d')!; s.zoom = zoom;
  L.forEach((id: string, i: number) => { S.untransform(); w.step(90); S.transform(id); w.step(150); w.when(night); w.step(30); rows.forEach(([yaw, k, t, up]: any, j: number) => { w.yaw = yaw; w.step(3); if (k) w.act(k, t); w.crop(g, i, j, W, H, up, j ? '' : w.names[id]); }); w.yaw = .35; });
  return cv.toDataURL('image/webp', .92);
}, { L, zoom, W, H, rows, night });
try {
  if (['far', 'near', 'line', 'act', 'night', 'sil'].some(on)) await run('pc', async () => {
    const { page, errs } = await ready(false, { width: 620, height: 680 });
    if (on('far')) for (const [i, L] of chunk(ids, 7).entries()) save(`far_${i + 1}`, await sheet(page, L, 1, 220, 240, [[.35, '', 0, .9], [2.6, '', 0, .9]]));
    if (on('line')) for (const [i, L] of chunk(ids, 7).entries()) save(`line_${i + 1}`, await sheet(page, L, 1.75, 400, 470, [[.45, '', 0, 1.25]]));   // 레벨 순서로 나란히(잘리지 않는 크기)
    if (on('near')) for (const [i, L] of chunk(ids, 5).entries()) save(`near_${i + 1}`, await sheet(page, L, 2.4, 460, 560, [[.45, '', 0, 1.15], [2.75, '', 0, 1.15]]));
    if (on('night')) for (const [i, L] of chunk(ids, 5).entries()) save(`night_${i + 1}`, await sheet(page, L, 1.6, 300, 360, [[.45, '', 0, 1.1], [2.75, '', 0, 1.1]], true));
    if (on('act')) for (const [i, L] of chunk(ids, 4).entries()) save(`act_${i + 1}`, await sheet(page, L, 1.9, 380, 380, [[.5, 'walk', .1, 1.1], [2.6, 'walk', .6, 1.1], [.5, 'atk', .25, 1.1], [.5, 'atk', .45, 1.1], [2.6, 'atk', .6, 1.1]]));
    if (on('sil')) for (const [i, L] of chunk(ids, 7).entries()) save(`sil_${i + 1}`, await page.evaluate(({ L }: { L: string[] }) => {
      const w = window as any, { S, scene: s } = w.__game, W = 220, H = 240, cv = document.createElement('canvas'); cv.width = W * L.length; cv.height = H * 2; const g = cv.getContext('2d')!; s.zoom = 1; const B = new s.hring.material.constructor({ color: 0 }); B.side = 2;
      L.forEach((id, i) => { S.untransform(); w.step(90); S.transform(id); w.step(150); const bg = s.sc.background, fog = s.sc.fog;
        for (const [j, yaw] of [[0, .35], [1, 1.6]] as const) { w.yaw = yaw; w.step(2); const was: [any, any][] = []; for (const c of s.sc.children) { was.push([c, c.visible]); c.visible = c === s.formU.o; } const m: [any, any][] = []; s.formU.o.traverse((n: any) => { if (n.isMesh) { m.push([n, n.visible]); if (n.userData.xr) n.visible = false; } }); s.sc.background = B.color.clone().set(0xd8d8d8); s.sc.fog = null; s.sc.overrideMaterial = B; w.crop(g, i, j, W, H, .95, ''); s.sc.overrideMaterial = null; s.sc.background = bg; s.sc.fog = fog; for (const [c, v] of was) c.visible = v; for (const [c, v] of m) c.visible = v; } g.font = '700 16px sans-serif'; g.fillStyle = '#000'; g.fillText(w.names[id], i * W + 7, 20); }); w.yaw = .35;
      return cv.toDataURL('image/webp', .92); }, { L }));
    await page.context().close(); return errs;
  });
  if (on('phone')) await run('phone', async () => { const { page, errs } = await ready(true); for (const id of ids) { await page.evaluate(i => { const w = window as any; w.__game.S.untransform(); w.step(90); w.__game.S.transform(i); w.step(160); w.when(false); w.step(10); w.__game.scene.r.render(w.__game.scene.sc, w.__game.scene.cam); }, id); await page.screenshot({ path: `${out}/phone_${id}.png` }); } await page.context().close(); return errs; });
  // 스킬 창의 변신 칸(휴대폰): 이름이 잘리거나 두 줄이 되지 않는지 세고 찍음
  if (on('menu')) await run('menu', async () => { const { page } = await ready(true), r: Record<string, unknown> = {}; for (const [w, h] of [[932, 430], [640, 360]]) { await page.setViewportSize({ width: w, height: h }); await page.evaluate(i => (window as any).__game.S.transform(i), ids.at(-1)!); if (!await page.locator('#panel:not([hidden]) button[data-a="form"]').count()) await page.keyboard.press('k'); await page.waitForTimeout(1500);
    for (const [k, i] of [[1, 0], [2, 7], [3, 13]]) { await page.evaluate(n => [...document.querySelectorAll('#panel li b')].find(b => b.textContent === n)?.scrollIntoView({ block: n.length && 'start' }), FORMS[i].n); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/menu_${w}_${k}.png` }); }
    r[w] = await page.evaluate(L => L.map(n => { const b = [...document.querySelectorAll('#panel li b')].find(x => x.textContent === n) as HTMLElement | undefined; if (!b) return n + ' 없음'; const q = b.getClientRects().length, p = b.closest('li')!.getBoundingClientRect(), x = b.getBoundingClientRect(); return q > 1 || x.right > p.right || x.left < p.left ? `${n} 줄 ${q}` : ''; }).filter(Boolean), FORMS.map(f => f.n)); } await page.context().close(); return r; });
  // 속도: 변신한 채 서 있을 때 한 장 그리는 시간(장치가 다 그릴 때까지)의 가운데 값과 그리는 양. 변신 안 한 기사와 번갈아 견줌
  if (on('ms')) await run('ms', async () => { const { page } = await ready(true); const r = await page.evaluate((ids: string[]) => {
    const w = window as any, { S, scene: s } = w.__game, gl = s.r.getContext(), px = new Uint8Array(4), o: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(1);
    for (const q of [0, 3]) { s.setQuality(q, true); w.step(40); const R: any = {}, N: any = {}, C: any = {}; for (let k = 0; k < 7; k++) for (const id of ['', ...ids]) { S.untransform(); w.step(90); if (id) { S.transform(id); w.step(120); } let t = performance.now(); for (let i = 0; i < 6; i++) s.update(1 / 60); (C[id] ??= []).push((performance.now() - t) / 6); w.pose(); t = performance.now(); s.r.info.autoReset = false; s.r.info.reset(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) (R[id] ??= []).push(performance.now() - t); N[id] = [s.r.info.render.calls, s.r.info.render.triangles]; s.r.info.autoReset = true; } o['q' + q] = Object.fromEntries(['', ...ids].map(i => [i || '기사', { draw: mid(R[i]), upd: mid(C[i]), n: N[i] }])); }
    return o; }, ids); await page.context().close(); return r; });
} finally { await b.close(); stopServer(); flush(); }
console.log(JSON.stringify(log).slice(0, 6000));

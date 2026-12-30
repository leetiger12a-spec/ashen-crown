// 사람 같은 기사 변신 시험작(235)을 지금 변신과 나란히: 같은 자리·같은 카메라에서 서기·달리기·공격을 보통 거리와 가까이로, 휴대폰 화면 그대로, 그리고 그리는 양.
// 실행: npm run build && node tools/shots/humans.ts [출력 폴더]   ·  GitHub: Screenshots → set=humans, mode=pc,phone,ms
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', arg = process.env.MODE || 'pc,phone,ms'] = process.argv.slice(2), on = (m: string) => arg.split(',').includes(m); mkdirSync(out, { recursive: true });
/** 변신 id → 시험작 몸 */
const PAIR = { guard: ['dknight', 'iron'], isle: ['islgol', 'argent'], sovr: ['meadg', 'obsidh'] } as const, ids = Object.keys(PAIR).filter(i => !Object.keys(PAIR).some(on) || on(i));   // mode 에 변신 id 를 넣으면 그것만(나눠 돌려 빨리 끝냄)
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1)), save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
await startServer(); const b = await launch();
async function ready(phone: boolean, neu: boolean, size?: { width: number; height: number }) {
  const { page, errs } = await open(b, saveOf({ lv: 600, cls: 'knight', inv: { poly: 999 }, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), phone, '?3d'); if (size) await page.setViewportSize(size);
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 90000 }).catch(e => { throw new Error(`${String(e).slice(0, 80)} · ${errs.join(' / ').slice(0, 900)}`); });
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(({ PAIR, neu }) => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P, D = 1 / 60; S.formFree.on = true; if (neu) for (const [m, b] of Object.values(PAIR)) s.formTry[m] = b; s.app.ticker.draw = () => { }; s.setQuality(0, true); if (P.pet) P.pet.on = false; s.petOff = true;
    const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;
    for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
    w.yaw = .35; w.clear = () => { for (const m of S.mons) if (Math.hypot(m.x - at[0], m.y - at[1]) < 24) { m.x = m.sx = 4; m.y = m.sy = 4; m.path = []; } };
    w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; };
    w.pose = () => { for (const u of [s.me, s.formU]) { if (!u) continue; u.yaw = Math.atan2(s.cam.position.x - P.x, s.cam.position.z - P.y) + w.yaw; u.o.rotation.y = u.yaw; u.o.updateMatrixWorld(true); } };
    w.step = (n: number) => { w.clear(); for (let i = 0; i < n; i++) { w.still(); s.update(D); w.pose(); } }; w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
    w.act = (k: string, t: number) => { const u = s.formU; let a = u.ac[k]; if (!a && k === 'run') a = u.ac.run = u.mx.clipAction(s.codedMx.get(u.mid).run); if (!a) return false; u.mx.stopAllAction(); a.reset(); a.setEffectiveWeight(1); a.play(); a.time = a.getClip().duration * t; u.mx.update(0); u.cur = k; u.o.updateMatrixWorld(true); return true; };
    w.shot = (W: number, H: number, up: number) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth, v = s.me.o.position.clone(), cv = document.createElement('canvas'); cv.width = W; cv.height = H; v.y += up; v.project(s.cam); cv.getContext('2d')!.drawImage(c, (v.x * .5 + .5) * c.width - W / 2 * pr, (.5 - v.y * .5) * c.height - H / 2 * pr, W * pr, H * pr, 0, 0, W, H); return cv.toDataURL('image/webp', .93); };
    w.be = (id: string) => { S.untransform(); w.step(90); S.transform(id); w.step(150); };
  }, { PAIR, neu }); await page.waitForTimeout(2500);
  for (const id of ids) { await page.evaluate(i => { const w = window as any; w.still(); w.__game.S.transform(i); }, id); await page.waitForFunction(i => { const w = window as any, s = w.__game.scene; w.step(4); return s.formU?.o.visible && !s.me.o.visible && w.__game.S.curForm()?.id === i && s.models.get(s.formU.mid) !== 'loading' && s.formU.mset !== undefined; }, id, { timeout: 120000 }).catch(e => { log[`wait_${neu}_${id}`] = String(e).slice(0, 160); }); await page.waitForTimeout(900); }
  log[`mid_${phone}_${neu}`] = await page.evaluate(L => { const w = window as any; return L.map(i => { w.be(i); return w.__game.scene.formU?.mid; }); }, ids); log[`errs_${phone}_${neu}`] = errs; return page;
}
const run = async (n: string, f: () => Promise<unknown>) => { try { log[n] = await f(); } catch (e) { log[n] = { err: String((e as Error).message || e).slice(0, 600) }; } flush(); };
const POSES: [string, string, number, number, number][] = [['idle', '', 0, .45, 1.1], ['back', '', 0, 2.75, 1.1], ['run', 'run', .1, .55, 1.0], ['runb', 'run', .55, 2.4, 1.0], ['atk1', 'atk', .28, .5, 1.1], ['atk2', 'atk', .5, .5, 1.0], ['atk3', 'atk', .7, .5, 1.0]];
try {
  for (const neu of [false, true]) { const t = neu ? 'new' : 'old';
    if (on('pc')) await run('pc_' + t, async () => { const page = await ready(false, neu, { width: 700, height: 720 }); for (const id of ids) { const R = await page.evaluate(({ id, POSES }) => { const w = window as any, s = w.__game.scene, o: Record<string, string> = {}; w.be(id); w.when(false); w.step(20); for (const [z, W, H, n] of [[1, 260, 260, 'far'], [2.3, 520, 600, 'near']] as const) { s.zoom = z; w.step(30); for (const [k, a, t, yaw, up] of POSES) { w.yaw = yaw; w.step(3); if (a) w.act(a, t); o[`${n}_${k}`] = w.shot(W, H, up); w.step(2); } } w.when(true); w.yaw = .45; w.step(30); o.near_night = w.shot(520, 600, 1.1); return o; }, { id, POSES }); for (const [k, u] of Object.entries(R)) save(`${t}_${id}_${k}`, u); } await page.context().close(); return 'ok'; });
    if (on('phone') || on('ms')) await run('phone_' + t, async () => { const page = await ready(true, neu); if (on('phone')) for (const id of ids) { await page.evaluate(i => { const w = window as any, s = w.__game.scene; w.be(i); w.when(false); w.yaw = .45; w.step(10); s.r.render(s.sc, s.cam); }, id); await page.screenshot({ path: `${out}/phone_${t}_${id}.png` }); }
      const r = on('ms') ? await page.evaluate((ids: string[]) => { const w = window as any, { S, scene: s } = w.__game, gl = s.r.getContext(), px = new Uint8Array(4), o: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(1);
        for (const q of [0, 3]) { s.setQuality(q, true); w.step(40); const R: any = {}, N: any = {}; for (let k = 0; k < 5; k++) for (const id of ['', ...ids]) { S.untransform(); w.step(70); if (id) { S.transform(id); w.step(110); } w.pose(); const t = performance.now(); s.r.info.autoReset = false; s.r.info.reset(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) (R[id] ??= []).push(performance.now() - t); N[id] = [s.r.info.render.calls, s.r.info.render.triangles]; s.r.info.autoReset = true; } o['q' + q] = Object.fromEntries(['', ...ids].map(i => [i || '기사', { ms: mid(R[i]), n: N[i] }])); } return o; }, ids) : 0; await page.context().close(); return r; }); }
} finally { await b.close(); stopServer(); flush(); }
console.log(JSON.stringify(log).slice(0, 5000));

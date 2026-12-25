// 바닥 전리품 촬영(195): 종류마다·등급마다·직업마다 한 장에 모아 찍고(낮·밤), 한꺼번에 많이 떨어졌을 때 한 장 그리는 시간을 재서 전후를 견줌.
// 실행: npm run build && node tools/shots/loot.ts [출력 폴더] [묶음,…]   ·  GitHub: Screenshots → Run workflow, set=loot, mode=kinds,grades,cls,phone,fall,low,ms (shots 브랜치에 올라옴)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.MODE || 'kinds,grades,cls,phone,ms'] = process.argv.slice(2), sets = only.split(',');
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
const flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
/** [아이템('gold:금액'), 등급] 을 한 칸에 하나씩. 줄마다 배열 하나 */
type Cell = [string, number]; const g0 = (...a: string[]): Cell[] => a.map(x => [x, 0]);
const KINDS: Cell[][] = [
  g0('gold:80', 'gold:900', 'gold:4000', 'red', 'blue', 'haste', 'haste2', 'fury', 'dew', 'blood', 'calm'), g0('ret', 'poly', 'sw', 'sa', 'bsw', 'bsa', 'gsw', 'gsa', 'sshard', 'rcrown', 'dkey'),
  g0('ring1', 'ring3', 'ring6', 'ring8', 'ring20', 'neck1', 'neck3', 'neck8', 'neck14', 'neck20', 'wave'), g0('dagger', 'sword', 'great', 'ember', 'tide', 'voidb', 'starb', 'sunb', 'halob', 'veyb', 'urvb'), g0('leather', 'chain', 'plate', 'ashen', 'rimep', 'voidp', 'dawnp', 'sunp', 'veya', 'eila', 'arvp'),
];
const GRADES: Cell[][] = ['sword', 'plate', 'ring8', 'neck3'].map(id => [0, 1, 2, 3, 4].map(g => [id, g] as Cell));
const CLS: Cell[][] = [[['dagger', 0], ['sword', 1], ['great', 2], ['voidb', 3], ['sunb', 4]], [['leather', 0], ['plate', 1], ['tidep', 2], ['voidp', 3], ['sunp', 4]]];

await startServer(); const b = await launch();
async function start(cls: string, w: number, h: number) {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), false, '?3d'); await page.setViewportSize({ width: w, height: h });
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P, D = 1 / 30; s.setQuality(0, true); s.app.ticker.draw = () => { }; s.app.ticker.fns.length = 0;
    const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;   // 나무가 안 가리는 풀밭
    for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -6; j <= 8 && ok; j++) for (let i = -6; i <= 8 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 3 || Math.abs(j) > 3 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
    w.still = (dx = 0, dy = 0) => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0] + dx; P.y = at[1] + dy; for (const m of S.mons) if (Math.hypot(m.x - at[0], m.y - at[1]) < 14) { m.x = m.sx = 5; m.y = m.sy = 5; } };
    w.step = (n: number) => { for (let i = 0; i < n; i++) s.update(D); };
    w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
    let uid = 5e6; w.clear = () => { S.loots.length = 0; };
    w.put = (id: string, g: number, x: number, y: number, t = 5) => { const q = id.split(':'); S.loots.push(q[0] === 'gold' ? { x, y, gold: +q[1], t, uid: uid++ } : { x, y, id, g, t, uid: uid++ }); };
    // 화면 가로 = (x - y), 세로 = (x + y): 화면에서 가지런히 보이게 놓음
    w.grid = (R: [string, number][][], dx: number, dy: number, t = 5) => { R.forEach((r, j) => r.forEach(([id, g], i) => { const u = (i - (r.length - 1) / 2) * dx, v = (j - (R.length - 1) / 2) * dy; w.put(id, g, at[0] + (u + v) * Math.SQRT1_2, at[1] + (v - u) * Math.SQRT1_2, t); })); };
    w.shot = () => { s.r.render(s.sc, s.cam); return s.r.domElement.toDataURL('image/webp', .92); };
    w.ready = () => !s.loot || s.loot.busy === 0;
  });
  return { page, errs };
}
const settle = async (page: Awaited<ReturnType<typeof start>>['page']) => { await page.evaluate(() => (window as any).step(3)); await page.waitForTimeout(2500); await page.waitForFunction(() => (window as any).ready(), null, { timeout: 60000 }); await page.evaluate(() => (window as any).step(20)); };
const one = async (name: string, f: () => Promise<unknown>) => { const t0 = Date.now(); try { log[name] = { ok: true, ...(await f() as object ?? {}), ms: Date.now() - t0 }; } catch (e) { log[name] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
try {
  if (sets.some(s => ['kinds', 'grades', 'ms', 'fall', 'low'].includes(s))) {
    const { page, errs } = await start('knight', 1320, 860);
    if (sets.includes('kinds')) await one('1_kinds', async () => { await page.evaluate(R => { const w = window as any; w.still(9, 9); w.__game.scene.zoom = 1.25; w.when(false); w.clear(); const s = w.__game.scene; w.grid(R, 1.05, 1.5); w.still(0, 0); s.me.o.visible = false; w.step(60); }, KINDS); await settle(page); for (const [n, night] of [['day', false], ['night', true]] as const) save('1_kinds_' + n, await page.evaluate(q => { const w = window as any; w.when(q); w.step(90); w.__game.scene.me.o.visible = false; return w.shot(); }, night)); });
    if (sets.includes('grades')) await one('2_grades', async () => { await page.setViewportSize({ width: 1000, height: 900 }); await page.evaluate(R => { const w = window as any; w.still(); w.__game.scene.zoom = 1.5; w.when(false); w.clear(); w.grid(R, 1.5, 1.7); w.step(60); }, GRADES); await settle(page); for (const [n, night] of [['day', false], ['night', true]] as const) save('2_grades_' + n, await page.evaluate(q => { const w = window as any; w.when(q); w.step(90); w.__game.scene.me.o.visible = false; return w.shot(); }, night)); });
    // 절약·가볍게 화질(3)의 모습: 무늬 계산 없는 재질과 줄인 모양
    if (sets.includes('low')) await one('6_low', async () => { await page.setViewportSize({ width: 1000, height: 900 }); for (const [n, R, z, dx, dy] of [['kinds', KINDS, 1.25, 1.05, 1.5], ['grades', GRADES, 1.5, 1.5, 1.7]] as [string, Cell[][], number, number, number][]) { await page.evaluate(([R, z, dx, dy]: any) => { const w = window as any, s = w.__game.scene; s.setQuality(3, true); w.still(); s.zoom = z; w.when(false); w.clear(); w.grid(R, dx, dy); w.step(60); }, [R, z, dx, dy] as any); await settle(page); save('6_low_' + n, await page.evaluate(() => { const w = window as any; w.step(60); w.__game.scene.me.o.visible = false; return w.shot(); })); } await page.evaluate(() => (window as any).__game.scene.setQuality(0, true)); });
    // 떨어지는 순간: 같은 물건을 0.1초 간격으로
    if (sets.includes('fall')) await one('5_fall', async () => { await page.setViewportSize({ width: 420, height: 420 }); await page.evaluate(() => { const w = window as any; w.still(); w.__game.scene.zoom = 1.6; w.when(false); w.clear(); w.grid([[['sword', 0], ['plate', 1], ['red', 0], ['sword', 3], ['ring8', 4]]], 1.1, 1, 5); w.step(30); }); await settle(page); save('5_fall', await page.evaluate(() => { const w = window as any, s = w.__game.scene, S = w.__game.S, cv = document.createElement('canvas'), N = 10; cv.width = 420 * 5; cv.height = 840; const g = cv.getContext('2d')!; w.clear(); w.step(2); w.grid([[['sword', 0], ['plate', 1], ['red', 0], ['sword', 3], ['ring8', 4]]], 1.1, 1, 0); for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { for (const l of S.loots) l.t += .035; s.update(.035); } s.me.o.visible = false; s.r.render(s.sc, s.cam); g.drawImage(s.r.domElement, i % 5 * 420, Math.floor(i / 5) * 420, 420, 420); } return cv.toDataURL('image/webp', .9); })); });
    // 속도: 전리품 0개 ↔ 40개(섞어서)를 번갈아 재어 가운데 값
    if (sets.includes('ms')) await one('9_ms', async () => {
      await page.setViewportSize({ width: 960, height: 640 }); const MIX = ['gold:90', 'red', 'blue', 'sw', 'sa', 'ret', 'gold:90', 'red', 'sword', 'plate'];
      await page.evaluate(M => { const w = window as any; w.still(); w.__game.scene.zoom = 1; w.when(false); w.clear(); w.grid(Array.from({ length: 5 }, (_, j) => Array.from({ length: 8 }, (_, i) => { const id = M[(i + j * 8) % M.length]; return [id, id === 'sword' || id === 'plate' ? j : 0]; })), .8, .9); w.L = [...w.__game.S.loots]; w.step(5); }, MIX as any); await settle(page);
      return await page.evaluate(async () => { const w = window as any, s = w.__game.scene, S = w.__game.S, gl = s.r.getContext(), px = new Uint8Array(4), o: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2);
        for (const q of [0, 3]) { s.setQuality(q, true); S.loots.length = 0; S.loots.push(...w.L); w.step(10); while (s.loot?.busy) await new Promise(z => setTimeout(z, 100)); w.step(10); const R: any = { 0: [], 40: [] }, C: any = { 0: [], 40: [] }, N: any = {};
          for (let k = 0; k < 8; k++) for (const n of k % 2 ? [0, 40] : [40, 0]) { S.loots.length = 0; if (n) S.loots.push(...w.L); w.step(3); let t = performance.now(); for (let i = 0; i < 20; i++) s.update(1 / 30); C[n].push((performance.now() - t) / 20); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) R[n].push(performance.now() - t); N[n] = [s.r.info.render.calls, s.r.info.render.triangles]; }
          o['q' + q] = { draw0: mid(R[0]), draw40: mid(R[40]), upd0: mid(C[0]), upd40: mid(C[40]), n0: N[0], n40: N[40] }; }
        return { ...o, build: s.loot?.took ?? null }; }); });
    log.errs = errs; flush(); await page.context().close();
  }
  if (sets.includes('cls')) for (const cls of ['archer', 'mage']) await one('3_' + cls, async () => { const { page, errs } = await start(cls, 1000, 620); await page.evaluate(R => { const w = window as any; w.still(); w.__game.scene.zoom = 1.7; w.when(false); w.clear(); w.grid(R, 1.4, 1.9); w.step(60); }, CLS); await settle(page); save('3_' + cls, await page.evaluate(() => { const w = window as any; w.step(6); w.__game.scene.me.o.visible = false; return w.shot(); })); await page.context().close(); return { errs }; });
  // 휴대폰: 게임 기본 거리에서 보스가 떨군 자리(주인공과 함께)
  if (sets.includes('phone')) await one('4_phone', async () => {
    const { page, errs } = await start('knight', 390, 720);
    for (const [n, night] of [['day', false], ['night', true]] as const) { await page.evaluate(q => { const w = window as any; w.still(); w.__game.scene.zoom = 1; w.when(q); w.clear(); const X = w.__game.S.P.x, Y = w.__game.S.P.y; [['gold:3000', 0, -1.1, -.9], ['red', 0, -.3, -1.6], ['blue', 0, .5, -1.7], ['sw', 0, 1.1, -1.2], ['sa', 0, -1.7, -.2], ['voidb', 3, -1.5, -2], ['voidp', 4, .5, -2.9], ['ring8', 3, 1.7, -.3], ['sword', 1, 1.2, 1.0], ['plate', 2, -.6, 1.5], ['neck3', 0, .4, 1.7], ['sshard', 0, 2, .7]].forEach(([id, g, x, y]: any) => w.put(id, g, X + x, Y + y)); w.step(200); }, night); await settle(page); save('4_phone_' + n, await page.evaluate(() => (window as any).shot())); }
    await page.context().close(); return { errs };
  });
} finally { await b.close(); stopServer(); }
flush(); console.log(JSON.stringify(log));

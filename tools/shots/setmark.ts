// 세트 문양 촬영(201): 세트마다(25칸), 네 직업 × 강화 0·+15 × 낮밤, 맞춘 순간·달리기·변신·쓰러짐, 기본 거리와 휴대폰 실제 화면, 한 장 그리는 시간(문양 끔 ↔ 켬).
// 실행: npm run build && node tools/shots/setmark.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=setmark, mode=all,cls,more,phone,ms (비우면 모두)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
import { SETS } from '../../src/data/content.ts';

const [out = 'shots', only = process.env.MODE || 'all,cls,more,phone,ms'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
const step = async (k: string, f: () => Promise<unknown>) => { if (![k, k.split(':')[0]].some(q => only.split(',').includes(q))) return; const t = Date.now(); try { log[k] = { ...(await f() as object ?? {}), ms: Date.now() - t }; } catch (e) { log[k] = { ok: false, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
const L = SETS.map(s => [s.id, s.n, s.pieces] as const), ALL = [...L].sort((a, b) => (SETS.find(s => s.id === a[0])!.b4.atk ?? 0) - (SETS.find(s => s.id === b[0])!.b4.atk ?? 0));

await startServer(); const b = await launch();
async function ready(cls: string, phone: boolean | 'portrait', size?: { width: number; height: number }) {
  const { page, errs } = await open(b, saveOf({ lv: 250, cls, inv: { red: 999, blue: 999 }, wep: { id: 'hesb', e: 7, g: 3 }, arm: { id: 'hesa', e: 7, g: 3 } }), phone, '?3d'); if (size) await page.setViewportSize(size);
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P; w.draw0 = s.app.ticker.draw; s.app.ticker.draw = () => { }; s.app.ticker.fns.length = 0; s.setQuality(0, true);
    const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;   // 풀밭 가운데 나무가 카메라를 안 가리는 곳(armor.ts 와 같음)
    for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
    w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; for (const m of S.mons) if (Math.hypot(m.x - at[0], m.y - at[1]) < 14) { m.x = m.sx = 2; m.y = m.sy = 2; } };
    w.step = (n: number, f?: () => void) => { for (let i = 0; i < n; i++) { f?.(); s.update(1 / 30); const u = s.me, a = Math.atan2(s.cam.position.x - P.x, s.cam.position.z - P.y); if (!P.mv) { u.yaw = a + .35; u.o.rotation.y = u.yaw; } } };
    w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
    w.wear = (p: string[], e = 0) => { P.wep = { id: p[0], e, g: 3 }; P.arm = { id: p[1], e, g: 3 }; P.ring = { id: p[2], e: 0, g: 3 }; P.neck = { id: p[3], e: 0, g: 3 }; };
    w.dressed = async () => { for (let i = 0; i < 40; i++) { w.step(2); await new Promise(f => setTimeout(f, 150)); if (i > 4 && !s.dressing()) break; } };
    w.crop = (g: CanvasRenderingContext2D, i: number, j: number, W: number, H: number, up = .55) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth, v = s.camT.clone(); v.set(P.x, up, P.y).project(s.cam); const cx = (v.x * .5 + .5) * c.width, cy = (.5 - v.y * .5) * c.height; g.drawImage(c, cx - W / 2 * pr, cy - H / 2 * pr, W * pr, H * pr, i * W, j * H, W, H); };
    w.sheet = (c: number, r: number, W: number, H: number) => { const cv = document.createElement('canvas'); cv.width = c * W; cv.height = r * H; return cv; }; w.say = (g: CanvasRenderingContext2D, t: string, i: number, j: number, W: number, H: number) => { g.font = '700 17px sans-serif'; g.lineWidth = 4; g.strokeStyle = '#000'; g.fillStyle = '#fff'; g.strokeText(t, i * W + 8, j * H + 22); g.fillText(t, i * W + 8, j * H + 22); };
  });
  return { page, errs };
}
try {
  await step('all', async () => { const { page, errs } = await ready('knight', false, { width: 520, height: 520 });
    const u = await page.evaluate(async ALL => { const w = window as any, s = w.__game.scene, W = 330, H = 330, C = 5, cv = w.sheet(C, Math.ceil(ALL.length / C), W, H), g = cv.getContext('2d')!; s.zoom = 2.1;
      for (const [i, [, n, p]] of ALL.entries()) { w.still(); w.wear(p); w.when(false); await w.dressed(); w.still(); w.when(false); w.step(70); w.crop(g, i % C, Math.floor(i / C), W, H); w.say(g, n, i % C, Math.floor(i / C), W, H); } return cv.toDataURL('image/webp', .9); }, ALL);
    save('1_all', u); await page.context().close(); return { errs }; });
  for (const cls of ['knight', 'archer', 'mage', 'lord']) await step('cls:' + cls, async () => { const { page, errs } = await ready(cls, false, { width: 560, height: 560 });   // 줄: 강화 없이 문양 전·후, +15 문양 전·후(밤)
    const u = await page.evaluate(async P5 => { const w = window as any, s = w.__game.scene, W = 340, H = 400, cv = w.sheet(P5.length, 4, W, H), g = cv.getContext('2d')!; s.zoom = 2.1;
      for (const [i, [, n, p]] of P5.entries()) { w.still(); w.wear(p); await w.dressed(); for (const [j, [e, night, on]] of ([[0, false, false], [0, false, true], [15, true, false], [15, true, true]] as [number, boolean, boolean][]).entries()) { w.still(); w.wear(p, e); w.when(night); w.step(60); w.when(night); w.step(2); if (!on) s.setm.mesh.visible = false; w.crop(g, i, j, W, H, .8); w.say(g, `${n}${e ? ' +15' : ''} ${on ? '후' : '전'}`, i, j, W, H); } } return cv.toDataURL('image/webp', .9); }, ['silver', 'rime', 'void', 'iser', 'hes'].map(k => L.find(q => q[0] === k)!));
    save(`2_${cls}`, u); await page.context().close(); return { errs }; });
  await step('more', async () => { const { page, errs } = await ready('knight', false, { width: 560, height: 560 });
    const u = await page.evaluate(async A => { const w = window as any, { S, scene: s } = w.__game, P = S.P, W = 300, H = 400, cv = w.sheet(7, 2, W, H), g = cv.getContext('2d')!; s.zoom = 1.9; const [hes, rime] = A.map((q: any) => q[2]);
      w.still(); w.wear(hes, 9); await w.dressed(); P.neck = null; w.step(30); w.still(); w.when(false); w.wear(hes, 9); let k = 0; for (const n of [2, 5, 6, 7, 8, 10, 30]) { w.step(n); w.crop(g, k, 0, W, H, .9); w.say(g, '맞춘 순간', k++, 0, W, H); }
      w.still(); w.step(20); P.mv = true; w.step(16, () => { P.x += .05; P.y += .02; }); w.crop(g, 0, 1, W, H, .9); w.say(g, '달리기', 0, 1, W, H); w.still(); w.step(20); S.fx.push({ k: 'heal', x: P.x, y: P.y }); w.step(12); w.crop(g, 1, 1, W, H, .9); w.say(g, '회복 마법진과', 1, 1, W, H); w.step(60);
      const hang = async (f: string, i: number, t: string) => { S.formFree.on = true; P.bufs.form = 0; w.step(30); P.form = f; P.bufs.form = 99; for (let q = 0; q < 40 && (q < 4 || s.me.o.visible); q++) { w.step(3); await new Promise(r => setTimeout(r, 250)); } w.step(50); w.crop(g, i, 1, W, H, .9); w.say(g, t, i, 1, W, H); }; await hang('dusk', 2, '변신(여우)'); await hang('giant', 3, '변신(거인)'); P.bufs.form = 0; w.step(40);
      P.opt.lowFx = true; w.still(); w.step(30); w.crop(g, 4, 1, W, H, .9); w.say(g, '연출 줄이기', 4, 1, W, H); P.opt.lowFx = false; w.wear(rime, 0); await w.dressed(); w.still(); w.step(60); w.crop(g, 5, 1, W, H, .9); w.say(g, '서리로 갈아입음', 5, 1, W, H); P.dead = 5; w.step(40); w.crop(g, 6, 1, W, H, .9); w.say(g, '쓰러짐', 6, 1, W, H); P.dead = 0; return cv.toDataURL('image/webp', .9); }, ['hes', 'rime'].map(k => L.find(q => q[0] === k)!));
    save('3_more', u); await page.context().close(); return { errs }; });
  for (const [k, ph] of [['land', true], ['port', 'portrait'], ['pc', false]] as const) await step('phone:' + k, async () => { const { page, errs } = await ready('knight', ph, ph ? undefined : { width: 1280, height: 720 });
    for (const on of [false, true]) { await page.evaluate(async ([p, on]) => { const w = window as any, s = w.__game.scene; if (!on) { w.still(); w.wear(p, 9); await w.dressed(); } w.still(); w.when(false); w.step(60); if (!on) s.setm.mesh.visible = false; s.r.render(s.sc, s.cam); w.keep = s.r.domElement.toDataURL('image/webp', .92); let im = document.getElementById('shotkeep') as HTMLImageElement; if (!im) { im = document.createElement('img'); im.id = 'shotkeep'; im.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; s.r.domElement.after(im); } im.src = w.keep; await im.decode(); }, [L.find(q => q[0] === 'hes')![2], on] as const);
      await page.screenshot({ path: `${out}/4_${k}_${on ? 'after' : 'before'}.png`, timeout: 120000 }); }
    await page.context().close(); return { errs }; });
  await step('ms', async () => { const { page, errs } = await ready('knight', false, { width: 960, height: 540 });   // 같은 자리에서 문양 끔 ↔ 켬을 번갈아 재어 가운데 값(ms)
    const r = await page.evaluate(async p => { const w = window as any, s = w.__game.scene, gl = s.r.getContext(), px = new Uint8Array(4), out: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2); s.zoom = 1; w.still(); w.wear(p, 9); await w.dressed();
      for (const q of [0, 3, 4]) { s.setQuality(q, true); w.still(); w.step(50); const R: number[][] = [[], []], N: any[] = [], C: number[][] = [[], []]; for (let k = 0; k < 17; k++) for (const e of k % 2 ? [0, 1] : [1, 0]) { const id = e ? s.setId : null; let t = performance.now(); s.update(1 / 30); C[e].push(performance.now() - t); if (!e) s.setm.mesh.visible = false; t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) R[e].push(performance.now() - t); N[e] = [s.r.info.render.calls, s.r.info.render.triangles, id]; } out['q' + q] = { off: mid(R[0]), on: mid(R[1]), upd: mid([...C[0], ...C[1]]), n: N }; }
      return out; }, L.find(q => q[0] === 'hes')![2]);
    await page.context().close(); return { ...r, errs }; });
} finally { await b.close(); stopServer(); }
flush(); console.log(JSON.stringify(log));

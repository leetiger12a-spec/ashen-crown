// 치명타 멈춤·연속 처치 촬영(196): 치명타 앞뒤 연속 장면과 '멈춘 장' 수, 단계별 처치 효과, 숫자가 놓이는 실제 화면(휴대폰 가로·세로, PC), 자동 사냥 1분, 한 장 그리는 시간.
// 실행: npm run build && node tools/shots/streak.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=streak, mode 에 묶음(crit·tier·hud·auto·ms, 쉼표로 여럿. 비우면 모두)
// 예전 판(연속 처치가 없는 판)에서도 돌아가 앞뒤를 견줄 수 있음
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.MODE || 'crit,tier,hud,auto,ms'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));
const flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));

await startServer(); const b = await launch();
async function ready(cls: string, phone: boolean | 'portrait', size?: { width: number; height: number }) {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls, inv: { red: 999, blue: 999 }, wep: { id: 'sword', e: 7, g: 2 }, arm: { id: 'plate', e: 5, g: 2 } }), phone, '?3d'); if (size) await page.setViewportSize(size);
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P;
    // 게임 고리를 손으로 돌림: 그리기는 필요할 때만
    w.draw0 = s.app.ticker.draw; s.app.ticker.draw = () => { }; s.app.ticker.fns.length = 0;
    /** v 를 주면 게임 계산 동안만 주사위를 그 값으로(그림의 흩어짐은 그대로) */
    w.tick = (n: number, d = 1 / 60, v?: number) => { const r = Math.random; for (let i = 0; i < n; i++) { if (v !== undefined) Math.random = () => v; try { S.update(d); } finally { Math.random = r; } s.update(d); w.__game.show(d); w.__game.streakHud?.(d); } };
    const { map, W: MW, Tl } = w.__game.M; let at = [50.5, 20.5], bd = 1e9;
    for (let y = 8; y < 70; y++) for (let x = 8; x < MW - 8; x++) { const d = Math.hypot(x - 50, y - 20); if (d >= bd || map[y * MW + x] !== Tl.G) continue; let ok = true; for (let j = -5; j <= 7 && ok; j++) for (let i = -5; i <= 7 && ok; i++) { const t = map[(y + j) * MW + x + i]; ok = t !== Tl.TR && (Math.abs(i) > 2 || Math.abs(j) > 2 || t === Tl.G); } if (ok) { bd = d; at = [x + .5, y + .5]; } }
    w.at = at;
    w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, cd: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; P.x = at[0]; P.y = at[1]; s.time = Math.floor(s.time / 240) * 240 + 60; };
    /** 한 마리를 옆에 세움(튼튼하게 또는 한 방에) */
    w.foe = (key: string, hp: number, dx = 1.1, dy = .5) => { for (const m of S.mons) if (Math.hypot(m.x - at[0], m.y - at[1]) < 14) { m.x = m.sx = 2; m.y = m.sy = 2; } const m = S.mons.find((q: any) => q.key === key); Object.assign(m, { x: at[0] + dx, y: at[1] + dy, sx: at[0] + dx, sy: at[1] + dy, dead: false, die: 0, hp, mhp: Math.max(hp, 1), atkA: 0, st: 'chase', hit: 0, atkCd: 99 }); return m; };
    w.crop = (g: CanvasRenderingContext2D, i: number, j: number, W: number, H: number) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth; g.drawImage(c, c.width / 2 - W / 2 * pr, c.height / 2 - H / 2 * pr, W * pr, H * pr, i * W, j * H, W, H); };
    w.bones = () => { const a: number[] = []; const add = (u: any) => u?.o.traverse((n: any) => { if (n.isBone) a.push(n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w); }); add(s.me); for (const [m, u] of s.mu) if (Math.hypot(m.x - P.x, m.y - P.y) < 6) add(u); return a; };
    w.diff = (a: number[], c: number[]) => { let d = 0; for (let i = 0; i < Math.min(a.length, c.length); i++) d = Math.max(d, Math.abs(a[i] - c[i])); return d; };
  });
  return { page, errs };
}
const step = async (name: string, f: () => Promise<unknown>) => { if (!only.split(',').includes(name.split(':')[0])) return; const t0 = Date.now(); try { log[name] = { ms: Date.now() - t0, ...(await f() as object) }; } catch (e) { log[name] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
try {
  for (const cls of ['knight', 'archer']) await step('crit:' + cls, async () => {   // 때린 뒤 장마다 한 칸(60장/초). 아래 숫자 = 앞 장에서 뼈가 움직인 양. 0 이면 멈춘 장
    const { page, errs } = await ready(cls, false, { width: 480, height: 420 });
    const r = await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, P = S.P, W = 230, H = 230, T = [-3, 0, 2, 5, 8, 11, 16, 24], cv = document.createElement('canvas'); cv.width = W * T.length; cv.height = H * 3; const g = cv.getContext('2d')!; s.setQuality(0, true); s.zoom = 1.9; const res: any = {};
      [['hit', .999, '보통'], ['old', 0, '치명타 예전'], ['crit', 0, '치명타 지금']].forEach(([name, v, label], j) => {   // 예전 = 연출 줄이기(멈춤만 빠짐)
        P.opt.lowFx = name === 'old';
        w.still(); w.tick(100); w.still(); const m = w.foe('ghoul', 1e7); w.tick(60); P.tgt = m; const moved: number[] = []; let prev = w.bones(), k = -1, got = 0, pre: HTMLCanvasElement[] = [];
        for (let f = 0; f < 400 && got < T.length; f++) {
          P.hp = S.maxHp(); if (k < 0 && P.swing > 0) { const c = document.createElement('canvas'); c.width = W; c.height = H; w.crop(c.getContext('2d')!, 0, 0, W, H); pre = [...pre, c].slice(-3); }
          w.tick(1, 1 / 60, v as number); const now = w.bones(), d = w.diff(prev, now); prev = now; if (k < 0 && S.feel.stop > 0) { k = f; if (pre[0]) g.drawImage(pre[0], 0, j * H); got = 1; }
          if (k >= 0) { const a = f - k; if (a <= 24) moved.push(+d.toFixed(4)); if (a === T[got]) { w.crop(g, got, j, W, H); got++; } }
        }
        T.forEach((t, i) => { g.fillStyle = '#fff'; g.font = '700 16px sans-serif'; g.fillText(`${label} ${t < 0 ? '' : '+'}${Math.round(t * 16.7)}ms`, i * W + 6, j * H + 20); });
        res[name as string] = { moved, still: moved.filter(d => d < 1e-5).length };
      }); return { ...res, url: cv.toDataURL('image/webp', .9) };
    });
    save(`1_crit_${cls}`, r.url); delete r.url; await page.context().close(); return { ...r, errs };
  });
  await step('tier', async () => {   // 단계별 처치 효과: 그 단계에서 한 마리(위 두 줄), 단계에 오르는 순간(아래 줄)
    const { page, errs } = await ready('knight', false, { width: 480, height: 420 });
    const r = await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, P = S.P, K = w.__game.ST, W = 240, H = 260, N = [0, 6, 12, 25, 45, 90], cv = document.createElement('canvas'); cv.width = W * N.length; cv.height = H * 4; const g = cv.getContext('2d')!; s.setQuality(0, true); s.zoom = 1.7; 
      N.forEach((n, i) => { w.still(); w.tick(150); w.still(); const m = w.foe('ghoul', 1, 1.6, .3); w.tick(30); const put = (v: number) => { if (K) { K.n = v; K.t = 9; } }; const kill = () => { m.dead = true; m.die = 0; m.resp = 1e9; S.fx.push({ k: 'die', x: m.x, y: m.y, c: m.d.col, mk: m.key }); };
        put(n ? n - 1 : 0); kill(); w.tick(7); w.crop(g, i, 0, W, H); w.tick(12); w.crop(g, i, 1, W, H); w.tick(150);
        const up = [2, 4, 9, 19, 39, 79][i]; put(up); S.fx.push({ k: 'die', x: m.x, y: m.y, c: m.d.col, mk: m.key }); w.tick(9); w.crop(g, i, 2, W, H); w.tick(18); w.crop(g, i, 3, W, H);
        g.fillStyle = '#fff'; g.font = '700 16px sans-serif'; g.fillText(`${n || 1}번째 처치`, i * W + 6, 20); g.fillText(`${up + 1}번째에 오름`, i * W + 6, H * 2 + 20); });
      return { has: !!K, url: cv.toDataURL('image/webp', .9) };
    });
    save('2_tier', r.url); await page.context().close(); return { has: r.has, errs };
  });
  for (const [name, phone, size, n] of [['phone', true, undefined, 23], ['portrait', 'portrait', undefined, 128], ['pc', false, { width: 1280, height: 720 }, 45]] as const) await step('hud:' + name, async () => {   // 실제 화면: 싸우는 중 숫자가 단추·창과 안 겹치는지
    const { page, errs } = await ready('knight', phone, size);
    const r = await page.evaluate(n => {
      const w = window as any, { S, ST: K } = w.__game, P = S.P; w.still(); const m = w.foe('ghoul', 1e7); P.tgt = m; w.tick(60); P.auto = true; P.tgt = m; if (K) { K.n = n - 1; K.t = 9; } S.fx.push({ k: 'die', x: m.x + 1.2, y: m.y, c: m.d.col, mk: m.key }); w.tick(14); w.__game.hud(); w.__game.scene.app.ticker.draw = w.draw0;
      const el = document.getElementById('streak'); if (!el) return {}; const q = el.getBoundingClientRect(), hit = [...document.querySelectorAll('.stat,.qcard,.log,.tgt,.joy .jbase,.sk,.qs,.atk,.menu,.mmwrap,.zoom,.bandhud,.expb,#tXp')].filter(e => { const t = e.getBoundingClientRect(); return t.width && getComputedStyle(e).display !== 'none' && t.left < q.right && t.right > q.left && t.top < q.bottom && t.bottom > q.top; }).map(e => e.id || e.className);
      return { box: [q.left, q.top, q.width, q.height].map(Math.round), view: [innerWidth, innerHeight], hit };
    }, n).catch(e => ({ err: String(e).slice(0, 200) }));
    await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/3_hud_${name}.png`, scale: 'css', timeout: 150000 }); await page.context().close(); return { ...r, errs };
  });
  await step('auto', async () => {   // 자동 사냥 1분(30장/초, 그리지 않고): 멈춘 장과 처치 간격, 화면이 멈춘 가장 긴 시간. 그다음 2초마다 한 칸
    const { page, errs } = await ready('knight', false, { width: 480, height: 420 });
    const r = await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, P = S.P, K = w.__game.ST; s.setQuality(3, true); const m = S.mons.find((q: any) => q.key === 'ghoul'); Object.assign(P, { x: m.sx, y: m.sy, path: [], tgt: null }); if (!P.auto) S.toggleAuto(); w.tick(60);
      let prev = w.bones(), run = 0, best = 0, stops = 0, frames = 0, kills = P.kills, top = 0; const t0 = performance.now(); let F = 0;
      for (; F < 1800 && performance.now() - t0 < 240000; F++) { P.hp = S.maxHp(); w.tick(1, 1 / 30); const now = w.bones(), st = now.length === prev.length && w.diff(prev, now) < 1e-6; prev = now; if (st) { frames++; run++; best = Math.max(best, run); } else { if (run) stops++; run = 0; } top = Math.max(top, K?.n ?? 0); }
      const R: any = { sec: F / 30, kills: P.kills - kills, stops, still: +(frames / F * 100).toFixed(1), longest: Math.round(best / 30 * 1000), top };
      const W = 240, H = 200, cv = document.createElement('canvas'); cv.width = W * 6; cv.height = H * 2; const g = cv.getContext('2d')!; s.setQuality(0, true); s.zoom = 1.2; for (let i = 0; i < 12; i++) { w.tick(20, 1 / 30); w.crop(g, i % 6, i / 6 | 0, W, H); if (K) { g.fillStyle = '#fff'; g.font = '700 16px sans-serif'; g.fillText(String(K.n), i % 6 * W + 6, (i / 6 | 0) * H + 20); } }
      return { ...R, url: cv.toDataURL('image/webp', .88) };
    });
    save('4_auto', r.url); delete r.url; await page.context().close(); return { ...r, errs };
  });
  await step('ms', async () => {   // 한 장 그리는 시간: 가만히 ↔ 처치 순간(첫 처치) ↔ 처치 순간(가장 높은 단계에 오름). 가운데 값(ms)
    const { page } = await ready('knight', true);
    const r = await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, K = w.__game.ST, gl = s.r.getContext(), px = new Uint8Array(4), out: any = {}, mid = (a: number[]) => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(2);
      for (const q of [0, 3]) { s.setQuality(q, true); w.still(); w.tick(30); const L = ['idle', 'kill', 'top'], R: any = { idle: [], kill: [], top: [] }, C: any = { idle: [], kill: [], top: [] }, N: any = {};
        for (let k = 0; k < 9; k++) for (const h of k % 2 ? L : [...L].reverse()) {
          w.still(); const m = w.foe('ghoul', 1, 1.6, .3); w.tick(100); if (h !== 'idle') { if (K) { K.n = h === 'top' ? 79 : 0; K.t = 9; } m.dead = true; m.die = 0; m.resp = 1e9; S.fx.push({ k: 'die', x: m.x, y: m.y, c: m.d.col, mk: m.key }); } w.tick(6); let t = performance.now(); for (let i = 0; i < 8; i++) s.update(1 / 60); C[h].push((performance.now() - t) / 8);
          t = performance.now(); s.r.render(s.sc, s.cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (k) R[h].push(performance.now() - t); N[h] = [s.r.info.render.calls, s.r.info.render.triangles]; }
        out['q' + q] = Object.fromEntries(L.map(h => [h, { draw: mid(R[h]), upd: mid(C[h]), n: N[h] }])); }
      return out; });
    await page.context().close(); return r;
  });
} finally { await b.close(); stopServer(); }
flush(); console.log(JSON.stringify(log));

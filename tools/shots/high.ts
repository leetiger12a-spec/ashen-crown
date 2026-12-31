// 고레벨 사냥터(208) 촬영: 세 땅과 보스 광장, 몬스터 여섯, 보스 셋(서기·포효·공격), Lv 300~600 장비 일곱 단계를 입은 네 직업, 휴대폰 가로 화면. 게임 고리를 세우고 한 장씩 그려 찍음.
// 실행: npm run build && node tools/shots/high.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=high, mode=land,mobs,boss,gear,phone (비우면 모두, new 를 더하면 243 크로노 루인스만)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', only = process.env.MODE || 'land,mobs,boss,gear,phone'] = process.argv.slice(2), on = (k: string) => only.split(',').includes(k);
mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64')), flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const TIER = ['crm', 'gla', 'pht', 'drd', 'drc', 'phx', 'csm', 'aeo', 'imm'], NEW = on('new'), BOSS = NEW ? ['mordrx'] : ['zarveth', 'bazelas', 'ordion', 'chronov', 'mordrx'], MOBS = NEW ? ['drkrap', 'drkvip', 'drktth'] : ['eclman', 'eclmon', 'prispi', 'prijel', 'stecen', 'steobs', 'chrscb', 'chrgls', 'chrcol', 'drkrap', 'drkvip', 'drktth'];   // new: 가장 새 사냥터(256 드래곤 본야드)만
await startServer(); const b = await launch();
async function ready(cls: string, size: { width: number; height: number } | null, phone = false) {
  const { page, errs } = await open(b, saveOf({ lv: 620, cls, inv: { red: 999, blue: 999, poly: 9 }, gold: 1234567890, wep: { id: 'drdb', e: 7, g: 3 }, arm: { id: 'drda', e: 7, g: 3 } }), phone, '?3d'); if (size) await page.setViewportSize(size); page.on('console', m => { const t = m.text(); if (/shader|WebGL|GLSL|ERROR: 0/i.test(t)) ((log as any).gl ??= []).push(t.slice(0, 900)); });
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
      const w = window as any, { S, scene: s } = w.__game, P = S.P; w.draw0 = s.app.ticker.draw; s.app.ticker.draw = () => { }; s.setQuality(0, true); setInterval(() => { P.hp = S.maxHp(); P.dead = 0; }, 30);
      w.still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; };
      w.go = (x: number, y: number) => { P.x = x; P.y = y; for (let i = 0; i < 6; i++) S.update(1 / 60); w.still(); P.x = x; P.y = y; };
      /** 찍을 것만 남기고 다른 몬스터는 벌판 구석으로 */ w.only = (keep: any[]) => { for (const m of S.mons) if (Math.hypot(m.x - P.x, m.y - P.y) < 26) { const k = keep.includes(m); m.dead = !k; m.die = k ? 0 : 9; m.resp = k ? 1 : 1e9; } };
      w.step = (n: number) => { for (let i = 0; i < n; i++) s.update(1 / 60); };
      w.when = (night: boolean) => { s.time = Math.floor(s.time / 240) * 240 + (night ? 180 : 60); };
      w.grab = (g: CanvasRenderingContext2D, x: number, y: number, W: number, H: number, at?: any, up = 1) => { s.r.render(s.sc, s.cam); const c = s.r.domElement, pr = c.width / innerWidth; if (!at) return void g.drawImage(c, 0, 0, c.width, c.height, x, y, W, H); const v = at.position.clone(); v.y += up; v.project(s.cam); g.drawImage(c, ((v.x + 1) / 2) * c.width - W / 2 * pr, ((1 - v.y) / 2) * c.height - H / 2 * pr, W * pr, H * pr, x, y, W, H); };
      w.sheet = (W: number, H: number) => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!; g.font = '700 22px sans-serif'; g.fillStyle = '#101010'; g.fillRect(0, 0, W, H); return [cv, g]; };
  });
  return { page, errs };
}
const run = async (name: string, f: () => Promise<unknown>) => { const t0 = Date.now(); try { log[name] = { ok: true, r: await f(), ms: Date.now() - t0 }; } catch (e) { log[name] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
const LAND: [string, number, number, number, number][] = [['1_eclipse', 40, 2021, 1, 0], ['2_eclipse_arena', 40.5, 2047, .8, 0], ['3_prism', 47, 2073, 1, 0], ['4_prism_arena', 40.5, 2107, .8, 0], ['5_stellar', 24, 2133, 1, 0], ['6_stellar_arena', 40.5, 2167, .8, 0], ['7_eclipse_lite', 40, 2018, 1, 3], ['8_prism_lite', 47, 2073, 1, 3], ['9_stellar_lite', 40.5, 2139, 1, 3], ['10_chrono_hub', 40.5, 2202, .8, 0], ['11_chrono_ring', 63, 2196, 1, 0], ['12_chrono_arena', 40.5, 2227, .8, 0], ['13_chrono_lite', 63, 2207, 1, 3], ['14_bone_spine', 40.5, 2260, .8, 0], ['15_bone_rib', 60, 2250, 1, 0], ['16_bone_arena', 40.5, 2287, .8, 0], ['17_bone_rail', 9, 2256, 1, 0], ['18_bone_lite', 60, 2250, 1, 3]].filter(l => !NEW || +(l[0] as string).split('_')[0] > 13) as [string, number, number, number, number][];
try {
  if (on('land') || on('mobs') || on('boss')) await run('knight', async () => {
    const { page, errs } = await ready('knight', { width: 960, height: 540 });
    if (on('land')) for (const [n, x, y, zoom, q] of LAND) await run('land_' + n, async () => { await page.evaluate(({ x, y, zoom, q }) => { const w = window as any, s = w.__game.scene; s.setQuality(q, true); s.zoom = zoom; w.go(x, y); w.step(20); }, { x, y, zoom, q }); await page.waitForTimeout(3500);
      save('land_' + n, await page.evaluate(() => { const w = window as any; w.step(40); const [cv, g] = w.sheet(1280, 720); w.grab(g, 0, 0, 1280, 720); return cv.toDataURL('image/webp', .9); })); });
    await page.evaluate(() => (window as any).__game.scene.setQuality(0, true));
    if (on('mobs') || on('boss')) for (const [k, boss] of [...(on('mobs') ? MOBS.map(k => [k, false] as const) : []), ...(on('boss') ? BOSS.map(k => [k, true] as const) : [])]) await run(k, async () => {
      await page.evaluate(([k, boss]) => { const w = window as any, { S, scene: s } = w.__game; const m = w.m = S.mons.find((m: any) => m.key === k); m.dead = false; m.die = 0; m.resp = 1; m.hp = m.mhp; m.x = m.sx; m.y = m.sy; s.zoom = boss ? .8 : 1.9; w.go(m.x - 1, m.y + (boss ? 3 : 2)); w.only([m]); w.step(30); }, [k, boss] as const); await page.waitForTimeout(boss ? 9000 : 6000);
      save(k, await page.evaluate(([k, boss]) => { const w = window as any, { S, scene: s } = w.__game, m = w.m, N = boss ? 4 : 3, [cv, g] = w.sheet(560 * N, 540); w.still(); w.step(30); const u = s.mu.get(m); if (!u) return cv.toDataURL('image/webp', .9);
        const face = (yaw: number) => { u.o.rotation.y = Math.atan2(s.cam.position.x - u.o.position.x, s.cam.position.z - u.o.position.z) + yaw; }, pose = (c: string, t: number) => { u.mx.stopAllAction(); const a = u.ac[c]; if (!a) return false; a.reset(); a.setEffectiveWeight(1); a.play(); a.time = a.getClip().duration * t; u.mx.update(0); u.o.updateMatrixWorld(true); return true; };
        [['idle', 0, .3], ['atk', .52, .5], ['walk', .3, 1.2], ...(boss ? [['roar', .5, .2]] : [])].forEach(([c, t, yaw]: any, i) => { w.step(1); face(yaw); const ok = pose(c, t); w.grab(g, i * 560, 0, 560, 540, u.o, boss ? 2.6 : 1); g.fillStyle = '#fff'; g.fillText(`${m.d.n} ${c}${ok ? '' : ' 없음'}`, i * 560 + 8, 26); }); void S; void k; return cv.toDataURL('image/webp', .9); }, [k, boss] as const));
    });
    // 보스마다의 공격: 예고와 터지는 순간을 게임 규칙 그대로 돌려 여섯 장
    if (on('boss')) for (const k of BOSS) await run(k + '_fight', async () => { await page.evaluate(k => { const w = window as any, { S, scene: s } = w.__game, m = w.m = S.mons.find((m: any) => m.key === k); m.dead = false; m.die = 0; m.resp = 1; m.x = m.sx; m.y = m.sy; m.hp = m.mhp; m.rd = true; m.roar = 0; s.zoom = .75; w.go(m.x - 1, m.y + 4); w.step(20); }, k); await page.waitForTimeout(2500);
      save(k + '_fight', await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game, m = w.m, P = S.P, [cv, g] = w.sheet(960 * 3, 540 * 2); let n = 0; for (let f = 0; f < 60 * 22 && n < 6; f++) { P.hp = S.maxHp(); P.dead = 0; P.auto = false; P.tgt = m; m.hp = m.mhp * (f > 600 ? .45 : .9); S.update(1 / 60); s.update(1 / 60); if (f % 130 === 105) { w.grab(g, (n % 3) * 960, Math.floor(n / 3) * 540, 960, 540); n++; } } w.still(); return cv.toDataURL('image/webp', .86); })); });
    await page.context().close(); return errs;
  });
  if (on('gear')) for (const cls of ['knight', 'archer', 'mage', 'lord']) await run('gear_' + cls, async () => {
    const { page, errs } = await ready(cls, { width: 720, height: 620 }); const urls: string[] = [];
    for (const [i, t] of TIER.entries()) { await page.evaluate(t => { const w = window as any, { S, scene: s } = w.__game, P = S.P; P.wep = { id: t + 'b', e: 0, g: 3 }; P.arm = { id: t + 'a', e: 0, g: 3 }; s.zoom = 2.5; w.go(40.5, 2141); w.only([]); w.step(20); }, t); await page.waitForTimeout(i ? 2500 : 5000); await page.waitForFunction(() => !(window as any).__game.scene.dressing(), null, { timeout: 60000 }).catch(() => { });
      urls.push(await page.evaluate(t => { const w = window as any, { scene: s } = w.__game, [cv, g] = w.sheet(300, 960); w.still(); w.step(60); for (const [j, yaw] of [[0, .4], [1, 2.7]] as const) { const u = s.me, a = Math.atan2(s.cam.position.x - u.o.position.x, s.cam.position.z - u.o.position.z); s.update(1 / 60); u.o.rotation.y = a + yaw; u.o.updateMatrixWorld(true); w.grab(g, 0, j * 480, 300, 480, u.o, .95); } g.fillStyle = '#fff'; g.fillText(t, 8, 26); return cv.toDataURL('image/webp', .92); }, t)); }
    save('gear_' + cls, await page.evaluate(async L => { const cv = document.createElement('canvas'); cv.width = 300 * L.length; cv.height = 960; const g = cv.getContext('2d')!; for (const [i, u] of L.entries()) { const im = new Image(); im.src = u; await im.decode(); g.drawImage(im, i * 300, 0); } return cv.toDataURL('image/webp', .9); }, urls)); await page.context().close(); return errs;
  });
  if (on('phone')) await run('phone', async () => {
    const { page, errs } = await ready('knight', null, true); await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game, m = S.mons.find((m: any) => m.key === 'mordrx'); m.dead = false; m.die = 0; m.resp = 1; m.x = m.sx; m.y = m.sy; m.hp = m.mhp; m.rd = true; m.roar = 0; s.zoom = 1; w.go(m.x - 1.2, m.y + 3.4); w.step(20); w.m = m; }); await page.waitForTimeout(9000);
    await page.evaluate(() => { const w = window as any; w.__game.scene.app.ticker.draw = w.draw0; }); for (const i of [1, 2]) { await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game, P = S.P; for (let f = 0; f < 150; f++) { P.hp = S.maxHp(); P.tgt = w.m; S.update(1 / 60); s.update(1 / 60); } }); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/phone_boss_${i}.png`, timeout: 120000 }); }
    for (const p of ['inv', 'mission', 'skill']) { await page.evaluate(p => document.querySelector<HTMLElement>(`[data-a="p"][data-v="${p}"]`)?.click(), p); await page.waitForTimeout(900); await page.screenshot({ path: `${out}/phone_${p}.png`, timeout: 120000 }); await page.keyboard.press('Escape'); }
    await page.context().close(); return errs;
  });
} finally { await b.close(); stopServer(); flush(); }
console.log(JSON.stringify(log).slice(0, 3000));

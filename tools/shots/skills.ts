// 252 직업 새 스킬(Lv 200·400·600): 스킬 그림 만들기(icons) + 스킬마다 쓴 뒤 다섯 순간(fx). 게임 고리를 세우고 한 장씩 그려 찍음.
// 실행: npm run build && node tools/shots/skills.ts [출력 폴더]   ·  GitHub: Screenshots → set=skills, mode=icons,fx 또는 스킬 id 를 쉼표로 (비우면 icons,fx)
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts'; import { SK } from '../../src/data/content.ts';
const [out = 'shots', only = process.env.MODE || 'icons,fx'] = process.argv.slice(2), on = only.split(','); mkdirSync(out, { recursive: true });
const NEW = SK.filter(s => s.lv >= 200), ids = NEW.filter(s => on.includes('fx') || on.includes(s.id)), log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
const run = async (n: string, f: () => Promise<unknown>) => { const t0 = Date.now(); try { log[n] = { ok: true, r: await f(), ms: Date.now() - t0 }; } catch (e) { log[n] = { ok: false, err: String((e as Error).message || e).slice(0, 400) }; } flush(); };
flush(); if (on.includes('icons')) await run('icons', async () => { process.argv[2] = `${out}/icons.png`; await import('../art/icons_skill.ts'); for (const s of NEW) copyFileSync(`src/assets/skill/${s.id}.webp`, `${out}/${s.id}.webp`); });
if (ids.length) {
  await startServer(); const b = await launch();
  try {
    for (const cls of [...new Set(ids.map(s => s.cls))]) await run(cls, async () => {
      const { page, errs } = await open(b, saveOf({ lv: 640, cls, inv: { red: 999, blue: 9999 }, gold: 1234567, arm: { id: 'csma', e: 7, g: 3 } }), false, '?3d'); await page.setViewportSize({ width: 960, height: 600 });
      await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
      const L = ids.filter(s => s.cls === cls).map(s => s.id), r = await page.evaluate(async L => {
        const { S, scene: s } = (window as any).__game, P = S.P, res: Record<string, string> = {}, info: Record<string, unknown> = {}; s.app.ticker.draw = () => { }; s.setQuality(0, true); s.time = Math.floor(s.time / 240) * 240 + 60; s.zoom = 1;
        const d = { ...S.mons.find((m: any) => m.key === 'skel').d, hp: 1e12, atk: 0, lv: 600 }, step = (n: number) => { for (let i = 0; i < n; i++) { P.hp = S.maxHp(); P.mp = S.maxMp(); P.dead = 0; S.update(1 / 60); s.update(1 / 60); } };
        for (const m of S.mons) { m.dead = true; m.die = 9; m.resp = 1e9; } for (const id of L) {
          Object.assign(P, { x: 40, y: 2021, auto: false, tgt: null, path: [], mv: false }); for (const k in P.scd) P.scd[k] = 0; for (const m of S.mons) if (m.inst) { m.dead = true; m.die = 9; } S.fields.length = 0; const M: any[] = []; for (const [x, y] of [[2.4, -2.4], [3.6, -1.6], [1.4, -3.4], [-1.6, -1.4], [2.2, 1.2]]) M.push(S.addInst('skel', d, 40 + x, 2021 + y)); P.tgt = M[0]; step(20); await new Promise(q => setTimeout(q, 1500)); step(4);
          const cv = document.createElement('canvas'); cv.width = 480 * 5; cv.height = 300; const g = cv.getContext('2d')!; const ok = S.useSkill(id), T = [12, 27, 48, 84, 150]; let f = 0; for (const [i, t] of T.entries()) { step(t - f); f = t; s.r.render(s.sc, s.cam); const c = s.r.domElement; g.drawImage(c, 0, 0, c.width, c.height, i * 480, 0, 480, 300); }
          g.font = '700 22px sans-serif'; g.fillStyle = '#fff'; g.fillText(id, 10, 26); res[id] = cv.toDataURL('image/webp', .86); info[id] = { ok, hit: M.map(m => Math.round(m.mhp - m.hp)), moved: M.map(m => +Math.hypot(m.x - P.x, m.y - P.y).toFixed(1)) }; step(400);
        } return { res, info };
      }, L); for (const [k, u] of Object.entries(r.res)) writeFileSync(`${out}/fx_${k}.webp`, Buffer.from((u as string).split(',')[1], 'base64')); await page.context().close(); return { info: r.info, errs };
    });
  } finally { await b.close(); stopServer(); flush(); }
}

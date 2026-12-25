// 204 이름 사진: 휴대폰 화면에서 마을 사람 이름표, 사냥터 몬스터·보스 대상 이름, 도감·사냥터 창. 이름표 폭과 화면 밖으로 나감도 잼
// 실행: npm run build && node tools/shots/names.ts [출력 폴더]   ·  GitHub: Screenshots → Run workflow, set=names
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';
import { PANES, richSave, measure, openPane } from '../../tests/ui/panes.ts';

const [out = 'shots'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' }, flush = () => writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
await startServer(); const b = await launch();
try {
  const { page, errs } = await open(b, richSave(saveOf), true, '?3d'); log.errs = errs;
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const w = window as any, { S, scene: s } = w.__game, P = S.P; s.app.ticker.draw = () => { }; s.app.ticker.fns.length = 0; s.time = Math.floor(s.time / 240) * 240 + 60;
    w.see = (x: number, y: number, key?: string, n = 20) => { Object.assign(P, { x, y, auto: false, qAuto: false, path: [], tgt: null, dead: 0, hp: S.maxHp() }); const m = key ? S.mons.filter((m: any) => m.key === key && !m.tmp)[0] : null; if (m) { Object.assign(m, { dead: false, hp: m.mhp * .7, st: 'idle', x: x + 1.6, y: y - 1.2, sx: x + 1.6, sy: y - 1.2 }); P.tgt = m; } for (let i = 0; i < n; i++) { s.update(1 / 60); } s.r.render(s.sc, s.cam); };
  });
  const wide = () => page.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll<HTMLElement>('div')].filter(e => !e.children.length && /^[가-힣 ]+ {2}Lv\d+$/.test(e.textContent || '') && e.style.display !== 'none').map(e => { const r = e.getBoundingClientRect(); return `${e.textContent} ${Math.round(r.width)}px ${r.left < 0 || r.right > W ? '넘침' : ''}`; }); });
  const at = await page.evaluate(() => { const { S } = (window as any).__game; return { npc: S.NPC }; });
  for (const [n, x, y, key] of [['1_town', at.npc.x + 3, at.npc.y + 2, ''], ['1_town_n', at.npc.x + 1.5, at.npc.y - 3.2, ''], ['1_gate', at.npc.x + 3.2, at.npc.y + 9, ''], ['2_giant', 44, 1953, 'reedg'], ['2_fox', 44, 1960, 'duskf'], ['3_boss', 40.5, 1986, 'hesrin'], ['2_scorp', 40.5, 212, 'obsid']] as const) try {
    await page.evaluate(([x, y, k]) => (window as any).see(x, y, k), [x, y, key] as const); await page.waitForTimeout(6000); await page.evaluate(([x, y, k]) => (window as any).see(x, y, k, 10), [x, y, key] as const);
    await page.screenshot({ path: `${out}/${n}.png`, timeout: 120000 }); log[n] = await wide(); flush();
  } catch (e) { log[n] = String((e as Error).message || e).slice(0, 300); }
  for (const k of ['dex', 'hunt', 'chal']) { const p = PANES.find(p => p.k === k)!; await openPane(page, p); log[k] = await page.evaluate(measure); await page.screenshot({ path: `${out}/4_${k}.png`, timeout: 120000 }); flush(); }
} catch (e) { log.err = String((e as Error).message || e).slice(0, 400); } finally { await b.close(); stopServer(); flush(); }
console.log(JSON.stringify(log).slice(0, 5000));

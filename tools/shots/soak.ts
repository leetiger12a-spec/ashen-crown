// 오래 켜 두기 측정(203): 화면 없이 게임 시간을 빨리 돌려 자동 사냥·지역 옮기기를 되풀이하고, 한 바퀴마다 메모리·그래픽 자료 수가 계속 느는지 봄.
// 실행: npm run build && node tools/shots/soak.ts [출력 폴더]  ·  GitHub: Screenshots → set=soak, mode=바퀴당 지역마다 게임 시간(초, 기본 60). 결과는 log.json 과 실행 기록의 SOAK 줄. 첫 바퀴는 재질을 처음 만드느라 느림(소프트웨어 그리기)
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const [out = 'shots', sec = process.env.MODE || '60'] = process.argv.slice(2), WALL = 38 * 60e3; mkdirSync(out, { recursive: true });
const log: any = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '', sec: +sec, rows: [] }, flush = () => { writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1)); console.log('SOAK', JSON.stringify(log.rows.at(-1) ?? null), log.err ?? ''); };
await startServer(); const b = await launch(), t0 = Date.now();
try {
  const { page, errs } = await open(b, saveOf({ lv: 60, wep: { id: 'tide', e: 9, g: 3 }, arm: { id: 'tidep', e: 9, g: 3 }, inv: { red: 9e5, blue: 9e5, haste: 9e3 }, opt: { hp: .5, ret: false, haste: true, lowFx: false } }), true, '?3d');
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !!s.MX; }, null, { timeout: 180000 }); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => { const w = window as any, k = w.__game.scene.app.ticker; w.fns = k.fns.slice(); w.draw = k.draw; k.fns.length = 0; k.draw = () => { }; const by = new Map(); for (const m of w.__game.S.mons) if (!m.d.boss && m.d.lv <= 60 && !by.has(m.key)) by.set(m.key, [m.sx, m.sy]); const L = [...by.values()]; w.spots = L.filter((_: any, i: number) => i % Math.ceil(L.length / 8) === 0); });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  const look = async (round: number) => { await cdp.send('HeapProfiler.collectGarbage'); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x: any) => [x.name, x.value])); const g = await page.evaluate(() => { const { scene: s, S } = (window as any).__game, i = s.r.info; return { geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs?.length, obj: (() => { let n = 0; s.sc.traverse(() => n++); return n; })(), fx: S.fx.length, loot: S.loots.length, kills: S.P.kills, lost: s.lost }; }); log.rows.push({ round, wall: Math.round((Date.now() - t0) / 1000), heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1), nodes: m.Nodes, listeners: m.JSEventListeners, ...g }); flush(); };
  await look(0); let game = 0;
  for (let r = 1; Date.now() - t0 < WALL && r <= 40; r++) {
    for (let z = 0; z < 8; z++) for (let c = 0; c < +sec; c += 10) await page.evaluate(([z, c]) => { const w = window as any, g = w.__game, P = g.S.P, at = w.spots[z % w.spots.length]; if (c === 0) { P.x = at[0]; P.y = at[1]; P.path = []; P.tgt = null; } if (P.dead) { P.dead = 0; P.hp = g.S.maxHp(); } if (!P.auto) g.S.toggleAuto(); for (let i = 0; i < 200; i++) { for (const f of w.fns) f({ deltaMS: 50 }); if (i % 100 === 0) w.draw(); } }, [z, c]);
    game += 8 * +sec; log.gameMin = Math.round(game / 60); await look(r);
  }
  log.errs = errs;
} catch (e) { log.err = String((e as Error).message || e).slice(0, 600); }
flush(); await b.close(); stopServer();

// 화면 자동 사진(사용자 12-12 "1부터 해"): 배포 뒤 GitHub 시험 안에서 정해진 장면을 찍어 shots 브랜치에 올린다.
// 소프트웨어 WebGL(SwiftShader)이라 실제 폰보다 느리지만 모습은 같다. 실패한 장면은 log.json 에 남기고 넘어간다(배포를 막지 않음).
// 실행: npm run build && node tools/shots/shots.ts [출력 폴더, 기본 shots]
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const out = process.argv[2] || 'shots';
mkdirSync(out, { recursive: true });
type Shot = { name: string; wep: number; zoom: number; place: 'town' | 'forest' | 'field'; swing?: boolean; cls?: string; panel?: string };
export const SHOTS: Shot[] = [
  { name: '1_town', wep: 0, zoom: 1, place: 'town' },
  { name: '2_forest', wep: 0, zoom: 1, place: 'forest' },
  { name: '3_blade_e7', wep: 7, zoom: 2.6, place: 'field', swing: true },
  { name: '5_save_xfer', wep: 0, zoom: 1, place: 'town', panel: 'xfer' },   // 저장 옮기기 화면(12-12)
  { name: '4_mage', wep: 0, zoom: 2.6, place: 'town', cls: 'mage' },   // 직업 모델(마법사 GLB, 12-12)
];
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };

await startServer();
const b = await launch();
try {
  for (const s of SHOTS) {
    const t0 = Date.now(); let pg: import('playwright').Page | null = null;
    try {
      const { page, errs } = await open(b, saveOf({ lv: 25, cls: s.cls ?? 'knight', wep: { id: 'sword', e: s.wep, g: 0 } }), true, '?3d'); pg = page;
      await page.waitForFunction(() => !!(window as any).__game.scene.me && !!(window as any).__game.scene.MX, null, { timeout: 180000 });
      for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
      const where = await page.evaluate(({ place, zoom }) => {
        const { S, scene, M } = (window as any).__game, P = S.P, { map, W, Tl } = M;
        let x = S.NPC.x + 1.6, y = S.NPC.y + 1.8;
        if (place !== 'town') {   // 숲: 걸을 수 있는 칸 중 반지름 4 안 나무가 가장 많은 곳 / 들판: 살아 있는 몬스터 옆
          if (place === 'field') { const m = S.mons.find((m: any) => !m.dead && m.y < 75); if (m) { x = m.x - 1.2; y = m.y - .4; } }
          else { let best = -1; for (let yy = 5; yy < 75; yy++) for (let xx = 5; xx < W - 5; xx++) { if (map[yy * W + xx] !== Tl.G) continue; let n = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (map[(yy + dy) * W + xx + dx] === Tl.TR) n++; if (n > best && n < 60) { best = n; x = xx + .5; y = yy + .5; } } }
        }
        P.x = x; P.y = y; P.mv = false; P.auto = false; P.path = []; P.tgt = null; S.input && (S.input.hold = null); scene.zoom = zoom;
        return { x, y, zone: P.zone };
      }, { place: s.place, zoom: s.zoom });
      await page.waitForTimeout(4000);   // 자리 옮긴 뒤 둘레 그리기·그림자
      if (s.panel) { await page.click('[data-a="p"][data-v="sound"]'); await page.click(`[data-a="p"][data-v="${s.panel}"]`); await page.waitForTimeout(500); }
      if (s.swing) { await page.evaluate(() => { const P = (window as any).__game.S.P; P.swing = P.swT = .5; P.cd = .7; }); await page.waitForTimeout(250); }
      await page.screenshot({ path: `${out}/${s.name}.png`, scale: 'css', timeout: 150000 });   // 소프트웨어 WebGL 은 한 칸 그리는 데 수십 초 걸리기도 함
      log[s.name] = { ok: true, ms: Date.now() - t0, where, errs };
    } catch (e) { log[s.name] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 300) }; }
    finally { await pg?.context().close().catch(() => {}); }   // 실패한 화면도 닫음(안 닫으면 뒤에서 계속 그려 다음 장면이 시간 초과)
  }
} finally { await b.close(); stopServer(); }
writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
console.log(JSON.stringify(log));

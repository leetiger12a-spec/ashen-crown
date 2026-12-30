// 직업 4종 전체 촬영(174 ⑩, 192): 몸·걷기·공격·스킬 전부·쓰러짐·게임 화면을 높은 화질로 찍음. 얼굴이 바뀌면 다시 찍을 장면은 FACE 에 모아 둠.
// 실행: npm run build && node tools/shots/classes.ts [출력 폴더] [직업,…] [face]   ·  GitHub: Screenshots → Run workflow, set=classes (shots 브랜치에 올라옴)
//   face(MODE=face)를 붙이면 얼굴 장면만, 다른 글이면 이름이 그 정규식에 맞는 장면만(예: '^s|g3'). 붙이지 않으면 얼굴이 정해진 직업(기사)만 얼굴 장면도 함께.
import { mkdirSync, writeFileSync } from 'node:fs';
import { startServer, stopServer, launch, open, saveOf } from '../../tests/e2e/helpers.ts';

const M0 = (process.env.MODE || '').match(/^([a-z,]+):(.*)$/);   // 'mage:^f|^b' 처럼 직업을 앞에 붙이면 그 직업만
const [out = 'shots', only = process.env.CLS || M0?.[1] || 'knight,archer,mage,lord', mode = M0 ? M0[2] : process.env.MODE || ''] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const DONE = ['knight', 'lord', 'mage'];   // 얼굴이 정해졌거나 투구로 가려진 직업. 새 얼굴을 넣으면 여기에 더함
const GEAR: Record<string, [string, string, number]> = { start: ['dagger', 'leather', 5], mid: ['great', 'plate', 60], late: ['arvb', 'arvp', 240] };
type A = { k: 'pose' | 'skill' | 'game'; gear: keyof typeof GEAR; act?: string; t?: number; turn?: number; bust?: boolean; id?: string };
const FACE: Record<string, A> = {
  f1_face: { k: 'pose', gear: 'start', bust: true }, f2_front: { k: 'pose', gear: 'mid' }, f3_side: { k: 'pose', gear: 'mid', turn: Math.PI / 2 },
  f4_front_start: { k: 'pose', gear: 'start' }, f5_front_late: { k: 'pose', gear: 'late' },
};
const BODY: Record<string, A> = {
  b1_back: { k: 'pose', gear: 'mid', turn: Math.PI }, b2_back_start: { k: 'pose', gear: 'start', turn: Math.PI * .8 }, b3_back_late: { k: 'pose', gear: 'late', turn: Math.PI * .8 },
  b4_walk1: { k: 'pose', gear: 'mid', act: 'walk', t: .5, turn: .9 }, b5_walk2: { k: 'pose', gear: 'mid', act: 'walk', t: .8, turn: .9 },
  b6_atk_raise: { k: 'pose', gear: 'mid', act: 'atk', t: .4, turn: .5 }, b7_atk_hit: { k: 'pose', gear: 'mid', act: 'atk', t: 1, turn: .5 },
  b8_run_back: { k: 'pose', gear: 'mid', act: 'walk', t: .5, turn: Math.PI * .85 }, b9_atk_back: { k: 'pose', gear: 'mid', act: 'atk', t: 1, turn: Math.PI * .85 },
  g1_town: { k: 'game', gear: 'mid', act: 'town' }, g2_fight: { k: 'game', gear: 'mid', act: 'fight' }, g3_fallen: { k: 'game', gear: 'mid', act: 'die' }, g4_tree_alive: { k: 'game', gear: 'mid', act: 'tree' }, g5_tree_fallen: { k: 'game', gear: 'mid', act: 'treedie' },
};
const log: Record<string, unknown> = { at: new Date().toISOString(), sha: process.env.GITHUB_SHA ?? '' };
const save = (name: string, url: string) => writeFileSync(`${out}/${name}.webp`, Buffer.from(url.split(',')[1], 'base64'));

await startServer(); const b = await launch();
try {
  for (const cls of only.split(',')) {
    const t0 = Date.now();
    try {
      const { page, errs } = await open(b, saveOf({ lv: 60, cls, wep: { id: 'great', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } }), false, '?3d'); await page.setViewportSize({ width: 960, height: 760 });
      await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
      for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
      const skills: string[] = await page.evaluate(() => { const g = (window as any).__game, s = g.scene, S = g.S; s.setQuality(0, true); (window as any).__draw = s.app.ticker.draw; s.app.ticker.draw = () => { }; return S.mySkills().map((k: any) => k.id); }), re = mode && mode !== 'face' ? new RegExp(mode) : null;
      const list: [string, A][] = mode === 'face' ? Object.entries(FACE) : [...(DONE.includes(cls) ? Object.entries(FACE) : []), ...Object.entries(BODY), ...skills.map((id, i): [string, A] => [`s${String(i + 1).padStart(2, '0')}_${id}`, { k: 'skill', gear: 'mid', id, turn: .5 }])].filter(([n]) => !re || re.test(n));
      list.sort((x, y) => Object.keys(GEAR).indexOf(x[1].gear) - Object.keys(GEAR).indexOf(y[1].gear)); let worn = '';
      for (const [name, a] of list) {
        const t1 = Date.now(); try {
          if (worn !== a.gear) { worn = a.gear; await page.evaluate(([w, ar, lv]) => { const P = (window as any).__game.S.P; Object.assign(P, { wep: { id: w, e: 0, g: 0 }, arm: { id: ar, e: 0, g: 0 }, lv }); }, GEAR[a.gear] as any); await page.waitForTimeout(6000); }
          const r = await page.evaluate(a => {
            const { S, scene: s, M } = (window as any).__game, P = S.P, D = 1 / 30, info: any = {}, headY = () => { const o = s.me.o, h = o.getObjectByName('head') ?? o.getObjectByName('Head'); o.updateMatrixWorld(true); return h ? h.matrixWorld.elements[13] - o.position.y : 1; };
            const still = () => { Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], swing: 0, castT: 0, hitT: 0, dead: 0, mp: S.maxMp(), hp: S.maxHp() }); if (S.input) S.input.hold = null; };
            const step = (n: number, f?: () => void) => { for (let i = 0; i < n; i++) { f?.(); s.update(D); } }, stage = () => { P.x = S.NPC.x + 3; P.y = S.NPC.y + 4; };
            const view = () => { s.r.render(s.sc, s.cam); return s.r.domElement.toDataURL('image/webp', .9); };
            still();
            if (a.k === 'game') {
              if (a.act === 'town') { stage(); s.zoom = 1; step(60); return { u: view(), info }; }
              if (a.act === 'tree') { stage(); s.zoom = 2.2; step(60); return { u: view(), info }; }
              if (a.act === 'die' || a.act === 'treedie') { if (a.act === 'treedie') stage(); else {   // 둘레와 카메라 쪽(+x+y)에 높은 것이 없는 풀밭
                const tl = M.Tl, tall = [tl.TR, tl.WL, tl.HS, tl.RK, tl.ST, tl.WA]; let best = 1e9; for (let y = 8; y < 64; y++) for (let x = 8; x < M.W - 10; x++) { if (M.map[y * M.W + x] !== tl.G) continue; let n = 0; for (let dy = -3; dy <= 8; dy++) for (let dx = -3; dx <= 8; dx++) if (tall.includes(M.map[(y + dy) * M.W + x + dx])) n++; for (const d of M.decos) if (d.x > x - 2 && d.x < x + 6 && d.y > y - 2 && d.y < y + 6) n++; if (n < best) { best = n; P.x = x + .5; P.y = y + .5; } } info.best = best; } s.zoom = 2.2; step(40); P.dead = 5; step(90); const u = view(); P.dead = 0; step(60); return { u, info }; }
              const m = S.mons.filter((m: any) => !m.dead && !m.d.boss && m.y < 75).sort((p: any, q: any) => q.d.lv - p.d.lv)[0]; if (!m) return { u: null, info: 'no mob' };
              const far = P.cls === 'knight' || P.cls === 'lord' ? 1.2 : 3; P.x = m.x - far; P.y = m.y + .3; m.hp = m.mhp = 1e9; s.zoom = 2.2; step(40); P.tgt = m; P.auto = true; info.mob = m.key;
              for (let i = 0; i < 300; i++) { P.hp = S.maxHp(); S.update(D); s.update(D); if (i > 30 && P.swing > 0 && P.tgt && P.swing < P.swT * .55) { info.at = i; break; } }
              const u = view(); still(); return { u, info };
            }
            stage(); step(30); const tall = headY();   // 웅크리거나 구르면 그만큼 물러나 찍음(low)
            if (a.act === 'walk') { P.mv = true; step(Math.round(a.t! / D), () => { P.x += 3.5 * D * .7; P.y += 3.5 * D * .7; }); }
            if (a.act === 'atk') { P.swT = P.swing = .5; P.cd = 1; const n = Math.max(1, Math.round(a.t! * .5 / D * .75)); step(n, () => { P.swing = Math.max(.01, P.swing - D); }); info.cur = s.me.cur; info.time = s.me.ac.atk?.time; }
            if (a.k === 'skill') { step(2); const hit = S.mySkills().find((k: any) => k.id === a.id).mul > 0; if (hit) { P.swT = P.swing = .8; P.cd = 1; }   // 공격 스킬은 휘두르는 중에 나감: 닿는 순간을 찍음
              P.castId = a.id; P.skN++; step(1); if (!s.sk) info.none = true; else { info.lead = s.sk.lead; let n = 0; while (s.sk && s.sk.lead > 0 && n++ < 60) step(1, () => { P.swing = Math.max(.01, P.swing - D); }); if (!info.lead) step(9); info.n = n; } info.cur = s.me.cur; }
            const low = tall / Math.max(.15, headY()); info.low = +low.toFixed(2); const u = s.shot(720, 750, !!a.bust, a.turn ?? 0, a.bust ? 1 : 1.35 * Math.max(1, low * (low > 1.6 ? 1.3 : 1))); still(); step(30); return { u, info };
          }, a);
          if (r.u) save(`${cls}_${name}`, r.u); log[`${cls}_${name}`] = { ok: !!r.u, ms: Date.now() - t1, ...(typeof r.info === 'object' ? r.info : { info: r.info }) };
        } catch (e) { log[`${cls}_${name}`] = { ok: false, ms: Date.now() - t1, err: String((e as Error).message || e).slice(0, 300) }; }
        writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1));
      }
      if (!re || re.test('p1_phone')) try {   // 휴대폰 가로 화면: 실제 게임 화면(창·단추까지) 그대로
        await page.setViewportSize({ width: 844, height: 390 }); await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game, P = S.P; Object.assign(P, { auto: false, qAuto: false, mv: false, tgt: null, path: [], dead: 0 }); P.x = S.NPC.x + 3; P.y = S.NPC.y + 4; s.zoom = 1.6; s.app.ticker.draw = w.__draw; }); await page.waitForTimeout(8000);
        await page.screenshot({ path: `${out}/${cls}_p1_phone.png` }); log[`${cls}_p1_phone`] = { ok: true };
      } catch (e) { log[`${cls}_p1_phone`] = { ok: false, err: String((e as Error).message || e).slice(0, 300) }; }
      log[cls] = { ms: Date.now() - t0, errs }; await page.context().close();
    } catch (e) { log[cls] = { ok: false, ms: Date.now() - t0, err: String((e as Error).message || e).slice(0, 300) }; }
  }
} finally { await b.close(); stopServer(); }
writeFileSync(`${out}/log.json`, JSON.stringify(log, null, 1)); console.log(JSON.stringify(log));

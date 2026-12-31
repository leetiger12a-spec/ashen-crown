// 254 함께 도전: 두 브라우저를 진짜 WebRTC 로 이어 크루서블 초대 → 함께하기 → 같은 적 → 셋째 방까지, 260 시즌 타워의 카드 고르기
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser, type Page } from 'playwright';
import { startNet, stopNet, T, useNet } from './family.ts';
import { startServer, stopServer, open, saveOf, PORT } from './helpers.ts';
const PP = PORT + 760; let b: Browser;
before(async () => { await startServer(); await startNet(PP); b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }); });
after(async () => { await b?.close(); stopNet(); stopServer(); setTimeout(() => process.exit(), 500).unref(); });
const until = (p: Page, f: string, ms = 30000) => p.waitForFunction(f, null, { timeout: ms, polling: 50 });
const mk = async (o: object, net = true) => { const { page, errs } = await open(b, saveOf(o), true); if (net) await useNet(page); await page.evaluate(() => { const g = (window as any).__game, S = g.S, t = g.scene.app.ticker; S.P.auto = S.P.qAuto = false; g.scene.update = () => {}; g.scene.app.renderer.render = () => {}; let l = performance.now(); setInterval(() => { const n = performance.now(); for (; l < n - 16; l += 50) t.update(t.lastTime + 50); }, 25); setInterval(() => { if (!S.P.dead) S.P.hp = S.maxHp(); }, 40); }); return { page, errs }; };
const tap = async (p: Page, sel: string) => { const e = p.locator(sel).first(); await e.waitFor({ state: 'attached' }); const s = await e.textContent(); await e.dispatchEvent('pointerdown'); await e.dispatchEvent('pointerup'); await e.dispatchEvent('click'); return s!; };
test(T + '254 함께 도전: 크루서블을 열면 초대가 가고, 함께 시작해 같은 적을 잡으며 셋째 방까지 넘어 둘 다 기록', async () => {
  const [A, B] = await Promise.all([mk({ lv: 200, cls: 'knight' }), mk({ lv: 40, cls: 'archer' })]);
  await A.page.evaluate(() => { void (window as any).__game.room.open(); }); await until(A.page, '__game.room.st === "host"'); const code = await A.page.evaluate(() => (window as any).__game.room.code); await B.page.evaluate(c => { void (window as any).__game.room.join(c); }, code);
  await until(A.page, '__game.room.asks.length === 1'); await A.page.evaluate(() => { const r = (window as any).__game.room; r.answer(r.asks[0].id, true); }); await until(B.page, '__game.room.st === "in" && !!__game.room.mates[0]?.pos'); await until(A.page, '!!__game.room.mates[0]?.pos');
  const go = async (p: Page) => { if (!await p.locator('[data-a=cogo]').count()) await p.locator('#famB').dispatchEvent('click'); const s = await tap(p, '[data-a=cogo][data-v=trial]'); await until(p, '__game.AR.AR.mode === "trial"'); return s; };
  assert.match(await go(A.page), /크루서블 1단계/); await until(A.page, 'document.getElementById("arT").textContent.includes("기다리는 중")'); await until(B.page, 'document.getElementById("famB").textContent === "도전 초대!"'); assert.match(await go(B.page), /크루서블 1단계 함께하기/);
  for (const x of [A, B]) await until(x.page, '__game.FR.s === 1 && __game.FR.peers.size === 1 && __game.MT.list.length === 1'); const mobs = (p: Page) => p.evaluate(() => (window as any).__game.S.mons.filter((m: any) => m.inst && !m.dead).map((m: any) => [m.co ?? 0, m.key]).sort()); assert.deepEqual(await mobs(A.page), await mobs(B.page));
  const hit = (p: Page) => p.evaluate(() => { const { S } = (window as any).__game; for (const m of S.mons) if (m.inst && !m.dead) S.testHit(m, m.mhp * 1.3); }); for (let i = 0; i < 40 && (await A.page.evaluate(() => (window as any).__game.AR.AR.mode)); i++) { await hit(i % 2 ? A.page : B.page); await A.page.waitForTimeout(700); }
  for (const x of [A, B]) { await until(x.page, '__game.AR.AR.mode === ""'); assert.equal(await x.page.evaluate(() => (window as any).__game.S.P.trial.wb), 1); } assert.deepEqual([...A.errs, ...B.errs], []); await A.page.context().close(); await B.page.context().close();
});
if (!T) test('260 시즌 타워: 창에서 들어가 세 층을 넘으면 카드 셋이 뜨고, 누르면 그 카드를 얻어 4층으로', async () => {
  const A = await mk({ lv: 200, cls: 'knight' }, false), p = A.page; await p.evaluate(() => { document.querySelector<HTMLElement>('[data-a=p][data-v=mission]')!.click(); }); await tap(p, '[data-a=tab][data-v=chal]'); await tap(p, '[data-a=season]'); await until(p, '__game.AR.AR.mode === "season"');
  await p.evaluate(() => { const { S } = (window as any).__game; (window as any).rp = setInterval(() => { for (const m of S.mons) if (m.inst && !m.dead) S.testHit(m, m.mhp * 1.5); }, 200); }); await until(p, '!document.getElementById("seCards").hidden'); assert.equal(await p.locator('#seCards [data-a=secard]').count(), 3); await tap(p, '#seCards [data-a=secard]'); await until(p, '__game.S.P.season.best >= 4 && document.getElementById("arT").textContent.includes("시즌")'); await p.evaluate(() => { (window as any).__game.AR.leave(); }); assert.ok((await p.evaluate(() => (window as any).__game.S.P.season.top)) >= 4); assert.deepEqual(A.errs, []); await p.context().close();
});

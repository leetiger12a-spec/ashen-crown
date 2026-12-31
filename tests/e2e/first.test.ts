// 289 처음 한 시간: 새 캐릭터는 첫걸음 줄이 보이고 목표를 채우면 보상, 다시 켜도 그대로. 하던 캐릭터는 아무것도 달라지지 않음
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import { startServer, stopServer, launch, open, saveOf } from './helpers.ts';
let b: Browser;
before(async () => { await startServer(); b = await launch(); });
after(async () => { await b?.close(); stopServer(); setTimeout(() => process.exit(), 500).unref(); });
const until = (p: Page, f: string, ms = 60000) => p.waitForFunction(f, null, { timeout: ms, polling: 50 });
const tap = async (p: Page, sel: string) => { const e = p.locator(sel).first(); await e.waitFor({ state: 'attached' }); await e.dispatchEvent('pointerdown'); await e.dispatchEvent('pointerup'); await e.dispatchEvent('click'); };
const get = (p: Page, f: string) => p.evaluate(f);

test('289 새 캐릭터: 직업을 고르면 첫걸음 시작 → 왼쪽 줄 → 채우면 보상 → 미션 창 목록 → 다시 켜도 그대로', async () => {
  const { page: p, errs } = await open(b, null, true); await tap(p, '#panel [data-a=cls]'); await until(p, '!!__game.S.P.nv'); assert.deepEqual(await get(p, '__game.S.P.nv.d'), []); assert.ok(await get(p, 'document.getElementById("nvB").hidden'), 'Lv 5 전에는 안 보임');
  for (let i = 0; i < 4; i++) await p.evaluate(() => { document.querySelector<HTMLElement>('#panel:not([hidden]) .x')?.click(); });
  await p.evaluate(() => { const P = (window as any).__game.S.P; P.lv = 7; P.xp = 0; P.kills = 30; }); await until(p, '!document.getElementById("nvB").hidden'); const t = await p.locator('#nvB').textContent(); assert.match(t!, /첫걸음 0\/\d+/); assert.match(t!, /장비 한 번 강화하기/); assert.match(t!, /30\/50/);
  await p.evaluate(() => { (window as any).__game.S.P.kills = 50; }); await until(p, '__game.S.P.nv.d.includes("k1")'); await until(p, '/첫걸음 1/.test(document.getElementById("nvB").textContent)');
  await tap(p, '#nvB'); assert.ok(await p.locator('#nvL').count()); assert.match((await p.locator('#panel').textContent())!, /가방에서 강화 스크롤을 누르고 강화한다/); await tap(p, '#panel [data-a=p][data-v=inv].hl'); assert.match((await p.locator('#panel h2').first().textContent())!, /가방/);
  await p.evaluate(() => (window as any).__game.S.save()); const nv = await get(p, '__game.S.P.nv'); await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 }); assert.deepEqual(await get(p, '__game.S.P.nv'), nv); assert.deepEqual(errs, []); await p.context().close();
});
test('289 하던 캐릭터: 첫걸음이 없고 레벨·경험치·퀘스트가 그대로', async () => {
  const { page: p, errs } = await open(b, saveOf({ lv: 12, xp: 345, q: { i: 8, c: 3 }, kills: 700, bv: 3 } as never), true); await p.waitForTimeout(2500);
  assert.deepEqual(await get(p, '(() => { const P = __game.S.P; return [P.lv, P.xp, P.q.i, P.q.c, P.nv, P.kills]; })()'), [12, 345, 8, 3, null, 700]); assert.ok(await get(p, 'document.getElementById("nvB").hidden')); await p.evaluate(() => { document.querySelector<HTMLElement>('button[data-v=mission]')?.click(); }); assert.equal(await p.locator('#nvL').count(), 0); assert.deepEqual(errs, []); await p.context().close();
});

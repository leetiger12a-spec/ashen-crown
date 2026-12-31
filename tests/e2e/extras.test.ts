// 281~288 여덟 가지를 화면에서 눌러 봄: 새 칸이 하나도 없는 옛 저장으로 시작 → 축제 선물·옷장·마을 이야기·낚시·사진 모드 → 다시 켜도 그대로
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import { startServer, stopServer, launch, open, saveOf } from './helpers.ts';
let b: Browser;
before(async () => { await startServer(); b = await launch(); });
after(async () => { await b?.close(); stopServer(); setTimeout(() => process.exit(), 500).unref(); });
const until = (p: Page, f: string, ms = 60000) => p.waitForFunction(f, null, { timeout: ms, polling: 50 });
const tap = async (p: Page, sel: string) => { const e = p.locator(sel).first(); await e.waitFor({ state: 'attached' }); await e.dispatchEvent('pointerdown'); await e.dispatchEvent('pointerup'); await e.dispatchEvent('click'); };
/** 창 밖에서도 단추를 누른 것처럼 */
const act = (p: Page, a: string, v = '') => p.evaluate(([a, v]) => { const e = document.createElement('button'); e.dataset.a = a; e.dataset.v = v; document.body.append(e); e.click(); e.remove(); }, [a, v]);
/** 그리기를 끄고 게임 시간을 실제 시간에 맞춤 */
const fast = (p: Page) => p.evaluate(() => { const g = (window as any).__game, S = g.S, t = g.scene.app.ticker; S.P.auto = S.P.qAuto = false; g.scene.update = () => { }; g.scene.app.renderer.render = () => { }; let l = performance.now(); setInterval(() => { const n = performance.now(); for (; l < n - 16; l += 50) t.update(t.lastTime + 50); }, 25); setInterval(() => { S.P.hp = S.maxHp(); S.P.dead = 0; for (const m of S.mons) if (Math.hypot(m.x - S.P.x, m.y - S.P.y) < 12) m.stun = 9; }, 60); });
const get = (p: Page, f: string) => p.evaluate(f);

test('281~288 옛 저장으로 시작해 축제·옷장·마을 이야기·낚시를 누르고, 다시 켜도 그대로', async () => {
  const { page: p, errs } = await open(b, saveOf({ lv: 60, cls: 'knight', gold: 5000, wep: { id: 'great', e: 5, g: 2 }, arm: { id: 'plate', e: 4, g: 1 } } as never), true); await fast(p);
  // 옛 저장: 레벨·장비 그대로, 새 칸은 빈 값
  assert.deepEqual(await get(p, '(() => { const P = __game.S.P; return [P.lv, P.wep.id, P.arm.id, P.wep.e, P.fest.tok, P.look.wep, Object.keys(P.fish.n).length, P.look.got.includes("great")]; })()'), [60, 'great', 'plate', 5, 0, '', 0, true]);
  // 281 축제: 창을 열어 오늘의 선물
  const xp = await get(p, '__game.S.P.gold'); await p.evaluate(() => { const { S, FE3 } = (window as any).__game; FE3.festSync(new Date(2026, 11, 28)); FE3.FS.t = 1e9; S.hooks.fest(); }); await tap(p, '#panel [data-a=fgift]'); assert.ok(await get(p, '__game.S.P.fest.tok') === 10 && (await get(p, '__game.S.P.gold') as number) > (xp as number)); assert.ok(await p.locator('#panel [data-a=fgift]').isDisabled(), '하루 한 번'); await tap(p, '#panel [data-a=close]');
  // 282 옷장: 보이는 것만 바뀌고 전투력은 그대로
  await p.evaluate(() => { (window as any).__game.S.P.look.got.push('sword'); }); const pw = await get(p, '__game.S.power()'); await act(p, 'p', 'inv'); await tap(p, '#panel [data-a=tab][data-v=look]'); await tap(p, '#panel [data-a=look][data-v=sword]'); assert.deepEqual(await get(p, '[__game.CL.LK.wep.id, __game.S.P.wep.id, __game.S.power()]'), ['sword', 'great', pw]); await tap(p, '#panel [data-a=close]');
  // 288 이야기: 한나에게 가서 부탁을 받고, 다 하면 보상, 닫은 뒤 다른 사람
  const near = (n: string) => p.evaluate(n => { const { S, folk } = (window as any).__game, d = folk.find((f: any) => f.n === n); S.P.x = d.x + .8; S.P.y = d.y + 1.4; S.P.path = []; }, n), head = () => p.locator('#panel h2').textContent();
  await near('파머 한나'); await act(p, 'sdsee', '파머 한나'); assert.equal(await head(), '파머 한나'); assert.ok(await get(p, 'document.getElementById("panel").classList.contains("tk")'), '곁에서는 아래 창'); await tap(p, '#panel [data-a=sdgo]'); assert.deepEqual((await get(p, '__game.S.P.side.hanna') as number[]).slice(0, 2), [0, 1]); await tap(p, '#panel [data-a=close]'); assert.ok(await get(p, 'document.getElementById("panel").hidden'));
  await near('드워프 둠릭'); await act(p, 'sdsee', '드워프 둠릭'); assert.equal(await head(), '드워프 둠릭'); await tap(p, '#panel [data-a=close]');
  // 286 낚시: 물가의 단추 → 던지기 → 입질에 누르기 → 끌어올려 도감에
  await p.evaluate(() => { const { S, FU } = (window as any).__game, P = S.P; P.x = S.START.x; P.y = S.START.y; FU.goBank(); const e = P.path.at(-1); P.x = e.x; P.y = e.y; P.path = []; }); await until(p, '!document.getElementById("fishB").hidden'); await tap(p, '#fishB'); await until(p, '__game.FU.FS.ph === "bite"'); await p.evaluate(() => { document.getElementById('fish')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await until(p, '__game.FU.FS.ph === "reel"');
  await p.evaluate(() => { (window as any).rl = setInterval(() => { const F = (window as any).__game.FU.FS; F.f = F.z + .05; }, 16); }); await until(p, '__game.FU.FS.ph === "show"'); assert.equal(await get(p, '(() => { clearInterval(rl); return Object.keys(__game.S.P.fish.n).length; })()'), 1);
  // 카드가 가운데의 캐릭터를 가리지 않음
  assert.ok(await p.evaluate(() => { const g = document.getElementById('game')!, r = document.querySelector<HTMLElement>('#fish .fcard')!; return r.offsetLeft > g.clientWidth * .55; }), '낚은 물고기를 가리지 않음'); await tap(p, '#fish [data-f=stop]'); assert.equal(await get(p, '__game.FU.FS.ph'), '');
  // 다시 켜도 그대로
  await p.evaluate(() => { (window as any).__game.S.save(); }); await p.reload(); await p.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  assert.deepEqual(await get(p, '(() => { const P = __game.S.P; return [P.lv, P.wep.id, P.look.wep, P.fest.tok, P.side.hanna.slice(0, 2), Object.keys(P.fish.n).length]; })()'), [60, 'great', 'sword', 10, [0, 1], 1]); assert.deepEqual(errs, []); await p.context().close();
});

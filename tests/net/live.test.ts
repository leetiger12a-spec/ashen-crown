// 261 배포된 게임 그대로(실제 주소, 새 캐릭터 저장)를 두 화면으로 열어 가족 방을 이음. 배포 뒤 손으로: tools/fulltest.sh run . ../net/live.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, devices, type Page } from 'playwright';
import { ARGS, KEY, saveOf } from '../e2e/helpers.ts';
const URL = 'https://leetiger12a-spec.github.io/ashen-crown/';
test('실제 주소: 있는 그대로, 폰끼리 막힘', { timeout: 900000 }, async () => {
  const b = await chromium.launch({ args: ARGS }), mk = async () => { const c = await b.newContext({ ...devices['Pixel 7 landscape'] }); await c.addInitScript(([k, s]) => { if (!localStorage.getItem(k)) localStorage.setItem(k, s); }, [KEY, JSON.stringify(saveOf({ lv: 20 }))]); const p = await c.newPage(); p.setDefaultTimeout(240000); await p.goto(URL); await p.waitForFunction(() => (window as any).__game?.scene?.me && !document.getElementById('loading')); await p.evaluate(() => { const t = (window as any).__game.scene.app.ticker; t.draw = () => { }; (window as any).__game.S.P.auto = false; }); return p; };
  const A = await mk(), B = await mk(), ver = await A.evaluate(() => (window as any).__game.scene.build); console.log('LIVE 판', ver);
  const go = async (n: string) => { await A.evaluate(() => { void (window as any).__game.room.open(); }); await A.waitForFunction(() => (window as any).__game.room.st === 'host'); const c = await A.evaluate(() => (window as any).__game.room.code), t = Date.now(); await B.evaluate(c => { void (window as any).__game.room.join(c); }, c); await A.waitForFunction(() => (window as any).__game.room.asks.length === 1); await A.evaluate(() => { const r = (window as any).__game.room; r.answer(r.asks[0].id, true); }); await B.waitForFunction(() => (window as any).__game.room.st === 'in'); console.log('LIVE', n, Date.now() - t + 'ms', await B.evaluate(() => { const r = (window as any).__game.room; return r.via(1) + ' ' + JSON.stringify(r.diag); })); await B.waitForFunction(() => !!(window as any).__game.room.mates[0]?.pos); };
  await go('그대로'); for (const p of [A, B]) await p.evaluate(() => { RTCPeerConnection.prototype.addIceCandidate = async () => { }; }); await go('막힘'); assert.equal(await B.evaluate(() => (window as any).__game.room.via(1)), 'r'); await b.close();
});

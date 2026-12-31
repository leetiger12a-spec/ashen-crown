// 261 서로 다른 두 컴퓨터를 진짜 인터넷으로 이음(남의 서버를 쓰므로 병합 시험에는 안 넣음). 같은 커밋으로 둘을 함께 시작:
// tools/fulltest.sh run '^방장' ../net/far.test.ts && tools/fulltest.sh run '^손님' ../net/far.test.ts
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { chromium, type Browser } from 'playwright';
import { startServer, stopServer, open, saveOf } from '../e2e/helpers.ts';
let b: Browser; before(async () => { await startServer(); b = await chromium.launch(); }); after(async () => { await b?.close(); stopServer(); setTimeout(() => process.exit(), 500).unref(); });
const CODE = 1e7 + parseInt(execSync('git rev-parse HEAD').toString().slice(0, 7), 16) % 9e7, nap = (ms: number) => new Promise(r => setTimeout(r, ms));
const mk = async () => { const { page } = await open(b, saveOf({ lv: 20 }), true); await page.evaluate(() => { const g = (window as any).__game; g.S.P.auto = false; const t = g.scene.app.ticker; g.scene.update = () => {}; g.scene.app.renderer.render = () => {}; let l = performance.now(); setInterval(() => { const n = performance.now(); for (; l < n - 16; l += 50) t.update(t.lastTime + 50); }, 25); /* 그림을 끄고 길만 잼 */ }); return page; };
test('방장: 손님 셋을 차례로 받음', { timeout: 900000 }, async () => {
  const p = await mk(); await p.evaluate(c => { const g = (window as any).__game, r = Math.random; Math.random = () => (c - 1e7 + .5) / 9e7; void g.room.open(); Math.random = r; const on = g.room.onTo; g.room.onTo = (f: number, m: any) => { if (m?.echo) g.room.sendTo(f, m); else on(f, m); }; (window as any).__n = 0; setInterval(() => { for (const a of [...g.room.asks]) g.room.answer(a.id, true); }, 200); const say = g.room.onSay; g.room.onSay = (k: string, ...a: unknown[]) => { if (k === 'in') (window as any).__n++; say(k, ...a); };   /* 두 번째부터는 묻지 않고 들어옴 */ }, CODE);
  await p.waitForFunction(() => (window as any).__game.room.st === 'host', null, { timeout: 60000 }); console.log('FAR 방장', await p.evaluate(() => { const r = (window as any).__game.room; return r.code + ' ' + JSON.stringify(r.diag); })); await p.waitForFunction(() => (window as any).__n >= 3 && !(window as any).__game.room.mates.length, null, { timeout: 840000 });
});
test('손님: 중계만, 있는 그대로, 폰끼리 막힘', { timeout: 900000 }, async () => {
  const p = await mk(); for (const how of ['중계만', '그대로', '막힘']) {
    const t0 = Date.now(); let r: { st: string; why: string } = { st: '', why: '' }; for (;;) { const s = Date.now(); await p.evaluate(([c, h]) => { if (h === '중계만') localStorage.setItem('ac.path', 'relay'); else localStorage.removeItem('ac.path'); if (h === '막힘') RTCPeerConnection.prototype.addIceCandidate = async () => { }; void (window as any).__game.room.join(c); }, [String(CODE), how]); await p.waitForFunction(() => ['in', 'off'].includes((window as any).__game.room.st), null, { timeout: 90000 }); r = await p.evaluate(() => { const r = (window as any).__game.room; return { st: r.st, why: r.why, via: r.via(1), diag: r.diag }; }); console.log('FAR', how, Date.now() - s + 'ms', JSON.stringify(r)); if (r.st === 'in' || Date.now() - t0 > 600000) break; await nap(5000); }
    assert.equal(r.st, 'in', how); const rt = await p.evaluate(async () => { const g = (window as any).__game, on = g.room.onTo, L: number[] = []; for (let i = 0; i < 20; i++) { const t = performance.now(); await new Promise<void>(ok => { g.room.onTo = (f: number, m: any) => { if (m?.echo) ok(); else on(f, m); }; g.room.sendTo(1, { echo: i + 1 }); setTimeout(ok, 5000); }); L.push(Math.round(performance.now() - t)); await new Promise(r => setTimeout(r, 200)); } g.room.onTo = on; return L.sort((a, b) => a - b); }); console.log('FAR', how, '오가는 시간 가운데', rt[10], '가장 김', rt[19]);
    await nap(20000); assert.equal(await p.evaluate(() => (window as any).__game.room.st), 'in', '20초 뒤에도 이어져 있음'); assert.ok(await p.evaluate(() => { const r = (window as any).__game.room, m = r.mates[0]; return m && !r.away(m); }), '자리 소식이 계속 옴'); await p.evaluate(() => { (window as any).__game.room.leave(); }); await nap(1500);
  }
});

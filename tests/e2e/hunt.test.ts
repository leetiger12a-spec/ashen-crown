// 218 함께 사냥: 두 브라우저를 진짜 WebRTC 로 이어, 같은 몬스터를 함께 잡고 보상을 따로 받는지. 빠르게 2D 화면으로
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser, type Page } from 'playwright';
import { PeerServer } from 'peer';
import { startServer, stopServer, open, saveOf, PORT } from './helpers.ts';
const PP = PORT + 700; let b: Browser, srv: { close(): void } | null = null;
before(async () => { await startServer(); PeerServer({ host: '127.0.0.1', port: PP, path: '/' }, s => { srv = s as unknown as { close(): void }; }); b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }); });
after(async () => { await b?.close(); srv?.close(); stopServer(); setTimeout(() => process.exit(), 500).unref(); });
const until = (p: Page, f: string, ms = 20000) => p.waitForFunction(f, null, { timeout: ms, polling: 50 });
test('218 함께 사냥: 같은 몬스터·같은 체력 비율, 때린 사람마다 보상, 레벨 맞춤, 일으키기, 나가면 원래대로', async () => {
  const mk = async (o: object) => { const { page, errs } = await open(b, saveOf(o), true); await page.evaluate(v => { localStorage.setItem('ac.peer', v); const S = (window as any).__game.S; S.P.auto = S.P.qAuto = false; }, String(PP)); for (let i = 0; i < 4; i++) await page.keyboard.press('Escape'); return { page, errs }; };
  const [A, B] = await Promise.all([mk({ lv: 40, cls: 'knight' }), mk({ lv: 8, cls: 'knight' })]);
  await A.page.evaluate(() => { void (window as any).__game.room.open(); }); await until(A.page, '__game.room.st === "host"'); const code = await A.page.evaluate(() => (window as any).__game.room.code); await B.page.evaluate(c => { void (window as any).__game.room.join(c); }, code);
  await until(A.page, '__game.room.asks.length === 1'); await A.page.evaluate(() => { const r = (window as any).__game.room; r.answer(r.asks[0].id, true); }); await until(B.page, '__game.room.st === "in"');
  // 둘을 같은 사냥터(4)로
  const spot = await A.page.evaluate(() => { const { S, M } = (window as any).__game, m = S.mons.find((x: any) => x.d.z === 4 && !x.d.boss); S.P.x = m.x; S.P.y = m.y; S.maxHp(); S.P.hp = 1e9; void M; return [m.x, m.y]; });
  await B.page.evaluate(([x, y]) => { const S = (window as any).__game.S; S.P.x = x; S.P.y = y; S.P.hp = 1e9; }, spot); for (const x of [A, B]) await until(x.page, '__game.SHR.on'); assert.deepEqual([await A.page.evaluate(() => (window as any).__game.SHR.lead), await B.page.evaluate(() => (window as any).__game.SHR.lead)], [true, false]);
  await until(B.page, '__game.S.mons.filter(m => m.d.z === 4 && !m.d.boss && m.rem).length > 3'); await B.page.waitForTimeout(700);
  const at = (p: Page) => p.evaluate(() => (window as any).__game.S.mons.filter((m: any) => m.d.z === 4 && !m.d.boss && !m.dead).map((m: any) => [m.id, m.x, m.y])); const [pa, pb] = await Promise.all([at(A.page), at(B.page)]), ma = new Map(pa.map((r: number[]) => [r[0], r])); let ok = 0; for (const r of pb) { const q = ma.get(r[0]) as number[] | undefined; if (q && Math.hypot(q[1] - r[1], q[2] - r[2]) < 1.5) ok++; } assert.ok(ok >= pb.length * .9 && ok > 3, `자리가 같은 몬스터 ${ok}/${pb.length}`);
  const lv = await B.page.evaluate(() => { const m = (window as any).__game.S.mons.find((x: any) => x.d.z === 4 && !x.d.boss && x.rem); return [m.rk, m.d.lv, m.d.def, m.d0?.def]; }); assert.ok(lv[0], '레벨 8 은 약한 몬스터 힘을 빌림 ' + lv);
  // 한 마리 골라 아들이 반, 아빠가 나머지
  const id = await B.page.evaluate(([ax, ay]) => { const S = (window as any).__game.S, m = S.mons.find((x: any) => x.d.z === 4 && !x.d.boss && !x.dead && x.rem && x.st === 'idle' && Math.hypot(x.x - ax, x.y - ay) > 7); S.P.x = m.x; S.P.y = m.y; return m.id; }, spot);
  const hit = (p: Page, k: number) => p.evaluate(({ id, k }) => { const S = (window as any).__game.S, m = S.mons.find((x: any) => x.id === id); S.testHit(m, Math.ceil(m.mhp * k)); }, { id, k }); const snap = (p: Page) => p.evaluate(i => { const S = (window as any).__game.S, m = S.mons.find((x: any) => x.id === i); return { q: m.hp / m.mhp, dead: m.dead, kills: S.P.kills, xp: S.HL.xp, gain: m.d.xp, st: m.st, mt: m.mt }; }, id);
  const [a0, b0] = await Promise.all([snap(A.page), snap(B.page)]); await hit(B.page, .5); await A.page.waitForFunction(i => { const m = (window as any).__game.S.mons.find((x: any) => x.id === i); return m.hp / m.mhp < .6 && m.st === 'chase'; }, id, { timeout: 8000 }); assert.equal((await snap(A.page)).mt, 2, '때린 가족을 쫓음'); assert.equal((await snap(B.page)).dead, false);
  await hit(A.page, .6); await B.page.waitForFunction(i => (window as any).__game.S.mons.find((x: any) => x.id === i).dead, id, { timeout: 8000 }); await B.page.waitForTimeout(200); const [a1, b1] = await Promise.all([snap(A.page), snap(B.page)]); assert.equal(a1.kills, a0.kills + 1); assert.equal(b1.kills, b0.kills + 1); assert.equal(a1.xp - a0.xp, a0.gain); assert.equal(b1.xp - b0.xp, b0.gain, '각자 자기 레벨에 맞춘 경험치');
  // 아들 혼자 잡은 것은 아들만
  const id2 = await B.page.evaluate(() => { const S = (window as any).__game.S, m = S.mons.find((x: any) => x.d.z === 4 && !x.d.boss && !x.dead && x.rem && x.mine === undefined); S.testHit(m, m.mhp * 2); return m.id; }); await B.page.waitForFunction(i => (window as any).__game.S.mons.find((x: any) => x.id === i).dead, id2, { timeout: 8000 }); await B.page.waitForTimeout(200); const [a2, b2] = await Promise.all([snap(A.page), snap(B.page)]); assert.equal(b2.kills, b1.kills + 1); assert.equal(a2.kills, a1.kills, '안 때린 사람은 보상 없음');
  // 쓰러진 아들을 아빠가 일으킴
  const xp = await B.page.evaluate(() => { const S = (window as any).__game.S; S.P.xp = 100; S.P.hp = 1; S.trapHurt(99999); return [S.P.dead, S.P.xp]; }); assert.ok(xp[0] > 10); assert.ok(xp[1] < 100); await A.page.evaluate(() => { const { S, room } = (window as any).__game, p = room.mates[0].pos; S.P.x = p.x + 1; S.P.y = p.y; }); await until(B.page, '__game.S.P.dead === 0 && __game.S.P.hp > 1'); assert.ok(await B.page.evaluate(() => (window as any).__game.S.P.xp >= 100), '잃은 경험치가 돌아옴');
  // 나가면 원래 몬스터로
  await A.page.evaluate(() => (window as any).__game.room.leave()); await until(B.page, '!__game.SHR.on', 60000); assert.equal(await B.page.evaluate(() => (window as any).__game.S.mons.filter((m: any) => m.rk || m.rem || m.d0).length), 0); assert.deepEqual([...A.errs, ...B.errs], []);
});

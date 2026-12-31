// 216 가족 방: 브라우저 두 개를 진짜 WebRTC 로 이음. 안내 서버(PeerJS)는 이 컴퓨터에 띄운 같은 프로그램으로 바꿈
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser, type Page } from 'playwright';
import { PeerServer } from 'peer';
import { startServer, stopServer, open, saveOf, PORT } from './helpers.ts';
const PP = PORT + 700; let b: Browser, srv: { close(): void } | null = null;
before(async () => {
  await startServer(); PeerServer({ host: '127.0.0.1', port: PP, path: '/' }, s => { srv = s as unknown as { close(): void }; });
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=WebRtcHideLocalIpsWithMdns'] });   // 시험 컴퓨터에는 같은 망 이름 찾기(mDNS)가 없음
});
after(async () => { await b?.close(); srv?.close(); stopServer(); setTimeout(() => process.exit(), 500).unref(); });
/** 235 시험 컴퓨터는 그래픽 칩이 없어 CPU 로 그림. 두 화면이 같이 그리면 처음 재질을 만들 때 한 장에 16~59초가 걸리는 것을 재서(그동안 상대는 '자리 비움'), 그림은 thin 으로 덜 그리고 기다림은 2분. 놀이 계산·주고받기는 그대로 매번 돎 */
const SLOW = 120000;
/** 그림만 2초에 한 장(hold 면 멈춤) */
const thin = (p: Page) => p.evaluate(() => { const w = window as any, tk = w.__game.scene.app.ticker, rd = tk.ready; let at = 0; tk.ready = () => !w.__hold && performance.now() - at > 2000 && rd() && !!(at = performance.now()); });
const hold = (p: Page, on: boolean) => p.evaluate(v => { (window as any).__hold = v; }, on);
/** 사람처럼 누름: 단추가 그려지고 켜질 때까지 기다림. 꺼진 단추를 누르면 아무 일도 없이 지나가서, 느린 화면에서 다음 칸이 끝없이 기다렸음(235) */
const act = async (p: Page, a: string, v?: string) => { const q = `#panel [data-a="${a}"]${v ? `[data-v="${v}"]` : ''}`; await p.waitForFunction(q => { const e = document.querySelector<HTMLButtonElement>(q); if (!e || e.disabled) return false; e.click(); return true; }, q, { timeout: SLOW }); };
const until = (p: Page, f: string, ms = SLOW) => p.waitForFunction(f, null, { timeout: ms });
test('216 가족 방: 번호로 들어가 수락하면 서로의 3D 캐릭터가 보이고, 인사·곁으로·나가기가 됨', async () => {
  const mk = async (o: object, nick: string) => {
    const { page, errs } = await open(b, saveOf(o), true, '?3d'); await page.evaluate(v => { localStorage.setItem('ac.peer', v); }, String(PP));
    page.setDefaultTimeout(SLOW); await until(page, '!!window.__game.scene.me && !!window.__game.scene.MX'); await page.evaluate(() => { const S = (window as any).__game.S; S.mons.length = 0; S.P.x = S.START.x; S.P.y = S.START.y; S.P.path = []; (window as any).__game.scene.setQuality(3, false); }); await thin(page); for (let i = 0; i < 4; i++) await page.keyboard.press('Escape');
    await page.evaluate(() => { document.querySelector<HTMLElement>('button[data-v=sound]')!.click(); }); await act(page, 'p', 'room'); await page.fill('#rnick', nick); await page.evaluate(() => (document.activeElement as HTMLElement).blur()); return { page, errs };
  };
  const A = await mk({ lv: 40, cls: 'mage', wep: { id: 'staff', e: 3, g: 2 } }, '아빠'); await hold(A.page, true); const B = await mk({ lv: 8, cls: 'knight', sex: 'f' }, '아들'); await hold(A.page, false);
  await act(A.page, 'ropen'); await until(A.page, 'window.__game.room.st === "host"'); const code: string = await A.page.evaluate(() => (window as any).__game.room.code);
  if (process.env.SHOT) await B.page.screenshot({ path: process.env.SHOT + '/r0.png' });
  for (const n of code) await act(B.page, 'rkey', n); await act(B.page, 'rjoin'); await until(B.page, 'window.__game.room.st === "wait"'); await until(A.page, 'window.__game.room.asks.length === 1'); await A.page.waitForSelector('#panel [data-a=ryes]');
  if (process.env.SHOT) await A.page.screenshot({ path: process.env.SHOT + '/r1.png' }); assert.match((await A.page.textContent('#panel'))!, /아들.*기사 Lv 8/s);
  const own = await B.page.evaluate(() => { const S = (window as any).__game.S; return S.gn(S.P.wep); });
  await act(A.page, 'ryes'); for (const [x, y] of [[A, B], [B, A]]) { await hold(y.page, true); await until(x.page, 'window.__game.room.mates.length === 1 && window.__game.scene.mateN === 1'); await hold(y.page, false); }   // 244 가족 몸을 처음 만들 때가 가장 무거워, 한 화면씩 그리게 함(둘이 같이 그리면 2분을 넘길 때가 있었음)
  await A.page.waitForSelector('#panel [data-a=rgo]'); assert.ok((await A.page.textContent('#panel'))!.includes('무기 ' + own), '가족 장비 이름은 그 가족의 직업 이름');
  const gap = () => B.page.evaluate(() => { const g = (window as any).__game, m = g.room.mates[0].pos; return Math.hypot(m.x - g.S.P.x, m.y - g.S.P.y); });
  assert.match(await B.page.evaluate(() => { const S = (window as any).__game.S; return S.warpTo(S.mons[0]?.sx ?? 100, 1000); }), /./, '걸어서만 갈 곳은 까닭을 알려 줌');
  await A.page.evaluate(() => { const S = (window as any).__game.S; S.P.x = S.START.x - 7; S.P.y = S.START.y; }); await B.page.waitForFunction(() => { const g = (window as any).__game, m = g.room.mates[0].pos; return Math.hypot(m.x - g.S.P.x, m.y - g.S.P.y) > 5; }, null, { timeout: 30000 });
  // 235 아빠가 자리를 비우면 아들 창에 바로 보이고 「곁으로」가 꺼짐, 돌아오면 다시 켜짐(아무것도 누르지 않아도)
  await A.page.evaluate(() => { const r = (window as any).__game.room; r.tick0 = r.tick; r.tick = () => { }; }); await B.page.waitForFunction(() => /자리 비움/.test(document.querySelector('#panel')!.textContent!) && !!document.querySelector('#panel [data-a=rgo][disabled]'), null, { timeout: SLOW }); await A.page.evaluate(() => { const r = (window as any).__game.room; r.tick = r.tick0; });
  await B.page.waitForSelector('#panel [data-a=rgo]:not([disabled])'); await act(B.page, 'rgo'); await B.page.waitForTimeout(600); const d = await gap(); assert.ok(d < 5, `곁으로 뒤 거리 ${d}`);
  await A.page.evaluate(() => { document.querySelector<HTMLElement>('#panel [data-a=rem][data-v="0"]')!.click(); }); await B.page.waitForFunction(() => (window as any).__game.room.mates[0].em === '안녕!', null, { timeout: 15000 }); await B.page.waitForTimeout(900);
  if (process.env.SHOT) { await B.page.screenshot({ path: process.env.SHOT + '/r2.png' }); await A.page.screenshot({ path: process.env.SHOT + '/r3.png' }); }
  assert.match(await B.page.evaluate(() => document.body.innerText), /아빠 Lv 40/); assert.deepEqual(await B.page.evaluate(() => { const P = (window as any).__game.S.P; return [P.cls, P.lv, P.wep.id, (window as any).__game.scene.heroId]; }), ['knight', 8, 'sword', 'knight2f'], '가족 옷을 입혀도 내 캐릭터는 그대로'); assert.deepEqual(await A.page.evaluate(() => { const g = (window as any).__game, v = [...g.scene.mateU.values()][0]; return [g.room.mates[0].who.sex, v.hid, g.scene.heroId]; }), ['f', 'knight2f', 'mage'], '231 여자 기사는 가족에게도 여자 기사로 보임');
  // 217 교환: 아빠가 검을 주고 아들이 골드를 줌
  for (const [x, w] of [[A, 0], [B, 500]] as const) await x.page.evaluate(g => { const { S } = (window as any).__game; S.P.gear.length = 0; S.P.gold = g; if (!g) { S.P.gear.push({ id: 'plate', e: 7, g: 3 }); S.P.inv = { red: 9, dkey: 1 }; } else S.P.gold = 1500; S.P.auto = false; }, w);
  if (await B.page.evaluate(() => (document.querySelector('#panel') as HTMLElement).hidden)) await B.page.evaluate(() => document.getElementById('famB')!.click());
  await act(A.page, 'task'); await until(B.page, 'window.__game.trade.ph === "asked"'); await B.page.waitForSelector('#panel [data-a=tyes]'); await act(B.page, 'tyes'); for (const x of [A, B]) { await until(x.page, 'window.__game.trade.ph === "open"'); await x.page.waitForSelector('#panel [data-a=tok]'); }
  assert.equal(await A.page.locator('#panel [data-a=tadd][data-v="i:dkey"]').count(), 0, '도전 증표는 못 올림'); await act(A.page, 'tadd', 'g:0'); await A.page.waitForSelector('#panel [data-a=tdel]'); await act(A.page, 'tadd', 'i:red'); await act(B.page, 'tgold', '1000'); await until(A.page, 'window.__game.trade.theirs.gold === 1000'); await until(B.page, 'window.__game.trade.theirs.gear.length === 1 && window.__game.trade.theirs.items.length === 1');
  await act(A.page, 'tok'); await until(B.page, 'window.__game.trade.pLock'); await act(B.page, 'tok'); for (const x of [A, B]) await x.page.waitForSelector('#panel [data-a=tdo]');
  if (process.env.SHOT) { await A.page.screenshot({ path: process.env.SHOT + '/t1.png' }); await B.page.screenshot({ path: process.env.SHOT + '/t2.png' }); }
  await act(A.page, 'tdo'); await A.page.waitForFunction(() => /한 번 더/.test(document.querySelector('#panel')!.textContent!), null, { timeout: 15000 }); assert.equal(await A.page.evaluate(() => (window as any).__game.S.P.gear.length), 1); await act(A.page, 'tdo'); await until(A.page, 'window.__game.trade.held !== ""'); await act(B.page, 'tdo');
  for (const x of [A, B]) await until(x.page, 'window.__game.trade.ph === "none"'); assert.deepEqual(await A.page.evaluate(() => { const P = (window as any).__game.S.P; return [P.gear.length, P.gold, P.inv.red, P.trd.pend.length]; }), [0, 1000, 8, 0]);
  const got = await B.page.evaluate(() => { const S = (window as any).__game.S, x = S.P.gear[0]; const t = x.t; S.equip(0); return { id: x.id, e: x.e, t, worn: S.P.arm?.id === 'plate', gold: S.P.gold, disk: Object.keys(localStorage).some(k => (localStorage.getItem(k) || '').includes('"e":7')) }; }); assert.equal(got.id, 'plate'); assert.equal(got.e, 7); assert.equal(got.gold, 500); assert.ok(got.disk, '교환 뒤 바로 저장'); assert.equal(got.worn, got.t <= 8, `착용 레벨 ${got.t}`);
  await A.page.evaluate(() => { (window as any).__game.room.leave(); }); await until(B.page, 'window.__game.room.st === "off" && window.__game.scene.mateN === 0'); assert.equal(await B.page.locator('#famB').isVisible(), false);
  assert.deepEqual([...A.errs, ...B.errs], []);
});

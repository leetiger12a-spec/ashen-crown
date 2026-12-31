// 252 가족 방의 길: 직접 길이 막혔을 때 중계로 넘어가고, 안 될 때는 어디서 막혔는지 화면에 보임
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, renameSync } from 'node:fs';
import { chromium, type Browser, type Page } from 'playwright';
import { startServer, stopServer, open, saveOf, PORT } from './helpers.ts';
import { startNet, stopNet, useNet } from './family.ts';
let b: Browser; before(async () => { await startServer(); await startNet(PORT + 740); b = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }); });
after(async () => { await b?.close(); stopNet(); stopServer(); setTimeout(() => process.exit(), 500).unref(); });
const mk = async (how: 'direct' | 'relay' | 'both') => { const { page, errs } = await open(b, saveOf({ lv: 20 }), true); page.setDefaultTimeout(60000); await useNet(page, how); await page.evaluate(() => { const g = (window as any).__game; g.S.P.auto = g.S.P.qAuto = false; const t = g.scene.app.ticker; g.scene.update = () => {}; g.scene.app.renderer.render = () => {}; let l = performance.now(); setInterval(() => { const n = performance.now(); for (; l < n - 16; l += 50) t.update(t.lastTime + 50); }, 25); /* 그림만 끔 */ document.querySelector<HTMLElement>('button[data-v=sound]')!.click(); document.querySelector<HTMLElement>('#panel [data-a=p][data-v=room]')!.click(); }); await page.waitForSelector('#panel [data-a=ropen]'); return { page, errs }; };
/** 공유기가 기기끼리 막는 것과 같게: 서로의 주소를 알려 줘도 못 씀 */
const wall = (p: Page) => p.evaluate(() => { RTCPeerConnection.prototype.addIceCandidate = async () => { }; });
const st = (p: Page, s: string, ms = 60000) => p.waitForFunction(s => (window as any).__game.room.st === s, s, { timeout: ms }), /** 창은 게임 한 칸 뒤에 다시 그려짐 */
  see = async (p: Page, re: RegExp) => { try { await p.waitForFunction(([s, f]) => new RegExp(s, f).test(document.querySelector('#panel')!.textContent!), [re.source, re.flags], { timeout: 10000 }); } catch { assert.match((await p.textContent('#panel'))!, re); } };
const openRoom = async (p: Page) => { await p.click('#panel [data-a=ropen]'); await st(p, 'host'); return p.evaluate(() => (window as any).__game.room.code as string); }, go = async (p: Page, c: string) => { for (const n of c) await p.click(`#panel [data-a=rkey][data-v="${n}"]`); await p.click('#panel [data-a=rjoin]'); };
test('252 폰끼리 막혀도 중계로 이어지고, 단추로 수락하면 서로 보임. 다시 이을 때도 됨', async () => {
  const A = await mk('both'), B = await mk('both'); await wall(A.page); await wall(B.page); const c = await openRoom(A.page); await A.page.waitForFunction(() => /✓ 안내 서버.*✓ 중계 연결/.test(document.querySelector('#panel')!.textContent!)); if (process.env.SHOT) await A.page.screenshot({ path: process.env.SHOT + '/w0.png' });
  await go(B.page, c); await st(B.page, 'wait'); await see(B.page, /✓ 안내 서버.*✓ 방 찾기.*✓ 중계 연결.*… 방장 수락/s); if (process.env.SHOT) await B.page.screenshot({ path: process.env.SHOT + '/w1.png' }); await A.page.click('#panel [data-a=ryes]'); await st(B.page, 'in');
  await B.page.waitForFunction(() => { const r = (window as any).__game.room; return r.mates[0]?.pos && r.via(1) === 'r'; }); await A.page.waitForFunction(() => /· 중계/.test(document.querySelector('#panel')!.textContent!));
  await B.page.evaluate(() => (window as any).__game.room.link.dead()); await st(B.page, 'lost'); await st(B.page, 'in'); assert.equal(await A.page.evaluate(() => (window as any).__game.room.mates.length), 1); assert.deepEqual([...A.errs, ...B.errs], []); await A.page.close(); await B.page.close();
});
test('252 막힌 곳이 화면에 보임: 직접·중계 모두 안 됨, 없는 번호, 새 판이 올라와 있음, 판이 다름', async () => {
  const A = await mk('direct'), B = await mk('direct'); await wall(A.page); await wall(B.page); const c = await openRoom(A.page); await go(B.page, c); await st(B.page, 'off'); await see(B.page, /방은 찾았지만 두 폰이 이어지지 않음/); await see(B.page, /✓ 안내 서버.*✓ 방 찾기.*✗ 직접 연결/s); await see(B.page, /안\d+밖\d+\/안\d+밖\d+/); if (process.env.SHOT) await B.page.screenshot({ path: process.env.SHOT + '/w2.png' });
  await B.page.evaluate(() => { (window as any).__game.room.join('10000001'); }); await st(B.page, 'off'); await see(B.page, /그 번호의 방이 없음/); await B.page.close();
  const D = await mk('both'); await D.page.evaluate(() => { const r = (window as any).__game.room; r.ver = 'x'; r.proto = 99; r.build = () => 1; }); await A.page.evaluate(() => { (window as any).__game.room.build = () => 212; }); const c2 = await A.page.evaluate(() => (window as any).__game.room.code); await go(D.page, c2); await st(D.page, 'off'); await see(D.page, /이 폰의 게임이 예전 판\(v1\)/); await see(A.page, /폰의 게임이 예전 판\(v1\)/); await A.page.close(); await D.page.close();
  // 새 판이 올라오면 옛 파일이 사라짐: 파일을 잠깐 치움(서비스 워커가 받아 오므로 화면에서 막는 것으로는 안 됨)
  const C = await mk('both'), dir = 'dist/assets/', f = readdirSync(dir).filter(n => n.startsWith('peer-') && n.endsWith('.js')); assert.equal(f.length, 1); renameSync(dir + f[0], 'dist/' + f[0]);
  try { await C.page.click('#panel [data-a=ropen]'); await see(C.page, /새 판이 올라와 있음/); } finally { renameSync('dist/' + f[0], dir + f[0]); } await C.page.close();
});

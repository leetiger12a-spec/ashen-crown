// 실시간 3D 화면(?3d) 회귀 테스트: 2D 시험은 2D 내부(scene.sheets·statics 등)를 읽어 3D 로 못 돌리므로 3D 쪽 확인 값을 따로 본다(docs/3d-gap.md 4번).
// WebGL 이 안 되는 환경이면 건너뜀(이 클라우드 작업 환경). GitHub 밤 전체 시험은 소프트웨어 GPU 로 돈다.
import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import type { Browser } from 'playwright';
import { startServer, stopServer, launch, open, saveOf, URL } from './helpers.ts';

let b: Browser;
before(async () => { await startServer(); b = await launch(); });
after(async () => { await b?.close(); stopServer(); });
afterEach(async () => { for (const c of b?.contexts() ?? []) await c.close().catch(() => {}); });

test('3D 미리보기: 모델 불러오기·효과 대기열·강화 빛·가림 실루엣·바닥 전리품·새 동작, 오류 0', async t => {
  const { page, errs } = await open(b, saveOf({ wep: { id: 'sword', e: 9, g: 0 } }), false, '?3d');
  if (!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) { t.skip('WebGL 없음'); await page.context().close(); return; }
  await page.waitForFunction(() => !!(window as any).__game.scene.me, null, { timeout: 120000 });
  await page.waitForFunction(() => !!(window as any).__game.scene.MX, null, { timeout: 30000 });   // 주인공 새 동작(mx3d)
  const r = await page.evaluate(() => {
    const { S, scene } = (window as any).__game, P = S.P;
    S.fx.push({ k: 'num', x: P.x, y: P.y, s: '12', c: '#ffffff' }, { k: 'hit', x: P.x, y: P.y, c: '#ffffff', big: true }, { k: 'warn', x: P.x, y: P.y, r: 1, t: .5, c: '#ff4040' });
    for (let i = 0; i < 20; i++) { S.update(.05); scene.update(.05); }
    S.loots.push({ x: P.x + 3, y: P.y, id: 'sword', g: 3, t: 0, uid: 999999 });   // 게임 진행(자동 줍기)과 떼어 3D 만 돌림
    for (let i = 0; i < 3; i++) scene.update(.05);
    return { fx: S.fx.length, bl: !!scene.me.bl, blv: !!scene.me.bl?.visible, xr: scene.me.xr?.length ?? 0, xrv: !!scene.me.xr?.[0]?.visible, loot: scene.lu.has(999999), wk: scene.me.wk, mk: scene.me.mk?.contact, id: scene.heroId, sh: !!scene.me.o.getObjectByName('shield')?.visible };
  });
  assert.equal(r.fx, 0, '효과 대기열을 비움');
  assert.ok(r.bl && r.blv, '+9 무기 강화 빛');
  assert.equal(r.id, 'knight2', '기본 주인공은 코드 기사'); assert.ok(r.sh, '장검이면 방패가 보임');
  assert.ok(r.xr > 0 && r.xrv, '주인공 가림 실루엣');
  assert.ok(r.loot, '바닥 전리품 그림');
  assert.equal(r.wk, 'sword', '장검 새 동작·칼 길이'); assert.equal(r.mk, .43, '고른 장검 칼질 닿는 순간');
  await page.evaluate(() => { (window as any).__game.scene.model('golem'); (window as any).__game.scene.model('wraith'); (window as any).__game.scene.model('priest'); (window as any).__game.scene.model('imp'); (window as any).__game.scene.model('dknight2'); (window as any).__game.scene.model('queen'); (window as any).__game.scene.model('lich'); for (const k of ['ghoul', 'leech', 'drown', 'jelly', 'rat', 'wolf', 'skel2', 'wyrm', 'wyrmf', 'gob']) (window as any).__game.scene.model(k); }); await page.waitForFunction(() => ['golem', 'wraith', 'priest', 'imp', 'dknight2', 'queen', 'lich', 'ghoul', 'leech', 'drown', 'jelly', 'rat', 'wolf', 'skel2', 'wyrm', 'wyrmf', 'gob'].every(k => !!(window as any).__game.scene.models.get(k)?.base), null, { timeout: 30000 });   // 코드로 만든 골렘(golem3d)
  // 재질 코드(see3d.ts 등) 오류는 실제로 그려야 드러남: 마을·폐허 나무·바위산·던전·수몰 폐허를 한 번씩 그림
  const calls = await page.evaluate(() => { const { S, scene: s } = (window as any).__game, P = S.P, out: number[] = [];
    for (const [x, y] of [[17, 41], [24.5, 6.5], [77, 40], [27, 88], [40, 128]]) { P.x = x; P.y = y; P.path = []; P.tgt = null; const G = S.mons.find((m: any) => m.key === 'golem' && !m.dead); const W = S.mons.find((m: any) => m.key === 'wraith' && !m.dead), Pr = S.mons.find((m: any) => m.key === 'priest' && !m.dead), Im = S.mons.find((m: any) => m.key === 'imp' && !m.dead), Dk = S.mons.find((m: any) => m.key === 'dknight' && !m.dead), Qu = S.mons.find((m: any) => m.key === 'queen' && !m.dead), Li = S.mons.find((m: any) => m.key === 'lich' && !m.dead), B3 = ['ghoul', 'scale', 'drown', 'jelly', 'rat', 'skel', 'glskel', 'wolf', 'vhound', 'wyrm', 'nyx', 'gob'].map(k => S.mons.find((m: any) => m.key === k && !m.dead)); if (y === 128) { for (const m of [G, W, Pr, Im, Dk, Qu, Li, ...B3]) m.hp = m.mhp = 1e9; /* 238 장검은 맞으면 저절로 되베어 줄 세운 몬스터를 잡아 버림 */ G.x = x + 2; G.y = y; W.x = x - 2; W.y = y; Pr.x = x; Pr.y = y - 2; Im.x = x + 2; Im.y = y - 2; Dk.x = x - 2; Dk.y = y - 2; Qu.x = x; Qu.y = y + 2; Li.x = x + 2; Li.y = y + 2; B3.forEach((m: any, i: number) => { m.x = x - 3 + i % 3 * 3; m.y = y + 3 - (i / 3 | 0) * 1.5; }); }
      if (y === 128) for (const m of [G, W, Pr, Im, Dk, Qu, Li, ...B3]) { m.sx = m.x; m.sy = m.y; m.st = 'idle'; }   // 238 옮겨 놓은 자리를 제자리로: 길이 없는 층이면 0.6초 만에 원래 자리로 돌아감
      for (let i = 0; i < 25; i++) { P.hp = 1e5; S.update(1 / 30); s.update(1 / 30); } s.r.render(s.sc, s.cam); out.push(s.r.info.render.calls); if (y === 128 && (s.mu.get(G)?.mid !== 'golem' || s.mu.get(W)?.mid !== 'wraith' || s.mu.get(Pr)?.mid !== 'priest' || s.mu.get(Im)?.mid !== 'imp' || s.mu.get(Dk)?.mid !== 'dknight2' || s.mu.get(Qu)?.mid !== 'queen' || s.mu.get(Li)?.mid !== 'lich' || B3.map((m: any) => s.mu.get(m)?.mid).join() !== 'ghoul,leech,drown,jelly,rat,skel2,skel2,wolf,wolf,wyrm,wyrmf,gob')) out.push(-1); }
    return out; });
  assert.ok(calls.every((c: number) => c > 20), `그린 묶음 ${calls} (-1 = 골렘·망령·사제·임프·흑기사·여왕·들쥐·해골 등이 대역으로 나옴)`); await page.waitForTimeout(300);
  assert.deepEqual(errs, []);
  await page.context().close();
});
test('205 캐릭터·직업 무대: 보는 캐릭터가 제 차림으로 서고, 내 캐릭터는 그대로이며, 닫으면 들판으로 돌아옴', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls: 'lord', wep: { id: 'kairb', e: 12, g: 4 }, arm: { id: 'kaira', e: 9, g: 4 } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; const on = () => page.waitForFunction(() => { const s = (window as any).__game.scene; return s.stage?.ready && s.me.o.visible; }, null, { timeout: 120000 });
  await page.evaluate(o => { localStorage.setItem('ashen-crown-iso-v1-s1', JSON.stringify(o)); (document.querySelector('.menu [data-v=slot]') as HTMLElement).click(); }, saveOf({ lv: 9, cls: 'knight', wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 } })); await on();
  const at = () => page.evaluate(() => { const g = (window as any).__game, s = g.scene, P = g.S.P; return { arm: s.me.armId, held: s.me.heldId, world: s.me.o.parent === s.sc, cls: P.cls, wep: P.wep.id, x: s.me.o.position.x - P.x, live: document.getElementById('panel')!.classList.contains('live') }; });
  const a = await at(); assert.equal(a.arm, 'kaira@'); assert.equal(a.held, 'kairb'); assert.equal(a.world, false); await page.evaluate(() => (document.querySelector('[data-a=ssel][data-v="1"]') as HTMLElement).click()); await page.waitForFunction(() => (window as any).__game.scene.me.armId === 'plate', null, { timeout: 60000 }); await on();
  const c = await at(); assert.deepEqual([c.arm, c.held, c.cls, c.wep], ['plate', 'sword', 'lord', 'kairb'], '보여 주는 것만 바뀌고 저장될 내 캐릭터는 그대로');
  await page.evaluate(() => { (document.querySelector('[data-a=ssel][data-v="0"]') as HTMLElement).click(); (document.querySelector('#panel .go') as HTMLElement).click(); }); await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me.o.parent === s.sc && s.me.armId === 'kaira@' && s.me.wk; }, null, { timeout: 60000 }); const d = await at(); assert.ok(Math.abs(d.x) < .5, `들판의 제자리 ${d.x}`); assert.equal(d.held, 'kairb'); assert.deepEqual(errs, []); await page.context().close();
});
test('189 그래픽 장치가 끊기면 저장하고 가벼운 화질로 스스로 다시 엶', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 3, gold: 100 }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return;
  await page.evaluate(() => { (window as any).old = 1; const g = (window as any).__game; g.S.P.gold = 4321; g.scene.r.getContext().getExtension('WEBGL_lose_context').loseContext(); });
  await page.waitForFunction(() => !(window as any).old && (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const r = await page.evaluate(() => { const g = (window as any).__game; return { q: g.scene.q, gold: g.S.P.gold, lost: g.scene.r.getContext().isContextLost(), slim: g.scene.slim.on }; }); assert.equal(r.q, 3); assert.ok(r.gold >= 4321); assert.equal(r.lost, false); assert.equal(r.slim, true); assert.deepEqual(errs, []);
});
test('190 불러오는 중에 그래픽 장치가 끊겨도 스스로 다시 엶', async () => {
  const ctx = await b.newContext({ viewport: { width: 640, height: 400 } }); await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); if (sessionStorage.getItem('once')) return; sessionStorage.setItem('once', '1'); const g = HTMLCanvasElement.prototype.getContext as any; (HTMLCanvasElement.prototype as any).getContext = function (t: string, o: any) { const c = g.call(this, t, o); if (t === 'webgl2' && o?.stencil && !(window as any).cut) { (window as any).cut = 1; setTimeout(() => c.getExtension('WEBGL_lose_context').loseContext(), 1500); } return c; }; }, ['ashen-crown-iso-v1', JSON.stringify(saveOf({ lv: 3 }))] as const);
  const page = await ctx.newPage(), bad: string[] = []; page.on('console', m => { if (/Shader Error|INVALID_/.test(m.text()) && !/context lost/i.test(m.text())) bad.push(m.text().slice(0, 300)); }); await page.goto(URL + '?3d'); await page.waitForFunction(() => !(window as any).cut && (window as any).__game && !document.getElementById('loading'), null, { timeout: 150000 });
  const r = await page.evaluate(() => { const s = (window as any).__game.scene; return { d3: !!s.r, q: s.q, lost: s.lost, bk: s.terr?.mesh.material.type }; }); if (r.d3) { assert.equal(r.lost, false); assert.equal(r.q, 3); assert.equal(r.bk, 'MeshLambertMaterial', '구운 땅'); await page.waitForTimeout(4000); assert.deepEqual(bad, []); }
});
test('190 원 안만 솎기: 나무가 주인공을 가려도 옛 방식과 같은 그림(비춰 보임)', async () => {
  const { page } = await open(b, saveOf({ cls: 'knight', lv: 3 } as any), false, '?3d'); await page.evaluate(() => localStorage.setItem('ac3d.q', '3')); await page.reload({ timeout: 90000 }); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 90000 });
  if (await page.evaluate(() => !!(window as any).__game.scene.r)) { const r = await page.evaluate(async () => { const { S, scene: s } = (window as any).__game, P = S.P; P.auto = false; P.x = 30; P.y = 30; s.zoom = 2; await new Promise(q => setTimeout(q, 9000)); s.app.ticker.ready = () => false; const gl = s.r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, shot = (on: boolean) => { s.hole(on); s.r.render(s.sc, s.cam); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; }, A = shot(false), B = shot(true), C = shot(false); const d = (x: Uint8Array, y: Uint8Array) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 30) n++; return n / (W * H); }; return { ab: d(A, B), ac: d(A, C), q: s.q }; }); assert.equal(r.q, 3); assert.ok(r.ac < .001, `같은 방식 ${r.ac}`); assert.ok(r.ab < .01, `옛 방식과 다른 점 ${r.ab}`); }
  await page.close();
});
test('192 가장 빠르게: 설정에서 고르면 3D 해상도만 절반, 다시 켜도 그대로, 한 번 더 누르면 자동', async () => {
  const { page } = await open(b, saveOf({ cls: 'knight', lv: 3 } as any), false, '?3d'); await page.evaluate(() => localStorage.setItem('ac3d.q', '3')); const ready = () => page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 90000 }); await page.reload({ timeout: 90000 }); await ready();
  if (await page.evaluate(() => !!(window as any).__game.scene.r)) {
    const at = () => page.evaluate(() => { const s = (window as any).__game.scene; return { q: s.q, w: s.r.domElement.width, css: s.r.domElement.clientWidth, ls: localStorage.getItem('ac3d.q'), hud: devicePixelRatio, t: document.querySelector('[data-a="oq3d"]')?.textContent }; });
    const a = await at(); await page.evaluate(() => (document.querySelector('[data-a="p"][data-v="sound"]') as HTMLElement).click()); await page.waitForSelector('[data-a="oq3d"]'); const hit = () => page.evaluate(() => (document.querySelector('[data-a="oq3d"]') as HTMLElement).click());
    await hit(); await page.waitForTimeout(600); const f = await at(); assert.equal(a.q, 3); assert.equal(f.q, 4); assert.equal(f.ls, '4'); assert.equal(f.t, '가장 빠르게'); assert.ok(Math.abs(f.w * 2 - a.w) <= 2, `${a.w} → ${f.w}`); assert.equal(f.css, a.css, '보이는 크기는 그대로');
    await page.reload({ timeout: 90000 }); await ready(); const g = await at(); assert.equal(g.q, 4); assert.equal(g.w, f.w);
    await page.evaluate(() => (document.querySelector('[data-a="p"][data-v="sound"]') as HTMLElement).click()); await page.waitForSelector('[data-a="oq3d"]'); await hit(); await page.waitForTimeout(600); assert.equal((await at()).ls, null, '자동으로');
  }
  await page.close();
});

test('194 강화 연출: 주문서를 고르면 주인공이 창 옆에 보이고, 성공·증발이 터진 뒤 사라지며, 창을 닫으면 제자리', async t => {
  const { page, errs } = await open(b, saveOf({ lv: 30, wep: { id: 'sword', e: 9, g: 0 }, inv: { sw: 5 } }), true, '?3d');
  if (!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) { t.skip('WebGL 없음'); await page.context().close(); return; }
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  const at = () => page.evaluate(() => { const { S, scene: s } = (window as any).__game; for (let i = 0; i < 60; i++) s.update(1 / 60); const v = s.me.o.position.clone().setY(1).project(s.cam), p = document.getElementById('panel')!; return { x: (v.x + 1) / 2 * innerWidth, left: p.hidden ? innerWidth : p.getBoundingClientRect().left, w: innerWidth, e: S.P.wep?.e ?? null }; });
  const tap = (q: string) => page.evaluate(k => (document.querySelector(k) as HTMLElement).click(), q);
  await tap('[data-a="p"][data-v="inv"]'); const a0 = await at(); assert.ok(Math.abs(a0.x - a0.w / 2) < 30, '고르기 전에는 가운데');
  await tap('.cells [data-v="i:sw"]'); await page.waitForFunction(() => (window as any).__game.scene.side > 0, null, { timeout: 60000 }); const a1 = await at(); assert.ok(a1.x > 60 && a1.x < a1.left - 40, `창 옆 ${JSON.stringify(a1)}`);
  const use = (luck: number) => page.evaluate(v => { const { scene: s } = (window as any).__game, r = Math.random; Math.random = () => v; try { (document.querySelector('[data-a="use"][data-v="sw"]') as HTMLElement).click(); } finally { Math.random = r; } let top = 0; for (let i = 0; i < 12; i++) { s.update(1 / 60); top = Math.max(top, s.fx.active().shapes); } s.r.render(s.sc, s.cam); for (let i = 0; i < 100; i++) s.update(1 / 60); return { top, end: s.fx.active().shapes, e: (window as any).__game.S.P.wep?.e ?? null, held: s.me.held?.o.visible }; }, luck);
  const ok = await use(0); assert.equal(ok.e, 10); assert.ok(ok.top > 40, `성공 조각 ${ok.top}`); assert.ok(ok.end < 5, `남음 ${ok.end}`);
  await page.waitForFunction(() => !!document.querySelector('[data-a="use"][data-v="sw"]'), null, { timeout: 60000 }); const no = await use(.99); assert.equal(no.e, null); assert.ok(ok.held && !no.held, '증발하면 손에서도 사라짐'); assert.ok(no.top > 40, `증발 조각 ${no.top}`);
  await tap('[data-a="close"]'); await page.waitForFunction(() => (window as any).__game.scene.side === 0, null, { timeout: 60000 }); const a2 = await at(); assert.ok(Math.abs(a2.x - a2.w / 2) < 30, '닫으면 가운데');
  assert.deepEqual(errs, []); await page.context().close();
});
test('199 변신 연출: 몸을 받는 동안에도 늘 한 몸만 보이고, 터진 뒤 사라지며, 전투 시간은 그대로, 연달아 바꾸고 풀어도 제자리', async t => {
  const { page, errs } = await open(b, saveOf({ lv: 240, inv: { poly: 9 } }), false, '?3d');
  if (!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) { t.skip('WebGL 없음'); await page.context().close(); return; }
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game; S.P.auto = false; s.app.ticker.draw = () => { }; S.formFree.on = true; w.bad = 0; w.most = 0; const up = s.update.bind(s); s.update = (dt: number) => { up(dt); if ([s.me, s.formU, s.formP].filter(u => u?.o.visible).length !== 1) w.bad++; w.most = Math.max(w.most, s.fx.active().shapes); }; });
  const a = await page.evaluate(() => { const w = window as any, { S, scene: s } = w.__game, P = S.P; P.swing = .3; P.cd = .5; const sw = P.swing, cd = P.cd; S.transform('wolf'); const same = P.swing === sw && P.cd === cd; const c = S.curForm()?.id; s.update(1 / 60); return { same, c, hero: s.me.o.visible }; }); assert.ok(a.same && a.hero, JSON.stringify(a)); assert.equal(a.c, 'wolf', '능력은 바로');
  const shown = (id: string) => page.waitForFunction(k => { const s = (window as any).__game.scene; s.update(1 / 60); return s.formU?.o.visible && s.formU.key === k; }, id, { timeout: 120000 }); await shown('wolf');
  const top = await page.evaluate(() => { const w = window as any, s = w.__game.scene; for (let i = 0; i < 6; i++) s.update(1 / 60); return [w.most, s.q]; }); assert.ok(top[0] > (top[1] >= 2 ? 24 : 40), `조각 ${top}`);   // 느린 컴퓨터는 스스로 가벼운 화질이 되어 조각이 적음
  await page.evaluate(() => (window as any).__game.S.transform('thunder')); await page.evaluate(() => { const s = (window as any).__game.scene; s.update(1 / 60); }); await shown('thunk');
  const r = await page.evaluate(() => {
    const w = window as any, { S, scene: s } = w.__game, n = (k = 90) => { for (let i = 0; i < k; i++) s.update(1 / 60); }; n(); const sc = s.formU.o.scale.toArray().map((v: number) => +v.toFixed(3)), end = s.fx.active().shapes, kids = s.sc.children.length;
    for (let k = 0; k < 6; k++) { S.transform(k % 2 ? 'thunder' : 'wolf'); n(3); } n(); const many = { key: s.formU.key, vis: s.formU.o.visible, prev: !!s.formP, kids: s.sc.children.length - kids };
    S.untransform(); n(20); const off = { hero: s.me.o.visible, form: !!s.formU, sc: s.me.o.scale.toArray() }; S.P.hitT = 0 /* 근처 몬스터에게 맞아 붉게 번쩍이는 것은 빼고 변신 빛만 봄 */; n(); const off2 = { sc: s.me.o.scale.toArray(), heat: Math.max(...s.me.mats.map((m: any) => m.emissive.r + m.emissive.g + m.emissive.b)), shapes: s.fx.active().shapes };
    S.transform('wolf'); n(); S.P.bufs.form = .001; S.update(.02); n(60); const gone = { hero: s.me.o.visible, form: !!s.formU, on: !!S.curForm() }; return { sc, end, many, off, off2, gone, bad: w.bad };
  });
  assert.equal(new Set(r.sc).size, 1, `크기 ${r.sc}`); assert.ok(r.end < 5, `남음 ${r.end}`); assert.deepEqual(r.many, { key: 'thunk', vis: true, prev: false, kids: 0 });
  assert.ok(r.off.hero && !r.off.form); assert.deepEqual(r.off2.sc, [1, 1, 1]); assert.equal(r.off2.heat, 0); assert.ok(r.off2.shapes < 5); assert.deepEqual(r.gone, { hero: true, form: false, on: false }, '시간이 다 돼도 풀림'); assert.equal(r.bad, 0, '아무도 안 보이거나 둘이 보인 장면');
  assert.deepEqual(errs, []); await page.context().close();
});

test('195 바닥 전리품: 종류마다 입체로 떨어지고, 빛기둥은 영웅·전설 장비에만, 60개여도 종류 수만큼만 그림, 주우면 사라짐', async t => {
  const { page, errs } = await open(b, saveOf({ lv: 30, wep: { id: 'sword', e: 0, g: 0 } }), false, '?3d');
  if (!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) { t.skip('WebGL 없음'); await page.context().close(); return; }
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  await page.evaluate(() => { const { S, scene: s } = (window as any).__game, P = S.P; s.app.ticker.fns.length = 0; P.auto = false; S.loots.length = 0; ['', 'red', 'blood', 'sw', 'ret', 'ring8', 'neck3', 'sword', 'plate', 'sshard'].forEach((id, i) => { for (let k = 0; k < 6; k++) S.loots.push({ x: P.x + i * .7 - 3, y: P.y + k * .8 - 2, ...(id ? { id, g: ['ring8', 'neck3', 'sword', 'plate'].includes(id) ? k % 5 : 0 } : { gold: 50 }), t: 0, uid: 7e6 + i * 10 + k }); }); s.update(.03); });
  await page.waitForFunction(() => (window as any).__game.scene.loot.busy === 0, null, { timeout: 60000 });
  const r = await page.evaluate(() => { const { S, scene: s } = (window as any).__game, L = () => s.sc.children.filter((o: any) => o.visible && /^loot/.test(o.name)), top: number[] = []; const y = () => Math.max(...L().filter((o: any) => o.name === 'loot').map((o: any) => { let m = 0; for (let i = 0; i < o.count; i++) m = Math.max(m, o.instanceMatrix.array[i * 16 + 13]); return m; }));
    s.update(.05); top.push(y()); for (let i = 0; i < 60; i++) s.update(.03); top.push(y()); s.r.render(s.sc, s.cam); const o = { top, kinds: L().filter((o: any) => o.name === 'loot').length, n: L().filter((o: any) => o.name === 'loot').reduce((a: number, o: any) => a + o.count, 0), pil: s.sc.getObjectByName('lootpillar').count, want: S.loots.filter((l: any) => l.g >= 3).length, at: s.lu.size }; S.loots.length = 0; s.update(.03); return { ...o, left: L().length + s.lu.size }; });
  assert.equal(r.at, 60); assert.equal(r.n, 60); assert.equal(r.kinds, 10); assert.equal(r.pil, r.want); assert.ok(r.want > 0); assert.ok(r.top[0] > .5 && r.top[1] < 1.3, `높이 ${r.top}`); assert.equal(r.left, 0);
  assert.deepEqual(errs, []); await page.context().close();
});

test('197 치명타 짧은 멈춤: 치명타에만 그림이 0.1초쯤 서고, 연출 줄이기면 안 서며, 게임이 흐르는 동안에는 절대 안 섬', async t => {
  const { page, errs } = await open(b, saveOf({ lv: 60, wep: { id: 'sword', e: 7, g: 2 } }), false, '?3d');
  if (!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) { t.skip('WebGL 없음'); await page.close(); return; }
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 180000 });
  const r = await page.evaluate(() => {
    const g = (window as any).__game, { S, scene: s } = g, P = S.P, X = P.x, Y = P.y; s.app.ticker.fns.length = 0; s.app.ticker.draw = () => { };
    const tick = (v: number) => { const R = Math.random; Math.random = () => v; try { S.update(1 / 60); } finally { Math.random = R; } s.update(1 / 60); };
    const bones = () => { const a: number[] = []; s.me.o.traverse((n: any) => { if (n.isBone) a.push(n.quaternion.x, n.quaternion.y, n.quaternion.z, n.quaternion.w); }); return a; };
    const run = (v: number, low: boolean) => {
      P.opt.lowFx = low; S.feel.stop = 0; Object.assign(P, { x: X, y: Y, auto: false, qAuto: false, tgt: null, path: [], swing: 0, cd: 0, castT: 0, hitT: 0 }); for (const m of S.mons) if (Math.hypot(m.x - X, m.y - Y) < 14) { m.x = m.sx = 2; m.y = m.sy = 2; } for (let i = 0; i < 90; i++) tick(.999);
      const m = S.mons.find((q: any) => q.key === 'ghoul'); Object.assign(m, { x: X + 1.1, y: Y + .4, sx: X + 1.1, sy: Y + .4, dead: false, die: 0, hp: 1e7, mhp: 1e7, st: 'chase', stun: 1e9 }); P.tgt = m;
      let prev = bones(), k = -1, n = 0, bad = 0, stop = 0; for (let i = 0; i < 200; i++) { P.hp = S.maxHp(); const t0 = s.time; tick(v); const now = bones(), d = Math.max(...now.map((q, j) => Math.abs(q - prev[j]))), on = S.feel.stop > 0; prev = now; if (k < 0 && on) k = i; if (on) stop++; if (s.time === t0) { if (k >= 0 && i - k <= 20) n++; if (!on || d > 1e-7) bad++; } } return { still: n, hit: k, bad, stop };   // k 내가 때린 첫 장(동료의 공격은 게임을 안 세움). 그림 시계(scene.time)가 안 가면 선 장: 칼질 자체에도 닿는 순간 머무는 장이 있어 뼈만으로는 못 가름
    };
    const crit = run(0, false), low = run(0, true), hit = run(.999, false); P.opt.lowFx = false; return { crit: crit.still, low: low.still, hit: hit.still, at: [crit.hit, low.hit, hit.hit], bad: crit.bad + low.bad + hit.bad, stop: [crit.stop, low.stop] };
  });
  assert.ok(r.at.every(k => k >= 0), `때림 ${JSON.stringify(r)}`); assert.ok(r.crit >= 4 && r.crit <= 8, `치명타에 선 장 ${r.crit}`); assert.equal(r.low, 0, '연출 줄이기'); assert.equal(r.hit, 0, '보통 타격'); assert.equal(r.bad, 0, '게임이 흐르는데 그림만 선 장'); assert.ok(Math.abs(r.stop[0] - r.stop[1]) <= 8, `게임이 선 시간은 그대로 ${r.stop}`); assert.deepEqual(errs, []); await page.context().close();
});
test('196 갑옷 강화 빛: +5부터 겉면과 몸 둘레가 빛나고, 벗거나 쓰러지면 꺼지고, 변신 중에는 발밑 고리만, 오류 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls: 'mage', arm: { id: 'plate', e: 0, g: 0 } } as any), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) { await page.close(); return; }
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 120000 });
  const r = await page.evaluate(() => { const { S, scene: s } = (window as any).__game, P = S.P, A = s.armFx, at = () => { s.update(1 / 30); s.r.render(s.sc, s.cam); return { rim: +A.sU.uAg.value.x.toFixed(3), aura: A.aura.visible, ring: s.arm.visible, col: A.U.uC.value.getHex() }; }; s.app.ticker.draw = () => { }; P.auto = false;
    const set = (e: number) => { P.arm = { id: 'plate', e, g: 0 }; return at(); }, off = set(4), five = set(5), top = set(15), arm = P.arm; P.arm = null; const bare = at(); P.arm = arm; P.dead = 3; const dead = at(); P.dead = 0; at(); return { off, five, top, bare, dead }; });
  assert.deepEqual([r.off.rim, r.off.aura, r.off.ring], [0, false, false]); assert.ok(r.five.rim > 0 && r.five.aura && !r.five.ring); assert.ok(r.top.rim > r.five.rim); assert.notEqual(r.top.col, r.five.col); assert.equal(r.bare.aura, false); assert.equal(r.dead.aura, false);
  const skins = await page.evaluate(() => { const { S, scene: s } = (window as any).__game, lit = (m: any) => m.customProgramCacheKey().includes('arm196'), has = () => s.me.mats.length > 0 && s.me.mats.every((m: any) => lit(m) === (m.name !== 'head')), a = has() && s.me.mats.some((m: any) => m.name === 'head'); S.P.cls = 'knight'; s.update(1 / 30); s.r.render(s.sc, s.cam); const b = has() && s.heroId === 'knight2'; S.P.cls = 'mage'; s.update(1 / 30); return { a, b }; }); assert.deepEqual(skins, { a: true, b: true }, '겉면 빛이 모든 갑옷 재질에 붙고 얼굴(230 head)에는 안 붙음');
  const f = await page.evaluate(async () => { const { S, scene: s } = (window as any).__game, P = S.P; S.formFree.on = true; P.form = 'guard'; P.bufs.form = 99; for (let i = 0; i < 60 && s.me.o.visible; i++) { s.update(1 / 30); await new Promise(q => setTimeout(q, 250)); } s.update(1 / 30); s.r.render(s.sc, s.cam); return { me: s.me.o.visible, aura: s.armFx.aura.visible, ring: s.arm.visible }; });
  assert.deepEqual(f, { me: false, aura: false, ring: true }); assert.deepEqual(errs, []); await page.close();
});
test('201 세트 문양: 4개를 맞추면 발밑에 뜨고, 하나를 빼거나 쓰러지면 꺼지고, 변신 중에도 보이며, 세트 능력치는 그대로, 오류 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 250, wep: { id: 'hesb', e: 0, g: 0 }, arm: { id: 'hesa', e: 0, g: 0 }, ring: { id: 'ring25', e: 0, g: 0 } } as any), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) { await page.close(); return; }
  await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.me && !s.dressing() && !!s.MX; }, null, { timeout: 120000 });
  const r = await page.evaluate(async () => { const { S, scene: s } = (window as any).__game, P = S.P, m = s.setm; s.app.ticker.fns.length = 0; s.app.ticker.draw = () => { }; Object.assign(P, { auto: false, qAuto: false, tgt: null, path: [], mv: false });
    const go = (n = 40) => { for (let i = 0; i < n; i++) s.update(1 / 30); s.r.render(s.sc, s.cam); return { on: m.mesh.visible, id: m.look?.id ?? null, x: +(m.mesh.position.x - P.x).toFixed(3) }; }, three = go(), neck = { id: 'neck25', e: 0, g: 0 }; P.neck = neck; const full = go(), stat = S.setCount().hes; P.x += 1; const moved = go(5);
    P.dead = 3; const dead = go(); P.dead = 0; const back = go(); S.formFree.on = true; P.form = 'guard'; P.bufs.form = 99; for (let i = 0; i < 60 && s.me.o.visible; i++) { s.update(1 / 30); await new Promise(q => setTimeout(q, 250)); } const form = { ...go(10), me: s.me.o.visible }; P.bufs.form = 0; go(); P.neck = null; const off = go(); return { three, full, stat, moved, dead, back, form, off }; });
  assert.equal(r.three.on, false, '3개로는 안 뜸'); assert.deepEqual(r.full, { on: true, id: 'hes', x: 0 }); assert.equal(r.stat, 4); assert.equal(r.moved.x, 0, '발밑을 따라감'); assert.equal(r.dead.on, false); assert.equal(r.back.on, true); assert.deepEqual([r.form.on, r.form.me], [true, false]); assert.equal(r.off.on, false);
  assert.deepEqual(errs, []); await page.close();
});
test('229 군주도 투구를 벗으면 얼굴과 얇은 금관이 붙고, 기사로 바꾸면 금관이 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls: 'lord', arm: { id: 'plate', e: 0, g: 0 } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; await page.keyboard.press('i'); await page.locator('[data-a="helm"]').click(); await page.waitForFunction(() => (window as any).__game.scene.faceOn, null, { timeout: 40000 });
  const see = () => page.evaluate(() => { const o = (window as any).__game.scene.me.o, f = o.getObjectByName('face'), c = o.getObjectByName('band'); if (!f || !c) return { face: !!f, band: false }; o.updateMatrixWorld(true); const up = f.matrixWorld.clone().invert(), box = (m: any) => { const p = m.geometry.attributes.position, v = m.position.clone(); let lo = 99, hi = -99; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(up);   /* 머리 기준: 고개를 숙인 순간에 재도 같음 */ lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } return [lo, hi]; }, F = box(f.children[0]), B = box(c); return { face: true, band: true, at: ((B[0] + B[1]) / 2 - F[0]) / (F[1] - F[0]), h: (B[1] - B[0]) / (F[1] - F[0]) }; });
  const r = await see() as any; assert.ok(r.band && r.at > .65 && r.at < .88 && r.h < .25, JSON.stringify(r)); await page.evaluate(() => { (window as any).__game.S.P.cls = 'knight'; }); await page.waitForFunction(() => { const o = (window as any).__game.scene.me.o; return o.getObjectByName('face') && !o.getObjectByName('band'); }, null, { timeout: 40000 }); assert.deepEqual(errs, []);
});
test('231 직업 고르기에서 여자 기사를 골라 시작하면 저장되고, 설정에서 바꾸면 몸만 바뀌고 능력치는 그대로', async () => {
  const { page, errs } = await open(b, null, true, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; const hero = (id: string) => page.waitForFunction(id => { const s = (window as any).__game.scene; return s.heroId === id && !s.dressing() && s.me.wk; }, id, { timeout: 60000 });
  const r = await page.evaluate(() => { const pn = document.getElementById('panel')!, q = (s: string) => pn.querySelector<HTMLElement>(s), out: any = {}; out.first = q('.sx .on')!.textContent; q('.cpick [data-v=archer]')!.click(); out.elf = !!q('.sx'); q('.cpick [data-v=knight]')!.click(); q('.sx [data-v=f]')!.click(); out.f = q('.sx .on')!.textContent;
    out.see = [...pn.querySelectorAll('button')].every(e => { const b = e.getBoundingClientRect(); return b.height >= 43.5 && b.top >= 0 && b.bottom <= innerHeight + .5 && b.right <= innerWidth + .5; }); const a = q('.sx')!.getBoundingClientRect(), c = q('.cf')!.getBoundingClientRect(); out.lap = a.top < c.bottom && a.bottom > c.top && a.right > c.left; q('.go')!.click(); return out; });
  assert.deepEqual(r, { first: '남자', elf: false, f: '여자', see: true, lap: false }); await hero('knight2f'); await page.evaluate(() => (window as any).__game.S.save()); await page.reload({ timeout: 90000 }); await page.waitForFunction(() => (window as any).__game?.scene?.me, null, { timeout: 60000 }); await hero('knight2f');
  const at = () => page.evaluate(() => { const g = (window as any).__game, S = g.S, m = g.scene.me.o.getObjectByName('knight2'); return { p: S.power(), hp: S.maxHp(), sex: S.P.sex, n: m.geometry.attributes.position.count }; }), f = await at(); assert.equal(f.sex, 'f');
  await page.evaluate(() => { document.querySelector<HTMLElement>('[data-a="p"][data-v="sound"]')?.click(); }); await page.locator('[data-a="xset"]').click(); await hero('knight2'); const m = await at(); assert.equal(m.sex, 'm'); assert.deepEqual([m.p, m.hp], [f.p, f.hp]); assert.notEqual(m.n, f.n); assert.deepEqual(errs, []); await page.context().close();
});
test('231 옛 저장(남녀 표시 없음)은 처음 모습 그대로, 아직 얼굴이 없는 여자 기사는 투구를 쓴 채', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, arm: { id: 'plate', e: 0, g: 0 }, opt: { hp: .5, ret: true, bare: true } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; await page.waitForFunction(() => (window as any).__game.scene.faceOn, null, { timeout: 60000 }); assert.equal(await page.evaluate(() => (window as any).__game.scene.heroId), 'knight2');
  await page.evaluate(() => (window as any).__game.S.setSex('f')); await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.heroId === 'knight2f' && s.me.armId; }, null, { timeout: 60000 }); const F = JSON.parse(await page.evaluate(() => JSON.stringify((window as any).__game.scene.faceOn))); await page.keyboard.press('i'); assert.equal(await page.locator('[data-a="helm"]').count(), F ? 1 : 0); await page.keyboard.press('i');
  await page.evaluate(() => (window as any).__game.S.setSex('m')); await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.heroId === 'knight2' && s.faceOn; }, null, { timeout: 60000 }); assert.deepEqual(errs, []); await page.context().close();
});
test('222 투구 벗기: 단추를 누르면 얼굴이 붙고, 능력치는 그대로, 초상도 바뀌고, 다시 열어도 유지, 다시 쓰면 돌아옴', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, arm: { id: 'plate', e: 0, g: 0 } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; const on = () => page.waitForFunction(() => (window as any).__game.scene.faceOn, null, { timeout: 40000 }), por = () => page.evaluate(() => document.getElementById('hPor')!.style.backgroundImage), pw = () => page.evaluate(() => (window as any).__game.S.power());
  await page.waitForFunction(() => document.getElementById('hPor')!.style.backgroundImage.includes('data:'), null, { timeout: 40000 }); const p0 = await por(), w0 = await pw(); await page.keyboard.press('i'); const bt = page.locator('[data-a="helm"]'); assert.equal(await bt.textContent(), '투구 벗기'); assert.ok((await bt.boundingBox())!.height >= 40); await bt.click(); await on();
  await page.waitForFunction(p => { const u = document.getElementById('hPor')!.style.backgroundImage; return u.includes('data:') && u !== p; }, p0, { timeout: 40000 }); assert.equal(await pw(), w0); await page.reload({ timeout: 90000 }); await page.waitForFunction(() => (window as any).__game?.scene?.me, null, { timeout: 40000 }); assert.equal(await page.evaluate(() => (window as any).__game.S.P.opt.bare), true); await on();
  await page.evaluate(() => { (window as any).__game.S.P.opt.bare = false; }); await page.waitForFunction(() => !(window as any).__game.scene.faceOn, null, { timeout: 20000 }); assert.deepEqual(errs, []);
});

/** 235 v197 게임이 남긴 진짜 저장 다섯(변신 중): 직업·성별·레벨·무기가 다름. 남자 엘프는 아직 고를 수 없는 모습 */
const V197 = JSON.parse(readFileSync(new globalThis.URL('../fixtures/saves-v197.json', import.meta.url), 'utf8')) as { raw: any; mid: string; left: number; mhp: number; atk: number; def: number; mv: number; as: number }[];
for (const v of V197) test(`235 v197 저장(${v.raw.cls} ${v.raw.sex || '처음 모습'} Lv ${v.raw.lv} ${v.raw.form}): 변신이 사람 몸으로 이어지고, 능력·남은 시간·무기는 그대로, 무기를 바꾸면 손의 것도 바뀌고, 쓰러지면 주인공이 쓰러지고, 풀리면 돌아옴`, async t => {
  const { page, errs } = await open(b, { ...v.raw, ts: Date.now() }, false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) { t.skip('WebGL 없음'); return; }
  const a = await page.evaluate(() => { const { S } = (window as any).__game, P = S.P; P.auto = false; return { left: P.bufs.form, mhp: S.maxHp(), atk: S.atk(), def: S.def(), mv: S.spd().mv, as: S.spd().as, wep: P.wep, poly: P.inv.poly }; });
  assert.ok(v.left - a.left >= 0 && v.left - a.left < 120, `남은 시간 ${a.left}`); assert.equal(a.mhp, v.mhp); for (const k of ['atk', 'def', 'mv', 'as'] as const) assert.ok(Math.abs(a[k] - v[k]) < 1e-3, `${k} ${v[k]} → ${a[k]}`); assert.deepEqual(a.wep, v.raw.wep); assert.equal(a.poly, v.raw.inv.poly);
  const shown = (mid: string) => page.waitForFunction(m => { const { scene: s, S } = (window as any).__game; for (const o of S.mons) { o.x = o.sx = 4; o.y = o.sy = 4; } s.update(1 / 60); return s.formU?.o.visible && s.formU.mid === m && !s.me.o.visible; }, mid, { timeout: 180000 }); await shown(v.mid);
  const stick = v.raw.cls === 'archer' || v.raw.cls === 'mage', held = () => page.evaluate(() => { const u = (window as any).__game.scene.formU; return { stick: u.bow ? '활' : u.staff ? '지팡이' : '', wep: u.fw, face: !!u.fc }; }), h = await held(); assert.equal(h.stick, v.raw.cls === 'archer' ? '활' : v.raw.cls === 'mage' ? '지팡이' : ''); assert.equal(h.wep, v.raw.wep.id);
  await page.evaluate(() => { const { S } = (window as any).__game; S.P.wep = { id: S.P.wep.id === 'great' ? 'dagger' : 'great', e: 0, g: 0 }; }); const w2 = v.raw.wep.id === 'great' ? 'dagger' : 'great', base = v.mid.replace(/2$/, ''); await shown(stick || w2 === 'dagger' ? base : base + '2'); assert.equal((await held()).wep, w2);
  const nm = await page.evaluate(() => { (document.querySelector('.menu [data-v=skill]') as HTMLElement).click(); const { S } = (window as any).__game, li = [...document.querySelectorAll('#panel li')].filter(e => S.formList().some((f: any) => e.textContent!.includes(f.n))); return { n: li.length, all: S.formList().length, now: S.curForm().n, on: li.find(e => /변신 중/.test(e.textContent!))?.textContent ?? '', pic: li.filter(e => /url\(".+"\)/.test((e.querySelector('i.ic') as HTMLElement)?.style.background)).length }; }); assert.equal(nm.n, nm.all); assert.equal(nm.pic, nm.all); assert.ok(nm.on.includes(nm.now), JSON.stringify(nm));
  const d = await page.evaluate(() => { const { S, scene: s } = (window as any).__game; S.P.hp = 0; S.P.dead = 5; for (let i = 0; i < 90; i++) s.update(1 / 60); const r = { hero: s.me.o.visible, cur: s.me.cur, form: !!s.formU?.o.visible }; S.P.dead = 0; S.P.hp = S.maxHp(); return r; }); assert.deepEqual(d, { hero: true, cur: 'die', form: false }); await shown(stick || w2 === 'dagger' ? base : base + '2');
  const o = await page.evaluate(() => { const { S, scene: s } = (window as any).__game; S.untransform(); for (let i = 0; i < 90; i++) s.update(1 / 60); return { hero: s.me.o.visible, form: !!s.formU }; }); assert.deepEqual(o, { hero: true, form: false }); assert.deepEqual(errs, []); await page.context().close();
});
test('235 아직 없는 남자 엘프·남자 마법사는 어디서도 고를 수 없음: 직업 고르기에 단추가 없고, 저장에 적혀 있어도 여자 모습', async () => {
  const { page, errs } = await open(b, null, false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; await page.waitForSelector('.cpick', { timeout: 60000 }); const got = () => page.evaluate(() => performance.getEntriesByType('resource').map(r => [r.name.split('/').pop()!, Math.round((r as PerformanceResourceTiming).decodedBodySize / 1024)] as [string, number]));
  for (const [c, n] of [['knight', 2], ['lord', 2], ['archer', 0], ['mage', 0]] as const) { await page.evaluate(k => (document.querySelector(`[data-a="csel"][data-v="${k}"]`) as HTMLElement).click(), c); assert.equal(await page.locator('.cpick .sx button').count(), n, c); }
  const F = new Set(readdirSync(new globalThis.URL('../../src/assets/forms/', import.meta.url)).map(f => f.replace(/\.bin$/, ''))), L = await got(); console.log('받은 것', L.length, 'KB', L.reduce((n, [, k]) => n + k, 0));
  assert.deepEqual(L.filter(([n]) => [...F].some(f => n.startsWith(f + '-'))), [], '변신 몸은 변신할 때만 받음(첫 불러오기를 늘리지 않음)');
  assert.deepEqual(errs, []); await page.context().close();
});
test('239 활 모양: 엘프가 가방에서 롱보우로 바꾸면 이름·빠르기·든 활이 바뀌고, 더스트가 줆, 오류 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls: 'archer', dust: 100, wep: { id: 'rimeb', e: 3, g: 1 } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; await page.waitForFunction(() => !!(window as any).__game.scene.me?.bow, null, { timeout: 90000 });
  const r = await page.evaluate(async () => { const G = (window as any).__game, q = (s: string) => document.querySelector<HTMLElement>(s)!, k0 = G.scene.me.bow.kind; q('[data-a="p"][data-v="inv"]').click(); q('#panel [data-a="shape"][data-v="h"]').click(); return { k0, t: q('#panel').textContent!, dust: G.S.P.dust }; });
  assert.equal(r.k0, 'rimeb'); assert.equal(r.dust, 70); assert.ok(/할바른 프로스트 롱보우/.test(r.t) && /긴 활 [\d.]+초 · 특기 꿰뚫기/.test(r.t), r.t.slice(0, 400)); await page.waitForFunction(() => (window as any).__game.scene.me?.bow?.kind === 'rimeb~h', null, { timeout: 60000 }); assert.deepEqual(errs, []); await page.context().close();
});
test('240 변신 도감: 21종이 보이고, 돌려 보는 창에 변신 몸이 서며, 넘기고 닫으면 들판으로 돌아옴, 오류 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 120, cls: 'knight', wep: { id: 'silentb', e: 5, g: 2 }, fdx: { s: ['guard'], c: [], g: 0 } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; await page.waitForFunction(() => !!(window as any).__game.scene.MX, null, { timeout: 60000 });
  const t = await page.evaluate(() => { const q = (s: string) => document.querySelector<HTMLElement>(s)!; q('[data-a="p"][data-v="col"]').click(); q('[data-a="tab"][data-v="dex"]').click(); q('[data-a="dcat"][data-v="fdx"]').click(); return { n: document.querySelectorAll('#panel [data-a="fdv"]').length, t: q('#panel').textContent! }; }); assert.equal(t.n, 21); assert.ok(/변신 도감 1\/21/.test(t.t) && /기사 1\/5/.test(t.t), t.t.slice(0, 300));
  await page.evaluate(() => (document.querySelector('#panel [data-a="fdv"][data-v="1"]') as HTMLElement).click()); await page.waitForFunction(() => { const s = (window as any).__game.scene; return s.stageDrew === 2 && s.stgU?.o.visible; }, null, { timeout: 120000 }); const k = await page.evaluate(() => (window as any).__game.scene.stgU.key);
  await page.evaluate(() => (document.querySelector('#panel [data-a="fvn"][data-v="1"]') as HTMLElement).click()); await page.waitForFunction(k => { const s = (window as any).__game.scene; return s.stgU?.o.visible && s.stgU.key !== k; }, k, { timeout: 120000 });
  await page.evaluate(() => (document.querySelector('#panel [data-a="close"]') as HTMLElement).click()); await page.waitForFunction(() => { const s = (window as any).__game.scene; return !s.stage && !s.stgU && s.me.o.visible; }, null, { timeout: 30000 }); assert.deepEqual(errs, []); await page.context().close();
});
test('241 변신 전용 스킬: 변신하면 단추가 나타나 누르면 나가고, 풀면 사라지며, 다른 단추와 겹치지 않음, 오류 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 620, cls: 'mage', wep: { id: 'csmb', e: 5, g: 2 }, bufs: { form: 900 }, form: 'cosm' }), true, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return;
  const r = await page.evaluate(() => { const { S, hud } = (window as any).__game, { P } = S, h = S.mons.find((m: any) => m.key === 'reedg'); P.x = h.sx; P.y = h.sy; P.auto = false; S.mons.length = 0; const m = S.addInst('reedg', { ...h.d, hp: 1e9, atk: 0, spd: 0 }, P.x + 2, P.y); P.tgt = m; hud(); const b = document.getElementById('bForm')!, q = b.getBoundingClientRect(), lap = [...document.querySelectorAll<HTMLElement>('.sk,.qs,.atk,.zoom button')].filter(e => e !== b && !e.hidden && e.offsetWidth).filter(e => { const o = e.getBoundingClientRect(); return o.left < q.right - 1 && o.right > q.left + 1 && o.top < q.bottom - 1 && o.bottom > q.top + 1; }).length;
    const shown = !b.hidden && Math.min(q.width, q.height); b.click(); for (let i = 0; i < 30; i++) S.update(.05); hud(); const cd = P.scd.cosmic > 50, hit = m.hp < 1e9; P.bufs.form = 0; hud(); return { shown, lap, cd, hit, off: b.hidden }; });
  assert.ok(+r.shown >= 44, JSON.stringify(r)); assert.deepEqual([r.lap, r.cd, r.hit, r.off], [0, true, true, true]); await page.waitForTimeout(1500); assert.deepEqual(errs, []); await page.context().close();
});
test('238 무기 특기: 대검은 앞의 셋까지 베고 큰 반원이 보이며, 가방에 종류와 특기가 적힘, 오류 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, cls: 'knight', wep: { id: 'great', e: 5, g: 1 } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return;
  const r = await page.evaluate(() => { const { S } = (window as any).__game, { P } = S, h = S.mons.find((m: any) => m.key === 'leech'), seen: string[] = [], old = S.fx.push.bind(S.fx); P.x = h.sx; P.y = h.sy; P.auto = false; S.mons.length = 0; S.fx.push = (...f: any[]) => { for (const q of f) if (q.k === 'trait') seen.push(q.id); return old(...f); };
    const L = [0, 1, 2, 3].map(i => S.addInst('leech', { ...h.d, hp: 1e7, atk: 0, spd: 0 }, P.x + .9 + i * .5, P.y + (i % 2 ? .4 : 0))); let n = 0; for (let i = 0; i < 200; i++) { P.hp = S.maxHp(); P.tgt = L[0]; const h0 = L.map((m: any) => m.hp); S.update(.05); n = Math.max(n, L.filter((m: any, j: number) => m.hp < h0[j]).length); } return { n /* 한 번 휘둘러 함께 맞은 수 */, fx: [...new Set(seen)] }; });
  assert.ok(r.n >= 2 && r.n <= 3, JSON.stringify(r)); assert.deepEqual(r.fx, ['sweep']);
  const t = await page.evaluate(() => { const q = (s: string) => document.querySelector<HTMLElement>(s)!; q('[data-a="p"][data-v="inv"]').click(); q('#panel [data-a="tip"][data-v="trait"]').click(); return q('#panel').textContent!; }); assert.ok(/대검 [\d.]+초 · 특기 휩쓸기/.test(t) && /앞에 있는 적을 셋까지/.test(t), t.slice(0, 300)); assert.deepEqual(errs, []); await page.context().close();
});
test('236 레전드: 예전 변신 몸으로 나타나고, 이기면 기록·보상·도감 탭에 남으며, 끄면 안 나타나고, 떠날 때는 토벌 알림이 없음, 오류 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 120, cls: 'knight', wep: { id: 'silentb', e: 5, g: 2 }, arm: { id: 'flamep', e: 5, g: 2 } }), false, '?3d'); if (!await page.evaluate(() => !!(window as any).__game.scene.r)) return; await page.waitForFunction(() => !!(window as any).__game.scene.MX, null, { timeout: 60000 });
  await page.evaluate(() => { const w = window as any, G = w.__game, { S } = G; setInterval(() => { S.P.hp = S.maxHp(); S.P.dead = 0; }, 30); const h = S.mons.find((m: any) => m.d.z === 1 && !m.d.boss); S.P.x = h.sx; S.P.y = h.sy; S.P.auto = false; w.m = G.LG.legendCome(G.LG_BY.lg_star, { x: h.sx + 2, y: h.sy }); });
  await page.waitForFunction(() => { const w = window as any, u = w.__game.scene.mu.get(w.m); return u?.mid === 'astral' && !!u.ac.atk; }, null, { timeout: 60000 });
  await page.waitForFunction(() => /아스트랄 레인저/.test(document.getElementById('bossB')!.textContent!), null, { timeout: 20000 });
  const r = await page.evaluate(() => { const w = window as any, { S } = w.__game, g0 = S.P.gold; S.testHit(w.m, 1e12); return { n: S.P.lgd.n.star, gold: S.P.gold > g0, dex: Object.keys(S.P.dex).some((k: string) => k.startsWith('lg_')) }; }); assert.deepEqual(r, { n: 1, gold: true, dex: false });
  const t = await page.evaluate(() => { const q = (s: string) => document.querySelector<HTMLElement>(s)!; q('[data-a="p"][data-v="col"]').click(); q('[data-a="tab"][data-v="dex"]').click(); q('[data-a="dcat"][data-v="lgd"]').click(); const a = q('#panel').textContent!; q('[data-a="lgoff"]').click(); return { a, b: q('#panel').textContent!, off: (window as any).__game.S.P.lgd.off, saved: JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!).lgd, img: [...document.querySelectorAll<HTMLElement>('#panel .ic')].filter(e => /legend_/.test(e.style.background)).length }; });
  assert.ok(/레전드 1\/21/.test(t.a) && /격파 1/.test(t.a) && /기척/.test(t.a) && /만나지 않음/.test(t.b), t.a.slice(0, 200)); assert.ok(t.off && t.saved.n.star === 1 && t.saved.off === true && t.img >= 21, JSON.stringify([t.off, t.saved, t.img]));
  const e = await page.evaluate(async () => { const w = window as any, G = w.__game, { S } = G; (document.querySelector('#panel [data-a=close]') as HTMLElement).click(); S.P.lgd.off = false; S.P.lgd.m = 50; await new Promise(r => setTimeout(r, 4500)); w.m = G.LG.legendCome(G.LG_BY.lg_guard, { x: S.P.x + 2, y: S.P.y }); for (let i = 0; i < 60; i++) S.update(.05); await new Promise(r => setTimeout(r, 6000)); G.LG.LS.left = .01; for (let i = 0; i < 20; i++) S.update(.05); await new Promise(r => setTimeout(r, 4000)); return { gone: w.m.dead, kill: document.getElementById('bossB')!.className, n: S.P.lgd.n.guard }; }); assert.ok(e.gone && !/kill/.test(e.kill) && e.n === undefined, JSON.stringify(e)); assert.deepEqual(errs, []); await page.context().close();
});

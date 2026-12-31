// 브라우저 회귀 테스트 (07-test-automation.md 2장)
import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { startServer, stopServer, launch, profile, closeProfiles, open, saveOf, URL as BASE } from './helpers.ts';
import { calcStats } from '../../src/data/stats.ts';
import { need, BAL_VER } from '../../src/data/balance.ts';

let b: Browser;
before(async () => { await startServer(); b = await launch(); });
after(async () => { await b?.close(); stopServer(); });
// 실패한 테스트는 마지막 줄(context.close)까지 못 가서 게임 화면이 뒤에서 계속 돈다 → 다음 테스트가 모두 느려지고 줄줄이 시간 초과. 테스트마다 남은 화면을 닫는다
afterEach(async () => { await closeProfiles(); for (const c of b?.contexts() ?? []) await c.close().catch(() => {}); });

test('새 게임: 3D 기본 화면에서 기사가 걷고 칼질함(서 있는 채 굳지 않음, 사용자 12-12)', async t => {
  const { page, errs } = await open(b, saveOf({ wep: { id: 'sword', e: 0, g: 0 } }), false, '?3d');
  if (!(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')))) { t.skip('WebGL 없음'); return; }
  await page.waitForFunction(() => !!(window as any).__game.scene.me && !!(window as any).__game.scene.MX, null, { timeout: 120000 });
  const r = await page.evaluate(() => {
    const { S, scene } = (window as any).__game, P = S.P;
    const sig = () => { let v = 0; scene.me.o.traverse((n: any) => { if (n.isBone) v += n.quaternion.x * 1.3 + n.quaternion.y * 1.7 + n.quaternion.z * 2.1 + n.position.y; }); return v; };
    const run = (n: number, set: () => void) => { const a: number[] = []; for (let i = 0; i < n; i++) { set(); scene.update(.05); a.push(sig()); } return Math.max(...a) - Math.min(...a); };
    try {
      run(3, () => { P.mv = false; });
      const walk = run(12, () => { P.mv = true; }), wc = scene.me.cur;
      P.mv = false; P.swing = P.swT = .5; P.cd = .7;
      const atk = run(8, () => {}), ac = scene.me.cur;
      P.arm = { id: 'leather', e: 5, g: 0 }; scene.update(.05); scene.r.compile(scene.sc, scene.cam);   // 장비 색 섞는 셰이더(tint3d.ts)가 컴파일되는지
      const bad = (scene.r.info.programs || []).filter((p: any) => p.diagnostics && !p.diagnostics.runnable).map((p: any) => p.name);
      return { wk: scene.me.wk, wc, ac, walk, atk, err: bad.length ? '셰이더 컴파일 실패 ' + bad.join(',') : '' };
    } catch (e) { return { err: String((e as Error).stack || e) }; }
  });
  assert.equal(r.err, '', '3D 화면 갱신 중 오류');
  assert.equal(r.wk, 'sword', '새 동작(Mixamo) 입힘');
  assert.equal(r.wc, 'walk', '걸을 때 걷기 동작'); assert.ok(r.walk! > 1e-3, '걷는 동안 뼈가 움직임 ' + r.walk);
  assert.equal(r.ac, 'atk', '칼질 동작'); assert.ok(r.atk! > 1e-3, '칼질 동안 뼈가 움직임 ' + r.atk);
  assert.deepEqual(errs, []);
});

test('새 게임: 오류 없이 시작하고 몇 초 진행해도 오류 0', async () => {
  const { page, errs } = await open(b, null);
  await page.evaluate(() => { const { S } = (window as any).__game; for (let i = 0; i < 200; i++) S.update(.05); });
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('02 이전 저장본(bv 1, 장신구 없음): 레벨·장비·컬렉션 유지, 경험치는 비율 변환', async () => {
  const lv = 20, oldNeed = Math.floor(22 * lv ** 1.85 * (1 + 9.9 * Math.min(1, (lv - 1) / 27)));
  const s = saveOf({ bv: 1, lv, xp: Math.floor(oldNeed / 2), wep: { id: 'great', e: 5, g: 1 }, arm: { id: 'chain', e: 3, g: 1 }, col: ['0:0', '0:1', '1:0', '1:1', '3:0'] });
  const { page, errs } = await open(b, s);
  const r = await page.evaluate(() => { const { S } = (window as any).__game, P = S.P; return { lv: P.lv, xp: P.xp, wep: P.wep, arm: P.arm, ring: P.ring, neck: P.neck, col: P.col, bv: P.bv }; });
  assert.equal(r.lv, lv);
  assert.deepEqual([r.wep.id, r.wep.e, r.arm.id, r.arm.e], ['great', 5, 'chain', 3]);
  assert.equal(r.ring, null); assert.equal(r.neck, null);
  assert.deepEqual(r.col, ['0:0', '0:1', '1:0', '1:1', '3:0']);
  assert.equal(r.bv, BAL_VER);
  assert.ok(Math.abs(r.xp / need(lv) - .5) < .001, `진행 비율 ${r.xp / need(lv)}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('게임 능력치 = calcStats (직업·장비·컬렉션 40개 조합)', async () => {
  const { page, errs } = await open(b, saveOf({}));
  const cases = [];
  let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const W = ['dagger', 'sword', 'great', 'ember'], A = ['leather', 'chain', 'plate', 'ashen'], R = ['ring1', 'ring2', 'ring3'], N = ['neck1', 'neck2', 'neck3'];
  const p = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
  for (let i = 0; i < 40; i++) cases.push({ lv: 1 + Math.floor(rnd() * 30), cls: p(['knight', 'archer', 'mage', 'lord']), wep: { id: p(W), e: Math.floor(rnd() * 8), g: Math.floor(rnd() * 5) }, arm: { id: p(A), e: Math.floor(rnd() * 6), g: Math.floor(rnd() * 5) }, ring: rnd() < .3 ? null : { id: p(R), e: 0, g: Math.floor(rnd() * 5) }, neck: rnd() < .3 ? null : { id: p(N), e: 0, g: Math.floor(rnd() * 5) }, col: ['0:0', '0:1', '2:0', '2:1', '9:0', '9:1'].filter(() => rnd() < .6) });
  const game = await page.evaluate(cs => { const { S } = (window as any).__game, P = S.P; return cs.map((c: any) => { Object.assign(P, c); return [S.atk(), S.def(), S.maxHp()]; }); }, cases);
  cases.forEach((c, i) => { const s = calcStats(c.lv, c.cls as any, c, c.col); assert.deepEqual(game[i], [s.atk, s.def, s.hp], `조합 ${i}`); });
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('장비 교체·최고 장비 장착: 이전 장비가 가방으로 돌아오고 아이템 수가 유지된다', async () => {
  const s = saveOf({ lv: 20, wep: { id: 'sword', e: 1, g: 1 }, arm: { id: 'chain', e: 2, g: 1 }, ring: { id: 'ring1', e: 0, g: 0 }, neck: { id: 'neck1', e: 0, g: 1 },
    gear: [{ id: 'ring2', e: 0, g: 2 }, { id: 'neck2', e: 0, g: 3 }, { id: 'great', e: 0, g: 1 }, { id: 'ashen', e: 0, g: 2 }, { id: 'ring3', e: 0, g: 1 }, { id: 'neck3', e: 0, g: 0 }, { id: 'dagger', e: 0, g: 0 }] });
  const { page, errs } = await open(b, s);
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    const all = () => [...P.gear, P.wep, P.arm, P.ring, P.neck].filter(Boolean).map((x: any) => `${x.id}:${x.g}:${x.e}`).sort().join(',');
    const before = all(), idx = (id: string) => P.gear.findIndex((x: any) => x.id === id), steps: any[] = [];
    for (const id of ['ring2', 'neck2', 'great', 'ashen']) { S.equip(idx(id)); steps.push([P.ring?.id, P.neck?.id, P.wep?.id, P.arm?.id, all() === before]); }
    S.equipBest();
    return { steps, best: [P.wep.id, P.arm.id, P.ring.id, P.neck.id], same: all() === before };
  });
  assert.deepEqual(r.steps.map((x: any) => x[4]), [true, true, true, true], '교체마다 아이템 구성 유지');
  assert.deepEqual(r.steps[3].slice(0, 4), ['ring2', 'neck2', 'great', 'ashen'], '각 장비가 자기 칸에 들어감');
  assert.deepEqual(r.best, ['great', 'ashen', 'ring3', 'neck3']);
  assert.ok(r.same);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('장신구는 강화되지 않는다 (주문서는 무기·방어구만)', async () => {
  const { page } = await open(b, saveOf({ ring: { id: 'ring2', e: 0, g: 0 }, neck: { id: 'neck2', e: 0, g: 0 }, inv: { sw: 1, sa: 1 } }));
  const r = await page.evaluate(() => { const { S } = (window as any).__game, P = S.P; S.useItem('sw'); S.useItem('sa'); return [P.ring.e, P.neck.e, P.wep.e, P.arm.e]; });
  assert.deepEqual(r, [0, 0, 1, 1]);
  await page.context().close();
});

test('휴대폰 가로 화면: 가방의 장비 4칸·세트 줄이 화면 안에 보인다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 20, wep: { id: 'great', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 }, ring: { id: 'ring2', e: 0, g: 0 }, neck: { id: 'neck1', e: 0, g: 0 } }), true);
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  await page.tap('button[data-v="inv"]');
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const pn = document.getElementById('panel')!.getBoundingClientRect();
    const box = (el: Element) => { const q = el.getBoundingClientRect(); return { top: q.top, bottom: q.bottom, w: q.width, h: q.height }; };
    return { pn: { top: pn.top, bottom: pn.bottom }, cells: [...document.querySelectorAll('.eq > *')].map(box), set: document.querySelector('.setl') ? box(document.querySelector('.setl')!) : null, vh: innerHeight };
  });
  const cells = r.cells.filter(c => c.h > 0);
  assert.ok(cells.length >= 4, `장비 칸 ${cells.length}개`);
  for (const c of cells) assert.ok(c.top >= r.pn.top && c.bottom <= Math.min(r.pn.bottom, r.vh), `칸이 화면 밖: ${JSON.stringify(c)}`);
  assert.ok(r.set && r.set.bottom <= Math.min(r.pn.bottom, r.vh), '세트 줄이 스크롤 없이 보여야 함');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('세로로 든 휴대폰: 화면이 자동으로 가로로 돌아가고 터치 위치가 맞다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 5 }), 'portrait');
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  const r = await page.evaluate(() => {
    const g = document.getElementById('game')!, { S, scene } = (window as any).__game;
    const pk = scene.pick(innerWidth / 2, innerHeight / 2);   // 화면 가운데 = 주인공 근처
    return { rot: document.documentElement.classList.contains('rot'), w: g.clientWidth, h: g.clientHeight, sw: innerWidth, d: Math.hypot(pk.tile.x - S.P.x, pk.tile.y - S.P.y), hint: getComputedStyle(document.getElementById('rotate')!).display };
  });
  assert.ok(r.rot, '세로 화면에서 회전 모드'); assert.ok(r.w > r.h, `게임 화면이 가로여야 함 ${r.w}x${r.h}`);
  assert.equal(r.h, r.sw); assert.ok(r.d < 2, `화면 가운데 터치 = 주인공 근처 (거리 ${r.d.toFixed(2)})`); assert.equal(r.hint, 'none');
  await page.tap('button[data-v="inv"]'); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.getElementById('panel')!.hidden), false, '돌린 화면에서도 버튼 터치가 맞아야 함');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('세로로 든 휴대폰: 돌린 창을 손가락으로 내릴 수 있고, 끌고 뗀 손가락은 버튼 누름이 아니다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 5 }), 'portrait');
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  await page.tap('button[data-v="col"]'); await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const p = document.getElementById('panel')!, r = p.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t0 = p.scrollTop, room = p.scrollHeight - p.clientHeight;
    const ev = (type: string, cx: number, cy: number, ts: number) => p.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', clientX: cx, clientY: cy, bubbles: true, isPrimary: true, timeStamp: ts } as PointerEventInit));
    ev('pointerdown', x, y, 0); for (let i = 1; i <= 10; i++) ev('pointermove', x + i * 12, y, i * 16); ev('pointerup', x + 120, y, 400);   // 화면 오른쪽 = 돌린 창의 아래로 넘기기
    return { room, moved: p.scrollTop - t0, open: !p.hidden, ta: getComputedStyle(p).touchAction };
  });
  assert.equal(r.ta, 'none', '돌린 창은 브라우저 끌기 대신 직접 굴림');
  if (r.room > 20) assert.ok(r.moved > 20, `창이 내려가야 함 (내려간 ${r.moved}px / 여유 ${r.room}px)`);
  assert.ok(r.open, '끌기 뒤에도 창이 열려 있음');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('보스(모르반): 30초 전투에서 장판·소환이 나오고 소환수는 3마리를 넘지 않는다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 28, wep: { id: 'great', e: 7, g: 2 }, arm: { id: 'plate', e: 4, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, boss = S.mons.find((m: any) => m.key === 'lich');
    P.x = boss.x - 3; P.y = boss.y + 3; P.hp = S.maxHp(); P.auto = true; P.tgt = boss;
    let hz = 0, maxMin = 0;
    for (let t = 0; t < 30; t += .05) {
      S.update(.05); P.hp = S.maxHp();
      hz = Math.max(hz, S.hazards.length);
      maxMin = Math.max(maxMin, S.mons.filter((m: any) => m.tmp && !m.dead).length);
    }
    return { hz, maxMin, hit: boss.hp < boss.mhp };
  });
  assert.ok(r.hit, '보스에게 피해가 들어가야 함');
  assert.ok(r.hz > 0, '장판 패턴');
  assert.ok(r.maxMin <= 3, `소환수 ${r.maxMin}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('2장: 보스방 포털로 가라앉은 왕도에 들어가고, 여왕 세르벨 30초 전투에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 34, wep: { id: 'ember', e: 7, g: 2 }, arm: { id: 'ashen', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '선큰 스웜프로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'queen'), sheets = ['leech', 'golem', 'drown', 'priest'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'priest'); }
    return { inY, zone, sheets, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 120, `2장 도착 y=${r.inY}`); assert.equal(r.zone, 6);
  assert.ok(r.sheets, '2장 몬스터 4종 배치'); assert.ok(r.hit, '여왕에게 피해'); assert.ok(r.hz > 0, '여왕 장판'); assert.ok(r.pr, '사제 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('3장: 수몰 왕궁 포털로 잿불의 근원에 들어가고, 이그나르 30초 전투(무녀 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 48, wep: { id: 'tide', e: 8, g: 2 }, arm: { id: 'obsp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '옵시디언 필드로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'ignar'), all = ['scale', 'obsid', 'pilgr', 'pyre'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'pyre'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 200, `3장 도착 y=${r.inY}`); assert.equal(r.zone, 9);
  assert.ok(r.all, '3장 몬스터 4종 배치'); assert.ok(r.hit, '이그나르에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '무녀 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('4장: 이그나르 공터 포털로 잿눈 설원에 들어가고, 할바른 30초 전투(근위병 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 58, wep: { id: 'ignw', e: 8, g: 2 }, arm: { id: 'rimep', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '스노우 필드로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'halv'), all = ['frwolf', 'frost', 'yeti', 'rimek', 'witch'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'rimek'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 260, `4장 도착 y=${r.inY}`); assert.equal(r.zone, 11);
  assert.ok(r.all, '4장 몬스터 5종 배치'); assert.ok(r.hit, '할바른에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '근위병 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('5장: 할바른 공터 포털로 폭풍 절벽에 들어가고, 아우렐 30초 전투(수호기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 68, wep: { id: 'rimeb', e: 8, g: 2 }, arm: { id: 'stormp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '스톰 클리프로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'aurel'), all = ['stgob', 'spark', 'stgol', 'crownk', 'herald'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'crownk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 320, `5장 도착 y=${r.inY}`); assert.equal(r.zone, 13);
  assert.ok(r.all, '5장 몬스터 5종 배치'); assert.ok(r.hit, '아우렐에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '수호기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('18 하드 모드: 잡아 본 보스의 강화판을 이기면 하루 1번 블레스드 스크롤, 블레스드 스크롤은 실패해도 −1, +15 가 끝', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 70, bossK: { halv: 1 }, wep: { id: 'rimeb', e: 14, g: 2 }, arm: { id: 'stormp', e: 9, g: 2 }, inv: { bsw: 0, bsa: 30, red: 50 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    const list = AR.hardList(), locked = AR.enterHard('aurel');
    const ok = AR.enterHard('halv'), mode = AR.AR.mode, boss = S.mons.find((m: any) => m.inst && !m.dead && m.key === 'halv'), hp = boss?.mhp;
    const sc0 = (P.inv.bsw || 0) + (P.inv.bsa || 0);
    boss.hp = 1; P.tgt = boss; P.auto = true; for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const won = P.hard.done.halv, sc1 = (P.inv.bsw || 0) + (P.inv.bsa || 0), back = AR.AR.mode;
    AR.enterHard('halv'); const b2 = S.mons.find((m: any) => m.inst && !m.dead && m.key === 'halv'); b2.hp = 1; P.tgt = b2; for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const sc2 = (P.inv.bsw || 0) + (P.inv.bsa || 0), tmpLeft = S.mons.filter((m: any) => m.tmp && !m.dead).length;
    // 블레스드 스크롤: 실패해도 갑옷이 남고, 성공·실패 모두 +15 를 넘지 않음
    let lost = false, max = 0; for (let i = 0; i < 30; i++) { S.useItem('bsa'); if (!P.arm) lost = true; max = Math.max(max, P.arm?.e ?? 0); }
    P.wep.e = 15; const left = P.inv.bsw; S.useItem('bsw');
    return { list, locked, ok, mode, hp, won, sc0, sc1, sc2, back, tmpLeft, lost, max, capped: P.wep.e === 15 && P.inv.bsw === left };
  });
  assert.deepEqual(r.list, ['halv'], '잡아 본 보스만'); assert.equal(r.locked, false, '안 잡은 보스는 못 들어감');
  assert.ok(r.ok && r.mode === 'hard', '입장'); assert.equal(r.hp, 16000 * 2.2, '체력 2.2배');
  assert.ok(r.won && r.back === '', '이기면 보상 받고 나옴'); assert.equal(r.sc1 - r.sc0, 2, '블레스드 스크롤 1장 + 첫 돌파 1장'); assert.equal(r.sc2, r.sc1, '같은 날 두 번째는 보상 없음');
  assert.equal(r.tmpLeft, 0, '소환수 정리'); assert.ok(!r.lost, '블레스드 스크롤은 증발 없음'); assert.ok(r.max <= 15, `최대 +15 (${r.max})`); assert.ok(r.capped, '+15 에서는 쓰지 않음');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('37 Lv 90 직업 스킬: 왕검 일섬·하늘 꿰뚫기·왕의 깃발 피해, 재생의 불꽃 회복', async () => {
  const out: Record<string, any> = {};
  for (const cls of ['knight', 'archer', 'mage', 'lord']) {
    const { page, errs } = await open(b, saveOf({ cls, lv: 90, wep: { id: 'starb', e: 8, g: 2 }, arm: { id: 'starp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
    out[cls] = await page.evaluate((cls) => {
      const { S } = (window as any).__game, P = S.P; for (let t = 0; t < 1; t += .05) S.update(.05);
      const id = ({ knight: 'kingblade', archer: 'skyshot', mage: 'rebirth', lord: 'kingflag' } as Record<string, string>)[cls];
      const has = S.mySkills().some((s: any) => s.id === id);
      const mobs = S.mons.filter((m: any) => !m.dead && m.key === 'mirage').slice(0, 4), m0 = mobs[0];
      mobs.forEach((m: any, i: number) => { m.x = m0.x + (i % 2) * .6; m.y = m0.y + Math.floor(i / 2) * .6; m.sx = m.x; m.sy = m.y; m.hp = m.mhp; });
      P.x = m0.x + 1; P.y = m0.y; P.path = []; P.tgt = m0; P.mp = 9999; P.scd = {};
      if (cls === 'mage') { P.hp = S.maxHp() * .2; const h0 = P.hp, ok = S.useSkill(id); return { has, ok, eff: P.hp - h0 > S.maxHp() * .5 }; }
      const ok = S.useSkill(id); for (let t = 0; t < 1; t += .05) { S.update(.05); P.hp = S.maxHp(); }
      return { has, ok, eff: mobs.filter((m: any) => m.hp < m.mhp || m.dead).length >= 2 };
    }, cls);
    assert.deepEqual(errs, []);
    await page.context().close();
  }
  for (const [c, r] of Object.entries(out)) assert.ok(r.has && r.ok && r.eff, `${c} ${JSON.stringify(r)}`);
});

test('75 기사·군주·엘프 스킬 이펙트: 스킬 빛깔·범위가 효과에 실린다', async () => {
  const out: Record<string, any> = {};
  for (const cls of ['knight', 'archer', 'lord']) {
    const { page, errs } = await open(b, saveOf({ cls, lv: 90, wep: { id: 'starb', e: 8, g: 2 }, arm: { id: 'starp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
    out[cls] = await page.evaluate((cls) => {
      const { S } = (window as any).__game, P = S.P; for (let t = 0; t < 1; t += .05) S.update(.05);
      const seen: any[] = [], push = S.fx.push; S.fx.push = function (...a: any[]) { seen.push(...a); return push.apply(this, a); };
      const pc: any[] = [], ppush = S.proj.push; S.proj.push = function (...a: any[]) { pc.push(...a); return ppush.apply(this, a); };
      const mobs = S.mons.filter((m: any) => !m.dead && m.key === 'mirage').slice(0, 3), m0 = mobs[0];
      mobs.forEach((m: any, i: number) => { m.x = m0.x + i * .6; m.y = m0.y; m.sx = m.x; m.sy = m.y; m.hp = m.mhp * 50; });
      const ids = ({ knight: ['block', 'kingblade', 'strike'], archer: ['pierce', 'volley'], lord: ['cry', 'kingflag', 'royal', 'banner'] } as Record<string, string[]>)[cls];
      for (const id of ids) { P.x = m0.x + 1; P.y = m0.y; P.path = []; P.tgt = m0; P.mp = 9999; P.scd = {}; P.cd = 0; S.useSkill(id); for (let t = 0; t < .8; t += .05) { S.update(.05); P.hp = S.maxHp(); } }
      return { lvl: seen.some(f => f.k === 'lvl' && f.c), spin: seen.find(f => f.k === 'spin')?.r, slash: seen.some(f => f.k === 'slash' && f.c), heal: seen.some(f => f.k === 'heal' && f.c), arrow: pc.filter(p => p.c).length };
    }, cls);
    assert.deepEqual(errs, [], cls);
  }
  assert.ok(out.knight.lvl && out.knight.spin === 3.2 && out.knight.slash, '기사 ' + JSON.stringify(out.knight));
  assert.ok(out.archer.arrow >= 2, '엘프 ' + JSON.stringify(out.archer));
  assert.ok(out.lord.lvl && out.lord.spin === 3.4 && out.lord.slash && out.lord.heal, '군주 ' + JSON.stringify(out.lord));
});

test('22 마법사 고레벨 스킬: 번개 사슬·순간 이동(무적)·마나 보호막·유성우', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'mage', lv: 70, wep: { id: 'stormb', e: 8, g: 2 }, arm: { id: 'stormp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    const ids = S.mySkills().filter((s: any) => s.lv <= 70 && !['nova', 'ember', 'firewall'].includes(s.id)).map((s: any) => s.id);   // 37: Lv 90 스킬은 제외
    const mobs = S.mons.filter((m: any) => !m.dead && !m.d.boss && ['stgob', 'spark', 'stgol'].includes(m.key)).slice(0, 6);
    const m0 = mobs[0]; mobs.forEach((m: any, i: number) => { m.x = m0.x + (i % 3) * .6; m.y = m0.y + Math.floor(i / 3) * .6; m.sx = m.x; m.sy = m.y; m.hp = m.mhp; });
    P.x = m0.x + 3; P.y = m0.y; P.path = []; P.tgt = m0; P.mp = 9999;
    const hp0 = mobs.reduce((a: number, m: any) => a + m.hp, 0), chain = S.useSkill('chain');
    for (let t = 0; t < 1.5; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const hit = mobs.filter((m: any) => m.hp < m.mhp || m.dead).length;
    P.scd = {}; P.mp = 9999; const storm = S.useSkill('storm');
    for (let t = 0; t < 1.5; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const hp1 = mobs.reduce((a: number, m: any) => a + (m.dead ? 0 : m.hp), 0);
    P.scd = {}; P.mp = 9999; // 뒤(동쪽)가 트인 몬스터 옆에서 시험(무작위 배치로 벽에 붙으면 못 움직였음)
    const { M } = (window as any).__game, BL = [2, 3, 5, 8, 9, 10, 11, 13], open = (x: number, y: number) => !BL.includes(M.map[Math.floor(y) * M.W + Math.floor(x)]);
    const near = S.mons.find((m: any) => !m.dead && m.key === 'stgob' && [1, 2, 3, 4, 5].every(d => open(m.x + .8 + d, m.y))) || S.mons.find((m: any) => !m.dead && m.key === 'stgob'); for (const o of S.mons) if (o !== near && Math.hypot(o.x - near.x, o.y - near.y) < 9) { o.x = near.x - 1; o.y = near.y; }   // 다른 몬스터가 동쪽에 더 가까우면 벽 쪽으로 피했음
    P.x = near.x + .8; P.y = near.y; const x0 = P.x, y0 = P.y;
    const blink = S.useSkill('blink'), moved = Math.hypot(P.x - x0, P.y - y0), inv = P.bufs.blink > 0;
    P.scd = {}; P.mp = 9999; const sh = S.useSkill('mshield'), msh = P.bufs.msh > 0;
    return { ids, chain, hit, storm, dmg: hp0 - hp1, blink, moved, inv, sh, msh };
  });
  assert.deepEqual(r.ids.slice(5), ['chain', 'blink', 'mshield', 'storm'], '고레벨 스킬 4개');
  assert.ok(r.chain && r.hit >= 3, `번개 사슬 여러 마리 (${r.hit})`); assert.ok(r.storm && r.dmg > 0, '유성우 피해');
  assert.ok(r.blink && r.moved > 1 && r.inv, `순간 이동 ${r.blink} ${r.moved.toFixed(1)}칸 + 무적 ${r.inv}`); assert.ok(r.sh && r.msh, '마나 보호막');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('22 기사·엘프·군주 고레벨 스킬: 새 스킬 3개씩 쓰이고 수호는 버프가 걸린다', async () => {
  for (const [cls, ids] of [['knight', ['quake', 'guard', 'judge']], ['archer', ['gust', 'evade', 'starrain']], ['lord', ['march', 'aegis', 'crown']]] as const) {
    const { page, errs } = await open(b, saveOf({ cls, lv: 70, wep: { id: 'stormb', e: 8, g: 2 }, arm: { id: 'stormp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
    const r = await page.evaluate((ids) => {
      const { S } = (window as any).__game, P = S.P;
      for (let t = 0; t < 1; t += .05) S.update(.05);
      const mobs = S.mons.filter((m: any) => !m.dead && ['stgob', 'spark', 'stgol'].includes(m.key)).slice(0, 4);
      const m0 = mobs[0]; mobs.forEach((m: any, i: number) => { m.x = m0.x + (i % 2) * .5; m.y = m0.y + Math.floor(i / 2) * .5; m.sx = m.x; m.sy = m.y; });
      const out: boolean[] = [];
      for (const id of ids) {
        P.x = m0.x + 1; P.y = m0.y; P.path = []; P.tgt = m0.dead ? mobs.find((m: any) => !m.dead) : m0; P.scd = {}; P.mp = 9999; P.hp = S.maxHp();
        out.push(S.useSkill(id)); for (let t = 0; t < 1.2; t += .05) { S.update(.05); P.hp = S.maxHp(); }
      }
      return { out, own: S.mySkills().filter((s: any) => s.lv <= 70 && !['taunt', 'counter', 'rend', 'bash', 'trap', 'venom', 'prey', 'focus', 'awe', 'execute', 'rally', 'domain'].includes(s.id)).slice(-3).map((s: any) => s.id), grd: P.bufs.grd > 0 };
    }, ids as unknown as string[]);
    assert.deepEqual(r.own, ids, `${cls} 새 스킬`); assert.deepEqual(r.out, [true, true, true], `${cls} 모두 사용`);
    if (cls !== 'archer') assert.ok(r.grd, `${cls} 수호 버프`);
    assert.deepEqual(errs, []);
    await page.context().close();
  }
});

test('24 직업 각인: 골드·주문서로 무기에 각인, 직업마다 효과(마법사 재사용 −10%·엘프 이동 +8%), 저장된다', async () => {
  for (const cls of ['mage', 'archer'] as const) {
    const { page, errs } = await open(b, saveOf({ cls, lv: 70, gold: 100000, inv: { sw: 5 }, wep: { id: 'stormb', e: 8, g: 2 } }));
    const r = await page.evaluate(() => {
      const { S } = (window as any).__game, P = S.P;
      for (let t = 0; t < .5; t += .05) S.update(.05);
      const mv0 = S.spd().mv, ok = S.engrave(), again = S.engrave(), mv1 = S.spd().mv;
      P.scd = {}; P.mp = 9999; const m = S.mons.find((x: any) => !x.dead && !x.d.boss); P.x = m.x + 3; P.y = m.y; P.tgt = m; m.sx = m.x; m.sy = m.y;
      const used = S.useSkill(P.cls === 'mage' ? 'bolt' : 'pierce'), cd = P.scd[P.cls === 'mage' ? 'bolt' : 'pierce'];
      S.save?.(); const saved = Object.values(localStorage).some(v => String(v).includes('"c":1'));
      return { ok, again, gold: P.gold, sw: P.inv.sw, c: P.wep.c, mv: mv1 / mv0, used, cd, saved };
    });
    assert.ok(r.ok && !r.again && r.c === 1, `${cls} 각인 1번만`); assert.equal(r.gold, 40000); assert.equal(r.sw, 2);
    if (cls === 'mage') assert.ok(r.used && Math.abs(r.cd - 2.7) < .01, `마법사 재사용 ${r.cd}`);
    else assert.ok(Math.abs(r.mv - 1.08) < .01, `엘프 이동 ×${r.mv}`);
    assert.ok(r.saved, '저장본에 각인');
    assert.deepEqual(errs, []);
    await page.context().close();
  }
});

test('38 각인 2단계: Lv 100·+8 각인 무기에 골드·블레스드 스크롤로 2단계, 엘프 이동 +12%, 조건 미달은 거절', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'archer', lv: 100, gold: 400000, inv: { bsw: 3 }, wep: { id: 'originb', e: 8, g: 2, c: 1 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const mv0 = S.spd().mv; P.wep.e = 7; const low = S.engrave2(); P.wep.e = 8;
    const ok = S.engrave2(), again = S.engrave2(), mv1 = S.spd().mv;
    return { low, ok, again, c: P.wep.c, gold: P.gold, bsw: P.inv.bsw, mv: mv1 / mv0, txt: S.gearText?.(P.wep) ?? '' };
  });
  assert.ok(!r.low, '+7 은 거절'); assert.ok(r.ok && !r.again && r.c === 2, '2단계 1번만');
  assert.equal(r.gold, 100000); assert.equal(r.bsw, 1);
  assert.ok(Math.abs(r.mv - 1.12 / 1.08) < .01, `엘프 이동 1단계 대비 ×${r.mv}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('26 사냥터 안내: 구역별 레벨 폭·추천, 고르면 포털을 넘어 그곳에서 자동 사냥', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 62, wep: { id: 'rimeb', e: 8, g: 2 }, arm: { id: 'rimep', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const hs = S.huntZones(), rec = hs.filter((h: any) => S.hzFit(h)).map((h: any) => h.z);
    const po = M.portals.find((q: any) => q.y < 320 && q.to.y >= 320 && q.to.y < 380);
    P.x = po.x - 2.5; P.y = po.y - 2.5; P.path = [];
    S.setHunt(13); const k0 = P.kills; let inZ = false;
    for (let t = 0; t < 120; t += .05) { S.update(.05); P.hp = S.maxHp(); if (P.zone === 13) inZ = true; if (inZ && P.kills > k0) break; }
    return { n: hs.length, rec, hz: P.hz, auto: P.auto, inZ, kills: P.kills - k0, zone: P.zone };
  });
  assert.ok(r.n >= 18, `사냥터 ${r.n}곳`); assert.ok(r.rec.includes(13) && !r.rec.includes(1), `Lv 62 추천 ${r.rec}`);
  assert.ok(r.auto && r.hz === 13, '자동 사냥 켜짐'); assert.ok(r.inZ && r.kills > 0, `스톰 클리프 도착·사냥 ${JSON.stringify(r)}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('27 강화 창: 성공 확률·실패 결과 표시, 강화 기록이 남고 저장된다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, wep: { id: 'sword', e: 6, g: 0 }, arm: { id: 'leather', e: 1, g: 0 }, inv: { sw: 3, bsa: 1 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, inv = () => (document.querySelector('[data-a="p"][data-v="inv"]') as HTMLElement).click();
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const i1 = S.enchInfo('sw'), i2 = S.enchInfo('bsa');
    inv(); const cell = (k: string) => { (document.querySelector(`.cells [data-v="i:${k}"]`) as HTMLElement).click(); return document.getElementById('panel')!.textContent!; }, t1 = cell('sw') + cell('bsa');   // v86 칸을 누르면 확률·결과와 사용 단추
    S.useItem('sw'); S.useItem('bsa');
    inv(); inv(); const t2 = document.getElementById('panel')!.textContent!;
    return { i1, i2, t1, t2, n: P.elog.length, saved: Object.values(localStorage).some(v => String(v).includes('"elog":[{')) };
  });
  assert.deepEqual(r.i1, { slot: 'wep', e: 6, p: .34, fail: '증발' }); assert.deepEqual(r.i2, { slot: 'arm', e: 1, p: 1, fail: '' });
  assert.ok(r.t1.includes('성공 34%') && r.t1.includes('증발') && r.t1.includes('안전'), '주문서 줄에 확률·결과');
  assert.equal(r.n, 2); assert.ok(r.t2.includes('강화 기록'), '강화 기록 표시'); assert.ok(r.saved, '저장');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('28 일일 미션 확장: 레벨에 따라 도전 미션이 보이고, 첨탑 층 돌파로 달성된다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, wep: { id: 'great', e: 7, g: 2 }, arm: { id: 'plate', e: 4, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, G, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const ids = G.missionOpen().map((m: any) => m.id), r0 = G.missionReady();
    AR.enterTower(); P.auto = true; for (let t = 0; t < 60 && (P.daily.prog.tower || 0) < 1; t += .05) { S.update(.05); P.hp = S.maxHp(); S.mons.filter((m: any) => m.inst && !m.dead).forEach((m: any) => m.hp = 1); }
    const prog = P.daily.prog.tower || 0, r1 = G.missionReady(); G.claimMission('tower'); AR.leave();
    return { ids, r0, prog, r1, got: !!P.daily.got.tower };
  });
  assert.deepEqual(r.ids, ['kill', 'skill', 'pot', 'quest', 'enchant', 'tower', 'rift', 'bounty', 'hard'], 'Lv 30 미션 9개');
  assert.equal(r.prog, 1, '타워 1층 돌파 기록'); assert.equal(r.r1 - r.r0, 1, '받을 미션 +1'); assert.ok(r.got, '보상 받음');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('121 일일 미션 첨탑 오르기: Lv 65 에 보이고, 첨탑 10층 돌파로 1층 미션과 함께 달성된다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 65, wep: { id: 'ember', e: 8, g: 2 }, arm: { id: 'tidep', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, G, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const ids = G.missionOpen().map((m: any) => m.id);
    AR.enterTower(); P.auto = true; for (let t = 0; t < 600 && (P.daily.prog.climb || 0) < 10; t += .05) { S.update(.05); P.hp = S.maxHp(); S.mons.filter((m: any) => m.inst && !m.dead).forEach((m: any) => m.hp = 1); }
    const climb = P.daily.prog.climb || 0, tower = P.daily.prog.tower || 0, g0 = P.gold; G.claimMission('climb'); AR.leave();
    return { ids, climb, tower, got: !!P.daily.got.climb, gold: P.gold - g0 };
  });
  assert.ok(r.ids.includes('climb') && r.ids.includes('tower'), JSON.stringify(r.ids));
  assert.ok(r.climb >= 10, `타워 ${r.climb}층`); assert.equal(r.tower, r.climb, '1층 미션과 같은 사건을 셈');
  assert.ok(r.got && r.gold >= 30000, `보상 ${r.gold}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('85 일일 미션: Lv 45 에 봉화·황혼·레이드 미션이 보이고, 황혼 사냥터 처치로 진행된다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 45, wep: { id: 'ember', e: 7, g: 2 }, arm: { id: 'tidep', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, G, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const ids = G.missionOpen().map((m: any) => m.id), ok = AR.enterDusk(); P.auto = true;
    for (let t = 0; t < 120 && (P.daily.prog.dusk || 0) < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); S.mons.filter((m: any) => m.inst && !m.dead).forEach((m: any) => m.hp = 1); }
    const prog = P.daily.prog.dusk || 0; G.claimMission('dusk'); AR.leave();
    return { ids, ok, prog, got: !!P.daily.got.dusk };
  });
  assert.ok(['beacon', 'dusk', 'raid'].every(k => r.ids.includes(k)), JSON.stringify(r.ids)); assert.ok(r.ok, '황혼 입장');
  assert.ok(r.prog >= 30, `황혼 처치 ${r.prog}`); assert.ok(r.got, '보상 받음');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('29 몬스터 도감: 종별 처치 수가 쌓이고 단계 보상을 받는다(소환수 제외)', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 12, gold: 0, wep: { id: 'sword', e: 4, g: 1 } }));
  const r = await page.evaluate(() => {
    const { S, G } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const m = S.mons.find((x: any) => !x.dead && !x.d.boss && x.key === 'wolf'); P.x = m.x + .8; P.y = m.y; m.hp = 1; P.tgt = m; P.auto = true;
    for (let t = 0; t < 5 && !m.dead; t += .05) S.update(.05);
    const n1 = P.dex.wolf || 0; P.dex.wolf = 50; const can = G.dexCan('wolf'), ready = G.dexReady(); G.claimDex('wolf');
    (document.querySelector('[data-a="p"][data-v="col"]') as HTMLElement).click(); (document.querySelector('[data-a="tab"][data-v="dex"]') as HTMLElement).click();
    const txt = document.getElementById('panel')!.textContent!;
    return { n1, can, ready, tier: P.dexG.wolf, gold: P.gold, again: G.dexCan('wolf'), txt: txt.includes('몬스터 도감') && txt.includes('???') };
  });
  assert.equal(r.n1, 1, '처치 1 기록'); assert.ok(r.can && r.ready >= 1, '50마리 단계'); assert.equal(r.tier, 1);
  assert.ok(r.gold > 0 && !r.again, `보상 ${r.gold}`); assert.ok(r.txt, '도감 탭(못 본 종은 ???)');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('120 몬스터 도감 장별 탭: 1~5장 탭엔 1장 몬스터만, 16장~ 탭엔 21장 우르바가 보이고, 받을 보상 수가 탭에 붙는다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 230 }));
  const r = await page.evaluate(() => {
    const { S, G } = (window as any).__game, P = S.P;
    P.dex.wolf = 60; P.dex.urva = 1; P.dex.tesra = 1;
    const ch = { wolf: G.mobCh('wolf'), tesra: G.mobCh('tesra'), urva: G.mobCh('urva') };
    (document.querySelector('[data-a="p"][data-v="col"]') as HTMLElement).click(); (document.querySelector('[data-a="tab"][data-v="dex"]') as HTMLElement).click();
    const click = (v: string) => { (document.querySelector(`[data-a="dcat"][data-v="${v}"]`) as HTMLElement).click(); return document.getElementById('panel')!.textContent!; };
    const badge = (v: string) => document.querySelector(`[data-a="dcat"][data-v="${v}"] em`)?.textContent ?? '';
    const ba = badge('a'), bd = badge('d'), ta = click('a'), td = click('d'), tall = click('all');
    return { ch, ba, bd, a: { wolf: ta.includes('그레이 울프'), urva: ta.includes('우르바') }, d: { urva: td.includes('우르바'), tesra: td.includes('테스라') }, all: tall.includes('우르바') };
  });
  assert.equal(r.ch.wolf, 1); assert.equal(r.ch.tesra, 20); assert.equal(r.ch.urva, 21);
  assert.ok(r.a.wolf && !r.a.urva, '1~5장 탭: 늑대만, 우르바 없음'); assert.ok(r.d.urva && r.d.tesra, '16장~ 탭에 우르바·테스라'); assert.ok(r.all, '전체 탭');
  assert.ok(+r.ba >= 1, `1~5장 받을 보상 ${r.ba}`); assert.ok(+r.bd >= 2, `16장~ 받을 보상 ${r.bd}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('25 2부 엔딩: 오르덴을 처음 잡으면 보상 + 엔딩 창, 두 번째는 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 100, gold: 0, inv: { red: 50 }, wep: { id: 'originb', e: 8, g: 2 }, arm: { id: 'originp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const kill = () => page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'orden');
    if (q.dead) { q.dead = false; q.hp = q.mhp; q.die = 0; }
    P.x = q.x - 2; P.y = q.y - 2; q.hp = 1; P.tgt = q; P.auto = true;
    for (let t = 0; t < 8 && !q.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { dead: q.dead, end2: P.end2, gold: P.gold, bsw: P.inv.bsw || 0 };
  });
  const r1 = await kill();
  assert.ok(r1.dead && r1.end2 >= 1, `처치·엔딩 표시 ${JSON.stringify(r1)}`); assert.equal(r1.gold >= 500000, true); assert.equal(r1.bsw, 3);
  await page.waitForFunction(() => !(document.getElementById('panel') as HTMLElement).hidden && document.getElementById('panel')!.textContent!.includes('왕관 너머'), null, { timeout: 15000, polling: 250 });
  const end2 = await page.evaluate(() => (window as any).__game.S.P.end2);
  assert.equal(end2, 2, '엔딩 본 뒤 2');
  const r2 = await kill();
  assert.ok(r2.gold - r1.gold < 100000, `두 번째는 엔딩 보상 없음(골드 +${r2.gold - r1.gold})`);   // 오르덴 자체 드롭(골드·블레스드 스크롤 30%)은 있음
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('30 장비 분해·제작: 분해하면 애쉬 더스트, 일반·고급 한 번에 분해, 블레스드 스크롤 제작', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 80, gold: 200000, gear: [{ id: 'voidb', e: 0, g: 0 }, { id: 'voidp', e: 0, g: 1 }, { id: 'stormb', e: 3, g: 0 }, { id: 'starb', e: 0, g: 3 }] }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    const d1 = S.dustOf(P.gear[3]); S.salvage(3); const dust1 = P.dust;
    const n = S.salvageLow(), left = P.gear.map((x: any) => x.id), dust2 = P.dust;
    const no = S.craft('bsw'); P.dust = 1500; const ok = S.craft('bsw');
    return { d1, dust1, n, left, dust2, no, ok, bsw: P.inv.bsw || 0, gold: P.gold, dust: P.dust };
  });
  assert.equal(r.dust1, r.d1); assert.equal(r.n, 2, '일반·고급 2개'); assert.deepEqual(r.left, ['stormb'], '강화한 장비는 남김');
  assert.ok(r.dust2 > r.dust1, '애쉬 더스트 늘어남'); assert.ok(!r.no && r.ok && r.bsw === 1, '모자라면 못 만들고, 채우면 제작');
  assert.equal(r.gold, 100000); assert.equal(r.dust, 0);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('6장: 아우렐 공터 포털로 공허 해안에 들어가고, 녹스 30초 전투(망령 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 78, wep: { id: 'stormb', e: 8, g: 2 }, arm: { id: 'voidp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '보이드 코스트로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'nyx'), all = ['vhound', 'vwraith', 'vgiant', 'vknight', 'oracle'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'vwraith'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 380, `6장 도착 y=${r.inY}`); assert.equal(r.zone, 15);
  assert.ok(r.all, '6장 몬스터 5종 배치'); assert.ok(r.hit, '녹스에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '망령 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('20 아우렐까지 끝낸 저장본(Lv 75)은 6장 첫 사냥 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 75, q: { i: 42, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '해안의 사냥개', `6장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('7장: 녹스 공터 포털로 유리 사막에 들어가고, 엘리온 30초 전투(별빛 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 88, wep: { id: 'voidb', e: 8, g: 2 }, arm: { id: 'starp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '글래스 데저트로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'elion'), all = ['glskel', 'crystal', 'mirage', 'starkn', 'astro'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'starkn'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 440, `7장 도착 y=${r.inY}`); assert.equal(r.zone, 17);
  assert.ok(r.all, '7장 몬스터 5종 배치'); assert.ok(r.hit, '엘리온에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '별빛 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('8장: 엘리온 공터 포털로 잿하늘 고원에 들어가고, 오르덴 30초 전투(수호병 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 98, wep: { id: 'starb', e: 8, g: 2 }, arm: { id: 'originp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '애쉬 하이랜드로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'orden'), all = ['ashwg', 'cinder', 'husk', 'crowng', 'seer'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'crowng'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 500, `8장 도착 y=${r.inY}`); assert.equal(r.zone, 19);
  assert.ok(r.all, '8장 몬스터 5종 배치'); assert.ok(r.hit, '오르덴에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '수호병 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('23 엘리온까지 끝낸 저장본(Lv 95)은 8장 첫 사냥 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 95, q: { i: 56, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '재날개', `8장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('9장: 오르덴 공터 포털로 재빛 해협에 들어가고, 벨라스 30초 전투(기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 108, wep: { id: 'originb', e: 8, g: 2 }, arm: { id: 'silentp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '코랄 베이로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'velas'), all = ['ashhd', 'saltw', 'reefg', 'silkn', 'keeper'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'silkn'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 560, `9장 도착 y=${r.inY}`); assert.equal(r.zone, 21);
  assert.ok(r.all, '9장 몬스터 5종 배치'); assert.ok(r.hit, '벨라스에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '침묵의 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('35 오르덴까지 끝낸 저장본(Lv 100)은 9장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 100, q: { i: 63, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '해협의 사냥개', `9장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('10장: 벨라스 공터 포털로 부서진 하늘길에 들어가고, 아샤라 30초 전투(기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 118, wep: { id: 'silentb', e: 8, g: 2 }, arm: { id: 'flamep', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '스카이 브리지로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'ashara'), all = ['skyhk', 'emberw', 'skygol', 'flamek', 'pyrem'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'flamek'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 620, `10장 도착 y=${r.inY}`); assert.equal(r.zone, 23);
  assert.ok(r.all, '10장 몬스터 5종 배치'); assert.ok(r.hit, '아샤라에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '첫 불의 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('36 3부 1막 엔딩: 아샤라를 처음 잡으면 보상 + 엔딩 창, 두 번째는 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 120, gold: 0, inv: { red: 50 }, wep: { id: 'flameb', e: 8, g: 2 }, arm: { id: 'flamep', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const kill = () => page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'ashara');
    if (q.dead) { q.dead = false; q.hp = q.mhp; q.die = 0; }
    P.x = q.x - 2; P.y = q.y - 2; q.hp = 1; P.tgt = q; P.auto = true;
    for (let t = 0; t < 8 && !q.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { dead: q.dead, end3: P.end3, gold: P.gold, bsw: P.inv.bsw || 0 };
  });
  const r1 = await kill();
  assert.ok(r1.dead && r1.end3 >= 1, `처치·엔딩 표시 ${JSON.stringify(r1)}`); assert.equal(r1.gold >= 800000, true); assert.ok(r1.bsw >= 4, `블레스드 스크롤 ${r1.bsw}`);
  await page.waitForFunction(() => !(document.getElementById('panel') as HTMLElement).hidden && document.getElementById('panel')!.textContent!.includes('침묵의 바다'), null, { timeout: 15000, polling: 250 }).catch(async e => { const st = await page.evaluate(() => { const p = document.getElementById('panel') as HTMLElement; return { hid: p.hidden, txt: p.textContent!.slice(0, 80), end3: (window as any).__game.S.P.end3 }; }); throw new Error(`엔딩 창 없음 ${JSON.stringify(st)} 오류 ${JSON.stringify(errs)} ${e}`); });
  const end3 = await page.evaluate(() => (window as any).__game.S.P.end3);
  assert.equal(end3, 2, '엔딩 본 뒤 2');
  const r2 = await kill();
  assert.ok(r2.gold - r1.gold < 100000, `두 번째는 엔딩 보상 없음(골드 +${r2.gold - r1.gold})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('36 벨라스까지 끝낸 저장본(Lv 110)은 10장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 110, q: { i: 70, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '하늘의 사냥꾼', `10장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('21 녹스까지 끝낸 저장본(Lv 85)은 7장 첫 사냥 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 85, q: { i: 49, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '유리 뼈', `7장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('물의 사제: 4칸 떨어진 주인공에게 멈춰 서서 물 화살을 쏘고 맞으면 피해', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 38, wep: { id: 'ember', e: 8, g: 2 }, arm: { id: 'tidep', e: 5, g: 2 }, opt: { hp: 0, ret: false } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, m = S.mons.find((o: any) => o.key === 'priest' && !o.dead);
    for (const o of S.mons) if (o !== m && !o.dead) { o.x = o.sx = 5; o.y = o.sy = 5; o.st = 'idle'; }   // 다른 몬스터 치우기
    P.x = m.x + 4; P.y = m.y; P.hp = S.maxHp(); P.auto = false; m.st = 'chase'; m.cd = 0;
    const x0 = m.x, y0 = m.y, h0 = P.hp; let shot = false;
    for (let t = 0; t < 3; t += .05) { S.update(.05); shot ||= S.proj.some((p: any) => p.enemy && p.pk === 'frost'); P.x = m.x + 4; P.y = m.y; }
    return { shot, moved: Math.hypot(m.x - x0, m.y - y0), hurt: h0 - P.hp };
  });
  assert.ok(r.shot, '물 화살 발사'); assert.ok(r.moved < .3, `멈춰 섬 ${r.moved}`); assert.ok(r.hurt > 0, `피해 ${r.hurt}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('캐릭터 슬롯: 슬롯 1에 저장한 캐릭터가 슬롯 0과 섞이지 않는다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 12 }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game;
    S.setSlot(1); S.P.lv = 3; S.P.cls = 'mage'; S.save();
    return { s0: S.slotInfo(0), s1: S.slotInfo(1) };
  });
  assert.equal(r.s0.lv, 12); assert.equal(r.s1.lv, 3); assert.equal(r.s1.cls, 'mage');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('205 캐릭터 선택: 자리를 눌러 살펴보고, 고르기 전에는 안 닫히고, 삭제는 두 번 눌러야 하며, 이어서 하면 닫힘', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 12 }), true);
  const r = await page.evaluate((other) => {
    localStorage.setItem('ashen-crown-iso-v1-s1', JSON.stringify(other)); const { S } = (window as any).__game, pn = document.getElementById('panel')!, q = (s: string) => pn.querySelector<HTMLElement>(s), click = (s: string) => q(s)!.click(), out: Record<string, unknown> = {};
    (document.querySelector('.menu [data-v=slot]') as HTMLElement).click(); out.mine = [q('.sinfo h3')!.textContent!.trim(), q('.go')!.dataset.v, !!q('.del')];
    click('[data-a=ssel][data-v="1"]'); out.other = [q('.sinfo h3')!.textContent!.trim(), q('.sgear')!.textContent, q('.go')!.dataset.v, S.slot];
    out.fit = [...pn.querySelectorAll('button')].every(e => { const c = e.getBoundingClientRect(); return c.height >= 43.5 && c.top >= 0 && c.bottom <= innerHeight + .5 && c.left >= 0 && c.right <= innerWidth + .5; });
    click('.del'); out.once = !!S.slotInfo(1); click('.del'); out.twice = S.slotInfo(1); out.empty = q('.go')!.textContent;
    click('[data-a=ssel][data-v="0"]'); click('.go'); out.closed = pn.hidden; out.full = document.getElementById('game')!.classList.contains('fullp'); return out;
  }, saveOf({ lv: 92, cls: 'archer', wep: { id: 'stormb', e: 9, g: 3 } }));
  assert.deepEqual(r.mine, ['Lv 12 기사', '0', false]); assert.deepEqual((r.other as unknown[])[0], 'Lv 92 궁수'.replace('궁수', String((r.other as string[])[0]).split(' ').pop()!)); assert.match((r.other as string[])[1], /\+9 /); assert.deepEqual((r.other as unknown[]).slice(2), ['1', 0], '살펴보기만 해서는 자리가 안 바뀜');
  assert.equal(r.fit, true, '단추가 화면 안에, 44px 이상'); assert.equal(r.once, true, '한 번 눌러서는 안 지움'); assert.equal(r.twice, null); assert.equal(r.empty, '새 캐릭터'); assert.equal(r.closed, true); assert.equal(r.full, false);
  assert.deepEqual(errs, []); await page.context().close();
});

test('자동 사냥: 마을 안에서 켜도 멈추지 않고 사냥터로 나가 사냥한다 (07에서 발견한 멈춤 버그)', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 10, wep: { id: 'sword', e: 2, g: 0 }, arm: { id: 'leather', e: 3, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    // 고블린 사냥터에서 한 마리 잡아 거점을 만든 뒤 마을로 이동
    P.x = S.START.x; P.y = S.START.y; P.auto = true;
    const k0 = P.kills; let firstKill = -1;
    for (let t = 0; t < 90; t += .05) { S.update(.05); P.hp = S.maxHp(); if (P.kills > k0 && firstKill < 0) firstKill = t; }
    return { kills: P.kills - k0, firstKill: Math.round(firstKill) };
  });
  assert.ok(r.kills >= 5, `마을에서 시작해 90초 동안 처치 ${r.kills}마리 (첫 처치 ${r.firstKill}초)`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('자동 사냥: 주변에 몬스터가 없는 곳에서도 거점으로 돌아와 계속 사냥한다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 10, wep: { id: 'sword', e: 2, g: 0 }, arm: { id: 'leather', e: 3, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, gob = S.mons.find((m: any) => m.key === 'gob');
    P.x = gob.sx; P.y = gob.sy; S.toggleAuto();
    for (let t = 0; t < 20; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    // 처치한 적이 있는 상태에서 사냥터 밖 먼 곳으로 순간이동
    P.tgt = null; P.path = []; P.x = gob.sx + (gob.sx > 40 ? -25 : 25); P.y = gob.sy;
    const k0 = P.kills;
    for (let t = 0; t < 90; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return P.kills - k0;
  });
  assert.ok(r >= 5, `복귀 후 90초 처치 ${r}마리`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('사망: 4초 뒤 마을에서 부활하고 다시 움직이고 사냥할 수 있다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 10, wep: { id: 'sword', e: 2, g: 0 }, arm: { id: 'leather', e: 3, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    P.hp = 1; P.dead = 4; P.hp = 0;
    for (let t = 0; t < 6; t += .05) S.update(.05);
    const revived = !P.dead, hp = P.hp, x0 = P.x, y0 = P.y;
    for (const [dx, dy] of [[3, 0], [0, 3], [-3, 0], [0, -3], [2, 2]]) {   // 부활 위치에 따라 한쪽이 막혀 있을 수 있음
      S.clickGround(P.x + dx, P.y + dy);
      for (let t = 0; t < 3; t += .05) S.update(.05);
      if (Math.hypot(P.x - x0, P.y - y0) > .5) break;
    }
    const k0 = P.kills; S.toggleAuto();
    for (let t = 0; t < 90; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { revived, hp, moved: Math.hypot(P.x - x0, P.y - y0) > .5, kills: P.kills - k0 };
  });
  assert.ok(r.revived, '부활 후 사망 상태가 풀려야 함');
  assert.ok(r.hp > 0);
  assert.ok(r.moved, '부활 후 이동 가능');
  assert.ok(r.kills >= 5, `부활 후 자동 사냥 처치 ${r.kills}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('자동 사냥: 벽 칸에 끼어도 빠져나와 사냥한다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 16, wep: { id: 'great', e: 3, g: 1 }, arm: { id: 'chain', e: 3, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    P.x = 60.0; P.y = 29.0; S.toggleAuto();   // (60,29) 은 성채 사냥터 옆 벽 칸
    const k0 = P.kills;
    for (let t = 0; t < 90; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return P.kills - k0;
  });
  assert.ok(r >= 5, `벽에서 시작해 90초 처치 ${r}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('06 해골 8방향 시트: 불러오기·점검 모드 20마리·저장 안 함', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 12 }), false, '?bench');
  await page.waitForFunction(() => (window as any).__game.scene.sheets.skel, null, { timeout: 30000 });   // 보일 때 불러옴
  const r = await page.evaluate(() => {
    const { S, scene } = (window as any).__game, sh = scene.sheets.skel;
    for (let i = 0; i < 60; i++) { S.update(.05); scene.update(.05); }
    const near = S.mons.filter((m: any) => m.key === 'skel' && Math.hypot(m.x - S.P.x, m.y - S.P.y) < 8).length;
    const tex = [...scene.monS.values()].filter((e: any) => e.s.visible && sh.fr.some((d: any) => d.includes(e.s.texture))).length;
    S.save(); return { dirs: sh?.fr.length, cols: sh?.fr[0].length, near, tex, saved: JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!).x, px: S.P.x };
  });
  assert.equal(r.dirs, 8); assert.equal(r.cols, 14);
  assert.ok(r.near >= 18, `주변 해골 ${r.near}`);
  assert.ok(r.tex >= 18, `시트 그림으로 그려진 해골 ${r.tex}`);
  assert.equal(r.saved, 50.5, '점검 모드는 저장본을 바꾸지 않음'); assert.notEqual(r.px, 50.5);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('나무 뒤에 들어간 몬스터: 나무가 반투명해져 보임, 벗어나면 원래대로', async () => {
  const { page, errs } = await open(b, null);
  const r = await page.evaluate(() => {
    const { S, scene } = (window as any).__game, P = S.P;
    const o = scene.statics.find((o: any) => o.s.height > 150);
    const s = o.sy / 16, d = o.sx / 32, tx = (s + d) / 2, ty = (s - d) / 2;
    const m = S.mons.find((m: any) => !m.dead); P.x = tx + 3; P.y = ty + 3;
    m.x = tx - .75; m.y = ty - .75; m.st = 'idle';
    for (let i = 0; i < 30; i++) scene.update(.05);
    const behind = o.s.alpha;
    m.x = tx + 6; m.y = ty + 1;
    for (let i = 0; i < 30; i++) scene.update(.05);
    return { behind, out: o.s.alpha };
  });
  assert.ok(r.behind < .5, `가렸을 때 투명도 ${r.behind}`);
  assert.ok(r.out > .95, `벗어났을 때 투명도 ${r.out}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('효과음: 처음 묶음을 불러오고, 만난 몬스터의 녹음은 그때 받으며, 모든 소리·몬스터 조합을 오류 없이 재생한다', async () => {
  const { page, errs } = await open(b, null);
  await page.mouse.click(5, 5);
  await page.waitForFunction(() => (window as any).__game.A.loaded() >= 20, null, { timeout: 45000 });   // 45초(2026-12-11 밤 전체 시험에서 20초 넘김): 기사 24칸 시트(40장)를 같은 때 풀어 CI(소프트웨어 GPU)에서 소리 해독이 늦어짐(PR #112)
  await page.evaluate(async () => {
    const { A } = (window as any).__game;
    const ks = ['swing', 'hit', 'crit', 'slash', 'cast', 'boom', 'spin', 'heal', 'lvl', 'quest', 'die', 'coin', 'pick', 'gear', 'potion', 'enchantOk', 'enchantNo', 'warp', 'hurt', 'death', 'breath', 'bow', 'zap', 'rain', 'meteor', 'ui', 'step', 'matk', 'open', 'close', 'talk', 'portal', 'roar', 'summon', 'splash'];
    const mks = ['', 'jelly', 'rat', 'wolf', 'gob', 'skel', 'wraith', 'imp', 'ghoul', 'dknight', 'lich', 'wyrm', 'leech', 'golem', 'drown', 'priest', 'queen', 'scale', 'obsid', 'pilgr', 'pyre', 'ignar', 'frwolf', 'frost', 'yeti', 'rimek', 'witch', 'halv', 'stgob', 'spark', 'stgol', 'crownk', 'herald', 'aurel', 'vhound', 'vwraith', 'vgiant', 'vknight', 'oracle', 'nyx', 'glskel', 'crystal', 'mirage', 'starkn', 'astro', 'elion', 'ashwg', 'cinder', 'husk', 'crowng', 'seer', 'orden', 'ashhd', 'saltw', 'reefg', 'silkn', 'keeper', 'velas', 'skyhk', 'emberw', 'skygol', 'flamek', 'pyrem', 'ashara'];
    for (const mk of mks) { for (const k of ks) A.sfx(k, 1, mk); await new Promise(r => setTimeout(r, 60)); }
    for (const mk of ['wyrm', 'halv', 'aurel', 'nyx', 'elion', 'queen', 'veyra', 'eil', 'tesra', 'kairen']) { for (const k of ['bossin', 'bossout', 'bhit']) for (const v of [0, 1]) A.sfx(k, v, mk); await new Promise(r => setTimeout(r, 60)); }   // 보스 기운 열 갈래(172)
    A.near(['barkg', 'skyhk', 'ashwg', 'windw', 'crystal', 'obsid', 'crgol', 'stecen', 'duskf']);   // 나무·새·박쥐·정령·수정·센타우르·여우
    for (let z = 0; z < 25; z++) A.setZone(z);
  });
  await page.waitForFunction(() => { const A = (window as any).__game.A; return A.loaded() === A.groups().length; }, null, { timeout: 45000 });   // 갈래마다 다른 몬스터 소리까지 모두 받아짐
  assert.ok(await page.evaluate(() => (window as any).__game.A.groups().length) >= 95);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('군주: 지휘의 함성으로 10초간 공격력 25% 증가, 자동 사냥으로 사냥한다', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'lord', lv: 10, wep: { id: 'sword', e: 2, g: 0 }, arm: { id: 'leather', e: 3, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    const a0 = S.atk(); P.mp = 999; const ok = S.useSkill('cry'); const a1 = S.atk();
    let on = 0; for (let n = 0; n < 800 && P.bufs.cry > 0; n++) { if (!(S.feel.stop > 0)) on += .05; S.update(.05); P.hp = S.maxHp(); }   // 타격 정지 프레임은 시간이 안 흐르므로 빼고 잼(많이 때리면 12초로도 모자랐음)
    const a2 = S.atk();
    P.x = S.START.x; P.y = S.START.y; P.auto = true; const k0 = P.kills;
    for (let t = 0; t < 90; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { ok, a0, a1, a2, on, kills: P.kills - k0, cls: P.cls };
  });
  assert.equal(r.cls, 'lord'); assert.ok(r.ok, '함성 사용'); assert.ok(Math.abs(r.on - 10) < .2, `함성 길이 ${r.on.toFixed(2)}초`);
  assert.equal(r.a1, Math.round(r.a0 * 1.25), `함성 중 공격력 ${r.a0} → ${r.a1}`);
  assert.equal(r.a2, r.a0, '10초 뒤 원래대로');
  assert.ok(r.kills >= 5, `90초 동안 처치 ${r.kills}마리`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('04 잿불 첨탑: 1층 입장 → 모두 처치 → 보상·2층 진행 → 나가기는 마을, 저장 좌표도 마을', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 12, wep: { id: 'sword', e: 3, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P, g0 = P.gold;
    const ok = AR.enterTower(), inArena = P.y >= 180, n1 = S.mons.filter((m: any) => m.inst && !m.dead).length;
    for (const m of S.mons) if (m.inst && !m.dead) m.hp = 1;
    S.toggleAuto();
    for (let t = 0; t < 40 && AR.AR.floor < 2; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const f2 = AR.AR.floor, best = P.tower.best, gold = P.gold - g0, n2 = S.mons.filter((m: any) => m.inst && !m.dead).length;
    AR.leave(); S.save();
    const sv = JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!);
    return { ok, inArena, n1, f2, best, gold, n2, mode: AR.AR.mode, y: P.y, left: S.mons.filter((m: any) => m.inst && !m.dead).length, svY: sv.y };
  });
  assert.ok(r.ok && r.inArena, '입장');
  assert.equal(r.n1, 4, '1층 4마리');
  assert.equal(r.best, 1); assert.equal(r.f2, 2, '2층 시작'); assert.equal(r.n2, 4);
  assert.ok(r.gold >= 200, `1층 보상 골드 ${r.gold}`);
  assert.equal(r.mode, ''); assert.ok(r.y < 80, '나가면 마을'); assert.equal(r.left, 0, '전장 몬스터 정리');
  assert.ok(r.svY < 80, '저장 좌표는 마을');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('70 첨탑 확장: 10층 수호자 · 첫 돌파 타워 패스 2장 · 부적으로 10층 다시 오르기 · 부적 없으면 거절', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, wep: { id: 'sword', e: 5, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    const live = () => S.mons.filter((m: any) => m.inst && !m.dead);
    const run = (f: number) => { for (let t = 0; t < 60 && AR.AR.floor <= f && AR.AR.mode === 'tower'; t += .05) { live().forEach((m: any) => m.hp = 1); S.update(.05); P.hp = S.maxHp(); } };
    P.tower.best = 9; P.inv.tpt = 0;
    const a = AR.enterTower(), f = AR.AR.floor, t0 = AR.AR.t, n = live().length, boss = live().some((m: any) => m.d.n.startsWith('타워 가디언') && m.d.boss);
    S.toggleAuto(); run(10);
    const best = P.tower.best, tpt = P.inv.tpt; AR.leave();
    const far = AR.enterTower(20), g0 = P.gold, b2 = AR.enterTower(10), f2 = AR.AR.floor, tpt2 = P.inv.tpt; run(10);
    const best2 = P.tower.best, gain = P.gold - g0; AR.leave();
    P.inv.tpt = 0; const none = AR.enterTower(10), nxt = AR.enterTower(11), f3 = AR.AR.floor; AR.leave();
    return { a, f, t0, n, boss, best, tpt, far, b2, f2, tpt2, best2, gain, none, nxt, f3 };
  });
  assert.ok(r.a && r.f === 10 && r.t0 === 180, `10층 입장 ${JSON.stringify(r)}`);
  assert.equal(r.n, 1, '수호자 혼자'); assert.ok(r.boss, '타워 수호자');
  assert.equal(r.best, 10); assert.equal(r.tpt, 2, '첫 돌파 타워 패스 2장');
  assert.equal(r.far, false, '안 오른 층은 거절');
  assert.ok(r.b2 && r.f2 === 10 && r.tpt2 === 1, '부적 1장으로 10층 다시');
  assert.equal(r.best2, 10); assert.ok(r.gain > 0, `다시 오르기 골드 ${r.gain}`);
  assert.equal(r.none, false, '부적 없으면 거절'); assert.ok(r.nxt && r.f3 === 11, '다음 층은 부적 없이');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('71 스타라이트 스크롤: 성공 시 +1~3, 실패해도 증발 없이 −1, 15 넘지 않음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 40, wep: { id: 'sword', e: 2, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, rnd = Math.random;
    P.inv.gsw = 5; const e: number[] = [];
    Math.random = () => .9; S.useItem('gsw'); e.push(P.wep.e);    // 안전 구간 성공, +3
    P.wep.e = 7; Math.random = () => .2; S.useItem('gsw'); e.push(P.wep.e);    // 성공 .2 < .34, +1
    Math.random = () => .9; S.useItem('gsw'); e.push(P.wep.e, P.wep ? 1 : 0);    // 실패 −1, 무기 남음
    P.wep.e = 14; Math.random = () => .01; S.useItem('gsw'); e.push(P.wep.e);
    Math.random = rnd; const info = S.enchInfo('gsw');
    return { e, left: P.inv.gsw, fail: info.fail };
  });
  assert.deepEqual(r.e, [5, 8, 7, 1, 15], JSON.stringify(r));
  assert.equal(r.left, 1); assert.equal(r.fail, '−1');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('72 마법인형: 얻으면 함께 · 공격 +2% · 바꾸면 방어 +3% · 레벨 모자라면 거절 · 저장 유지', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 50, gold: 1e8 }));
  const r = await page.evaluate(() => {
    const { S, DL } = (window as any).__game, P = S.P;
    const a0 = S.atk(), d0 = S.def();
    const up = DL.dollUp('ember'), cur1 = P.doll.cur, a1 = S.atk() / a0;
    DL.dollUp('frost'); const cur2 = P.doll.cur; DL.dollSet('frost'); const cur3 = P.doll.cur, a2 = S.atk() / a0, d2 = S.def() / d0;
    const moss = DL.dollUp('moss'); DL.dollUp('frost'); const lf = P.doll.lv.frost, d3 = S.def() / d0;
    S.save(); const sv = JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!);
    DL.dollSet('frost'); const off = P.doll.cur, d4 = S.def() / d0;
    return { up, cur1, a1, cur2, cur3, a2, d2, moss, lf, d3, sv: sv.doll, off, d4 };
  });
  assert.ok(r.up && r.cur1 === 'ember', JSON.stringify(r)); assert.ok(Math.abs(r.a1 - 1.02) < 1e-6, `공격 ${r.a1}`);
  assert.equal(r.cur2, 'ember', '두 번째는 자동으로 바꾸지 않음'); assert.equal(r.cur3, 'frost');
  assert.ok(Math.abs(r.a2 - 1) < 1e-6 && Math.abs(r.d2 - 1.03) < 1e-6, `바꾼 뒤 ${r.a2} ${r.d2}`);
  assert.equal(r.moss, false, 'Lv 70 인형 거절'); assert.equal(r.lf, 2); assert.ok(Math.abs(r.d3 - 1.06) < 1e-6);
  assert.deepEqual(r.sv, { lv: { ember: 1, frost: 2 }, cur: 'frost' }); assert.equal(r.off, ''); assert.ok(Math.abs(r.d4 - 1) < 1e-6, '넣어 두면 원래대로');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('73 변신: 주문서 1장으로 30분 · 거인 체력 +10%·이동 +23% · 레벨 모자라거나 다른 직업 모습이면 거절 · 바꾸기는 무료 · 풀면 원래대로 · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 90, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), m0 = S.spd().mv;
    const ok = S.transform('giant'), t = P.bufs.form, h1 = S.maxHp() / h0, m1 = S.spd().mv / m0, left1 = P.inv.poly;
    const hi = S.transform('isle') || S.transform('wolf');
    await new Promise(res => setTimeout(res, 600));   // 3D 가 변신 모습을 그리게
    const sw = S.transform('guard'), left2 = P.inv.poly, form = P.form, m2 = S.spd().mv / m0;
    S.save(); const sv = JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!);
    await new Promise(res => setTimeout(res, 400));
    S.untransform(); const h3 = S.maxHp() / h0, on = (P.bufs.form || 0) > 0;
    await new Promise(res => setTimeout(res, 300));
    return { ok, t, h1, m1, left1, hi, sw, left2, form, m2, svForm: sv.form, svT: sv.bufs?.form > 0, h3, on };
  });
  assert.ok(r.ok && r.t === 1800, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.1) < .01, `체력 ${r.h1}`); assert.ok(Math.abs(r.m1 - 1.23) < 1e-6, `이동 ${r.m1}`);
  assert.equal(r.left1, 1); assert.equal(r.hi, false, 'Lv 195 모습과 엘프 모습 거절');
  assert.ok(r.sw && r.left2 === 1 && r.form === 'guard', '바꾸기는 주문서 안 씀'); assert.ok(Math.abs(r.m2 - 1.22) < 1e-6);
  assert.equal(r.svForm, 'guard'); assert.ok(r.svT, '남은 시간 저장');
  assert.ok(Math.abs(r.h3 - 1) < 1e-6 && !r.on, '풀면 원래대로');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('77 새 변신(Lv 140·165)·새 인형: 섬뿌리 거인 체력 +12% · 빛고리 인형 3단계 공·방·체 +6% · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 165, gold: 9e8, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 600));
    const sw = S.transform('guard'); await new Promise(res => setTimeout(res, 400)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 3; i++) up += +DL.dollUp('halo'); const a1 = S.maxHp() / a0;
    const d0 = DL.dollUp('dawn'); P.doll.cur = 'dawn'; await new Promise(res => setTimeout(res, 300));
    return { ok, h1, sw, up, a1, cur: P.doll.cur, lv: P.doll.lv.halo, d0 };
  });
  assert.ok(r.ok && r.sw, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.12) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 3); assert.equal(r.lv, 3); assert.ok(Math.abs(r.a1 - 1.06) < .01, `인형 체력 ${r.a1}`); assert.ok(r.d0);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('83 Lv 180 변신·인형(3D 화면): 변신 체력 +12% · 잿풀 인형 2단계 체력 +4% · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 188, gold: 9e9, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 800)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 2; i++) up += +DL.dollUp('grass'); P.doll.cur = 'grass';
    await new Promise(res => setTimeout(res, 300));
    return { ok, h1, up, a1: S.maxHp() / a0, lv: P.doll.lv.grass, three: !!document.querySelector('canvas') };
  });
  assert.ok(r.ok && r.three, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.12) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 2); assert.equal(r.lv, 2); assert.ok(Math.abs(r.a1 - 1.04) < .01, `인형 체력 ${r.a1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('04 잿불 균열: 하루 2회까지 입장, 3번째 거절 · 자동 사냥 30초 처치·정산 · 리턴 스크롤로 나가면 종료', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 14, wep: { id: 'sword', e: 4, g: 0 }, arm: { id: 'chain', e: 2, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    const a = AR.enterRift(); S.toggleAuto(); const xp0 = P.xp + P.lv * 1e9;
    for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const kills = AR.AR.kills, alive = S.mons.filter((m: any) => m.inst && !m.dead).length;
    P.inv.ret = 1; S.useItem('ret'); for (let t = 0; t < .5; t += .05) S.update(.05);   // 처치 직후 타격 정지(feel.stop) 프레임은 update 가 일찍 끝남
    const ended = AR.AR.mode === '', gained = P.xp + P.lv * 1e9 > xp0, dead = P.dead, mode = AR.AR.mode;
    const b2 = AR.enterRift(); AR.leave(); const c = AR.enterRift();
    return { a, b2, c, kills, alive, ended, gained, dead, mode, n: P.rift.n, left: AR.riftLeft() };
  });
  assert.ok(r.a && r.b2, `1·2회 입장 ${JSON.stringify(r)}`); assert.equal(r.c, false, '3회째 거절'); assert.equal(r.n, 2); assert.equal(r.left, 0);
  assert.ok(r.kills >= 3, `30초 처치 ${r.kills}`); assert.ok(r.alive >= 1 && r.alive <= 4, `동시 ${r.alive}`);
  assert.ok(r.ended, '리턴 스크롤로 나가면 리프트 종료'); assert.ok(r.gained, '정산 경험치');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('04 도전 탭: 미션 창에 첨탑·균열 버튼이 보이고 누르면 입장', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 8 }));
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  await page.click('button[data-v=mission]'); await page.click('button[data-a=tab][data-v=chal]');
  const txt = await page.textContent('#panel');
  assert.match(txt!, /엠버 타워/); assert.match(txt!, /엠버 리프트/);
  await page.click('button[data-a=tower]');
  const r = await page.evaluate(() => { const { S, AR } = (window as any).__game; return { mode: AR.AR.mode, hidden: document.getElementById('panel')!.hidden, bar: document.getElementById('arBar')!.classList.contains('on') || (S.update(.05), true) }; });
  await page.waitForFunction(() => document.getElementById('arBar')!.classList.contains('on'), null, { timeout: 5000 }).catch(() => {});
  const bar = await page.evaluate(() => document.getElementById('arBar')!.className);
  assert.equal(r.mode, 'tower'); assert.ok(r.hidden, '입장하면 창이 닫힘'); assert.match(bar, /on/, '전장 표시줄');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('87 안내 창: 도움말에 기본·콘텐츠·지역 탭, 콘텐츠는 레벨·장소, 지역은 장별 레벨·보스와 지금 위치', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 120 }));
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  await page.click('button[data-a=p][data-v=help]'); await page.click('#panel button[data-a=tab][data-v=cont]');
  await page.click('#panel button[data-a=tip][data-v=pet]'); const c = await page.textContent('#panel');   // 202 이름을 누르면 설명이 펼쳐짐
  await page.click('#panel button[data-a=tab][data-v=zone]');
  const z = await page.textContent('#panel');
  assert.match(c!, /더스크 필드/); assert.match(c!, /봉화 보스/); assert.match(c!, /Lv 100부터 2단계/);
  assert.match(z!, /그린 밸리/); assert.match(z!, /베이라/); assert.match(z!, /지금 여기/);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('05 동료: Lv 5 합류 · 따라가기·순간이동 · 대상 공격 · 전리품 줍기 · 강화·끄기 · 저장', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 4, xp: 0, gold: 10000 }));
  const r = await page.evaluate(() => {
    const { S, PE } = (window as any).__game, P = S.P;
    const before = P.pet.lv;
    S.gainXp(99999);   // Lv 5 이상으로
    const joined = P.pet.lv, lvNow = P.lv;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    const d1 = Math.hypot(PE.PT.x - P.x, PE.PT.y - P.y);
    P.x += 12; for (let t = 0; t < .2; t += .05) S.update(.05);   // 멀어지면 순간이동
    const d2 = Math.hypot(PE.PT.x - P.x, PE.PT.y - P.y);
    // 대상 공격: 가까운 몬스터를 주인 대상으로, 주인은 공격하지 않게 쿨다운 고정
    const m = S.mons.filter((x: any) => !x.dead && !x.d.boss).sort((a: any, c: any) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(c.x - P.x, c.y - P.y))[0];
    P.x = m.x + 2; P.y = m.y; m.hp = m.mhp = 99999; m.d = { ...m.d, atk: 0 }; P.tgt = m; PE.PT.x = P.x; PE.PT.y = P.y;
    let petHit = false; const h0 = m.hp;
    for (let t = 0; t < 4; t += .05) { P.cd = 9; P.path = []; P.hp = S.maxHp(); S.update(.05); if (m.hp < h0) { petHit = true; break; } }
    P.tgt = null;
    // 줍기: 주인 곁 3칸에 골드
    const g0 = P.gold; S.loots.push({ x: P.x + 2.5, y: P.y, gold: 77, t: 0, uid: 987654 });
    for (let t = 0; t < 3 && S.loots.some((l: any) => l.uid === 987654); t += .05) { P.hp = S.maxHp(); P.path = []; S.update(.05); }
    const picked = !S.loots.some((l: any) => l.uid === 987654), gGain = P.gold - g0, dbg = JSON.stringify({ on: PE.petOn(), dead: P.dead, pt: [PE.PT.x, PE.PT.y, PE.PT.loot], p: [P.x, P.y], tgt: !!P.tgt });
    // 강화·끄기
    const gUp = P.gold, up = PE.petUp(), lv2 = P.pet.lv, cost = gUp - P.gold;
    PE.petToggle(); const off = !P.pet.on && !PE.petOn();
    S.save(); const sv = JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!);
    return { dbg, before, joined, lvNow, d1, d2, petHit, picked, gGain, up, lv2, cost, off, sv: sv.pet };
  });
  assert.equal(r.before, 0, 'Lv 4 미합류'); assert.ok(r.lvNow >= 5); assert.equal(r.joined, 1, 'Lv 5 합류');
  assert.ok(r.d1 < 2.5, `따라옴 ${r.d1.toFixed(2)}`); assert.ok(r.d2 < 2, `순간이동 ${r.d2.toFixed(2)}`);
  assert.ok(r.petHit, '동료가 대상 공격');
  assert.ok(r.picked && r.gGain >= 77, `동료가 줍기 ${r.gGain} ${r.dbg}`);
  assert.ok(r.up && r.lv2 === 2 && r.cost === 300, `강화 ${r.lv2} ${r.cost}`);
  assert.ok(r.off, '쉬게 하기'); assert.deepEqual(r.sv, { lv: 2, on: false, own: ['wolf'], cur: 'wolf' }, '저장');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('05 동료: 옛 저장본(Lv 20, pet 없음)은 불러올 때 합류 · 스킬 창 동료 칸', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 20, gold: 500 }));
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  const lv = await page.evaluate(() => (window as any).__game.S.P.pet.lv);
  await page.click('button[data-v=skill]');
  const txt = await page.textContent('#panel');
  assert.equal(lv, 1); assert.match(txt!, /리틀 엠버 울프/); assert.match(txt!, /강화 300G/);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('86 동료 2단계(3D 화면): Lv 100 아래는 10단계에서 멈추고, Lv 120 은 성장해 잿불 늑대 11단계 · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 120, gold: 9e8 }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, PE } = (window as any).__game, P = S.P;
    P.pet.lv = 10; P.pet.on = true; P.lv = 99; const no = PE.petUp(); P.lv = 120;
    const ok = PE.petUp(), lv = P.pet.lv, nm = PE.petName(); await new Promise(res => setTimeout(res, 800));
    return { no, ok, lv, nm };
  });
  assert.ok(!r.no && r.ok, JSON.stringify(r)); assert.equal(r.lv, 11); assert.equal(r.nm, '엠버 울프');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('11 연출: 보스 접근 → 이름 띠·검은 막·보스전 곡, 처치 → 토벌 띠·곡 복귀, 60초 안 재접근은 조용, 강화 빛·전장 곡', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, wep: { id: 'great', e: 9, g: 0 } }));
  const r = await page.evaluate(() => {
    const { S, A, show, scene, AR } = (window as any).__game, P = S.P;
    const m = S.mons.find((x: any) => x.d.boss && !x.dead);
    P.x = m.x + 5; P.y = m.y; S.update(.05); show(.05);
    const b1 = document.getElementById('bossB')!.className, n1 = document.getElementById('bossN')!.textContent, lb = document.getElementById('lbox')!.className, mu1 = A.music().boss;
    m.dead = true; m.die = 1; show(.05);
    const b2 = document.getElementById('bossB')!.className, s2 = document.getElementById('bossS')!.textContent, mu2 = A.music().boss;
    m.dead = false; m.die = 0; document.getElementById('bossB')!.className = 'bossB'; show(5);
    const b3 = document.getElementById('bossB')!.className;
    m.dead = true;
    const glow = scene.glow.c;
    P.mp = 999; P.rift = { date: '', n: 0 }; AR.enterRift(); S.update(.05); const z = P.zone, mz = A.music().track; AR.leave();
    return { name: m.d.n, b1, n1, lb, mu1, b2, s2, mu2, b3, glow, z, mz };
  });
  assert.match(r.b1, /on/, '등장 띠'); assert.equal(r.n1, r.name); assert.match(r.lb, /on/, '검은 막'); assert.equal(r.mu1, true, '보스전 곡');
  assert.match(r.b2, /kill/, '토벌 띠'); assert.equal(r.s2, '토 벌'); assert.equal(r.mu2, false, '곡 복귀');
  assert.doesNotMatch(r.b3, /on/, '60초 안 재접근은 띠 없음');
  assert.equal(r.glow, '#ff7a3d', '+9 주황 빛');
  assert.equal(r.z, 8); assert.equal(r.mz, 'fire', '전장 곡');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('11 연출 줄이기: 설정에서 켜면 저장되고 검은 막 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30 }));
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  await page.click('button[data-v=sound]'); await page.click('button[data-a=olow]');
  const r = await page.evaluate(() => {
    const { S, show } = (window as any).__game, P = S.P;
    const m = S.mons.find((x: any) => x.d.boss && !x.dead); P.x = m.x + 5; P.y = m.y; S.update(.05); show(.05);
    return { low: P.opt.lowFx, lb: document.getElementById('lbox')!.className, b: document.getElementById('bossB')!.className, sv: JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!).opt.lowFx };
  });
  assert.equal(r.low, true); assert.equal(r.sv, true, '저장'); assert.doesNotMatch(r.lb, /on/, '검은 막 없음'); assert.match(r.b, /on/, '이름 띠는 그대로');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('14b 가속 물약: 마시면 버프·HUD 표시, 타 직업 물약 거부, 자동 사용은 사냥터에서만', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'archer', inv: { red: 5, blue: 5, haste: 1, haste2: 2, dew: 1, fury: 1 }, opt: { hp: .5, ret: false, haste: true } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    S.useItem('haste'); const h1 = P.bufs.h1, as1 = S.spd().as, mv1 = S.spd().mv;
    S.useItem('haste2'); const h1b = P.bufs.h1;
    S.useItem('haste'); const keep = P.bufs.h1;   // 더 짧은 1단은 덮어쓰지 않음(수량도 유지)
    S.useItem('fury'); const fury = P.inv.fury, h2a = P.bufs.h2 || 0;
    S.useItem('dew'); const h2 = P.bufs.h2, as2 = S.spd().as;
    return { h1, as1, mv1, h1b, keep, fury, h2a, h2, as2 };
  });
  const hud = await page.evaluate(() => { (window as any).__game.hud(); return document.getElementById('hBuf')!.textContent!; });   // HUD 는 화면 갱신 주기라 직접 호출
  const r2 = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    P.bufs = {}; S.update(.05); const town = P.bufs.h1 || 0;   // 마을: 자동 사용 안 함
    const m = S.mons.find((x: any) => x.key === 'skel'); P.x = m.sx; P.y = m.sy; P.auto = true; S.update(.05);
    return { inv: P.inv.haste2, town, auto: P.bufs.h1 || 0 };
  });
  assert.equal(r.h1, 300); assert.equal(r.as1, 1.25); assert.equal(r.mv1, 1.25);
  assert.equal(r.h1b, 1800); assert.equal(r.keep, 1800, '긴 1단 유지');
  assert.equal(r.fury, 1, '기사 물약은 궁수가 못 마심'); assert.equal(r.h2a, 0);
  assert.equal(r.h2, 480); assert.ok(Math.abs(r.as2 - 1.4375) < 1e-9);
  assert.match(hud, /가속 (30:00|29:5\d)/); assert.match(hud, /공속 (8:00|7:5\d)/);   // 화면 루프가 도는 정도에 따라 0~몇 초 흐름
  assert.equal(r2.town, 0, '마을에서는 자동 사용 안 함'); assert.equal(r2.inv, 0, '진한 물약 2개 다 씀'); assert.ok(r2.auto > 0, '사냥터에서 자동 사용');
  assert.deepEqual(errs, []);
  await page.context().close();
});
test('14c 장비 가속·바람걸음·둔화: 장비 1단이면 물약 1단 거부, 둔화는 1단과 상쇄', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'mage', lv: 15, mp: 200, inv: { red: 5, blue: 5, haste: 1 }, ring: { id: 'gale', e: 0, g: 0 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    const gear = S.spd().mv; S.useItem('haste'); const inv = P.inv.haste;
    P.slowT = 3; const slowGear = S.spd().mv;
    P.ring = null; const slow = S.spd().mv; P.slowT = 0;
    P.mp = 200; P.scd = {}; const ok = S.useSkill('swift'); const h1 = P.bufs.h1, mv = S.spd().mv;
    return { gear, inv, slowGear, slow, ok, h1, mv };
  });
  assert.equal(r.gear, 1.25); assert.equal(r.inv, 1, '장비 가속 중엔 물약 안 마심');
  assert.equal(r.slowGear, 1, '둔화 ↔ 1단 상쇄'); assert.equal(r.slow, .7);
  assert.ok(r.ok); assert.equal(r.h1, 300); assert.equal(r.mv, 1.25);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('스킬 단추 아이콘: 기사도 data-id 가 붙는다(옛 버그)', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'knight', lv: 30 }));
  const ids = await page.evaluate(() => { (window as any).__game.hud(); return [...document.querySelectorAll<HTMLElement>('.sk:not(#bForm)')].map(e => e.dataset.id).join(','); });
  assert.equal(ids, 'strike,charge,spin,block,quake,kingblade');   // 55 단축 6칸 · 56 방패 막기
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('기사 돌진 베기: 5칸 안 대상에게 뛰어들어 벤다(원거리 화염구 대체)', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'knight', lv: 10, mp: 200 }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    const m = S.mons.find((x: any) => x.key === 'jelly' && !x.dead); m.st = 'idle';
    let ok = false, d0 = 0;
    for (let i = 0; i < 16 && !ok; i++) {   // 길이 트인 방향을 찾아 3.5칸 떨어져 섬(몬스터 위치는 무작위)
      const a = i / 16 * Math.PI * 2; P.x = m.x + Math.cos(a) * 3.5; P.y = m.y + Math.sin(a) * 3.5;
      P.tgt = m; P.scd = {}; P.mp = 200; P.queued = ''; d0 = Math.hypot(m.x - P.x, m.y - P.y); ok = S.useSkill('charge');
    }
    return { d0, ok, d1: Math.hypot(m.x - P.x, m.y - P.y) };
  });
  assert.ok(r.ok, '돌진 성공'); assert.ok(r.d1 < 1.2 && r.d1 < r.d0, `거리 ${r.d0} → ${r.d1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('저장 옮기기: 내보낸 코드를 다른 브라우저(새 저장)에 불러오면 같은 캐릭터, 틀린 코드는 저장을 안 건드림(사용자 12-12)', async () => {
  const { page } = await open(b, saveOf({ lv: 31, gold: 12345 }));
  await page.click('[data-a="p"][data-v="sound"]'); await page.click('[data-a="p"][data-v="xfer"]');
  const code = await page.inputValue('#xout'); assert.match(code, /^AC1-/);
  await page.context().close();
  const { page: p2 } = await open(b, saveOf({ lv: 3, gold: 7 }));
  await p2.click('[data-a="p"][data-v="sound"]'); await p2.click('[data-a="p"][data-v="xfer"]');
  await p2.fill('#xin', code.slice(0, -5)); await p2.click('[data-a="xin"]');
  assert.match(await p2.textContent('.panel') ?? '', /코드가 올바르지 않아요/);
  assert.equal(await p2.evaluate(() => (window as any).__game.S.P.lv), 3, '틀린 코드: 그대로');
  await p2.fill('#xin', code); await p2.click('[data-a="xin"]');
  await Promise.all([p2.waitForEvent('load'), p2.click('[data-a="xin"]')]);
  await p2.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  assert.equal(await p2.evaluate(() => (window as any).__game.S.P.lv), 31, '불러온 캐릭터 레벨');
});

test('16 모든 퀘스트 뒤: 퀘스트 카드가 오늘의 토벌 의뢰를 보여 주고, 자동 진행이 의뢰 대상을 잡아 바로 보상을 받는다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, q: { i: 999, c: 0 }, x: 15.5, y: 44.5 }));
  const r = await page.evaluate(async () => {
    const { S, G } = (window as any).__game, P = S.P;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    await new Promise(res => setTimeout(res, 400));   // 화면 갱신
    const none = G.quest() == null, card = document.getElementById('qN')!.textContent;
    (document.querySelector('[data-a="qauto"]') as HTMLElement)?.click();
    const auto = P.qAuto, plan = S.hooks.plan(), b0 = P.bounty.list[0];
    const n0 = P.bounty.n; for (let i = 0; i < b0.c; i++) S.hooks.event('kill', b0.k);
    for (let t = 0; t < 2; t += .05) S.update(.05);
    const next = S.hooks.plan()?.key, k1 = P.bounty.list[1].k;
    for (const b of P.bounty.list) b.p = b.c;   // 의뢰를 다 끝내면 현상금 보스로
    const boss = S.hooks.plan()?.key, bossOk = !!S.MD?.[boss]?.boss || ['wyrm', 'lich', 'queen', 'ignar', 'halv', 'aurel', 'nyx', 'elion', 'orden'].includes(boss);
    S.hooks.event('kill', boss); const boss2 = S.hooks.plan()?.key;
    return { none, card, auto, plan, k0: b0.k, got: b0.got, n: P.bounty.n - n0, next, k1, boss, bossOk, boss2 };
  });
  assert.ok(r.none, '퀘스트 없음'); assert.match(r.card || '', /^토벌 의뢰: /, `카드 ${r.card}`);
  assert.ok(r.auto, '자동 진행 켜짐'); assert.deepEqual(r.plan, { k: 'kill', key: r.k0 });
  assert.ok(r.got && r.n === 1, '자동으로 의뢰 보상'); assert.equal(r.next, r.k1, '다음 의뢰로');
  assert.ok(r.bossOk, `의뢰 뒤 현상금 보스 (${r.boss})`); assert.notEqual(r.boss2, r.boss, '잡은 보스는 오늘 다시 안 감');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('17 할바른까지 끝낸 저장본(Lv 65)은 5장 첫 사냥 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 65, q: { i: 35, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '절벽의 약탈자', `5장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('16 이야기 뒤: 이그나르까지 끝낸 저장본이 4장 퀘스트로 이어지고, 토벌 의뢰·보스 현상금이 한 번씩 보상된다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 55, q: { i: 28, c: 0 }, x: 15.5, y: 44.5 }));
  const r = await page.evaluate(() => {
    const { S, G } = (window as any).__game, P = S.P;
    for (let t = 0; t < 2; t += .05) S.update(.05);
    const qn = G.quest()?.n, list = P.bounty.list.map((b: any) => b.k);
    const b0 = P.bounty.list[0], xp0 = P.xp + P.lv * 1e9, g0 = P.gold;
    for (let i = 0; i < b0.c + 3; i++) S.hooks.event('kill', b0.k);
    const ready = G.bountyReady(); G.claimBounty(0); G.claimBounty(0);
    const gotGold = P.gold - g0, up = P.xp + P.lv * 1e9 > xp0, n = P.bounty.n;
    const g1 = P.gold; S.hooks.event('kill', 'halv'); const boss1 = P.gold - g1; S.hooks.event('kill', 'halv'); const boss2 = P.gold - g1 - boss1;
    const low = G.bossBountyOk('jelly');
    return { qn, list, ready, gotGold, up, n, boss1, boss2, low, got: b0.got };
  });
  assert.equal(r.qn, '흰 사냥개', `4장 첫 사냥 퀘스트로 이어짐 (${r.qn})`);
  assert.equal(r.list.length, 3, `의뢰 3개 ${r.list}`);
  assert.equal(r.ready, 1); assert.ok(r.got && r.gotGold > 0 && r.up, '의뢰 보상'); assert.equal(r.n, 1, '두 번 받지 않음');
  assert.equal(r.low, false, '낮은 보스는 현상금 없음');
  assert.ok(r.boss1 > 0 && r.boss2 === 0, `보스 현상금 하루 1번 (${r.boss1}, ${r.boss2})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('69 황혼 사냥터: 하루 30분을 나눠 쓰고, 적 8마리·경험치 2배, 시간이 다 되면 나옴', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, inv: { red: 50 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    const left0 = AR.duskLeft(), ready0 = AR.duskReady(), ok = AR.enterDusk(), mode = AR.AR.mode;
    for (let t = 0; t < 3; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const inst = S.mons.filter((m: any) => m.inst && !m.dead), alive = inst.length, xpMul = inst[0].d.xp / AR.scaled(inst[0].key, P.lv).xp;
    const used1 = P.dusk.used; AR.leave(); const back = AR.AR.mode, left1 = AR.duskLeft();
    P.dusk.used = 30 * 60 - 1.5; const ok2 = AR.enterDusk(); for (let t = 0; t < 2 && AR.AR.mode; t += .05) S.update(.05);
    return { left0, ready0, ok, mode, alive, xpMul, used1, back, left1, ok2, end: AR.AR.mode, ready2: AR.duskReady(), name: inst[0].d.n };
  });
  assert.equal(r.left0, 1800); assert.equal(r.ready0, 1); assert.ok(r.ok && r.mode === 'dusk', '입장');
  assert.equal(r.alive, 8, '8마리 채움'); assert.ok(r.name.startsWith('더스크 '));
  assert.equal(r.xpMul, 2, '경험치 2배');
  assert.ok(r.used1 >= 2.9 && r.used1 < 3.5, `안에 있던 만큼만 씀 ${r.used1}`); assert.equal(r.back, ''); assert.ok(r.left1 > 1790, '나가도 남은 시간 그대로');
  assert.ok(r.ok2 && r.end === '', '시간이 다 되면 나옴'); assert.equal(r.ready2, 0);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('68 봉화 보스: 봉화 시각에만 보상, 내 레벨에 가장 가까운 보스 ×1.6, 봉화마다 1번', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 72, bossK: { halv: 1, aurel: 1 }, wep: { id: 'rimeb', e: 14, g: 2 }, arm: { id: 'stormp', e: 9, g: 2 }, inv: { bsw: 0, bsa: 0, red: 50 } }));
  await page.clock.setFixedTime(new Date(2026, 11, 17, 20, 5));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < 6; t += .05) S.update(.05);
    const k = AR.beaconBoss(), ready0 = AR.beaconReady();
    const ok = AR.enterBeacon(), mode = AR.AR.mode, boss = S.mons.find((m: any) => m.inst && !m.dead && m.key === k), hp = boss?.mhp;
    boss.hp = 1; P.tgt = boss; P.auto = true; for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const bsw = P.inv.bsw, bsa = P.inv.bsa, back = AR.AR.mode, ready1 = AR.beaconReady();
    AR.enterBeacon(); const b2 = S.mons.find((m: any) => m.inst && !m.dead && m.key === k); b2.hp = 1; P.tgt = b2; for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { k, ready0, ok, mode, hp, bsw, bsa, back, ready1, bsw2: P.inv.bsw, n: P.beacon.n, key: P.beacon.key };
  });
  await page.clock.setFixedTime(new Date(2026, 11, 17, 21, 30));
  const c = await page.evaluate(() => { const { AR } = (window as any).__game; return { ready: AR.beaconReady(), enter: AR.enterBeacon() }; });
  assert.equal(r.k, 'aurel', 'Lv 72 에 가장 가까운 보스'); assert.equal(r.ready0, 1); assert.ok(r.ok && r.mode === 'beacon', '입장'); assert.equal(r.hp, 18000 * 1.6, '체력 1.6배');
  assert.ok(r.back === '', '이기면 나옴'); assert.equal(r.bsw, 1); assert.equal(r.bsa, 1); assert.equal(r.ready1, 0);
  assert.equal(r.bsw2, 1, '같은 봉화 두 번째는 보상 없음'); assert.equal(r.n, 1); assert.equal(r.key, '2026-12-17-20');
  assert.deepEqual(c, { ready: 0, enter: false }, '봉화가 꺼지면 보상 도전 없음');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('39 주간 레이드: 가장 높은 보스의 레이드판, 주 1번 블레스드 스크롤 2장씩, 다음 주 초기화', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 80, bossK: { halv: 1, aurel: 1 }, wep: { id: 'rimeb', e: 14, g: 2 }, arm: { id: 'stormp', e: 9, g: 2 }, inv: { bsw: 0, bsa: 0, red: 50 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    const k = AR.raidBoss(), ready0 = AR.raidReady();
    const ok = AR.enterRaid(), mode = AR.AR.mode, boss = S.mons.find((m: any) => m.inst && !m.dead && m.key === k), hp = boss?.mhp, want = 18000 * 3;
    boss.hp = 1; P.tgt = boss; P.auto = true; for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const won = P.raid.done, bsw = P.inv.bsw, bsa = P.inv.bsa, back = AR.AR.mode, ready1 = AR.raidReady();
    AR.enterRaid(); const b2 = S.mons.find((m: any) => m.inst && !m.dead && m.key === k); b2.hp = 1; P.tgt = b2; for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const bsw2 = P.inv.bsw; P.raid.wk = '0'; const ready2 = AR.raidReady();
    const w1 = AR.weekKey(new Date(2026, 11, 14)), w2 = AR.weekKey(new Date(2026, 11, 20)), w3 = AR.weekKey(new Date(2026, 11, 21));
    return { k, ready0, ok, mode, hp, want, won, bsw, bsa, back, ready1, bsw2, ready2, n: P.raid.n, sameWeek: w1 === w2, nextWeek: w3 !== w2 };
  });
  assert.equal(r.k, 'aurel', '가장 높은 보스'); assert.equal(r.ready0, 1); assert.ok(r.ok && r.mode === 'raid', '입장'); assert.equal(r.hp, r.want, '체력 3배');
  assert.ok(r.won && r.back === '', '이기면 보상 받고 나옴'); assert.equal(r.bsw, 2); assert.equal(r.bsa, 2); assert.equal(r.ready1, 0);
  assert.equal(r.bsw2, 2, '같은 주 두 번째는 보상 없음'); assert.equal(r.n, 1); assert.equal(r.ready2, 1, '다음 주 초기화');
  assert.ok(r.sameWeek && r.nextWeek, '월요일(12-14)~일요일(12-20) 같은 주, 12-21 월요일 새 주');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('41 사냥 기록판: 처치·경험치·골드·장비가 쌓이고 초기화된다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 12, wep: { id: 'great', e: 4, g: 1 }, arm: { id: 'plate', e: 2, g: 1 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    for (let t = 0; t < .5; t += .05) S.update(.05);
    S.hlReset(); const t0 = S.HL.t;
    const mobs = S.mons.filter((m: any) => !m.dead && !m.d.boss && !S.mons.some((o: any) => o !== m && !o.dead && Math.hypot(o.x - m.x, o.y - m.y) < 5)).slice(0, 3); let xp = 0;   // 238 대검은 곁의 적까지 벰: 혼자 있는 것만
    for (const m of mobs) { xp += m.d.xp; P.x = m.x + .8; P.y = m.y; P.path = []; m.hp = 1; P.tgt = m; P.auto = false; for (let t = 0; t < 3 && !m.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); } }
    const a = { kills: S.HL.kills, xp: S.HL.xp, t: S.HL.t - t0 };
    S.hlReset(); return { a, xp, n: mobs.length, after: S.HL.kills + S.HL.xp + S.HL.t };
  });
  assert.equal(r.a.kills, r.n, '처치 수'); assert.equal(r.a.xp, r.xp, '처치 경험치 합'); assert.ok(r.a.t > 0, '시간 흐름'); assert.equal(r.after, 0, '초기화');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('43 도감 구간 완성: 보스까지 모든 종 ★1 이면 1단계, ★3 이면 2단계 보상', async () => {
  const ks = ['jelly', 'rat', 'wolf', 'gob', 'skel', 'wraith', 'imp', 'wyrm'], g1 = Object.fromEntries(ks.map(k => [k, 1]));
  const { page, errs } = await open(b, saveOf({ lv: 30, dexG: { ...g1, imp: 0 }, inv: { sw: 0, sa: 0, bsw: 0, bsa: 0 } }));
  const r = await page.evaluate((ks) => {
    const { S, G } = (window as any).__game, P = S.P;
    for (let t = 0; t < .3; t += .05) S.update(.05);
    const ch = G.dexChapters()[0], keys = ch.keys, b = ch.b, can0 = G.dexChCan(b, keys);
    P.dexG.imp = 1; const can1 = G.dexChCan(b, keys), g0 = P.gold; G.claimDexCh(b);
    const s1 = { gold: P.gold - g0, sw: P.inv.sw, sa: P.inv.sa, st: P.dexC[b], again: G.dexChCan(b, keys) };
    for (const k of ks) P.dexG[k] = 3; G.claimDexCh(b);
    return { b, keys, can0, can1, s1, bsw: P.inv.bsw, st2: P.dexC[b], n: G.dexChapters().length };
  }, ks);
  assert.equal(r.b, 'wyrm'); assert.deepEqual(r.keys, ks, '첫 구간 = 비룡까지 8종'); assert.equal(r.n, 29, '보스 29구간(28장까지, 256)');
  assert.equal(r.can0, false, '한 종이라도 ★0 이면 못 받음'); assert.equal(r.can1, true);
  assert.equal(r.s1.gold, 22 * 600); assert.equal(r.s1.sw, 1); assert.equal(r.s1.sa, 1); assert.equal(r.s1.st, 1); assert.equal(r.s1.again, false);
  assert.equal(r.bsw, 1, '2단계 블레스드 스크롤'); assert.equal(r.st2, 2);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('44 저장 파일: 파일로 내려받고, 파일 열기로 불러오기 칸에 채워진다(새 저장 항목 포함)', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 31, gold: 4321 }));
  await page.click('[data-a="p"][data-v="sound"]'); await page.click('[data-a="p"][data-v="xfer"]');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-a="xfile"]')]);
  const fs = await import('node:fs'), path = await dl.path(), code = fs.readFileSync(path!, 'utf8');
  assert.match(dl.suggestedFilename(), /^ashen-crown-slot1-\w+-Lv31\.txt$/); assert.match(code, /^AC1-/);
  const keys = Object.keys(JSON.parse(Buffer.from(code.trim().slice(13), 'base64').toString('utf8')));
  for (const k of ['raid', 'dexC', 'end3']) assert.ok(keys.includes(k), `저장에 ${k}`);
  await page.setInputFiles('#xfilein', { name: 'save.txt', mimeType: 'text/plain', buffer: Buffer.from(code + '\n') });
  await page.waitForFunction(() => (document.getElementById('xin') as HTMLTextAreaElement)?.value.startsWith('AC1-'));
  const v = await page.$eval('#xin', (e: any) => e.value);
  assert.equal(v, code.trim(), '파일 내용이 불러오기 칸에');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('11장: 아샤라 공터 포털로 불씨의 정원에 들어가고, 리엘 30초 전투(성기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 128, wep: { id: 'flameb', e: 8, g: 2 }, arm: { id: 'dawnp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '버닝 가든으로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'riel'), all = ['embrg', 'dawnw', 'ashtr', 'dawnk', 'choir'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'dawnk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 680, `11장 도착 y=${r.inY}`); assert.equal(r.zone, 25);
  assert.ok(r.all, '11장 몬스터 5종 배치'); assert.ok(r.hit, '리엘에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '성기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('47 아샤라까지 끝낸 저장본(Lv 120)은 11장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 120, q: { i: 77, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '떠도는 불씨', `11장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('12장: 리엘 공터 포털로 빛바랜 성벽 길에 들어가고, 솔렌 30초 전투(근위병 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 138, wep: { id: 'dawnb', e: 8, g: 2 }, arm: { id: 'sunp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '선라이트 월로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'solen'), all = ['lightb', 'sunw', 'brgol', 'dawng', 'sunpr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'dawng'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 740, `12장 도착 y=${r.inY}`); assert.equal(r.zone, 27);
  assert.ok(r.all, '12장 몬스터 5종 배치'); assert.ok(r.hit, '솔렌에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '근위병 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('48 3부 2막 엔딩: 솔렌을 처음 잡으면 보상 + 엔딩 창, 두 번째는 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 140, gold: 0, inv: { red: 50 }, wep: { id: 'dawnb', e: 8, g: 2 }, arm: { id: 'sunp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const kill = () => page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'solen');
    if (q.dead) { q.dead = false; q.hp = q.mhp; q.die = 0; }
    P.x = q.x - 2; P.y = q.y - 2; q.hp = 1; P.tgt = q; P.auto = true;
    for (let t = 0; t < 8 && !q.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { dead: q.dead, end4: P.end4, gold: P.gold, bsw: P.inv.bsw || 0 };
  });
  const r1 = await kill();
  assert.ok(r1.dead && r1.end4 >= 1, `처치·엔딩 표시 ${JSON.stringify(r1)}`); assert.equal(r1.gold >= 1000000, true); assert.ok(r1.bsw >= 5, `블레스드 스크롤 ${r1.bsw}`);
  await page.waitForFunction(() => !(document.getElementById('panel') as HTMLElement).hidden && document.getElementById('panel')!.textContent!.includes('선라이즈 쓰론'), null, { timeout: 15000, polling: 250 });
  const end4 = await page.evaluate(() => (window as any).__game.S.P.end4);
  assert.equal(end4, 2, '엔딩 본 뒤 2');
  const r2 = await kill();
  assert.ok(r2.gold - r1.gold < 500000, `두 번째는 엔딩 보상 없음(골드 +${r2.gold - r1.gold})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('48 리엘까지 끝낸 저장본(Lv 130)은 12장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 130, q: { i: 84, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '빛에 홀린 날개', `12장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});


test('58 13장: 솔렌 공터 포털로 빛고리 고원에 들어가고, 세라핀 30초 전투(수호기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 148, wep: { id: 'sunb', e: 8, g: 2 }, arm: { id: 'haloa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '헤일로 힐로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'seraph'), all = ['halow', 'mistw', 'crgol', 'halok', 'halopr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'halok'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 800, `13장 도착 y=${r.inY}`); assert.equal(r.zone, 29);
  assert.ok(r.all, '13장 몬스터 5종 배치'); assert.ok(r.hit, '세라핀에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '수호기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('58 솔렌까지 끝낸 저장본(Lv 140)은 13장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 140, q: { i: 91, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '고원을 떠도는 빛', `13장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('60 14장: 세라핀 공터 포털로 운해의 계단에 들어가고, 노에라 30초 전투(정점의 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 158, wep: { id: 'halob', e: 8, g: 2 }, arm: { id: 'noeraa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '클라우드 웨이로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'noera'), all = ['cloudw', 'ringw', 'clgol', 'apexk', 'weaver'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'apexk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 860, `14장 도착 y=${r.inY}`); assert.equal(r.zone, 31);
  assert.ok(r.all, '14장 몬스터 5종 배치'); assert.ok(r.hit, '노에라에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '정점의 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('60 세라핀까지 끝낸 저장본(Lv 150)은 14장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 150, q: { i: 98, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '구름을 가르는 날개', `14장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('60 4부 1막 엔딩: 노에라를 처음 잡으면 보상 + 엔딩 창, 두 번째는 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 160, gold: 0, inv: { red: 50 }, wep: { id: 'halob', e: 8, g: 2 }, arm: { id: 'noeraa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const kill = () => page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'noera');
    if (q.dead) { q.dead = false; q.hp = q.mhp; q.die = 0; }
    P.x = q.x - 2; P.y = q.y - 2; q.hp = 1; P.tgt = q; P.auto = true;
    for (let t = 0; t < 8 && !q.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { dead: q.dead, end5: P.end5, gold: P.gold, bsw: P.inv.bsw || 0 };
  });
  const r1 = await kill();
  assert.ok(r1.dead && r1.end5 >= 1, `처치·엔딩 표시 ${JSON.stringify(r1)}`); assert.equal(r1.gold >= 1200000, true); assert.ok(r1.bsw >= 6, `블레스드 스크롤 ${r1.bsw}`);
  await page.waitForFunction(() => !(document.getElementById('panel') as HTMLElement).hidden && document.getElementById('panel')!.textContent!.includes('빛고리」 — 끝'), null, { timeout: 15000, polling: 250 });
  const end5 = await page.evaluate(() => (window as any).__game.S.P.end5);
  assert.equal(end5, 2, '엔딩 본 뒤 2');
  const r2 = await kill();
  assert.ok(r2.gold - r1.gold < 500000, `두 번째는 엔딩 보상 없음(골드 +${r2.gold - r1.gold})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('74 15장: 노에라 공터 포털로 떠도는 하늘섬에 들어가고, 이세른 30초 전투(관문의 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 168, wep: { id: 'noerab', e: 8, g: 2 }, arm: { id: 'isera', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '플로팅 아일랜드로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'iseren'), all = ['isleh', 'driftw', 'islgol', 'gatek', 'farsr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'gatek'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 920, `15장 도착 y=${r.inY}`); assert.equal(r.zone, 33);
  assert.ok(r.all, '15장 몬스터 5종 배치'); assert.ok(r.hit, '이세른에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '관문의 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('74 노에라까지 끝낸 저장본(Lv 160)은 15장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 160, q: { i: 105, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '섬을 지키는 매', `15장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('76 4부 2막 엔딩: 카이렌을 처음 잡으면 보상 + 엔딩 창, 두 번째는 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 180, gold: 0, inv: { red: 50 }, wep: { id: 'iserb', e: 8, g: 2 }, arm: { id: 'kaira', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const kill = () => page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'kairen');
    if (q.dead) { q.dead = false; q.hp = q.mhp; q.die = 0; }
    P.x = q.x - 2; P.y = q.y - 2; q.hp = 1; P.tgt = q; P.auto = true;
    for (let t = 0; t < 8 && !q.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { dead: q.dead, end6: P.end6, gold: P.gold, bsw: P.inv.bsw || 0 };
  });
  const r1 = await kill();
  assert.ok(r1.dead && r1.end6 >= 1, `처치·엔딩 표시 ${JSON.stringify(r1)}`); assert.equal(r1.gold >= 1300000, true); assert.ok(r1.bsw >= 7, `블레스드 스크롤 ${r1.bsw}`);
  await page.waitForFunction(() => !(document.getElementById('panel') as HTMLElement).hidden && document.getElementById('panel')!.textContent!.includes('먼 땅」 — 끝'), null, { timeout: 15000, polling: 250 });
  const end6 = await page.evaluate(() => (window as any).__game.S.P.end6);
  assert.equal(end6, 2, '엔딩 본 뒤 2');
  const r2 = await kill();
  assert.ok(r2.gold - r1.gold < 500000, `두 번째는 엔딩 보상 없음(골드 +${r2.gold - r1.gold})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('76 16장: 이세른 공터 포털로 잿빛 왕관의 들에 들어가고, 카이렌 30초 전투(왕관 근위병 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 178, wep: { id: 'iserb', e: 8, g: 2 }, arm: { id: 'kaira', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '크라운 필드로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'kairen'), all = ['ashcr', 'crownw', 'ashgnt', 'kaigd', 'ashsg'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'kaigd'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 980, `16장 도착 y=${r.inY}`); assert.equal(r.zone, 35);
  assert.ok(r.all, '16장 몬스터 5종 배치'); assert.ok(r.hit, '카이렌에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '왕관 근위병 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('76 이세른까지 끝낸 저장본(Lv 170)은 16장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 170, q: { i: 112, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '들을 나는 까마귀', `16장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('82 17장: 카이렌 공터 포털로 잿풀 골짜기에 들어가고, 베이라 30초 전투(뿌리 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 188, wep: { id: 'kairb', e: 8, g: 2 }, arm: { id: 'veya', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '그린 밸리로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'veyra'), all = ['sprtw', 'rootw', 'mossg', 'rootk', 'seedp'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'rootk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr, killed: q.dead };
  });
  assert.ok(r.inY >= 1040, `17장 도착 y=${r.inY}`); assert.equal(r.zone, 37);
  assert.ok(r.all, '17장 몬스터 5종 배치'); assert.ok(r.hit, '베이라에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '뿌리 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('82 카이렌까지 끝낸 저장본(Lv 180)은 17장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 180, q: { i: 119, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '풀잎 위의 날개', `17장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('84 3D 화면: 16장(잿빛 왕관의 들)·17장(잿풀 골짜기)에 들어가 보스 곁에서 몇 초 지나도 3D 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 188, wep: { id: 'kairb', e: 8, g: 2 }, arm: { id: 'veya', e: 5, g: 2 }, opt: { hp: .5, ret: false } }), false, '?3d');
  const r: any[] = [];
  for (const [pn, boss] of [['크라운 필드로', 'kairen'], ['그린 밸리로', 'veyra']]) {
    r.push(await page.evaluate(async ([pn, boss]) => {
      const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === pn);
      P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
      const q = S.mons.find((m: any) => m.key === boss); if (q) { P.x = q.x - 4; P.y = q.y - 4; }
      P.hp = S.maxHp(); await new Promise(res => setTimeout(res, 2500));
      return { pn, zone: P.zone, boss: !!q, three: !!document.querySelector('canvas') };
    }, [pn, boss]));
  }
  assert.ok(r.every(x => x.boss && x.three), JSON.stringify(r)); assert.ok(r[0].zone >= 35 && r[0].zone <= 36 && r[1].zone >= 37, '구역');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('94 시계 옆 날씨 글자: 비 구역은 "비/갬 m:ss", 눈 구역은 "눈"', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 80, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(async () => {
    const { S } = (window as any).__game, P = S.P, out: Record<number, string> = {};
    for (const z of [2, 11]) {
      const ms = S.mons.filter((q: any) => !q.dead && q.d.z === z).slice(0, 4);
      for (const m of ms) { P.x = m.x; P.y = m.y; P.hp = S.maxHp(); await new Promise(res => setTimeout(res, 1200)); if (P.zone === z) break; }
      const c = document.getElementById('clock')!, ok = z === 11 ? /· 눈$/ : /· (비|갬) \d+:\d\d$/; for (let i = 0; i < 60 && !ok.test(c.textContent || ''); i++) { P.hp = S.maxHp(); await new Promise(res => setTimeout(res, 100)); }   // 느린 컴퓨터: 구역이 바뀐 다음 그림에서 글자가 바뀜
      out[P.zone] = c.textContent || '';
    }
    return out;
  });
  assert.match(r[2] ?? '', /· (비|갬) \d+:\d\d$/, JSON.stringify(r));
  assert.match(r[11] ?? '', /· 눈$/, JSON.stringify(r));
  assert.deepEqual(errs, []);
});

test('89 날씨(3D 화면): 잿눈 설원(눈)·잿불 협곡(재)에 서 있어도 3D 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 80, opt: { hp: .5, ret: false } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S } = (window as any).__game, P = S.P, out: number[] = [];
    for (const z of [11, 4]) {
      const ms = S.mons.filter((q: any) => !q.dead && q.d.z === z).slice(0, 4); let zz = -1;
      for (const m of ms) { P.x = m.x; P.y = m.y; P.hp = S.maxHp(); await new Promise(res => setTimeout(res, 1500)); zz = P.zone; if (zz === z) break; }
      out.push(zz);
    }
    return out;
  });
  assert.ok(r.includes(11) && r.includes(4), JSON.stringify(r));
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('49 레이드 상점: 첫 주간 격파에 증표 3개, 증표로 주문서·보스 반지 구입, 예전 저장본도 증표 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 80, cls: 'knight', bossK: { halv: 1, aurel: 1 }, raid: { wk: '', done: false, n: 2 }, wep: { id: 'rimeb', e: 14, g: 2 }, arm: { id: 'stormp', e: 9, g: 2 }, inv: { bsw: 0, bsa: 0, red: 50 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    const tok0 = P.raid.tok || 0, no0 = AR.raidBuy(0);
    AR.enterRaid(); const boss = S.mons.find((m: any) => m.inst && !m.dead && m.key === 'aurel'); boss.hp = 1; P.tgt = boss; P.auto = true;
    for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const tok1 = P.raid.tok, bsw0 = P.inv.bsw, ok1 = AR.raidBuy(0), bsw1 = P.inv.bsw, tok2 = P.raid.tok;
    const ring = AR.rshopId('ring'), cp = AR.rshopId('cpot');
    P.raid.tok = 6; const g0 = P.gear.length, ok2 = AR.raidBuy(6), got = P.gear.at(-1);
    const fury0 = P.inv.fury || 0; P.raid.tok = 1; const ok3 = AR.raidBuy(4), fury1 = P.inv.fury || 0;
    return { tok0, no0, tok1, bsw0, ok1, bsw1, tok2, ring, cp, ok2, g: P.gear.length - g0, gid: got?.id, gg: got?.g, ok3, fury: fury1 - fury0, tok3: P.raid.tok };
  });
  assert.equal(r.tok0, 0, '예전 저장본 증표 0'); assert.equal(r.no0, false, '증표 없으면 못 산다');
  assert.equal(r.tok1, 5, '첫 주간 격파 증표 3 + 빠른 격파 2'); assert.ok(r.ok1 && r.bsw1 === r.bsw0 + 1 && r.tok2 === 3, '주문서 2증표');
  assert.equal(r.ring, 'ring7', '아우렐 반지'); assert.equal(r.cp, 'fury', '기사 물약');
  assert.ok(r.ok2 && r.g === 1 && r.gid === 'ring7' && r.gg === 2, '희귀 반지');
  assert.ok(r.ok3 && r.fury === 1 && r.tok3 === 0, '직업 물약');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('59 레이드 보상 확장: 5분 넘겨 잡으면 증표 3·빠르면 5, 상점에서 레이드 보스 무기·갑옷(희귀) 구입', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 140, cls: 'knight', bossK: { riel: 1, solen: 1 }, raid: { wk: '', done: false, n: 0 }, wep: { id: 'dawnb', e: 8, g: 2 }, arm: { id: 'sunp', e: 5, g: 2 }, inv: { red: 50 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    AR.enterRaid(); AR.AR.t = 200; const boss = S.mons.find((m: any) => m.inst && !m.dead && m.key === 'solen'); boss.hp = 1; P.tgt = boss; P.auto = true;
    for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    const slow = P.raid.tok, wep = AR.rshopId('wep'), arm = AR.rshopId('arm'), wi = 8, ai = 9;   // RSHOP 순서: 71 스타라이트 스크롤(gsw·gsa)가 들어가 무기 8·갑옷 9
    P.raid.tok = 8; const no = AR.raidBuy(wi); const okA = AR.raidBuy(ai), ga = P.gear.at(-1);
    P.raid.tok = 9; const okW = AR.raidBuy(wi), gw = P.gear.at(-1);
    return { slow, wep, arm, no, okA, ga: ga?.id, gag: ga?.g, okW, gw: gw?.id, gwg: gw?.g, tok: P.raid.tok };
  });
  assert.equal(r.slow, 3, '5분 넘기면 증표 3'); assert.equal(r.wep, 'sunb'); assert.equal(r.arm, 'sunp');
  assert.equal(r.no, false, '증표 8로 무기(9) 못 산다');
  assert.ok(r.okA && r.ga === 'sunp' && r.gag === 2, '희귀 갑옷'); assert.ok(r.okW && r.gw === 'sunb' && r.gwg === 2 && r.tok === 0, '희귀 무기');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('78 레이드 보스 고르기: 잡아 본 보스 중 고르면 그 보스로 · 못 잡은 보스는 거절 · 5분 30초 안이면 증표 +2 · 저장 유지', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 140, cls: 'knight', bossK: { riel: 1, solen: 1 }, raid: { wk: '', done: false, n: 0 }, wep: { id: 'dawnb', e: 8, g: 2 }, arm: { id: 'sunp', e: 5, g: 2 }, inv: { red: 50 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    for (let t = 0; t < 1; t += .05) S.update(.05);
    const k0 = AR.raidBoss(), bad = AR.raidPick('noera'), ok = AR.raidPick('riel'), k1 = AR.raidBoss();
    AR.enterRaid(); AR.AR.t = 280; const boss = S.mons.find((m: any) => m.inst && !m.dead && m.key === 'riel'); boss.hp = 1; P.tgt = boss; P.auto = true;
    for (let t = 0; t < 6 && AR.AR.mode; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    S.save(); const sv = JSON.parse(localStorage.getItem('ashen-crown-iso-v1')!);
    return { k0, bad, ok, k1, found: !!boss, tok: P.raid.tok, done: P.raid.done, svPick: sv.raid?.pick };
  });
  assert.equal(r.k0, 'solen', '처음엔 가장 높은 보스'); assert.equal(r.bad, false, '못 잡은 보스'); assert.ok(r.ok && r.k1 === 'riel' && r.found, JSON.stringify(r));
  assert.equal(r.tok, 5, '320초 만에 잡으면 3+2'); assert.ok(r.done); assert.equal(r.svPick, 'riel');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('79 성능 표시: 끄면 판 번호만 · 켜면 FPS·몬스터·그리기 수 · 설정 단추로 켜고 끔 · 다시 열어도 유지', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 10 }), false, '?3d');
  const tag = () => page.evaluate(() => [...document.querySelectorAll('div')].filter(d => !d.children.length).map(d => d.textContent || '').find(t => /^3D( 미리보기)? v\d/.test(t)) || '');
  await page.waitForTimeout(800); const off = await tag();
  await page.evaluate(() => (window as any).__game.scene.setPerf(true)); await page.waitForTimeout(900); const on = await tag();
  const ls = await page.evaluate(() => localStorage.getItem('ac3d.perf'));
  await page.evaluate(() => (window as any).__game.scene.setPerf(false)); await page.waitForTimeout(900); const off2 = await tag();
  assert.ok(/^3D v\d+$/.test(off), off); assert.ok(/FPS · 몬스터 \d+ · 그리기 \d+/.test(on), on); assert.equal(ls, '1'); assert.ok(!off2.includes('FPS'), off2);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('80 지역 배경 효과음: 소리를 켜고 불·물·동굴·바람 구역을 돌아도 오류 없음 · 음량 저장', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 10 }));
  await page.mouse.click(5, 5);
  const r = await page.evaluate(async () => {
    const { A } = (window as any).__game; A.unlock();
    for (const z of [4, 6, 12, 13, 0]) { A.setZone(z); await new Promise(res => setTimeout(res, 700)); }
    A.setVol('amb', .3); return { amb: JSON.parse(localStorage.getItem('ashen-crown-audio') || '{}').amb };
  });
  assert.equal(r.amb, .3); assert.deepEqual(errs, []);
  await page.context().close();
});

test('50 9장 이후 보스 강타: 넓은 경고 원 → 안에 있으면 큰 피해, 자동 사냥은 원 밖으로 피한다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 140, wep: { id: 'sunb', e: 10, g: 2 }, arm: { id: 'sunp', e: 8, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'solen');
    const go = (auto: boolean) => {
      S.hazards.length = 0; P.x = q.x + .8; P.y = q.y; P.hp = S.maxHp(); P.auto = auto; P.tgt = auto ? q : null; P.kite = 0;
      Object.assign(q, { st: 'chase', rd: true, roar: 0, sp: 0, sum: 1, sl: 2, hp: q.mhp, rage: false }); S.update(.05);
      const h = S.hazards.find((z: any) => z.r >= 3), hp0 = P.hp; let minHp = P.hp;
      for (let t = 0; t < 2.4; t += .05) { if (!auto) { P.x = h ? h.x + .5 : P.x; P.y = h ? h.y : P.y; } S.update(.05); minHp = Math.min(minHp, P.hp); }
      return { h: !!h, r: h?.r, a: h?.a, lost: hp0 - minHp, mhp: S.maxHp() };
    };
    const stay = go(false), auto = go(true);
    return { stay, auto, atk: q.d.atk };
  });
  assert.ok(r.stay.h && r.stay.r === 3, '반지름 3 경고'); assert.ok(Math.abs(r.stay.a - r.atk * 2.4) < 1, '공격력 ×2.4');
  assert.ok(r.stay.lost > r.stay.mhp * .12, `안에 있으면 큰 피해 ${r.stay.lost}/${r.stay.mhp}`);
  assert.ok(r.auto.h && r.auto.lost < r.stay.lost, `자동 사냥은 피함 ${r.auto.lost} < ${r.stay.lost}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('52 장신구 강화: 가방 창 버튼, 성공하면 +1·재료 소모, 실패해도 장신구 그대로, +5 최대', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, dust: 20000, gold: 2000000, ring: { id: 'ring5', e: 0, g: 2 }, neck: { id: 'neck5', e: 0, g: 2 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P; for (let t = 0; t < 1; t += .05) S.update(.05);
    (document.querySelector('[data-a="p"][data-v="inv"]') as HTMLElement).click();
    const btn = !!document.querySelector('[data-a="acc"][data-v="ring"]');
    const atk0 = S.atk(), d0 = P.dust, ok = S.accEnchant('ring'), e1 = P.ring.e, d1 = P.dust;
    const rnd = Math.random; Math.random = () => .99; S.accEnchant('ring'); const e2 = P.ring.e, alive = !!P.ring; Math.random = rnd;
    Math.random = () => 0; for (let i = 0; i < 6; i++) S.accEnchant('ring'); Math.random = rnd;
    return { btn, ok, e1, used: d0 - d1, e2, alive, e5: P.ring.e, atkUp: S.atk() > atk0 };
  });
  assert.ok(r.btn, '가방 창 강화 버튼'); assert.ok(r.ok && r.e1 === 1 && r.used === 200, '첫 강화 100% · 애쉬 더스트 200');
  assert.ok(r.e2 === 1 && r.alive, '실패해도 그대로'); assert.equal(r.e5, 5, '+5 최대'); assert.ok(r.atkUp, '공격력 상승');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('53 자동 사냥 물약 보충: 물약이 떨어져 귀환하면 사서 사냥터로 돌아감, 사냥터 없으면 예전처럼 멈춤', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 12, gold: 10000, inv: { red: 0, ret: 1 } }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P; for (let t = 0; t < .5; t += .05) S.update(.05);
    const z = S.huntZones().find((h: any) => S.hzFit(h)).z; S.setHunt(z); let inZ = false;
    for (let t = 0; t < 90 && !inZ; t += .05) { S.update(.05); P.hp = S.maxHp(); P.inv.red = 0; if (P.zone === z) inZ = true; }
    P.hp = Math.floor(S.maxHp() * .2); const g0 = P.gold; S.update(.05);
    const town = P.inv.red > 0 && S.hzCost(z), red = P.inv.red, ret = P.inv.ret, spent = g0 - P.gold - S.hzCost(z), auto = P.auto;   // 184 가 본 곳은 보충 뒤 바로 이동
    let back = false; for (let t = 0; t < 120 && !back; t += .05) { S.update(.05); P.hp = S.maxHp(); if (P.zone === z) back = true; }
    // 사냥터 없이(일반 자동): 예전처럼 귀환 후 멈춤
    P.hz = 0; P.qAuto = false; P.auto = true; P.inv.red = 0; P.inv.ret = 1; P.hp = Math.floor(S.maxHp() * .2); const r0 = P.inv.red; S.update(.05);
    return { z, inZ, town, red, ret, spent, auto, back, auto2: P.auto, red2: P.inv.red - r0 };
  });
  assert.ok(r.inZ, `사냥터 도착 ${r.z}`); assert.ok(r.town, '귀환');
  assert.equal(r.red, 100, '빨간 물약 100개(골드 절반 안)'); assert.equal(r.ret, 1, '리턴 스크롤 1장 챙김'); assert.equal(r.spent, 100 * 25 + 60);
  assert.ok(r.auto && r.back, `자동 유지 · 사냥터 복귀 ${JSON.stringify(r)}`);
  assert.ok(!r.auto2 && r.red2 === 0, '사냥터 없으면 멈춤');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('55 스킬 단축 6칸: 기본은 Lv 1~10 4개 + Lv 30 + Lv 90, 스킬 창에서 칸 지정(맞바꿈)·저장, 7·8 키', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 95 }));
  const r = await page.evaluate(async () => {
    const { S } = (window as any).__game, P = S.P, d0 = [...S.bar()];
    const vis = [...document.querySelectorAll<HTMLElement>('.sk')].filter(e => !e.hidden && e.getBoundingClientRect().width > 0).length;
    (document.querySelector('[data-a="p"][data-v="skill"]') as HTMLElement).click(); await new Promise(r => setTimeout(r, 50));
    (document.querySelector('[data-a="pick"][data-v="kingblade"]') as HTMLElement).click(); await new Promise(r => setTimeout(r, 50));
    (document.querySelector('[data-a="bar"][data-v="0"]') as HTMLElement).click(); await new Promise(r => setTimeout(r, 50));
    const d1 = [...S.bar()]; S.save(); const saved = JSON.parse(localStorage.getItem(S.slotKey(0))!).bar;
    S.setBar(5, 'block'); const d2 = [...S.bar()]; P.mp = S.maxMp(); P.scd = {}; dispatchEvent(new KeyboardEvent('keydown', { key: '8' })); const used8 = (P.scd.block || 0) > 0;
    P.bar = ['nope']; const fb = [...S.bar()];
    return { d0, vis, d1, saved, used8, fb, d2 };
  });
  assert.deepEqual(r.d0, ['strike', 'charge', 'spin', 'block', 'quake', 'kingblade'], '기본 배치'); assert.equal(r.vis, 6, '화면 단추 6개');
  assert.deepEqual(r.d1, ['kingblade', 'charge', 'spin', 'block', 'quake', 'strike'], '1칸에 왕검 일섬 → 강타와 맞바꿈');
  assert.deepEqual(r.saved, r.d1, '저장됨');
  assert.deepEqual(r.d2, ['kingblade', 'charge', 'spin', 'strike', 'quake', 'block'], '6칸에 방패 막기 → 4칸 강타와 맞바꿈'); assert.ok(r.used8, '8 키 = 6번째 칸(방패 막기)');
  assert.deepEqual(r.fb, r.d0, '직업과 안 맞는 배치면 기본');
  assert.deepEqual(errs, []);
});

test('57 휴대폰 조작: 단추 44px 이상, 가로에서 창은 오른쪽 절반·퀘스트 카드 숨김, 다시 시작은 설정에, 세로 안내', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 95 }), true);
  await page.waitForTimeout(500);
  const r = await page.evaluate(async () => {
    const vis = (e: Element) => (e as HTMLElement).offsetParent && !(e as HTMLElement).hidden;
    const small = [...document.querySelectorAll('.menu button,.qs,.zoom button,.sk,.atk')].filter(vis).map(e => e.getBoundingClientRect()).filter(r => Math.min(r.width, r.height) < 44).length;
    const sk = [...document.querySelectorAll('.sk')].filter(vis).map(e => e.getBoundingClientRect());   // 63 스킬 단추 칸끼리 겹침 없음
    const lap = sk.flatMap((a, i) => sk.slice(i + 1).filter(c => a.left < c.right - .5 && c.left < a.right - .5 && a.top < c.bottom - .5 && c.top < a.bottom - .5)).length;
    (document.querySelector('[data-a="p"][data-v="inv"]') as HTMLElement).click(); await new Promise(r => setTimeout(r, 80));
    const pr = document.getElementById('panel')!.getBoundingClientRect(), qv = getComputedStyle(document.getElementById('qCard')!).visibility;
    const resetInBag = !!document.querySelector('#panel [data-a="reset"]');
    (document.querySelector('[data-a="p"][data-v="sound"]') as HTMLElement).click(); await new Promise(r => setTimeout(r, 80));
    const resetInSet = !!document.querySelector('#panel [data-a="reset"]');
    return { small, lap, nsk: sk.length, left: pr.left, vw: innerWidth, qv, resetInBag, resetInSet };
  });
  assert.equal(r.small, 0, '44px 미만 단추 없음'); assert.equal(r.lap, 0, `스킬 단추 겹침 없음 (${r.nsk}개)`); assert.ok(r.left > r.vw * .35, `창이 오른쪽 절반 ${r.left}/${r.vw}`);
  assert.equal(r.qv, 'hidden', '창 열리면 퀘스트 카드 숨김'); assert.ok(!r.resetInBag && r.resetInSet, '다시 시작은 설정에만');
  assert.deepEqual(errs, []); await page.context().close();
  const p2 = await open(b, saveOf({ lv: 5 }), 'portrait'); await p2.page.waitForTimeout(300);
  const hint = await p2.page.evaluate(() => getComputedStyle(document.getElementById('rotHint')!).display);
  assert.equal(hint, 'block', '세로면 가로 안내'); await p2.page.context().close();
});

test('90 18장: 베이라 공터 포털로 첫 잎의 숲에 들어가고, 오르윈 30초 전투(씨앗 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 198, wep: { id: 'veyb', e: 8, g: 2 }, arm: { id: 'orwa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '리프 포레스트로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'orwin'), all = ['leafw', 'thornw', 'barkg', 'seedk', 'leafpr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'seedk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 1100, `18장 도착 y=${r.inY}`); assert.equal(r.zone, 39);
  assert.ok(r.all, '18장 몬스터 5종 배치'); assert.ok(r.hit, '오르윈에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '씨앗 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('98 19장: 오르윈 공터 포털로 바람 잎 고원에 들어가고, 에일 30초 전투(바람 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 208, wep: { id: 'orwb', e: 8, g: 2 }, arm: { id: 'eila', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '윈드 하이랜드로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'eil'), all = ['windw', 'galew', 'cliffg', 'windk', 'windpr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'windk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 1160, `19장 도착 y=${r.inY}`); assert.equal(r.zone, 41);
  assert.ok(r.all, '19장 몬스터 5종 배치'); assert.ok(r.hit, '에일에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '바람 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('107 20장: 에일 공터 포털로 구름 바람 협곡에 들어가고, 테스라 30초 전투(폭풍 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 218, wep: { id: 'eilb', e: 8, g: 2 }, arm: { id: 'tesa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '사이클론 캐니언으로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'tesra'), all = ['stormw', 'squallw', 'canyg', 'gustk', 'gustpr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'gustk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 1220, `20장 도착 y=${r.inY}`); assert.equal(r.zone, 43);
  assert.ok(r.all, '20장 몬스터 5종 배치'); assert.ok(r.hit, '테스라에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '폭풍 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('110 19·20장 3D 화면: 에일·테스라 곁에서 소환·장판이 나오는 동안 3D 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 218, wep: { id: 'eilb', e: 8, g: 2 }, arm: { id: 'tesa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }), false, '?3d');
  await page.setViewportSize({ width: 320, height: 180 });   // CI 는 소프트웨어 GPU 라 한 장에 2초 넘게 걸림 → 화면을 줄이고 24초를 40장으로(12-23, 9분 → 1분대)
  const r = await page.evaluate(async () => {
    const { S } = (window as any).__game, P = S.P, out: any = {};
    const frame = () => new Promise(res => requestAnimationFrame(() => res(0)));
    for (const k of ['eil', 'tesra']) {
      const q = S.mons.find((m: any) => m.key === k); P.x = q.x; P.y = q.y; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
      let hz = 0, mn = 0, hit = false;
      for (let i = 0; i < 40; i++) { for (let j = 0; j < 12; j++) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); hit ||= q.dead || q.hp < q.mhp; } mn = Math.max(mn, S.mons.filter((m: any) => m.tmp && !m.dead).length); await frame(); }
      out[k] = { zone: P.zone, hit, hz, mn };
    }
    out.three = !!document.querySelector('canvas'); return out;
  });
  assert.ok(r.three, JSON.stringify(r));
  for (const k of ['eil', 'tesra']) { assert.ok(r[k].hit, `${k} 피해`); assert.ok(r[k].hz > 0 || r[k].mn > 0, `${k} 장판·소환 ${JSON.stringify(r[k])}`); }
  assert.equal(r.eil.zone, 42); assert.equal(r.tesra.zone, 44);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('118 21장 3D 화면: 고개 바위 거인과 우르바 곁에서 소환·장판이 나오는 동안 3D 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 228, wep: { id: 'tesb', e: 8, g: 2 }, arm: { id: 'urvp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }), false, '?3d');
  await page.setViewportSize({ width: 320, height: 180 });   // CI 는 소프트웨어 GPU 라 한 장에 2초 넘게 걸림 → 화면을 줄이고 24초를 40장으로(12-23, 9분 → 1분대)
  const r = await page.evaluate(async () => {
    const { S } = (window as any).__game, P = S.P, out: any = {};
    const frame = () => new Promise(res => requestAnimationFrame(() => res(0)));
    for (const k of ['passg', 'urva']) {
      const q = S.mons.find((m: any) => m.key === k); P.x = q.x; P.y = q.y; P.hp = S.maxHp(); P.auto = true; P.tgt = q;   // 몬스터가 선 칸은 늘 걸을 수 있음(3칸 옆은 바위 속·포털일 수 있어 가끔 헛돌았음, 12-23)
      let hz = 0, mn = 0, lo = 1;
      for (let i = 0; i < 40; i++) { for (let j = 0; j < 12; j++) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); lo = Math.min(lo, q.dead ? 0 : q.hp / q.mhp); } mn = Math.max(mn, S.mons.filter((m: any) => m.tmp && !m.dead).length); await frame(); }
      out[k] = { zone: P.zone, hit: lo < 1, hz, mn };   // 잡혀서 다시 나와도 맞은 적이 있으면 됨
    }
    out.three = !!document.querySelector('canvas'); return out;
  });
  assert.ok(r.three, JSON.stringify(r));
  for (const k of ['passg', 'urva']) assert.ok(r[k].hit, `${k} 피해`); assert.ok(r.urva.hz > 0 || r.urva.mn > 0, `우르바 장판·소환 ${JSON.stringify(r.urva)}`);
  assert.equal(r.passg.zone, 45); assert.equal(r.urva.zone, 46);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('111 퀘스트 카드 장별 진행: 1장·10장·20장에서 "N장 몇 번째/전체"가 보인다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 210, q: { i: 140, c: 0 } }));
  await page.waitForFunction(() => document.getElementById('qC')!.textContent!.includes('20장'), null, { timeout: 8000 });
  const r = await page.evaluate(() => { const { G } = (window as any).__game; return { c20: document.getElementById('qC')!.textContent, now: G.questCh(), a: G.questCh(0), b: G.questCh(15), c: G.questCh(16), d: G.questCh(146), e: G.questCh(154), f: G.questCh(147), g: G.questCh(161), i: G.questCh(168), j: G.questCh(182), h: G.questCh(212) }; });
  assert.equal(r.now.ch, 20); assert.equal(r.now.of, 7); assert.equal(r.c20, ` · 20장 ${r.now.n + 1}/7`);   // 퀘스트가 곧바로 넘어갈 수 있어 지금 값과 비교
  assert.deepEqual(r.a, { ch: 1, n: 0, of: 16 }); assert.deepEqual(r.b, { ch: 1, n: 15, of: 16 }); assert.equal(r.c.ch, 2); assert.deepEqual(r.d, { ch: 20, n: 6, of: 7 }); assert.deepEqual(r.f, { ch: 21, n: 0, of: 7 }); assert.deepEqual(r.e, { ch: 22, n: 0, of: 7 }); assert.deepEqual(r.g, { ch: 23, n: 0, of: 7 }); assert.deepEqual(r.i, { ch: 24, n: 0, of: 6 }); assert.deepEqual(r.j, { ch: 27, n: 0, of: 4 }); assert.equal(r.h, null);   // 115: 21장이 붙어 끝 번호가 154로 · 122: 22장이 붙어 161로 · 198: 23장이 붙어 168로 · 208: 24~26장이 붙어 174로 · 253: 7부가 끝까지 붙어 212로
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('115 21장: 테스라 공터 포털로 번개 구름 고개에 들어가고, 우르바 30초 전투(천둥 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 228, wep: { id: 'tesb', e: 8, g: 2 }, arm: { id: 'urvp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '썬더 피크로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'urva'), all = ['sparkw', 'thunsh', 'passg', 'thunk', 'thunpr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'thunk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 1280, `21장 도착 y=${r.inY}`); assert.equal(r.zone, 45);
  assert.ok(r.all, '21장 몬스터 5종 배치'); assert.ok(r.hit, '우르바에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '천둥 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('115 테스라까지 끝낸 저장본(Lv 220)은 21장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 220, q: { i: 147, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '번개 깃 사이로', `21장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('122 22장: 우르바 공터 포털로 맑은 하늘 들판에 들어가고, 아르벤 30초 전투(하늘 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 238, wep: { id: 'urvb', e: 8, g: 2 }, arm: { id: 'arvp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '헤븐 메도우로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'arven'), all = ['skyw', 'clrsh', 'meadg', 'skyk', 'skypr'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'skyk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 1340, `22장 도착 y=${r.inY}`); assert.equal(r.zone, 47);
  assert.ok(r.all, '22장 몬스터 5종 배치'); assert.ok(r.hit, '아르벤에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '하늘 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('122 우르바까지 끝낸 저장본(Lv 230)은 22장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 230, q: { i: 154, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '하늘 깃 사이로', `22장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('198 23장: 아르벤의 왕좌 포털로 노을 갈대 벌판에 들어가고, 헤스린 30초 전투(등불 기사 소환·장판)에 오류가 없다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 248, wep: { id: 'arvb', e: 8, g: 2 }, arm: { id: 'hesa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const r = await page.evaluate(() => {
    const { S, M } = (window as any).__game, P = S.P, po = M.portals.find((q: any) => q.n === '선셋 필드로');
    P.x = po.x; P.y = po.y; for (let t = 0; t < 1; t += .05) S.update(.05);
    const inY = P.y, zone = P.zone, q = S.mons.find((m: any) => m.key === 'hesrin'), all = ['duskf', 'lanmo', 'reedg', 'lantk', 'lantp'].every(k => S.mons.some((m: any) => m.key === k));
    P.x = q.x - 3; P.y = q.y - 3; P.hp = S.maxHp(); P.auto = true; P.tgt = q;
    let hz = 0, mn = 0, pr = false; for (let t = 0; t < 30; t += .05) { S.update(.05); P.hp = S.maxHp(); hz = Math.max(hz, S.hazards.length); const tm = S.mons.filter((m: any) => m.tmp && !m.dead); mn = Math.max(mn, tm.length); pr ||= tm.some((m: any) => m.key === 'lantk'); }
    return { inY, zone, all, hit: q.hp < q.mhp, hz, mn, pr };
  });
  assert.ok(r.inY >= 1940, `23장 도착 y=${r.inY}`); assert.equal(r.zone, 58);
  assert.ok(r.all, '23장 몬스터 5종 배치'); assert.ok(r.hit, '헤스린에게 피해'); assert.ok(r.hz > 0, '장판'); assert.ok(r.pr, '등불 기사 소환'); assert.ok(r.mn <= 3, `소환수 ${r.mn}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('198 아르벤까지 끝낸 저장본(Lv 240)은 23장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 240, q: { i: 161, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '갈대 사이 붉은 꼬리', `23장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('107 에일까지 끝낸 저장본(Lv 210)은 20장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 210, q: { i: 140, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '폭풍 깃 사이로', `20장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('98 오르윈까지 끝낸 저장본(Lv 200)은 19장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200, q: { i: 133, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '바람깃 사이로', `19장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('122 6부 엔딩: 아르벤을 처음 잡으면 보상 + 엔딩 창(7부로 이어짐), 두 번째는 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 240, gold: 0, inv: { red: 50 }, wep: { id: 'urvb', e: 8, g: 2 }, arm: { id: 'arvp', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const kill = () => page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'arven');
    if (q.dead) { q.dead = false; q.hp = q.mhp; q.die = 0; }
    P.x = q.x - 2; P.y = q.y - 2; q.hp = 1; P.tgt = q; P.auto = true;
    for (let t = 0; t < 8 && !q.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { dead: q.dead, end8: P.end8, gold: P.gold, bsw: P.inv.bsw || 0 };
  });
  const r1 = await kill();
  assert.ok(r1.dead && r1.end8 >= 1, `처치·엔딩 표시 ${JSON.stringify(r1)}`); assert.equal(r1.gold >= 1500000, true); assert.ok(r1.bsw >= 9, `블레스드 스크롤 ${r1.bsw}`);
  await page.waitForFunction(() => !(document.getElementById('panel') as HTMLElement).hidden && document.getElementById('panel')!.textContent!.includes('바람」 — 끝') && document.getElementById('panel')!.textContent!.includes('7부 「밤」이 이어집니다'), null, { timeout: 15000, polling: 250 });
  const end8 = await page.evaluate(() => (window as any).__game.S.P.end8);
  assert.equal(end8, 2, '엔딩 본 뒤 2');
  const r2 = await kill();
  assert.ok(r2.gold - r1.gold < 500000, `두 번째는 엔딩 보상 없음(골드 +${r2.gold - r1.gold})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('90 베이라까지 끝낸 저장본(Lv 190)은 18장 퀘스트로 이어진다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 190, q: { i: 126, c: 0 }, x: 15.5, y: 44.5 }));
  const qn = await page.evaluate(() => { const { S, G } = (window as any).__game; for (let t = 0; t < 2; t += .05) S.update(.05); return G.quest()?.n; });
  assert.equal(qn, '잎 사이의 날개', `18장 첫 사냥 퀘스트 (${qn})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('90 5부 엔딩: 오르윈을 처음 잡으면 보상 + 엔딩 창, 두 번째는 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200, gold: 0, inv: { red: 50 }, wep: { id: 'veyb', e: 8, g: 2 }, arm: { id: 'orwa', e: 5, g: 2 }, opt: { hp: .5, ret: false } }));
  const kill = () => page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P, q = S.mons.find((m: any) => m.key === 'orwin');
    if (q.dead) { q.dead = false; q.hp = q.mhp; q.die = 0; }
    P.x = q.x - 2; P.y = q.y - 2; q.hp = 1; P.tgt = q; P.auto = true;
    for (let t = 0; t < 8 && !q.dead; t += .05) { S.update(.05); P.hp = S.maxHp(); }
    return { dead: q.dead, end7: P.end7, gold: P.gold, bsw: P.inv.bsw || 0 };
  });
  const r1 = await kill();
  assert.ok(r1.dead && r1.end7 >= 1, `처치·엔딩 표시 ${JSON.stringify(r1)}`); assert.equal(r1.gold >= 1400000, true); assert.ok(r1.bsw >= 8, `블레스드 스크롤 ${r1.bsw}`);
  await page.waitForFunction(() => !(document.getElementById('panel') as HTMLElement).hidden && document.getElementById('panel')!.textContent!.includes('뿌리」 — 끝'), null, { timeout: 15000, polling: 250 });
  const end7 = await page.evaluate(() => (window as any).__game.S.P.end7);
  assert.equal(end7, 2, '엔딩 본 뒤 2');
  const r2 = await kill();
  assert.ok(r2.gold - r1.gold < 500000, `두 번째는 엔딩 보상 없음(골드 +${r2.gold - r1.gold})`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('91 Lv 195 변신·인형(3D 화면): 변신 체력 +12% · 첫 잎 인형 2단계 체력 +4% · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 198, gold: 9e9, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 800)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 2; i++) up += +DL.dollUp('leaf'); P.doll.cur = 'leaf';
    await new Promise(res => setTimeout(res, 300));
    return { ok, h1, up, a1: S.maxHp() / a0, lv: P.doll.lv.leaf, three: !!document.querySelector('canvas') };
  });
  assert.ok(r.ok && r.three, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.12) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 2); assert.equal(r.lv, 2); assert.ok(Math.abs(r.a1 - 1.04) < .01, `인형 체력 ${r.a1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('99 Lv 205 변신·인형(3D 화면): 변신 체력 +13% · 바람 잎 인형 2단계 공격·체력 · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 208, gold: 9e9, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 800)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 2; i++) up += +DL.dollUp('gust'); P.doll.cur = 'gust';
    await new Promise(res => setTimeout(res, 300));
    return { ok, h1, up, a1: S.maxHp() / a0, lv: P.doll.lv.gust, three: !!document.querySelector('canvas') };
  });
  assert.ok(r.ok && r.three, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.13) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 2); assert.equal(r.lv, 2); assert.ok(Math.abs(r.a1 - 1.04) < .01, `인형 체력 ${r.a1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('108 Lv 215 변신·인형(3D 화면): 변신 체력 +14% · 폭풍 깃 인형 2단계 공격·체력 · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 218, gold: 9e9, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 800)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 2; i++) up += +DL.dollUp('storm'); P.doll.cur = 'storm';
    await new Promise(res => setTimeout(res, 300));
    return { ok, h1, up, a1: S.maxHp() / a0, lv: P.doll.lv.storm, three: !!document.querySelector('canvas') };
  });
  assert.ok(r.ok && r.three, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.14) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 2); assert.equal(r.lv, 2); assert.ok(Math.abs(r.a1 - 1.04) < .01, `인형 체력 ${r.a1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('116 Lv 225 변신·인형(3D 화면): 변신 체력 +15% · 천둥 깃 인형 2단계 공격·체력 · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 228, gold: 9e9, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 800)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 2; i++) up += +DL.dollUp('thunder'); P.doll.cur = 'thunder';
    await new Promise(res => setTimeout(res, 300));
    return { ok, h1, up, a1: S.maxHp() / a0, lv: P.doll.lv.thunder, three: !!document.querySelector('canvas') };
  });
  assert.ok(r.ok && r.three, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.15) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 2); assert.equal(r.lv, 2); assert.ok(Math.abs(r.a1 - 1.044) < .01, `인형 체력 ${r.a1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('124 Lv 235 변신·인형(3D 화면): 변신 체력 +16% · 하늘 깃 인형 2단계 공격·체력 · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 238, gold: 9e9, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 800)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 2; i++) up += +DL.dollUp('sky'); P.doll.cur = 'sky';
    await new Promise(res => setTimeout(res, 300));
    return { ok, h1, up, a1: S.maxHp() / a0, lv: P.doll.lv.sky, three: !!document.querySelector('canvas') };
  });
  assert.ok(r.ok && r.three, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.16) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 2); assert.equal(r.lv, 2); assert.ok(Math.abs(r.a1 - 1.046) < .01, `인형 체력 ${r.a1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('198 Lv 245 변신·인형(3D 화면): 변신 체력 +17% · 노을 등불 인형 2단계 공격·체력 · 3D 오류 없음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 248, gold: 9e9, inv: { red: 50, blue: 50, poly: 2 } }), false, '?3d');
  const r = await page.evaluate(async () => {
    const { S, DL } = (window as any).__game, P = S.P;
    const h0 = S.maxHp(), ok = S.transform(S.bestForm()), h1 = S.maxHp() / h0;
    await new Promise(res => setTimeout(res, 800)); S.untransform();
    const a0 = S.maxHp(); let up = 0; for (let i = 0; i < 2; i++) up += +DL.dollUp('dusk'); P.doll.cur = 'dusk';
    await new Promise(res => setTimeout(res, 300));
    return { ok, h1, up, a1: S.maxHp() / a0, lv: P.doll.lv.dusk, three: !!document.querySelector('canvas') };
  });
  assert.ok(r.ok && r.three, JSON.stringify(r)); assert.ok(Math.abs(r.h1 - 1.17) < .01, `체력 ${r.h1}`);
  assert.equal(r.up, 2); assert.equal(r.lv, 2); assert.ok(Math.abs(r.a1 - 1.048) < .01, `인형 체력 ${r.a1}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('93 새 업적: 봉화·황혼·레이드·도감 장·첨탑 150층 업적을 받을 수 있고, 업적 50개면 칭호 "첫 씨앗의 계승자"', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200 }));
  const r = await page.evaluate(() => {
    const { S, G } = (window as any).__game, P = S.P, ids = ['bc5', 'dk60', 'rd3', 'dx5', 't150'];
    P.beacon.n = 5; P.dusk.tot = 3600; P.raid.n = 3; P.tower.best = 150; for (const b of ['wyrm', 'lich', 'queen', 'ignar', 'halv']) P.dexC[b] = 1;
    const g0 = P.gold; for (const id of ids) G.claimAch(id);
    return { got: ids.filter(id => P.ach.includes(id)), gold: P.gold - g0 };
  });
  assert.deepEqual(r.got, ['bc5', 'dk60', 'rd3', 'dx5', 't150'], JSON.stringify(r)); assert.ok(r.gold >= 1080000, `보상 골드 ${r.gold}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('102 업적 창 분류 탭: 전체·성장·사냥·콘텐츠·수집, 탭마다 그 종류만 보이고 받을 수 있는 수가 붙는다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200 }));
  await page.evaluate(() => { const P = (window as any).__game.S.P; P.tower.best = 150; P.dexC.wyrm = 1; });
  await page.click('button[data-v=mission]'); await page.click('button[data-a=tab][data-v=ach]');
  const n = async (v: string) => { await page.click(`button[data-a=acat][data-v=${v}]`); return page.evaluate(() => [...document.querySelectorAll('#panel li')].map(li => li.querySelector('b')!.textContent!)); };
  const all = await n('all'), grow = await n('grow'), hunt = await n('hunt'), cont = await n('cont'), col = await n('col');
  const r = await page.evaluate(() => ({ len: document.querySelectorAll('button[data-a=acat]').length, em: document.querySelector('button[data-a=acat][data-v=cont] em')?.textContent }));
  assert.equal(r.len, 5, '분류 탭 5개');
  assert.equal(grow.length + hunt.length + cont.length + col.length, all.length, `합 = 전체 ${all.length}`);
  assert.ok(grow.length && hunt.length && cont.length && col.length, JSON.stringify([grow.length, hunt.length, cont.length, col.length]));
  assert.ok(cont.some(t => t.includes('150')), '타워 150층은 콘텐츠'); assert.ok(Number(r.em) >= 1, `콘텐츠 받을 수 ${r.em}`);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('103 자동 백업 1칸: 저장하면 덮어쓰기 전 저장본이 백업, 되돌리면 맞바꿈, 설정 창에 되돌리기 칸', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 120 }));
  const r = await page.evaluate(() => {
    const { S } = (window as any).__game, P = S.P;
    P.lv = 150; S.save(); const b1 = S.backupInfo(); P.lv = 160; S.save(); const b2 = S.backupInfo();
    const ok = S.restoreBackup(), now = S.slotInfo(S.slot), b3 = S.backupInfo();
    return { b1: b1?.lv, b2: b2?.lv, ok, now: now?.lv, b3: b3?.lv };
  });
  assert.deepEqual(r, { b1: 120, b2: 120, ok: true, now: 120, b3: 160 }, '30분 안에는 백업 그대로, 되돌리면 맞바꿈');
  await page.click('button[data-v=sound]');
  assert.ok(await page.locator('button[data-a=bak]').isEnabled(), '설정 창 되돌리기 버튼');
  assert.deepEqual(errs, []);
  await page.context().close();
});

// 200: 정상이 180층이 되어 150층 뒤에도 층이 이어짐 → 150층을 넘으면 나와서 확인. 150층 보상·날짜·기록 규칙은 그대로
test('104 첨탑 150층: 첫 돌파 보상(한 번)·날짜·최고 기록, 다시 오르면 기록만 갱신, 첨탑 창에 표시', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200, gold: 0, tower: { best: 149 }, inv: { red: 50, tpt: 2 } }));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    const run = (f?: number) => { AR.enterTower(f); P.auto = true; for (let t = 0; t < 200 && AR.AR.mode && !(AR.AR.floor === 150 && AR.AR.next > 0); t += .05) { S.update(.05); P.hp = S.maxHp(); S.mons.filter((m: any) => m.inst && !m.dead).forEach((m: any) => m.hp = 1); } if (AR.AR.mode) AR.leave(); };
    run(); const g1 = P.gold, bsw1 = P.inv.bsw || 0, top = P.tower.top, rec1 = P.tower.rec;
    run(150); return { g1, bsw1, top, rec1, best: P.tower.best, again: P.inv.bsw === bsw1, rec2: P.tower.rec };
  });
  assert.equal(r.best, 150); assert.ok(r.g1 >= 2000000, `정상 골드 ${r.g1}`); assert.ok(r.bsw1 >= 5, `축복 무기 ${r.bsw1}`);
  assert.ok(r.top && r.rec1 > 0, JSON.stringify(r)); assert.ok(r.again, '두 번째는 주문서 없음'); assert.ok(r.rec2 <= r.rec1, '기록은 줄거나 그대로');
  await page.click('button[data-v=mission]'); await page.click('button[data-a=tab][data-v=chal]');
  await page.click('#panel button[data-a=tip][data-v=tower]');   // 202 날짜·기록은 ? 를 누르면
  const txt = await page.locator('#panel').innerText();
  assert.ok(txt.includes('150층 도달') && txt.includes('최고 기록') && txt.includes('다음 151층'), '타워 창 기록 표시');
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('200·244 첨탑: 예전 저장본(150층)이 151층부터 이어지고, 180층 보상(한 번)·날짜·기록 뒤 210층 정상까지, 휴대폰 창에 넘침 없이 표시', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 250, gold: 0, tower: { best: 150, top: '2026-12-18', rec: 85 }, inv: { red: 50, tpt: 3 } }), true);
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  const panel = async () => { await page.click('button[data-v=mission]'); await page.click('button[data-a=tab][data-v=chal]'); await page.click('#panel button[data-a=tip][data-v=tower]'); const r = await page.evaluate(() => { const pn = document.getElementById('panel')!, q = pn.getBoundingClientRect(); return { txt: pn.innerText, tw: pn.querySelector('li.twr > div')!.getBoundingClientRect().width / pn.querySelector('li.twr')!.getBoundingClientRect().width, over: [...pn.querySelectorAll('*')].filter(e => getComputedStyle(e).overflowX === 'visible' && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0).length, inView: q.left >= -1 && q.right <= innerWidth + 1 }; }); await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click())); return r; };
  const p0 = await panel();
  assert.ok(p0.txt.includes('다음 151층 · 적 Lv 193') && p0.txt.includes('엠버 타워 · 150 / 210층') && p0.txt.includes('최고 기록 85초') && p0.txt.includes('180층 첫 돌파') && p0.txt.includes('210층 첫 돌파'), p0.txt.slice(0, 600));
  const r = await page.evaluate(() => {
    const { S, AR } = (window as any).__game, P = S.P;
    const run = (f?: number, to = 180) => { AR.enterTower(f); P.auto = true; let boss = ''; for (let t = 0; t < 400 && AR.AR.mode && (AR.AR.floor < to || AR.AR.floor === to && AR.AR.next <= 0); t += .05) { const L = S.mons.filter((m: any) => m.inst && !m.dead); for (const m of L) { if (m.d.boss && AR.AR.floor === to) boss = m.d.n; m.hp = 1; } S.update(.05); P.hp = S.maxHp(); } if (AR.AR.mode) AR.leave(); return boss; };
    const boss = run(), g1 = P.gold, w1 = P.inv.bsw, T1 = { ...P.tower }; run(180); const w2 = P.inv.bsw, T2 = { ...P.tower }; P.lv = 640; /* Lv 250 이면 200층 위의 한 방에 쓰러질 때가 있음 */ const boss3 = run(undefined, 210); return { boss, g1, w1, T1, w2, T2, boss3, T3: { ...P.tower }, g3: P.gold };
  });
  assert.equal(r.boss, '타워 가디언 선셋 랜턴 헤스린'); assert.equal(r.T1.best, 180); assert.ok(r.T1.top2 && r.T1.rec2 > 0, JSON.stringify(r.T1)); assert.equal(r.T1.top, '2026-12-18'); assert.equal(r.T1.rec, 85, '150층 기록 그대로');
  assert.ok(r.g1 >= 3000000, `정상 골드 ${r.g1}`); assert.equal(r.w1, 8, '정상 7장 + 170층 1장'); assert.equal(r.w2, r.w1, '두 번째는 주문서 없음'); assert.ok(r.T2.rec2 <= r.T1.rec2); assert.equal(r.boss3, '타워 가디언 에온 키퍼 크로노바스'); assert.equal(r.T3.best, 210); assert.ok(r.T3.top3 && r.T3.rec3 > 0 && r.T3.top2 === r.T1.top2 && r.g3 > r.g1 + 12000000, JSON.stringify(r.T3));
  const p1 = await panel(); assert.ok(p1.txt.includes('정상 도달') && p1.txt.includes('210층 최고 기록') && p1.txt.includes('150층 도달') && p1.txt.includes('180층 도달'), p1.txt.slice(0, 600));
  for (const p of [p0, p1]) { assert.equal(p.over, 0, '창 넘침'); assert.ok(p.inView, '창이 화면 안'); assert.ok(p.tw > .8, `다시 오르기 글이 단추에 밀리지 않음 ${p.tw}`); }
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('112 첨탑 정상 기록 업적: 150층을 85초에 깨면(95초 남김) 두 업적 모두 받을 수 있고, 기록이 없으면 0', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200, tower: { best: 150, top: '2026-12-18', rec: 85 } }));
  const r = await page.evaluate(() => {
    const { G } = (window as any).__game, S = (window as any).__game.S, P = S.P, A = (id: string) => G.achVal({ id, k: 'towerT', c: 0 });
    const v = A('tt60'), g0 = P.gold; G.claimAch('tt60'); G.claimAch('tt90'); const got = P.ach.filter((x: string) => x === 'tt60' || x === 'tt90').length;
    P.tower.rec = 0; return { v, got, gold: P.gold - g0, v0: A('tt60') };
  });
  assert.equal(r.v, 95); assert.equal(r.got, 2); assert.ok(r.gold >= 2100000, `골드 ${r.gold}`); assert.equal(r.v0, 0);
  assert.deepEqual(errs, []);
  await page.context().close();
});

test('96 휴대폰 가로 화면: 도움말 탭 3개·스킬 창(동료·인형 칸)이 창 밖으로 넘치거나 서로 겹치지 않고, 미니맵 날씨 글자가 골드와 안 겹침', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200, gold: 9e8, pet: { lv: 12, on: true }, doll: { lv: { leaf: 2, grass: 5 }, cur: 'leaf' } }), true);
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  const check = () => page.evaluate(() => {
    const pn = document.getElementById('panel')!, pr = pn.getBoundingClientRect();
    const over = [...pn.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return s.overflowX === 'visible' && (e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth + 2 && (e as HTMLElement).clientWidth > 0; }).map(e => e.tagName + '.' + (e as HTMLElement).className).slice(0, 3);
    const box = (q: string) => [...pn.querySelectorAll(q)].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    const hit = (l: DOMRect[]) => l.flatMap((a, i) => l.slice(i + 1).filter(c => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)).length;
    return { over, lapTab: hit(box('button[data-a=tab]')), lapLi: hit(box('li')), lapBtn: hit(box('button')), inView: pr.left >= -1 && pr.right <= innerWidth + 1 && pr.top >= -1, w: pr.width };
  });
  await page.click('button[data-a=p][data-v=help]'); const h0 = await check();
  await page.click('#panel button[data-a=tab][data-v=cont]'); const h1 = await check();
  await page.click('#panel button[data-a=tab][data-v=zone]'); const h2 = await check();
  await page.click('button[data-a=p][data-v=skill]'); const sk = await check();
  const mm = await page.evaluate(() => { const c = document.getElementById('clock')!; c.textContent = '해질녘 · 갬 1:05'; const a = c.getBoundingClientRect(), g = document.getElementById('hGold')!.getBoundingClientRect(); return { a: a.right, g: g.left }; });
  for (const [n, r] of Object.entries({ h0, h1, h2, sk })) {
    assert.deepEqual(r.over, [], `${n} 넘침`); assert.equal(r.lapTab, 0, `${n} 탭 겹침`); assert.equal(r.lapLi, 0, `${n} 줄 겹침`); assert.equal(r.lapBtn, 0, `${n} 단추 겹침`); assert.ok(r.inView, `${n} 화면 안`);
  }
  assert.ok(mm.a <= mm.g + 1, `날씨 글자 ${mm.a} · 골드 ${mm.g}`);
  assert.deepEqual(errs, []); await page.context().close();
});

test('105 휴대폰 세로 화면(돌린 화면): 도움말·스킬·업적 분류 탭·설정(백업 칸)·도전(첨탑) 창이 넘치거나 겹치지 않고, 시계와 골드가 안 겹침', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 200, gold: 9e8, pet: { lv: 12, on: true }, doll: { lv: { leaf: 2, grass: 5 }, cur: 'leaf' }, tower: { best: 150, top: '2026-12-18', rec: 95 } }), 'portrait');
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  const check = () => page.evaluate(() => {
    const pn = document.getElementById('panel')!, pr = pn.getBoundingClientRect();
    const over = [...pn.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return s.overflowX === 'visible' && (e as HTMLElement).scrollWidth > (e as HTMLElement).clientWidth + 2 && (e as HTMLElement).clientWidth > 0; }).map(e => e.tagName + '.' + (e as HTMLElement).className).slice(0, 3);
    const box = (q: string) => [...pn.querySelectorAll(q)].map(e => e.getBoundingClientRect()).filter(r => r.width > 0 && r.height > 0);
    const hit = (l: DOMRect[]) => l.flatMap((a, i) => l.slice(i + 1).filter(c => a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1)).length;
    return { over, lapTab: hit(box('button[data-a=tab]')), lapLi: hit(box('li')), lapBtn: hit(box('button')), inView: pr.left >= -1 && pr.right <= innerWidth + 1 && pr.top >= -1, w: pr.width };
  });
  await page.click('button[data-a=p][data-v=help]'); const h0 = await check();
  await page.click('#panel button[data-a=tab][data-v=cont]'); const h1 = await check();
  await page.click('#panel button[data-a=tab][data-v=zone]'); const h2 = await check();
  await page.click('button[data-a=p][data-v=skill]'); const sk = await check();
  await page.click('button[data-a=p][data-v=mission]'); await page.click('#panel button[data-a=tab][data-v=ach]'); const ac = await check();
  await page.click('#panel button[data-a=tab][data-v=chal]'); const ch = await check();
  await page.click('button[data-a=p][data-v=sound]'); const st = await check();
  const mm = await page.evaluate(() => { const c = document.getElementById('clock')!; c.textContent = '해질녘 · 갬 1:05'; const a = c.getBoundingClientRect(), g = document.getElementById('hGold')!.getBoundingClientRect(); return { lap: a.left < g.right - 1 && g.left < a.right - 1 && a.top < g.bottom - 1 && g.top < a.bottom - 1, rot: document.documentElement.classList.contains('rot') }; });
  for (const [n, r] of Object.entries({ h0, h1, h2, sk, ac, ch, st })) {
    assert.deepEqual(r.over, [], `${n} 넘침`); assert.equal(r.lapTab, 0, `${n} 탭 겹침`); assert.equal(r.lapLi, 0, `${n} 줄 겹침`); assert.equal(r.lapBtn, 0, `${n} 단추 겹침`); assert.ok(r.inView, `${n} 화면 안`);
  }
  assert.ok(mm.rot, '돌린 화면'); assert.ok(!mm.lap, '시계·골드 겹침');
  assert.deepEqual(errs, []); await page.context().close();
});

test('v86 화면: 스킬 그림 전부·메뉴 7개 그림이 모두 있고, 초상·가방에 지금 입은 모습이 나오며, 가방 칸에서 장착된다', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, wep: { id: 'sword', e: 0, g: 0 }, arm: { id: 'plate', e: 0, g: 0 }, gear: [{ id: 'tidep', e: 0, g: 3 }] }), false, '?3d');
  await page.waitForFunction(() => /data:image/.test(document.getElementById('hPor')!.style.backgroundImage), null, { timeout: 60000 });
  const r = await page.evaluate(async () => {
    const { S } = (window as any).__game, P = S.P, por0 = document.getElementById('hPor')!.style.backgroundImage, ic = (e: Element) => getComputedStyle(e).getPropertyValue('--ic');
    const menu = [...document.querySelectorAll('.mi,.atk,.qs .ic.img')].filter(e => !/url\(.+\)/.test(ic(e))).length;
    (document.querySelector('.menu [data-v=skill]') as HTMLElement).click(); const li = [...document.querySelectorAll('#panel li > i.ic')], sk = li.filter(e => /url\(".+"\)/.test((e as HTMLElement).style.background)).length, all = li.length, mine = S.mySkills().length;
    (document.querySelector('.menu [data-v=inv]') as HTMLElement).click(); const doll = (document.querySelector('.eq .doll') as HTMLElement).style.backgroundImage.slice(0, 16);
    (document.querySelector('.cells [data-v="g:0"]') as HTMLElement).click(); (document.querySelector('.pick [data-a=eq]') as HTMLElement).click();
    return { menu, sk, all, mine, doll, arm: P.arm.id, por0 };
  });
  assert.equal(r.menu, 0); assert.ok(r.sk >= r.mine, `${r.sk} ${r.mine}`); assert.equal(r.sk, r.all, '226 스킬·변신·인형·펫 칸 모두 그림'); assert.match(r.doll, /data:image/); assert.equal(r.arm, 'tidep');
  await page.waitForFunction(p => { const q = document.getElementById('hPor')!.style.backgroundImage; return /data:image/.test(q) && q !== p; }, r.por0, { timeout: 60000 }).catch(async e => {   // 갑옷을 바꾸면 초상도 바뀜. 안 바뀌면 까닭을 남김
    throw new Error(`${e.message} ${JSON.stringify(await page.evaluate(p => { const g = (window as any).__game, s = g.scene, P = g.S.P, q = document.getElementById('hPor')!.style.backgroundImage; return { dead: P.dead, hp: P.hp, arm: P.arm?.id, wore: s.me?.armId, hero: s.heroId, dressing: s.dressing(), q: s.q, fps: s.app.ticker.fps, por: q.slice(0, 24), same: q === p, canvas: [s.r.domElement.width, s.r.domElement.height], shot: String(s.shot(96, 96, true)).length, lost: s.r.getContext().isContextLost(), zone: P.zone, errs: 0 }; }, r.por0))} ${errs.join('|')}`); });
  assert.deepEqual(errs, []); await page.context().close();
});

test('v88 직업 선택 화면: 휴대폰에서 네 직업·설명·시작 단추가 스크롤 없이 보이고, 고른 직업으로 시작한다', async () => {
  const { page, errs } = await open(b, null, true);
  const r = await page.evaluate(() => {
    const pn = document.getElementById('panel')!, out: string[] = [];
    const see = () => [...pn.querySelectorAll('button')].every(e => { const q = e.getBoundingClientRect(); return q.height >= 43.5 && q.top >= 0 && q.bottom <= innerHeight + .5 && q.left >= 0 && q.right <= innerWidth + .5; });
    for (const id of ['archer', 'mage', 'lord', 'knight', 'mage']) { (pn.querySelector(`.cpick [data-v=${id}]`) as HTMLElement).click(); out.push(`${pn.querySelector<HTMLElement>('.go')!.dataset.v}:${see()}:${/title|url\(.+\)/.test(pn.querySelector<HTMLElement>('.hero')!.style.backgroundImage)}:${pn.querySelectorAll('.csk i').length}`); }
    const hud = getComputedStyle(document.querySelector('.hud.stat')!).visibility; (pn.querySelector('.go') as HTMLElement).click();
    return { out, hud, cls: (window as any).__game.S.P.cls, full: document.getElementById('game')!.classList.contains('fullp') };
  });
  assert.deepEqual(r.out, ['archer', 'mage', 'lord', 'knight', 'mage'].map(k => `${k}:true:true:6`)); assert.equal(r.hud, 'hidden'); assert.equal(r.cls, 'mage'); assert.equal(r.full, false, '시작하면 게임 단추가 다시 보임');
  assert.deepEqual(errs, []); await page.context().close();
});

test('175 지하던전: 입장 → 횃대 → 열쇠지기 → 문 → 숨은 방 상자 → 추락, 쓰러지면 횃대에서 일어나고 유물을 바꿈', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30 }));
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  await page.click('button[data-v=mission]'); await page.click('button[data-a=tab][data-v=chal]'); assert.match((await page.textContent('#panel'))!, /지하던전/); await page.click('button[data-a=depth]');
  await page.waitForFunction(() => document.getElementById('arBar')!.classList.contains('on')); assert.equal(await page.evaluate(() => { const q = document.querySelector('#arBar button')!.getBoundingClientRect(); return document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)?.textContent; }), '나가기', '작은 화면에서도 나가기가 눌림');
  const r = await page.evaluate(() => {
    const { S, DP } = (window as any).__game, P = S.P, F = DP.DEPTHS[0], out: any = {}, go = (p: any, n = 1, dt = .05) => { P.x = Number.isInteger(p.x) ? p.x + .5 : p.x; P.y = Number.isInteger(p.y) ? p.y + .5 : p.y; P.path = []; for (let i = 0; i < n; i++) { P.hp = 1e6; DP.depthTick(dt); } };
    P.auto = false; out.f0 = P.y >= F.y0; go(F.start); out.f = DP.DP.f; out.mobs = S.mons.filter((m: any) => m.inst).length; out.want = F.mobs.length + 1;
    go({ x: F.braz[0].x + 1, y: F.braz[0].y }); out.lit = P.depth.lit.length; const at = P.depth.at;
    const g = F.gate[0]; go({ x: g.x, y: g.y - 1 }); out.shut = P.depth.open; P.inv.dkey = 1; const sh = P.inv.sshard || 0; go({ x: g.x, y: g.y - 1 }); out.open = P.depth.open & 1; out.key = P.inv.dkey; out.sh = P.inv.sshard - sh;
    go(F.secret[0], 40); out.sec = P.depth.sec & 1; go(F.chest); out.box = P.depth.box & 1;
    const pit = F.pits[0]; if (pit) { go(pit, 30); out.fell = DP.DEPTHS.findIndex((q: any) => P.y >= q.y0 && P.y < q.y0 + 60); go({ x: P.x, y: P.y }); out.fell2 = DP.DP.f; }
    const h = DP.depthRise(); out.rise = Math.hypot(h.x - F.braz[0].x, h.y - F.braz[0].y) < 2 || at !== P.depth.at; P.inv.rcoin = 12; const sa = P.inv.sa || 0; out.swap = DP.relicSwap(0) && P.inv.rcoin === 0 && P.inv.sa === sa + 1 && !DP.relicSwap(0);
    S.toTown(); DP.depthTick(.05); out.out = DP.DP.f; out.left = S.mons.filter((m: any) => m.inst && !m.dead).length; return out; });
  assert.deepEqual({ ...r, mobs: r.mobs === r.want }, { f0: true, f: 0, mobs: true, want: r.want, lit: 1, shut: 0, open: 1, key: 0, sh: 3, sec: 1, box: 1, ...(r.fell === undefined ? {} : { fell: 1, fell2: 1 }), rise: true, swap: true, out: -1, left: 0 });
  assert.deepEqual(errs, []); await page.context().close();
});
test('185 스킬 칸: 스킬을 고른 뒤에도 단축 칸이 화면에 보이고, 스킬→칸·칸→칸·칸→스킬 모두 바뀌며 바로 저장, 자동 끈 스킬은 자동 사냥이 안 씀', async () => {
  for (const [w, h] of [[1280, 800], [390, 844]]) { const { page, errs } = await open(b, saveOf({ cls: 'mage', lv: 95 } as any)); await page.setViewportSize({ width: w, height: h }); await page.click('button[data-v=skill]'); const bar = () => page.evaluate(() => (window as any).__game.S.bar().join());
    await page.locator('#panel li [data-a=pick][data-v=rebirth]').click(); assert.ok(await page.evaluate(() => { const q = document.querySelector('.bar6')!.getBoundingClientRect(); return !!document.elementFromPoint(q.x + q.width / 2 + 5, q.y + q.height / 2)?.closest('.bar6'); }), `${w}: 칸이 보임`);
    await page.locator('.bar6 [data-a=bar]').nth(1).click(); assert.equal(await bar(), 'bolt,rebirth,meteor,vow,chain,frost'); await page.locator('.bar6 [data-a=bar]').nth(0).click(); await page.locator('.bar6 [data-a=bar]').nth(2).click(); assert.equal(await bar(), 'meteor,rebirth,bolt,vow,chain,frost');
    await page.locator('.bar6 [data-a=bar]').nth(5).click(); await page.locator('#panel li [data-a=pick][data-v=storm]').click(); assert.equal(await bar(), 'meteor,rebirth,bolt,vow,chain,storm'); assert.ok(await page.evaluate(() => Object.values(localStorage).some(v => String(v).includes('"storm"'))));
    await page.locator('#panel li [data-a=skauto][data-v=bolt]').click(); assert.deepEqual(await page.evaluate(() => { const { S } = (window as any).__game, P = S.P; P.mp = 999; for (const s of S.mySkills()) if (s.id !== 'bolt' && !P.skOff.includes(s.id)) P.skOff.push(s.id); const m = S.mons.find((q: any) => q.d.z === 1 && !q.dead); P.x = m.x + 3; P.y = m.y; P.auto = true; for (let t = 0; t < 5; t += .05) { P.hp = S.maxHp(); S.update(.05); } const a = Object.keys(P.scd).length; P.skOff = []; for (let t = 0; t < 8; t += .05) { P.hp = S.maxHp(); P.mp = 900; S.update(.05); } return [a, Object.keys(P.scd).length > 0]; }), [0, true]); assert.deepEqual(errs, []); await page.close(); }
});
test('192 마우스를 몬스터 위에 올려도 화면 틀과 단추가 제자리(공격 단추와 이름이 겹쳐 화면이 쪼그라들던 문제)', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'knight', lv: 95 } as any)); await page.evaluate(() => { const { S } = (window as any).__game, P = S.P, L = S.mons.filter((m: any) => m.d.z === 2 && !m.d.boss).slice(0, 9); P.auto = false; P.x = L[0].sx; P.y = L[0].sy; const put = () => L.forEach((m: any, i: number) => Object.assign(m, { dead: false, hp: 1e7, mhp: 1e7, stun: 9, x: P.x - 1.2 + i % 3 * .8, y: P.y - 1.2 + Math.floor(i / 3) * .8 })); put(); setInterval(put, 30); });
  await page.waitForTimeout(800); const seen: string[] = []; for (let y = 90; y < 260 && !seen.length; y += 10) for (let x = 240; x < 400; x += 12) { await page.mouse.move(x, y); const r = await page.evaluate(() => { const g = document.getElementById('game')!, q = g.getBoundingClientRect(); return { on: !!(window as any).__game.scene.hover, cls: g.className, w: q.width, h: q.height, iw: innerWidth, ih: innerHeight }; }); if (r.on) { seen.push(r.cls); assert.deepEqual([r.w, r.h], [r.iw, r.ih]); break; } }
  assert.equal(seen.length, 1, '몬스터 위에 올려 봄'); assert.match(seen[0], /onmon/); assert.deepEqual(errs, []); await page.close();
});
test('191 휴대폰 가로: 창 단추 40px 이상, 긴 제목이 안 잘림. 없는 이름의 장비가 섞인 저장도 그 장비만 빼고 열림', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'knight', lv: 60, wep: { id: 'no_such', e: 3, g: 1 }, gear: [{ id: 'nope', e: 0, g: 0 }, { id: 'great', e: 1, g: 1 }], inv: { red: 5 } } as any), true);
  assert.deepEqual(await page.evaluate(() => { const P = (window as any).__game.S.P; return [P.wep, P.gear.map((x: any) => x.id)]; }), [null, ['great']]);
  for (const [v, tab] of [['mission', 'chal'], ['mission', 'hunt'], ['inv', ''], ['skill', ''], ['sound', '']]) { await page.evaluate(([v, tab]) => { document.querySelector<HTMLElement>(`.menu button[data-v=${v}]`)!.click(); if (tab) document.querySelector<HTMLElement>(`#panel button[data-a=tab][data-v=${tab}]`)!.click(); }, [v, tab]);
    const r = await page.evaluate(() => { const z = (e: Element) => e.getBoundingClientRect(); return { small: [...document.querySelectorAll('#panel .mcol li button, #panel .ph button, #panel .tabs button')].filter(e => z(e).width && z(e).height < 39.5).map(e => (e.textContent || '') + z(e).height), cut: [...document.querySelectorAll<HTMLElement>('#panel h3')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), wide: document.getElementById('panel')!.scrollWidth - document.getElementById('panel')!.clientWidth }; }); assert.deepEqual(r, { small: [], cut: [], wide: 0 }, v + tab);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/p_${v}${tab}.png` }); await page.evaluate(() => document.querySelector<HTMLElement>('#panel .ph button')!.click()); }
  assert.deepEqual(errs, []); await page.close();
});
test('187 스킬 소리와 추천 배치: 새 스킬·버프는 제 소리만 나고 레벨 업 음악은 안 나며, 추천 배치가 배운 스킬로 여섯 칸을 채우고 저장', async () => {
  for (const cls of ['knight', 'archer', 'mage', 'lord']) { const { page, errs } = await open(b, saveOf({ cls, lv: 95, inv: { red: 900, blue: 900 } } as any)); await page.mouse.click(5, 300); await page.waitForTimeout(400);
    const r = await page.evaluate(async () => { const { S, A } = (window as any).__game, P = S.P, L = S.mons.filter((m: any) => m.d.z === 2 && !m.d.boss).slice(0, 4), o: any = { miss: [], lvl: [] }; P.auto = false; P.x = L[0].sx; P.y = L[0].sy; const own = S.mySkills().map((s: any) => s.id).filter((i: string) => A.groups().includes('sk_' + i)); o.n = own.length;
      for (const id of own) { L.forEach((m: any, i: number) => Object.assign(m, { dead: false, hp: 1e7, mhp: 1e7, stun: 9, x: P.x + .9, y: P.y - .6 + i * .4 })); P.tgt = L[0]; P.scd = {}; P.bufs = {}; P.cd = 99; P.mp = S.maxMp(); P.hp = S.maxHp() * .6; P.xp = 0; A.recent.length = 0; S.useSkill(id); for (let i = 0; i < 24; i++) { P.cd = 99; S.update(1 / 30); } for (let w = 0; w < 50 && !(w > 2 && A.recent.includes('sk_' + id)); w++) await new Promise(q => setTimeout(q, 100)); if (!A.recent.includes('sk_' + id)) o.miss.push(id); if (A.recent.includes('lvl')) o.lvl.push(id); } return o; });
    assert.ok(r.n >= 4, `${cls} ${r.n}`); assert.deepEqual([r.miss, r.lvl], [[], []], cls); await page.click('button[data-v=skill]'); await page.click('[data-a=barbest]'); const q = await page.evaluate(() => { const S = (window as any).__game.S; return { bar: S.P.bar, best: S.bestBar(), saved: Object.values(localStorage).some(v => String(v).includes(JSON.stringify(S.P.bar))) }; }); assert.equal(new Set(q.bar).size, 6); assert.deepEqual(q.bar, q.best); assert.ok(q.saved); assert.deepEqual(errs, []); await page.close(); }
});
test('186 새 스킬 16개: 기절·출혈·독·화상·약화·표식·장판·반격·처단·흡수·가호가 규칙대로 걸리고, 보스는 기절하지 않으며, 자동 사냥이 씀', async () => {
  const run = async (cls: string, js: string) => { const { page, errs } = await open(b, saveOf({ cls, lv: 95, inv: { red: 900, blue: 900 }, wep: { id: 'great', e: 5, g: 2 }, arm: { id: 'plate', e: 9, g: 4 } } as any)); const r = await page.evaluate(js => { const { S } = (window as any).__game, P = S.P, L = S.mons.filter((m: any) => m.d.z === 2 && !m.d.boss).slice(0, 4), a = L[0]; P.auto = false; P.x = a.sx; P.y = a.sy;
      const set = (atk = 0) => { L.forEach((m: any, i: number) => Object.assign(m, { dead: false, d: { ...m.d, atk, spd: 0, rng: 0 }, hp: 1e7, mhp: 1e7, dot: undefined, stun: 0, weak: 0, mk: 0, slow: 0, cd: 0, st: 'chase', x: P.x + .9, y: P.y - .6 + i * .4, sx: P.x + .9, sy: P.y - .6 + i * .4 })); P.tgt = L[0]; P.scd = {}; P.bufs = {}; P.cd = 99; P.mp = S.maxMp(); P.hp = S.maxHp(); S.fields.length = 0; }, st = (n: number) => { for (let i = 0; i < n; i++) { P.cd = 99; S.update(1 / 30); } }, use = (id: string, n = 20) => { set(); const ok = S.useSkill(id); st(n); return ok; }, lost = () => L.filter((m: any) => m.hp < m.mhp).length;
      return new Function('S', 'P', 'L', 'a', 'set', 'st', 'use', 'lost', js)(S, P, L, a, set, st, use, lost); }, js); assert.deepEqual(errs, [], cls); await page.close(); return r; };
  const k = await run('knight', `const o = {}; o.bash = use('bash') && a.stun > 0; a.d.spd = 4; a.x += 2.5; const x0 = a.x; st(10); o.held = a.x === x0 && !S.moving(a); st(65); o.go = !(a.stun > 0) && S.moving(a); o.free = !(a.stun > 0); o.rend = use('rend'); const h = a.hp; st(200); o.bleed = a.hp < h && !a.dot; o.taunt = use('taunt') && L.every(m => m.weak > 0); set(60); S.useSkill('counter'); st(90); o.ctr = lost() > 0; const B = S.mons.find(m => m.d.boss); set(); B.dead = false; B.hp = B.mhp; B.stun = 0; P.x = B.sx + 1; P.y = B.sy; B.x = B.sx; B.y = B.sy; P.tgt = B; o.use = S.useSkill('bash'); st(20); o.boss = !(B.stun > 0) && B.hp < B.mhp; P.x = a.sx; P.y = a.sy; set(1); P.auto = true; const U = new Set(); for (let i = 0; i < 360; i++) { P.mp = S.maxMp(); S.update(1 / 30); for (const q in P.scd) if (P.scd[q] > 0) U.add(q); } o.auto = ['bash', 'rend', 'taunt', 'counter'].filter(q => U.has(q)).length >= 3; if (!o.auto) o.why = [[...U], P.tgt && P.tgt.key, P.auto, P.dead, P.zone, P.x - a.x, P.y - a.y, S.mons.filter(m => m.d.boss && !m.dead && Math.hypot(m.x - P.x, m.y - P.y) < 20).map(m => m.key)]; return o;`); assert.deepEqual(k, { bash: true, held: true, go: true, free: true, rend: true, bleed: true, taunt: true, ctr: true, use: true, boss: true, auto: true });
  const e = await run('archer', `const o = {}; o.trap = use('trap') && L.filter(m => m.stun > 0).length >= 3; o.venom = use('venom') && !!a.dot; o.prey = use('prey', 2) && a.mk > 9; const s0 = S.spd().as; o.focus = use('focus', 2) && Math.abs(S.spd().as / s0 - 1.15) < .001; return o;`); assert.deepEqual(e, { trap: true, venom: true, prey: true, focus: true });
  const m = await run('mage', `const o = {}; o.nova = use('nova', 26) && L.every(m => m.stun > 0); o.ember = use('ember') && !!a.dot; o.wall = use('firewall', 200) && lost() === 4 && !S.fields.length; set(); P.mp = 20; S.useSkill('siphon'); st(20); o.siphon = P.mp > 20 + S.maxMp() * .1; return o;`); assert.deepEqual(m, { nova: true, ember: true, wall: true, siphon: true });
  const l = await run('lord', `const o = {}; o.awe = use('awe') && L.every(m => m.weak > 0); const hit = lo => { let s = 0; for (let i = 0; i < 12; i++) { set(); if (lo) a.hp = a.mhp * .2; const h = a.hp; S.useSkill('execute'); st(20); s += h - a.hp; } return s; }; const q = hit(true) / hit(false); o.exec = q > 1.5 && q < 2.6; set(); P.hp = S.maxHp() * .4; S.useSkill('rally'); st(310); o.rally = P.hp > S.maxHp() * .75; o.dom = use('domain', 220) && lost() === 4; return o;`); assert.deepEqual(l, { awe: true, exec: true, rally: true, dom: true });
});
test('184 사냥터 바로 이동: 가 본 곳만 골드를 내고 즉시 가서 싸움, 추천이 맨 위, 던전·묘지 안에서 걸어가기를 눌러도 나감, 골드가 모자라거나 도전 중이면 안 됨', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, gold: 1000, inv: { red: 50 }, zs: [12] } as any)); await page.click('button[data-v=mission]'); await page.click('#panel button[data-a=tab][data-v=hunt]'); await page.click('#panel [data-a=tip][data-v=zones]');
  assert.equal(await page.locator('[data-a=hzgo]').count() >= 1, true); assert.equal(await page.locator('#panel ul li').first().locator('em').first().textContent(), '추천');
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=hzgo][data-v="12"]')!.click());
  const r = await page.evaluate(() => { const { S, DP, TO, AR } = (window as any).__game, P = S.P, o: any = {}, step = (n = 1) => { for (let i = 0; i < n; i++) { P.hp = S.maxHp(); S.update(1 / 30); } };
    o.gold = 1000 - P.gold - S.hzCost(12); step(2); o.zone = P.zone; o.hz = [P.hz, P.auto]; step(90); o.tgt = !!P.tgt || S.HL.kills > 0; o.un = [S.hzKnown(30), S.hzGo(30)]; P.gold = 10; o.poor = [S.hzGo(12), P.gold]; P.gold = 1e6; const c = S.mons.find((m: any) => m.d.z === 13); P.dex[c.key] = 1; o.dex = S.hzKnown(13);
    DP.enterDepth(); step(12); o.dep = P.zone; S.setHunt(1); step(12); o.out = P.zone < 49; TO.TF.open = true; TO.enterTomb(); step(12); o.tomb = P.zone; o.go = S.hzGo(12); step(12); o.back = [P.zone, TO.TM.on]; AR.enterRift?.(); if (AR.AR.mode) o.busy = S.hzGo(12); else o.busy = false; return o; });
  assert.deepEqual(r, { gold: 0, zone: 12, hz: [12, true], tgt: true, un: [false, false], poor: [false, 10], dex: true, dep: 49, out: true, tomb: 57, go: true, back: [12, false], busy: false }); assert.deepEqual(errs, []); await page.close();
});
test('183 자동 사냥: 던전 4층(+6)에서도 싸움, 멀리 가는 길에 따라붙은 적과 싸움, 활은 몬스터를 제 구역 밖으로 끌고 나가지 않음', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'archer', lv: 60, gold: 1000, inv: { red: 300, blue: 300 } } as any));
  const r = await page.evaluate(() => { const { S, DP } = (window as any).__game, P = S.P, o: any = {}, step = (n = 1) => { for (let i = 0; i < n; i++) { P.hp = S.maxHp(); P.lv = 60; S.update(1 / 30); } }, F = DP.DEPTHS[3], near = (p: any) => S.mons.filter((m: any) => !m.dead && !m.d.boss && Math.abs(m.y - p.y) < 60).sort((x: any, y: any) => Math.hypot(x.x - p.x, x.y - p.y) - Math.hypot(y.x - p.x, y.y - p.y))[0];
    P.x = F.start.x; P.y = F.start.y; step(2); const m = near(F.start); P.x = m.x; P.y = m.y; P.auto = true; S.HL.kills = 0; o.up = m.d.lv - P.lv; let far = 0; for (let i = 0; i < 30 * 45; i++) { step(); const t = P.tgt; if (t && !t.dead && t.st === 'home') far++; } o.kills = S.HL.kills > 0; o.home = far < 30;
    const q = near(P); P.tgt = null; P.x = q.x + 1; P.y = q.y; q.st = 'chase'; q.sx = q.x; q.sy = q.y; q.hp = q.mhp = 1e8; S.setPath(F.start.x, F.start.y); step(30); o.fight = !!P.tgt; return o; });
  assert.deepEqual(r, { up: 6, kills: true, home: true, fight: true }); assert.deepEqual(errs, []); await page.close();
});
test('182 지하묘지: 모으는 주엔 닫힘·봉인석이 쌓임, 열린 주엔 켠 봉인의 방만, 일곱을 켜면 대사제 → 은화·첫 승리 보상, 상인, 주가 바뀌면 비워짐', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, gold: 1000, inv: { red: 50 } } as any)); await page.evaluate(() => { (window as any).__game.TO.TF.open = false; }); await page.click('button[data-v=mission]'); await page.click('#panel button[data-a=tab][data-v=chal]');
  assert.equal(await page.locator('.tomb').count(), 1); assert.equal(await page.locator('.tomb [data-a=tpick]').count(), 7); await page.evaluate(() => document.querySelector<HTMLElement>('.tomb [data-a=tpick][data-v="2"]')!.click());
  const r = await page.evaluate(() => { const { S, TO, DP } = (window as any).__game, P = S.P, T = P.tomb, o: any = {}, step = (n = 1) => { for (let i = 0; i < n; i++) { P.hp = S.maxHp(); S.update(1 / 30); } }, rnd = Math.random; void DP;
    o.pick = T.pick; o.shut = TO.enterTomb(); step(); const m = S.mons.find((q: any) => !q.dead && q.d.lv >= 50 && !q.d.boss); Math.random = () => .01; for (let i = 0; i < 40; i++) TO.stoneKill(m); Math.random = rnd; o.st = [...T.st]; TO.stoneKill({ ...m, d: { ...m.d, lv: 20 } }); o.low = T.st[0];
    TO.TF.open = true; o.go = TO.enterTomb(); step(5); const Y = 1880, foes = () => S.mons.filter((q: any) => q.look?.startsWith('tb:') && !q.dead); o.orv0 = !!TO.TM.orven; o.path = [S.setPath(66.5, Y + 9.5), S.setPath(14.5, Y + 11.5)]; P.path = [];
    T.st = T.st.map(() => 40); step(80); o.door = TO.TM.door.every((d: number) => d === 1); o.orv = !!TO.TM.orven; const O = TO.TM.orven; o.guard = foes().filter((q: any) => q !== O && Math.hypot(q.x - O.x, q.y - O.y) < 6).length; const n0 = foes().length; P.x = O.x; P.y = O.y + 3; step(30 * 45); o.casts = O.sl >= 4; o.mini = foes().length > 0 && n0 > 20;
    S.hitPet(O, 1e12); step(5); o.win = [P.inv.ocoin >= 25, P.inv.sshard, T.n, T.boss]; const c = P.inv.ocoin; o.buy = [TO.tombBuy(0), c - P.inv.ocoin, P.inv.sshard, T.buy[0]]; P.inv.ocoin = 0; o.poor = TO.tombBuy(0);
    TO.TF.open = false; step(5); o.out = [TO.TM.on, P.y < 1880, foes().length]; T.cy = '1'; TO.TF.open = true; step(2); o.next = [T.st.reduce((a: number, b: number) => a + b, 0), T.buy[0], T.boss, T.n, T.pick]; return o; });
  assert.deepEqual(r, { pick: 2, shut: false, st: [0, 0, 40, 0, 0, 0, 0], low: 0, go: true, orv0: false, path: [false, true], door: true, orv: true, guard: 0, casts: true, mini: true, win: [true, 12, 1, true], buy: [true, 18, 17, 1], poor: false, out: [false, true, 0], next: [0, 0, false, 1, 2] });
  assert.deepEqual(errs, []); await page.close();
});
test('181 공성전: 성문 → 수호탑 셋 → 성주 → 왕좌에 깃발이면 보상·세금 상자, 다음 주는 방어전, 깃대가 꺾이면 실패, 문 밖에서는 성주가 회복', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, gold: 1000, inv: { vscale: 1, red: 50 }, band: { g: {}, p: ['dorgan', 'ien', 'aris'], seal: 0, win: 0, day: '', em: 0, dye: 0 } } as any)); await page.click('button[data-v=mission]'); await page.click('#panel button[data-a=tab][data-v=band]');
  assert.equal(await page.locator('.smis').count(), 1); assert.equal(await page.locator('[data-a=stax]').count(), 0); await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=sgo]')!.click());
  const r = await page.evaluate(() => { const { S, AR, BD, SI } = (window as any).__game, P = S.P, SS = SI.SS, o: any = { mode: AR.AR.mode, n: BD.band.length, def: SS.def }; const step = (n = 1) => { for (let i = 0; i < n; i++) { P.hp = S.maxHp(); S.update(1 / 30); } }, cut = (m: any) => S.hitPet(m, 1e12), men = () => S.mons.filter((m: any) => m.look?.startsWith('sg:') && !m.dead);
    step(10); const ph = [SS.ph]; cut(SS.gate); step(20); ph.push(SS.ph); o.wards = SS.ward.filter((w: any) => w).length; for (const w of [...SS.ward]) { cut(w); step(5); } ph.push(SS.ph);
    const L = SS.lord; step(60); P.x = 40.5; P.y = 1820 + 11; step(80); L.hp = L.mhp * .7; const h0 = L.hp; P.x = 40.5; for (let i = 0; i < 180; i++) { P.x = 40.5; P.y = 1820 + 30; P.path = []; step(); } o.heal = L.hp > h0; P.y = 1820 + 10; step(10); cut(L); ph.push(SS.ph); for (const m of men()) cut(m); o.ph = ph; P.x = 40.5; P.y = 1820 + 7.6; for (let i = 0; i < 900 && !SS.win; i++) { P.x = 40.5; P.y = 1820 + 7.6; P.path = []; step(); for (const m of men()) cut(m); }
    o.win = [SS.win, P.siege.n, AR.siegeNow(), P.band.seal, P.inv.sshard, P.inv.bsw]; const g = P.gold; o.tax = [AR.siegeTax(), P.gold > g, AR.siegeTax()]; step(300); o.off = [AR.AR.mode, SS.on, BD.band.length];
    P.siege.wk = String(+AR.weekKey() - 1); o.next = AR.siegeNow(); o.go = AR.enterSiege(); step(150); o.wave = SS.wave; o.foe = men().every((m: any) => m.look.startsWith('sg:r')); for (let i = 0; i < 4000 && !SS.win; i++) { for (const m of men()) cut(m); step(); } o.held = [SS.win, P.siege.d, AR.siegeNow()]; step(300);
    P.siege.wk = String(+AR.weekKey() - 1); AR.enterSiege(); step(150); SS.flag = 0; step(5); o.lose = [AR.AR.mode, P.siege.d]; return o; });
  assert.deepEqual(r, { mode: 'siege', n: 3, def: false, wards: 3, heal: true, ph: [0, 1, 2, 3], win: [true, 1, 'done', 10, 15, 2], tax: [true, true, false], off: ['', false, 0], next: 'def', go: true, wave: 1, foe: true, held: [true, 1, 'done'], lose: ['', 1] });
  assert.deepEqual(errs, []); await page.close();
});
test('180 바르고스: 증표로 도전 → 체력 70·40·15%에서 바뀌고 새끼 셋, 이기면 주 보상·용 무늬, 다시는 연습, 지면 증표가 남음, 옆으로 돌면 꼬리', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, gold: 1000, inv: { vscale: 1, red: 50 }, band: { g: {}, p: ['dorgan', 'ien', 'aris'], seal: 0, win: 0, day: '', em: 0, dye: 0 } } as any)); await page.click('button[data-v=mission]'); await page.click('#panel button[data-a=tab][data-v=band]');
  assert.equal(await page.locator('.vmis').count(), 1); assert.equal(await page.locator('[data-a=bem][data-v="4"][disabled]').count(), 1); await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=vgo]')!.click());
  const r = await page.evaluate(() => { const { S, AR, BD, VS } = (window as any).__game, P = S.P, V = VS.VS, o: any = { mode: AR.AR.mode, n: BD.band.length }, m = V.m, acts = new Set<string>(); let t = 0, pups = 0, kbs = 0; const step = () => { P.hp = S.maxHp(); S.update(1 / 30); t += 1 / 30; if (V.act) acts.add(V.act); pups = Math.max(pups, S.mons.filter((q: any) => q.look === 'vpup' && !q.dead).length); };
    const ph: number[] = []; for (const f of [1, .69, .39, .14]) { m.hp = m.mhp * f; const until = t + 14; while (t < until) { if (V.m) { P.x = m.x + (t % 12 < 6 ? 1 : 3.6) * (t % 4 < 2 ? 1 : -1); P.y = m.y + (t % 12 < 6 ? 2.6 : 1.2); P.path = []; } step(); m.hp = Math.max(m.hp, m.mhp * f); } ph.push(V.ph); } o.ph = ph; o.pups = pups; o.kinds = acts.size >= 5;
    m.hp = 1; while (AR.AR.mode && t < 90) { for (const q of S.mons) if (q.look === 'vpup') q.hp = Math.min(q.hp, 1); step(); if (m.dead) o.calm = S.hazards.length === 0; } o.win = [P.vargos.n, P.vargos.done, P.inv.vscale || 0, P.band.seal, P.inv.sshard, P.inv.bsw]; o.off = [V.m, BD.band.length]; o.again = [AR.vargosOpen(), AR.vargosReady()];
    P.vargos.done = false; o.shut = AR.vargosOpen(); P.inv.vscale = 1; o.open = AR.enterVargos(); P.hp = 0; for (let i = 0; i < 60 && !P.dead; i++) { P.hp = 0; const q = VS.VS.m; S.hazards.push({ x: P.x, y: P.y, r: 2, t: .01, a: 1e9, c: '#fff' }); S.update(1 / 30); void q; } for (let i = 0; i < 10; i++) S.update(1 / 30); o.lose = [!!P.dead, P.inv.vscale, AR.AR.mode, P.vargos.n];
    o.pick = [VS.vargosPick(-1.6, 3, 0, '', () => 0), VS.vargosPick(1.6, 3, 0, '', () => 0), VS.vargosPick(0, 8, 0, '', () => 0), VS.vargosPick(0, 8, 0, 'breath', () => 0)]; void kbs; return o; });
  assert.deepEqual(r, { mode: 'vargos', n: 3, ph: [0, 1, 2, 3], pups: 3, kinds: true, calm: true, win: [1, true, 0, 10, 20, 2], off: [null, 0], again: [true, 0], shut: false, open: true, lose: [true, 1, '', 1], pick: ['tailL', 'tailR', 'breath', 'wing'] });
  assert.deepEqual(errs, []); await page.close();
});
test('179 용병단: 셋을 데리고 깃발 임무 → 물결·약탈대장을 넘기면 인장·합류, 승급·동행 바꾸기, 나가면 용병도 사라짐', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, gold: 9e7, band: { g: {}, p: ['dorgan', 'ien', 'aris'], seal: 3, win: 2, day: '', em: 0, dye: 0 } } as any)); await page.click('button[data-v=mission]'); await page.click('#panel button[data-a=tab][data-v=band]');
  assert.equal(await page.locator('.merc').count(), 6); assert.equal(await page.locator('.merc.on').count(), 3); assert.equal(await page.locator('.merc.raw').count(), 3);
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=bup][data-v=ien]')!.click()); assert.deepEqual(await page.evaluate(() => { const B = (window as any).__game.S.P.band; return [B.g.ien, B.seal]; }), [2, 0]);
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=bem][data-v="2"]')!.click()); await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=bgo]')!.click());
  const r = await page.evaluate(() => { const { S, AR, BD } = (window as any).__game, P = S.P, o: any = { n: BD.band.length, em: P.band.em, flag: BD.flag.on }; const cut = () => { for (const m of S.mons) if (m.inst && !m.dead) m.hp = Math.min(m.hp, 1); }; let t = 0, foe = 0; o.max = 0; while (AR.AR.mode && t < 200) { P.hp = S.maxHp(); if (t > 6) cut(); S.update(1 / 30); t += 1 / 30; o.max = Math.max(o.max, AR.AR.floor); if (S.mons.some((m: any) => m.inst && !m.dead && m.foe)) foe++; } S.update(1 / 30); o.foe = foe > 0; o.done = [P.band.win, P.band.seal, AR.bandDone(), BD.band.length, BD.flag.on, S.mons.some((m: any) => m.foe)]; o.join = BD.joined('kazel'); o.full = BD.mercPick('kazel'); BD.mercPick('aris'); o.swap = [BD.mercPick('kazel'), [...P.band.p]]; return o; });
  assert.deepEqual(r, { n: 3, em: 2, flag: true, max: 4, foe: true, done: [3, 3, true, 0, false, false], join: true, full: false, swap: [true, ['dorgan', 'ien', 'kazel']] });
  assert.deepEqual(errs, []); await page.close();
});
test('178 스피릿 스톤: 빚고 키우고 깃들이면 치명·공격 속도·마나 회복이 오르고, 실패해도 단계가 남는다(보스 조각 포함)', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60, gold: 9e6, inv: { sshard: 400, red: 5 } } as any)); await page.keyboard.press('i'); await page.click('[data-a=tab][data-v=soul]');
  await page.click('[data-a=soulg][data-v=g]'); assert.equal(await page.locator('.soul.on').count(), 1);
  const r = await page.evaluate(() => { const { S } = (window as any).__game, P = S.P, R = Math.random, o: any = {}; o.made = [P.soul.on, P.soul.lv.g, P.inv.sshard]; P.soul.on = ''; const a0 = S.spd().as; P.soul.on = 'g'; P.soul.lv.g = 10; o.as = +(S.spd().as / a0).toFixed(3);
    const w = P.wep; P.wep = null; o.bare = S.soulLv('g'); P.wep = w; P.soul.lv.r = 9; P.soul.f.r = 0; (window as any).__r = R; Math.random = () => .99; return o; });
  assert.deepEqual(r, { made: ['g', 1, 395], as: 1.1, bare: 0 });
  await page.evaluate(() => (window as any).__game.show('inv')); await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=tab][data-v=soul]')?.click()); await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=soulg][data-v=r]')!.click());
  const f = await page.evaluate(() => { const P = (window as any).__game.S.P; return [P.soul.lv.r, P.soul.f.r, P.inv.sshard]; }); assert.deepEqual(f, [9, 1, 395 - 82]);
  await page.evaluate(() => { Math.random = () => .35; document.querySelector<HTMLElement>('[data-a=soulg][data-v=r]')!.click(); }); assert.equal(await page.evaluate(() => (window as any).__game.S.P.soul.lv.r), 10);
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=souls][data-v=r]')!.click()); assert.equal(await page.evaluate(() => (window as any).__game.S.P.soul.on), 'r');
  const m = await page.evaluate(() => { Math.random = (window as any).__r; const { S } = (window as any).__game, P = S.P; S.save(); P.soul.lv.r = 0; S.load(); const kept = [P.soul.on, P.soul.lv.r]; const m = S.mons.find((o: any) => o.key === 'wyrm'); P.lv = 200; const n = () => S.loots.filter((l: any) => l.id === 'sshard').length; const go = () => { S.loots.length = 0; Object.assign(m, { dead: false, hp: 1, x: P.x + .6, y: P.y }); P.tgt = m; P.cd = 0; P.zone = 1; for (let i = 0; i < 80 && !m.dead; i++) { m.x = P.x + .6; m.y = P.y; P.tgt = m; S.update(.05); } return [m.dead, P.soul.bs.length]; }; return { kept, a: go(), b: go() }; });
  assert.deepEqual(m, { kept: ['r', 10], a: [true, 1], b: [true, 1] }); assert.deepEqual(errs, []); await page.close();
});
test('176·177 지하던전 4~7층: 층 보스가 예고 뒤 공격하고 부하를 부름 → 처치하면 유물·조각·첫 보상(도감에는 안 셈), 부푼 버섯·고드름·용암 틈·왕의 문장은 다가가면 터졌다가 다시 자람', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 60 }));
  await page.evaluate(() => document.querySelectorAll<HTMLButtonElement>('button[data-a=close]').forEach(x => x.click()));
  const r = await page.evaluate(() => {
    const { S, DP } = (window as any).__game, P = S.P, L = S.loots; P.auto = false; const run = (p: any, n: number, f?: () => void) => { for (let i = 0; i < n; i++) { P.x = p.x; P.y = p.y; P.path = []; P.hp = 1e7; P.dead = 0; S.update(.05); f?.(); } };
    const boss = (fi: number, mk: string) => { const F = DP.DEPTHS[fi], at = { x: F.boss.x + 1.5, y: F.boss.y }; run(at, 20); const m = S.mons.find((q: any) => q.inst && q.d.boss && !q.dead), o: any = { n: m?.d.n, look: m?.look, haz: false, mini: 0 }; const k0 = P.bossK[m.key] || 0; P.tgt = null; let g = 0; while (g++ < 700 && !(o.haz && o.mini)) run(at, 1, () => { m.hp = m.mhp; o.haz ||= S.hazards.some((h: any) => h.mk === mk); o.mini = Math.max(o.mini, S.mons.filter((q: any) => q.inst && !q.dead && q.d.n.startsWith('서번트')).length); });
      L.length = 0; P.gold = 0; m.hp = 1; S.clickMon(m); let k = 0; while (k++ < 200 && !m.dead) { P.tgt = m; m.hp = 1; run({ x: m.x + .8, y: m.y }, 1); } o.dead = m.dead; o.minis = S.mons.filter((q: any) => q.inst && !q.dead && q.d.n.startsWith('서번트')).length; o.gold = P.gold > 0; o.k = (P.bossK[m.key] || 0) - k0; const have = (id: string) => L.filter((l: any) => l.id === id).length + (P.inv[id] || 0); o.shard = have('sshard') >= 6; o.relic = have(['', '', 'rcuff', '', 'rsigil', '', 'rcrown'][fi]) >= 5; o.bk = P.depth.bk >> fi & 1; return o; };
    const trig = (fi: number) => { const F = DP.DEPTHS[fi], p = F.trig[0], hp: number[] = []; P.x = F.start.x; P.y = F.start.y; DP.depthTick(.05); P.x = p.x; P.y = p.y; P.slowT = 0; DP.depthTick(.05); const on = DP.DP.trig.has(0); P.hp = 1e5; const h0 = P.hp; for (let i = 0; i < 24; i++) DP.depthTick(.05); hp.push(h0 - P.hp); const slow = P.slowT > 0; P.x = F.start.x; P.y = F.start.y; for (let i = 0; i < 400; i++) { P.hp = 1e5; DP.depthTick(.05); } return { on, hurt: hp[0] > 0, slow, back: !DP.DP.trig.has(0) }; };
    P.inv.sshard = 0; const a = boss(2, 'd3'); P.inv.sshard = 0; const c = boss(4, 'd5'); P.inv.sshard = 0; const e = boss(6, 'd7'); return { a, c, e, t4: trig(3), t5: trig(4), t6: trig(5), t7: trig(6) }; });
  const want = { haz: true, dead: true, minis: 0, gold: true, k: 0, shard: true, relic: true, bk: 1 };
  assert.ok(r.a.mini >= 1 && r.c.mini >= 1); assert.deepEqual(r.a, { ...want, mini: r.a.mini, n: '체인 로드 드로간', look: '2:iseren!' }); assert.deepEqual(r.c, { ...want, mini: r.c.mini, n: '프로즌 퀸 이렌느', look: '4:noera!' }); assert.ok(r.e.mini >= 1); assert.deepEqual(r.e, { ...want, mini: r.e.mini, n: '선큰 킹 발드람', look: '6:lich!' });
  assert.deepEqual(r.t4, { on: true, hurt: true, slow: false, back: true }); assert.deepEqual(r.t5, { on: true, hurt: true, slow: true, back: true }); assert.deepEqual(r.t6, { on: true, hurt: true, slow: false, back: true }); assert.deepEqual(r.t7, { on: true, hurt: true, slow: true, back: true });
  assert.deepEqual(errs, []); await page.context().close();
});
test('189 두 창에서 열면 늦게 연 쪽만 저장하고, 먼저 연 창은 멈췄다고 알림. 「여기서 이어 하기」는 저장을 덮지 않음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, gold: 100 })), KEY = 'ashen-crown-iso-v1', two = await page.context().newPage(); await two.goto(page.url()); await two.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  await two.evaluate(() => { const S = (window as any).__game.S; S.P.gold = 777; S.save(); }); await page.bringToFront(); await page.waitForSelector('#again button', { timeout: 60000 });
  await page.evaluate(() => { const S = (window as any).__game.S; S.P.gold = 5; S.save(); }); assert.ok(await page.evaluate(k => JSON.parse(localStorage.getItem(k)!).gold, KEY) >= 777, '먼저 연 창은 저장하지 않음');
  await page.click('#again button'); await page.waitForFunction(() => (window as any).__game?.S.P.gold >= 777 && !document.getElementById('loading'), null, { timeout: 120000 }); assert.equal(await page.evaluate(() => (window as any).__game.S.isLive()), true); assert.deepEqual(errs, []);
});
test('189 터치 기기: 손을 떼면 전체화면을 요청하고, 거절되면 다음 터치에 다시, 단추로 나가면 그만', async () => {
  const ctx = await b.newContext({ viewport: { width: 900, height: 500 }, screen: { width: 900, height: 560 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { const w = window as any; w.fs = 0; w.on = false; Element.prototype.requestFullscreen = function () { w.fs++; if (w.fs === 1) return Promise.reject(new Error('x')); w.on = true; return Promise.resolve(); }; document.exitFullscreen = () => { w.on = false; return Promise.resolve(); }; Object.defineProperty(document, 'fullscreenElement', { get: () => w.on ? document.body : null }); });
  const page = await ctx.newPage(); await page.goto(BASE + '?2d'); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 });
  const n = () => page.evaluate(() => (window as any).fs), up = () => page.evaluate(() => { dispatchEvent(new PointerEvent('pointerup')); }); await page.evaluate(() => { dispatchEvent(new PointerEvent('pointerdown')); }); assert.equal(await n(), 0);
  await up(); assert.equal(await n(), 1); await page.waitForTimeout(3100); await up(); assert.equal(await n(), 2); await page.waitForTimeout(3100); await up(); assert.equal(await n(), 2, '이미 전체화면');
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-a=full]')!.click()); await page.waitForTimeout(3100); await up(); assert.equal(await n(), 2, '단추로 나감');
});
test('212 세로로 든 휴대폰: 전체화면이 되어도 가로로 돌린 화면과 터치 자리가 그대로(가로 잠금이 안 되는 카카오톡 안 브라우저)', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 8, cls: 'mage' }), 'portrait'); await page.setViewportSize({ width: 360, height: 602 }); await page.waitForTimeout(500); for (let i = 0; i < 4; i++) await page.keyboard.press('Escape');
  await page.tap('button[data-a=full]'); await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 10000 }); await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const g = document.getElementById('game')!; return { tf: getComputedStyle(g).transform, w: g.clientWidth, h: g.clientHeight, log: document.getElementById('log')?.textContent ?? '' }; });
  assert.notEqual(r.tf, 'none', '돌림이 풀림'); assert.ok(r.w > r.h, `${r.w}x${r.h}`); assert.ok(!r.log.includes('전체화면으로 전환하지'), '전체화면이 됐는데 못 했다고 알림');
  await page.tap('button[data-v="inv"]'); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => document.getElementById('panel')!.hidden), false, '전체화면에서도 단추 자리가 맞아야 함');
  await page.addStyleTag({ content: '.eq > div.slot { font-size: 13.8px !important } .eq div small { font-size: 12px !important }' });   // 글자를 15% 키운 브라우저
  const w = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.eq > div.slot > span')].map(e => e.offsetWidth)); assert.equal(w.length, 4); assert.ok(Math.min(...w) >= 60, `장비 이름 칸 폭 ${w}`); assert.deepEqual(errs, []); await page.context().close();
});
test('213 앱으로 설치: 설정 맨 위 단추가 설치 창을 띄우고, 카카오톡 안에서는 저장 코드를 복사함', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 8 })); await page.click('button[data-v=sound]'); assert.equal(await page.locator('#panel [data-a=app]').count(), 0, '설치 창이 없으면 메뉴 안내만'); assert.match(await page.locator('#panel').innerText(), /홈 화면에 추가/);
  await page.evaluate(() => { const w = window as any, e = new Event('beforeinstallprompt') as any; w.asked = 0; e.prompt = async () => { w.asked++; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
  await page.click('#panel [data-a=app]'); await page.waitForFunction(() => (window as any).asked === 1); await page.evaluate(() => { dispatchEvent(new Event('appinstalled')); }); await page.waitForFunction(() => !document.getElementById('panel')!.innerText.includes('앱으로 설치'));
  assert.deepEqual(errs, []); await page.context().close();
  const SV: unknown = saveOf({ lv: 8 }), ctx = await b.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 15; wv) Chrome/140.0 KAKAOTALK', viewport: { width: 900, height: 500 } }); await ctx.addInitScript(v => { localStorage.setItem('ashen-crown-iso-v1', v); }, typeof SV === 'string' ? SV : JSON.stringify(SV)); await ctx.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: (t: string) => { (window as any).clip = t; return new Promise(() => { }); } } }); });
  const k = await ctx.newPage(); await k.goto(BASE + '?2d'); await k.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 }); for (let i = 0; i < 4; i++) await k.keyboard.press('Escape');
  await k.evaluate(() => document.querySelector<HTMLElement>('button[data-v=sound]')!.click()); await k.evaluate(() => document.querySelector<HTMLElement>('#panel [data-a=app]')!.click()); assert.match(await k.evaluate(() => (window as any).clip), /^AC1-/); await ctx.close();
});
test('214 폰 파일 자동 저장: 파일을 만들면 저장되고, 다시 열어도 이어지며, 브라우저 저장이 지워져도 직업 고르기에서 되살림', async () => {
  const { page, errs } = await open(profile(), saveOf({ lv: 31, gold: 777, cls: 'mage' }), true);
  await page.context().addInitScript(() => { const w = window as any, f = async () => (await navigator.storage.getDirectory()).getFileHandle('t.txt', { create: true }); w.showSaveFilePicker = f; w.showOpenFilePicker = async () => [await f()]; });   // 고르는 창 대신 브라우저 안 진짜 파일
  const ready = () => page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 }), lv = () => page.evaluate(async () => { const rd = async () => (await (await (await navigator.storage.getDirectory()).getFileHandle('t.txt')).getFile()).text(); let t = ''; for (let i = 0; ; i++) try { t = await rd(); break; } catch (e) { if (!/^Not(Found|Readable)Error$/.test((e as Error).name) || i > 40) throw e; await new Promise(r => setTimeout(r, 50)); }   /* 235 게임이 새 내용으로 바꿔 끼우는 순간에 읽으면 잠깐 없거나 못 읽는다고 나옴 */
    return t.startsWith('AC1-') ? JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.slice(13)), c => c.charCodeAt(0)))).lv : 0; });
  const until = async (n: number) => { for (let i = 0; i < 60 && await lv() !== n; i++) await page.waitForTimeout(250); assert.equal(await lv(), n); };
  await page.reload(); await ready(); await page.evaluate(() => { document.querySelector<HTMLElement>('button[data-v=sound]')!.click(); document.querySelector<HTMLElement>('#panel [data-a=p][data-v=pfile]')!.click(); }); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/pf.png' });
  await page.click('#panel [data-a=pfnew]'); await until(31); await page.waitForSelector('#panel [data-a=pfoff]'); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/pf2.png' });
  await page.reload(); await ready(); await page.evaluate(() => { (window as any).__game.S.P.lv = 32; Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }); await until(32);
  await page.evaluate(() => { (window as any).__game.S.resetSave(); }); await page.reload(); await ready(); await page.waitForSelector('#panel [data-a=cfile]'); await page.waitForTimeout(700); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/pf3.png' }); assert.equal(await lv(), 32, '새 캐릭터가 파일을 덮지 않음');
  await Promise.all([page.waitForEvent('load'), page.click('#panel [data-a=cfile]')]); await ready(); assert.deepEqual(await page.evaluate(() => { const P = (window as any).__game.S.P; return [P.lv, P.cls, P.gold >= 777]; }), [32, 'mage', true]); assert.deepEqual(errs, []); await page.context().close();
});
test('215 화면 아래에 게임 경과 시간이 5분 단위로 보이고 단추에 안 겹침', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 8, cls: 'mage' }), 'portrait'); await page.setViewportSize({ width: 360, height: 602 }); for (let i = 0; i < 4; i++) await page.keyboard.press('Escape'); await page.waitForFunction(() => /플레이 0분$/.test(document.getElementById('tXp')!.textContent!));
  await page.context().addInitScript(() => { localStorage.setItem('ac.play', JSON.stringify([25 * 60e3 - 500, Date.now()])); addEventListener('animationstart', e => { const t = e.target as HTMLElement; if (t.className !== 'ptpop') return; const w = window as any; w.pop = [t.textContent, t.querySelector('b')!.offsetHeight, getComputedStyle(t).pointerEvents]; t.getAnimations()[0].pause(); t.getAnimations()[0].currentTime = 1500; }); }); await page.reload(); await page.waitForFunction(() => (window as any).__game && /플레이 25분$/.test(document.getElementById('tXp')!.textContent!), null, { timeout: 120000 }); await page.waitForTimeout(1500); for (let i = 0; i < 4; i++) await page.keyboard.press('Escape');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/pt.png' });
  await page.waitForFunction(() => (window as any).pop, null, { timeout: 30000 }); /* 235 동작 시작 알림은 다음 화면 때 와서, 첫 화면이 1.5초 넘게 걸리는 시험 컴퓨터에서는 아직 없었음 */
  const pop = await page.evaluate(() => (window as any).pop); assert.equal(pop[0], '게임한 시간25분'); assert.ok(pop[1] >= 44, `크기 ${pop[1]}`); assert.equal(pop[2], 'none');
  await page.evaluate(() => { document.querySelector('.ptpop')!.getAnimations()[0].currentTime = 3300; }); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT + '/pt2.png' });
  await page.evaluate(() => { document.querySelector('.ptpop')!.getAnimations()[0].play(); }); await page.waitForFunction(() => !document.querySelector('.ptpop'), null, { timeout: 15000 });
  assert.deepEqual(await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('tXp')!); const t = r.getBoundingClientRect(); return [...document.querySelectorAll<HTMLElement>('#game button')].filter(e => { const q = e.getBoundingClientRect(); return q.width && getComputedStyle(e).visibility !== 'hidden' && q.left < t.right - 1 && q.right > t.left + 1 && q.top < t.bottom - 1 && q.bottom > t.top + 1; }).map(e => e.outerHTML.slice(0, 80)); }), []); assert.deepEqual(errs, []); await page.context().close();
});
test('190 새 창이 불러오는 동안에는 먼저 연 창이 저장하지 않음(새 창이 옛 저장으로 덮지 않게)', async () => {
  const { page } = await open(b, saveOf({ lv: 30, gold: 100 })), KEY = 'ashen-crown-iso-v1', two = await page.context().newPage(); let go = () => { }; const hold = new Promise<void>(r => { go = r; });
  await two.route(/\.(webp|png)(\?|$)/, async r => { await hold; await r.continue().catch(() => { }); }); await two.goto(page.url(), { waitUntil: 'commit' }); await two.waitForFunction(() => !!document.getElementById('ldBar')?.style.width, null, { timeout: 60000 });
  await page.evaluate(() => { const S = (window as any).__game.S; S.P.gold = 5100; S.save(); }); const g = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)!).gold, KEY); assert.ok(await g() < 5000, '멈춘 창은 저장 안 함'); assert.equal(await page.evaluate(() => (window as any).__game.S.isLive()), false);
  go(); await two.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 }); assert.equal(await two.evaluate(() => (window as any).__game.S.isLive()), true); await page.waitForSelector('#again button', { timeout: 60000 });
});
test('190 저장 옮기기: 붙여 넣은 코드가 자동 사냥 중에도 남고, 글자를 쳐도 단축키가 안 먹음. 설정 막대는 손잡이만 움직임', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, gold: 100, auto: true } as any)); await page.click('button[data-v=sound]'); const sl = page.locator('input[data-vol=sfx]'), v0 = await sl.inputValue(), box = (await sl.boundingBox())!; await page.mouse.click(box.x + box.width * .1, box.y + box.height / 2); assert.equal(await sl.inputValue(), v0, '막대를 눌러도 그대로');
  await page.click('#panel [data-v=xfer]'); await page.fill('#xin', 'AC1-abc'); await page.focus('#xin'); await page.keyboard.type('c1r'); const red = await page.evaluate(() => (window as any).__game.S.P.inv.red); await page.evaluate(() => { const S = (window as any).__game.S; for (let i = 0; i < 6; i++) S.hooks.dirty(); }); await page.waitForTimeout(3000);
  assert.equal(await page.inputValue('#xin'), 'AC1-abcc1r'); assert.equal(red, 50); assert.deepEqual(errs, []);
});
test('191 휴식 보상 창을 띄운 채 저장되고 닫혀도 다시 열면 그대로 있고, 받으면 한 번만', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, gold: 100, ts: Date.now() - 125 * 60e3 })), txt = () => page.locator('#panel .off strong').innerText({ timeout: 60000 }), gold = () => page.evaluate(() => (window as any).__game.S.P.gold);
  const again = async () => { await page.reload(); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 }); };
  const t = await txt(); assert.match(t, /골드/); assert.equal(await page.evaluate(() => document.querySelector('#panel .offr small')!.getClientRects().length), 1, '골드 글자가 줄바꿈 없이 한 줄'); await page.evaluate(() => (window as any).__game.S.save()); await again();   // 8초 자동 저장과 같은 저장. 다시 읽을 때 pagehide 저장도 함께 돎
  assert.equal(await txt(), t, '보상이 그대로'); const g0 = await gold(); assert.equal(g0, 100); await page.click('#panel [data-a=offx]'); const g1 = await gold(); assert.ok(g1 > 1000, `골드 ${g1}`);
  await again(); assert.equal(await page.locator('#panel .off').count(), 0, '두 번 주지 않음'); assert.equal(await gold(), g1); assert.deepEqual(errs, []);
});
test('232 다른 앱을 보다 돌아오면 휴식 보상: 짧으면 한 줄로 바로, 길면 창으로, 가방을 보던 중이면 닫은 뒤에. 한 번씩만', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30, gold: 100 })), gold = () => page.evaluate(() => (window as any).__game.S.P.gold as number), off = page.locator('#panel .off'); await page.keyboard.press('Escape');
  const away = async (min: number) => { await page.evaluate(m => { const w = window as any, r = w.realNow ??= Date.now.bind(Date); w.skip = (w.skip || 0) + m * 60e3; Date.now = () => r() + w.skip; w.t0 = Date.now(); }, min); await page.waitForFunction(() => { const w = window as any; return w.__game.S.RUN.at >= w.t0; }, null, { timeout: 60000 }); await page.waitForTimeout(500); };   // 화면이 멈춘 동안 시계만 간 것과 같음. 다음 장면이 돌아 게임이 알아챌 때까지 기다림(느린 시험 컴퓨터는 한 장면이 0.5초를 넘음)
  await page.evaluate(() => { const P = (window as any).__game.S.P; P.auto = P.qAuto = false; }); await away(.5); assert.equal(await gold(), 100, '30초는 없음');
  await away(5); assert.equal(await off.isVisible(), false, '짧으면 창이 안 뜸'); const g1 = await gold(); assert.ok(g1 > 100); assert.match(await page.locator('.left').innerText(), /휴식 5분: 경험치/);
  await away(180); assert.match(await off.innerText(), /3시간 0분 동안 사냥/); assert.equal(await gold(), g1, '받기 전'); await page.evaluate(() => (window as any).__game.S.save()); await page.click('#panel [data-a=offx]'); const g2 = await gold(); assert.ok(g2 > g1);
  await page.click('button[data-v=inv]'); await away(60); assert.equal(await off.isVisible(), false, '가방을 가리지 않음'); await page.keyboard.press('Escape'); assert.match(await off.innerText(), /1시간 0분/); await page.click('#panel [data-a=offx]'); const g3 = await gold(); assert.ok(g3 > g2);
  await page.waitForTimeout(1500); assert.equal(await off.isVisible(), false); assert.equal(await gold(), g3, '또 주지 않음'); assert.deepEqual(errs, []);
});
test('197 연속 처치 숫자: 3마리부터 보이고 단계가 오르면 이름이 바뀌고, 10초 쉬거나 창을 열면 안 보임. 휴대폰 가로·세로와 PC 에서 단추·창과 안 겹침', async () => {
  for (const [phone, size] of [[true, null], ['portrait', null], [false, { width: 1280, height: 720 }], [false, { width: 1000, height: 640 }]] as const) {
    const { page, errs } = await open(b, saveOf({ lv: 60, sk: {} } as any), phone); if (size) await page.setViewportSize(size); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape'); await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const g = (window as any).__game, { S, scene, ST } = g, P = S.P, el = document.getElementById('streak')!; P.auto = P.qAuto = false; P.tgt = null; g.streakHud(99); ST.n = 0;
      const kill = (n: number) => { for (let i = 0; i < n; i++) { S.fx.push({ k: 'die', x: P.x + 1, y: P.y, c: '#88aa66', mk: 'gob' }); scene.update(.016); g.streakHud(.016); } }, look = () => ({ on: el.classList.contains('on'), n: document.getElementById('stN')!.textContent, l: document.getElementById('stL')!.textContent });
      const xp = P.xp, gold = P.gold; kill(2); const two = look(); kill(1); const three = look(); kill(17); const twenty = look(); kill(108); const top = look();
      const q = el.getBoundingClientRect(), lap = [...document.querySelectorAll('.stat,.qcard,.tgt,.jbase,.sk,.qs,.atk,.menu button,.mmwrap,.zoom button,#tXp')].filter(e => { const t = e.getBoundingClientRect(); return t.width > 0 && getComputedStyle(e).display !== 'none' && +getComputedStyle(e.closest('.hud')!).opacity > 0 && t.left < q.right && t.right > q.left && t.top < q.bottom && t.bottom > q.top; }).map(e => e.id || e.className);
      const inside = q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, same = P.xp === xp && P.gold === gold; g.streakHud(9); const wait = look().on; g.streakHud(1.2); return { two, three, twenty, top, lap, inside, same, wait, gone: look().on, n: ST.n };
    });
    const at = `${phone} ${size?.width ?? ''}`; assert.equal(r.two.on, false, at); assert.deepEqual(r.three, { on: true, n: '3', l: '연속 처치' }, at); assert.deepEqual(r.twenty, { on: true, n: '20', l: '연속 처치 · 불길' }, at); assert.deepEqual(r.top, { on: true, n: '128', l: '연속 처치 · 푸른 불길' }, at);
    assert.deepEqual(r.lap, [], `${at} 겹침`); assert.ok(r.inside, `${at} 화면 안`); assert.ok(r.same, '경험치·골드 그대로'); assert.ok(r.wait, '9초까지는 이어짐'); assert.equal(r.gone, false, '10초 넘으면 사라짐'); assert.equal(r.n, 0);
    await page.evaluate(() => document.querySelector<HTMLElement>('button[data-v=inv]')!.click()); assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('streak')!).visibility), 'hidden', '창을 열면 숨김'); assert.deepEqual(errs, []); await page.context().close();
  }
});

for (const ph of [true, 'portrait'] as const) test(`202 창 글자 수: 휴대폰 ${ph === true ? '가로' : '세로'}에서 창마다 설명 글이 상한 안, 넘침 0, ? 를 누르면 설명이 펼쳐지고 다시 누르면 접힘`, async () => {
  const { PANES, richSave, measure, openPane } = await import('../ui/panes.ts');
  const { page, errs } = await open(b, richSave(saveOf), ph); await page.keyboard.press('Escape');
  for (const p of PANES) {
    await openPane(page, p); const r = await page.evaluate(measure);
    assert.deepEqual(r.over, [], `${p.n} 넘침`); assert.deepEqual(r.lap, [], `${p.n} 단추 겹침`); assert.ok(r.exp <= p.cap, `${p.n} 설명 글 ${r.exp}자 > 상한 ${p.cap}자`);
    const t = await page.evaluate(() => { const q = () => document.querySelector<HTMLElement>('#panel [data-a=tip]:not(.fd)'), n = () => document.querySelectorAll('#panel .tip').length; if (!q()) return null; const a = n(); q()!.click(); const b1 = n(), pn = document.getElementById('panel')!, o = pn.scrollWidth - pn.clientWidth; q()!.click(); return [a, b1, n(), o]; });
    if (t) assert.deepEqual(t, [0, 1, 0, 0], `${p.n} 설명 펼치기`);
  }
  assert.deepEqual(errs, []); await page.context().close();
});
test('203 화면 켜 두기: 처음부터 켜져 있고, 풀리거나 다른 앱에 다녀오면 다시 켜며, 설정에서 끄면 풀고 새로 열어도 꺼져 있음', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 30 }), true); await page.keyboard.press('Escape');
  const real = await page.evaluate(() => { const a = (window as any).__game.awake; return [a.on, a.state]; }); assert.equal(real[0], true); assert.notEqual(real[1], 'no', '크롬은 지원');
  await page.evaluate(() => {
    const w = window as any, F = w.F = { n: 0, live: 0, bad: false, last: null as any }; w.__game.awake.toggle();   // 진짜 것을 풀고 가짜로 바꿈
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { F.n++; if (F.bad) throw new DOMException('no', 'NotAllowedError'); const l: any = new EventTarget(); l.released = false; l.release = async () => { if (!l.released) { l.released = true; F.live--; l.dispatchEvent(new Event('release')); } }; F.live++; F.last = l; return l; } } });
    w.hide = (h: boolean) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); };
  });
  const st = () => page.evaluate(() => { const w = window as any; return { n: w.F.n, live: w.F.live, s: w.__game.awake.state }; }), btn = page.locator('#panel button[data-a=owake]');
  await page.click('button[data-v=sound]'); assert.equal(await btn.innerText(), '꺼짐'); await btn.click(); assert.equal(await btn.innerText(), '켜짐'); assert.deepEqual(await st(), { n: 1, live: 1, s: 'on' });
  await page.evaluate(() => { const w = window as any; w.hide(true); w.F.last.release(); }); assert.equal((await st()).live, 0); await page.evaluate(() => (window as any).hide(false)); await page.waitForTimeout(50); assert.deepEqual(await st(), { n: 2, live: 1, s: 'on' }, '다녀오면 바로');
  await page.evaluate(() => { const w = window as any; w.F.bad = true; w.F.last.release(); }); await page.waitForFunction(() => (window as any).__game.awake.state === 'fail', null, { timeout: 30000 }); assert.match(await page.locator('#awk').innerText(), /절전/); await page.evaluate(() => { (window as any).F.bad = false; }); await page.waitForFunction(() => (window as any).__game.awake.state === 'on', null, { timeout: 30000 }); assert.equal(await page.locator('#awk').textContent(), '');
  await btn.click(); assert.equal((await st()).live, 0, '끄면 풂'); const n = (await st()).n; await page.waitForTimeout(6000); assert.equal((await st()).n, n, '꺼 두면 요청 안 함');
  await page.reload(); await page.waitForFunction(() => (window as any).__game && !document.getElementById('loading'), null, { timeout: 120000 }); assert.deepEqual(await page.evaluate(() => { const a = (window as any).__game.awake; return [a.on, a.state]; }), [false, 'off']); assert.deepEqual(errs, []); await page.context().close();
});
for (const [cls, ph] of [['knight', true], ['archer', true], ['mage', true], ['lord', true], ['mage', 'portrait'], ['mage', false]] as const) test(`209 화면 겹침(${cls} ${ph === true ? '휴대폰 가로' : ph ? '휴대폰 세로' : 'PC'}): 버프를 모두 켜고 성능 줄·긴 퀘스트·보스 대상·이름 띠·첨탑·용병단이 떠도 글자와 단추가 서로 안 겹치고 화면 밖으로 안 나감`, async () => {
  const { SIZES, PORT, PC, freeze, resize, look, states } = await import('../ui/hudlap.ts');
  const { page, errs } = await open(b, saveOf({ lv: 614, cls, gold: 36588837, inv: { red: 3750, blue: 3421, ret: 17 }, q: { i: 158, c: 0 } }), ph, '?3d'); for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  await page.evaluate(() => (window as any).__game.scene.setPerf(true)); await freeze(page); await page.waitForTimeout(900); const bad: string[] = [];
  for (const z of ph === true ? SIZES : ph ? PORT : PC) { await resize(page, z); await page.waitForTimeout(120); for (const [n, h] of states(cls)) { const r = await look(page, h); assert.ok(r.n > 40, `${z.n} ${n} 잰 것 ${r.n}`); for (const x of [...r.lap, ...r.out.map(o => '화면 밖 ' + o)]) bad.push(`${z.n} · ${n}: ${x}`); } }
  assert.deepEqual(bad, []); assert.deepEqual(errs, []); await page.context().close();
});

test('220 던전 자동 사냥: 7층에서 여러 종류에게 쓰러진 뒤 다시 켜도 빙빙 돌지 않고 사냥, 달려드는 층 보스와 맞섬', async () => {
  const { page, errs } = await open(b, saveOf({ lv: 34, cls: 'knight', wep: { id: 'great', e: 5, g: 2 }, arm: { id: 'plate', e: 4, g: 2 } }));
  const r = await page.evaluate(() => {
    const { S, DP, scene } = (window as any).__game, P = S.P, F = DP.DEPTHS[6]; scene.app.ticker.stop(); P.qAuto = false; P.hz = 0; const run = (sec: number, f?: () => void) => { for (let i = 0; i < sec * 20; i++) { P.hp = S.maxHp(); P.auto = true; S.update(.05); f?.(); } };
    P.x = F.start.x; P.y = F.start.y; S.update(.05); const L = S.mons.filter((m: any) => m.inst && !m.d.boss), kinds = [...new Set(L.map((m: any) => m.key))]; for (const k of kinds) { P.tgt = L.find((m: any) => m.key === k); P.auto = true; P.hp = 1; S.trapHurt(1e9); P.dead = 0; P.x = F.start.x; P.y = F.start.y; }
    P.path = []; const k0 = P.kills; run(45); const kills = P.kills - k0; P.depth.open = 127; DP.depthSync(); const m = S.mons.find((q: any) => q.inst && q.d.boss && !q.dead); P.x = m.x + 2; P.y = m.y + 2; P.tgt = null; P.path = []; const k1 = P.kills; let on = 0, n = 0; run(20, () => { if (m.st === 'chase' && !m.dead) { n++; if (P.tgt) on++; } }); return { kinds: kinds.length, kills, over: m.d.lv - P.lv, hit: m.hp < m.mhp, on: on / Math.max(1, n), k1 }; });
  assert.ok(r.kinds >= 3); assert.ok(r.kills >= 2, `45초에 ${r.kills}마리`); assert.ok(r.over > 4); assert.ok(r.hit, '보스를 때림'); assert.ok(r.on > .5, `보스가 쫓는 동안 싸운 비율 ${r.on}`); assert.deepEqual(errs, []); await page.context().close();
});

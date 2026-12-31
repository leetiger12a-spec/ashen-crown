import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), C: any = await import('../../src/game/closet.ts'), T = await import('../../src/data/titles.ts'), { ACH, ACH_TIER } = await import('../../src/data/content.ts'), { newLook } = await import('../../src/data/look.ts'), { cleanWho } = await import('../../src/net/room.ts'), { liftLabels, plateShow } = await import('../../src/render3d/hud3d.ts');
// 294 칭호 꾸미기
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, ids = ACH.map((a: any) => a.id);
test('294 얻은 칭호만 달고, 다시 누르면 떼고, 능력치·전투력은 달든 떼든 같음', () => {
  P.look = newLook(); P.ach = ids.slice(0, 20); const a = [S.atk(), S.def(), S.maxHp(), S.power()]; assert.equal(C.titleOn(), 0, '처음에는 안 달림'); assert.ok(!C.titlePick(28)); assert.ok(!C.titlePick(7)); assert.ok(!C.titlePick(0)); assert.ok(C.titlePick(5)); assert.equal(C.titleOn(), 5); assert.ok(C.titlePick(20)); assert.equal(C.titleOn(), 20); assert.deepEqual([S.atk(), S.def(), S.maxHp(), S.power()], a); assert.ok(C.titlePick(20)); assert.equal(C.titleOn(), 0); assert.deepEqual([S.atk(), S.def(), S.maxHp(), S.power()], a);
});
test('294 저장: 옛 저장은 달지 않은 채, 이상한 값은 버림, 업적이 모자라면 안 보임', () => {
  assert.equal(C.fixLook({ wep: '', arm: '', got: [] }).ttl, 0); for (const v of [3, '5', null, -1, 1e9, {}]) assert.equal(C.fixLook({ ttl: v as never }).ttl, 0); assert.equal(C.fixLook({ ttl: 35 }).ttl, 35); P.look = C.fixLook({ ttl: 35 }); P.ach = ids.slice(0, 10); assert.equal(C.titleOn(), 0); P.ach = ids.slice(0, 40); assert.equal(C.titleOn(), 35);
});
test('294 새 칭호를 얻으면 알림', () => { const M: string[] = [], m = S.hooks.msg; S.hooks.msg = (s: string) => M.push(s); P.ach = []; P.kills = 1e6; P.lv = 999; for (const a of ACH as any[]) { if (P.ach.length >= 5) break; G.claimAch(a.id); } S.hooks.msg = m; assert.equal(P.ach.length, 5); assert.equal(M.filter(s => s.includes(ACH_TIER[0].t)).length, 1); });
test('294 그림: 칭호마다 틀이 하나씩, 높을수록 크고, id 가 겹치지 않고, 휴대폰 폭의 1/3 안쪽', () => {
  assert.equal(T.TITLE_N, ACH_TIER.length); let last = 0; for (const t of ACH_TIER) { const p = T.titlePlate(t.c), w = T.titleWorn(t.c), n = p.w * p.h; assert.ok(p.svg.includes(t.t) && !/NaN|undefined/.test(p.svg), t.t); assert.ok(n > last, `${t.t} ${n}`); last = n; assert.ok(w.w < 863 / 3 && w.h < 80, `${t.t} ${w.w}x${w.h}`); for (const m of p.svg.matchAll(/url\(#([a-z0-9]+)\)/g)) assert.ok(p.svg.includes(`id="${m[1]}"`), m[1]); }
  const id = (s: string) => s.match(/id="([^"]+)"/)![1]; assert.notEqual(id(T.titlePlate(5).svg), id(T.titlePlate(5).svg));
});
test('294 가족에게 보내는 값은 있는 칭호만', () => { const k = { cls: () => true, item: () => true }, w = (ttl: unknown) => cleanWho({ nick: '아들', cls: 'mage', lv: 5, pow: 1, ttl }, k)!; assert.equal(w(28).ttl, 28); for (const v of [undefined, 29, '28', '<b>', NaN]) assert.ok(!('ttl' in w(v))); });
test('294 칭호가 있는 이름 둘레에서는 마을 사람 이름이 칭호 위로 비킴', () => {
  const L = [{ x: 200, y: 100, text: '기사', box: [160, 60] as [number, number] }, { x: 210, y: 70, text: '셀린', up: true }, { x: 200, y: 108, text: '빌리저 페이', up: true }, { x: 500, y: 90, text: '가드', up: true }], u = liftLabels(L); assert.equal(u[0], 0); assert.equal(u[3], 0); const y = L.map((l, i) => l.y - u[i]); assert.ok(y[1] <= 25 && y[2] <= 25, `${y}`); assert.ok(Math.abs(y[1] - y[2]) >= 15);
});
test('294 가까이 선 가족의 칭호가 내 칭호와 겹치면 내 것만 보임', () => { const b = (x: number, y: number) => ({ x, y, w: 200, h: 70 }); assert.deepEqual(plateShow([b(400, 100), b(320, 110), null, b(700, 100), b(720, 175)]), [true, false, false, true, true]); });

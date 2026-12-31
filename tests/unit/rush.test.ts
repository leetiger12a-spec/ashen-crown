import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), R: any = await import('../../src/game/rush.ts'), D = await import('../../src/data/rush.ts'), { IT, MD } = await import('../../src/data/defs.ts');
// 247 챔피언 건틀릿: 보스를 잇달아
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, bosses = () => S.mons.filter((m: any) => m.inst && !m.dead && m.d.boss);
const ready = (lv = 300) => { if (A.AR.mode) A.leave(); Object.assign(P, { cls: 'knight', lv, dead: 0, auto: false, tgt: null, path: [] }); S.applyClass(); S.hiSync(); P.hp = S.maxHp(); };
const beat = (n: number) => { for (let k = 0; k < n && A.AR.mode; k++) { const b = bosses()[0]; for (let i = 0; i < 4 && !b.dead; i++) S.testHit(b, 1e15); for (let t = 0; t < D.RU.gap + .3; t += .05) { P.hp = S.maxHp(); S.update(.05); } } };
test('순서는 같은 날 같고 날마다 다르며, 있는 보스가 한 번씩 모두 나옴', () => {
  const L = Object.keys(MD).filter(k => MD[k].boss), a = D.rushOrder(L, '2026-12-31'); assert.deepEqual(a, D.rushOrder(L, '2026-12-31')); assert.notDeepEqual(a, D.rushOrder(L, '2027-1-1')); assert.deepEqual([...a].sort(), [...L].sort());
  const first = new Set(Array.from({ length: 60 }, (_, i) => D.rushOrder(L, `2027-1-${i}`)[0])); assert.ok(first.size > 15, `첫 보스 ${first.size}종`); ready(300); assert.ok(!R.rushList().includes('chronov')); P.lv = 620; assert.ok(R.rushList().includes('chronov'));
});
test('뒤로 갈수록 세지고, 어느 보스든 같은 차례면 체력이 같음(움직임만 다름)', () => {
  ready(300); const a = R.rushDef('halv', 3), b = R.rushDef('arven', 3), c = R.rushDef('halv', 4); assert.deepEqual([a.hp, a.atk, a.def, a.lv], [b.hp, b.atk, b.def, 300]); assert.ok(c.hp > a.hp && c.atk > a.atk); assert.equal(a.n, MD.halv.n);
});
test('레벨이 모자라면 못 들어가고, 하나 잡으면 시간이 늘고 다음 보스가 하나만 나옴', () => {
  ready(D.RU.lv - 1); assert.equal(A.enterRush(), false); ready(300); assert.ok(A.enterRush()); assert.equal(bosses().length, 1); const k0 = bosses()[0].key, t0 = A.AR.t; beat(1); assert.equal(R.RS.n, 1); assert.ok(A.AR.t > t0); assert.equal(bosses().length, 1); assert.notEqual(bosses()[0].key, k0); A.leave();
});
test('기록과 보상: 처음 닿은 수는 한 번만, 경험치·골드는 오늘 늘린 만큼만', () => {
  ready(300); P.rush = D.newRush(); const w0 = P.inv.bsw || 0, g0 = P.gold; A.enterRush(); beat(3); A.leave(); assert.deepEqual([P.rush.td, P.rush.top, P.rush.got], [3, 3, 3]); assert.equal(P.inv.bsw, w0 + 1); assert.ok(P.gold > g0);
  const g1 = P.gold, w1 = P.inv.bsw; ready(300); A.enterRush(); beat(2); A.leave(); assert.equal(P.rush.td, 3); assert.equal(P.gold, g1); assert.equal(P.inv.bsw, w1); assert.ok(!S.mons.some((m: any) => m.inst && !m.dead));
  ready(300); A.enterRush(); beat(11); A.leave(); assert.equal(P.rush.top, 11); assert.ok(P.rush.t10 > 0); for (const r of D.RU_REW) for (const k in r.items) assert.ok(IT[k], k);
});
test('시간이 다 되거나 쓰러지면 끝나고 잡은 만큼은 남음. 옛 저장·망가진 값은 고쳐 읽음', () => {
  ready(300); P.rush = D.newRush(); A.enterRush(); beat(1); A.AR.t = .01; S.update(.05); assert.equal(A.AR.mode, ''); assert.equal(P.rush.top, 1); ready(300); A.enterRush(); P.dead = 3; S.update(.05); assert.equal(A.AR.mode, ''); P.dead = 0;
  assert.deepEqual(D.fixRush(undefined), D.newRush()); assert.deepEqual(D.fixRush({ day: 3 as never, td: -2, top: 4.6, t10: 'x' as never, got: 2 }), { day: '', td: 0, top: 4, t10: 0, got: 2 });
});
test('건틀릿의 보스는 몸만 빌림: 이야기 엔딩·보스 처치 수·도감이 그대로', () => {
  for (const k of Object.keys(MD).filter(x => MD[x].boss)) { ready(620); const E = () => JSON.stringify([P.boss, P.bossK, P.dex, ...[2, 3, 4, 5, 6, 7, 8].map(i => P['end' + i])]), e0 = E(); A.enterRush(); R.RS.list[1] = k; beat(1); assert.equal(bosses()[0].key, k); beat(1); assert.equal(E(), e0, k); assert.equal(R.RS.n, 2); A.leave(); }
});
test('보스마다 이름이 뜨고(같은 칸을 이어 써도), 격노한 보스를 엘리트라 하지 않음', async () => {
  const F: any = await import('../../src/game/showfx.ts'); ready(300); A.enterRush(); const seen: string[] = [], bad: string[] = [];
  for (let k = 0; k < 4; k++) { const b = bosses()[0]; P.x = b.x; P.y = b.y + 2; const E = () => { for (const e of F.showTick(.05)) { if (e.k === 'boss') seen.push(e.m.key); if (e.k === 'elite') bad.push(e.m.key); } }; E(); b.rage = true; E(); for (let i = 0; i < 4 && !b.dead; i++) S.testHit(b, 1e15); E(); for (let t = 0; t < D.RU.gap + .3; t += .05) { P.hp = S.maxHp(); S.update(.05); E(); } }
  assert.deepEqual(seen.slice(0, 4), R.RS.list.slice(0, 4)); assert.deepEqual(bad, []); A.leave();
});

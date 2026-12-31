import test from 'node:test'; import assert from 'node:assert/strict';
import { DL1, DU_K, fixDuel, helpOf, newDuel, orbAt } from '../../src/data/duel.ts';
import { cleanPos, packPos } from '../../src/net/room.ts';
import { fight } from '../sim/duel.ts';
// 249 가족 대전: 두 폰(워커 둘)을 늦은 말로 이어 끝까지 싸움
test('값: 회복 구슬은 두 폰에서 같은 자리, 낮은 레벨 도움은 정한 만큼까지, 옛 저장은 처음 값', () => {
  for (let n = 1; n < 20; n++) { const a = orbAt(77, n); assert.deepEqual(a, orbAt(77, n)); assert.ok(Math.hypot(a.x, a.y) <= .81); } assert.notDeepEqual(orbAt(77, 1), orbAt(78, 1));
  assert.equal(helpOf(600, 30), 1); assert.ok(helpOf(30, 600) > 1 && helpOf(30, 600) <= 1 + DL1.helpMax); for (const k of Object.values(DU_K)) assert.ok(k.out > .8 && k.out < 1.25 && k.in > .8 && k.in < 1.25);
  assert.deepEqual(fixDuel(undefined), newDuel()); assert.deepEqual(fixDuel({ w: 3.7, l: -1, day: 5 as never, n: 'x' as never }), { w: 3, l: 0, day: '', n: 0 });
});
test('탄 스티드도 자리와 함께 가고, 없으면 예전 말과 같음', () => { const p = { x: 1.5, y: 2, mv: true, dead: false, solo: false, sw: 3, a: .5 }; assert.deepEqual(cleanPos(packPos(p)), p); assert.deepEqual(cleanPos(packPos({ ...p, rd: 4 })), { ...p, rd: 4 }); assert.equal(packPos(p)[2], 1); });
test('레벨이 크게 달라도 겨룰 만하고, 두 폰의 결과가 서로 맞으며, 기록·보상은 한 번, 포션은 안 줄고 마을로 돌아옴', async () => {
  const r = await fight({ cls: 'knight', lv: 620 }, { cls: 'archer', lv: 60 }, 11), [a, b] = r.end; assert.deepEqual([a.res, b.res].sort(), ['lose', 'win'], `${a.res} ${b.res}`); assert.ok(r.sec > 20 && r.sec < DL1.time, `${r.sec}초`); const win = a.res === 'win' ? a : b; assert.ok(win.hp < .8, `이긴 쪽 남은 체력 ${win.hp}`);
  const [x, y] = r.fin; assert.equal(x.w + x.l, 1); assert.equal(y.w + y.l, 1); assert.equal(x.w, y.l); assert.deepEqual([x.n, y.n, x.mode, y.mode, x.ph, y.ph], [1, 1, '', '', 'none', 'none']); assert.deepEqual([x.red, y.red], [9, 9]);
});
test('상대가 끊기면 비기고 기록에 안 남음. 아무도 안 때리면 시간이 다 되어 비김', async () => {
  const [c, i] = await Promise.all([fight({ cls: 'mage', lv: 200 }, { cls: 'lord', lv: 200 }, 5, { cut: 14 }), fight({ cls: 'mage', lv: 200 }, { cls: 'lord', lv: 200 }, 5, { idle: [true, true] })]); assert.deepEqual(c.fin.map(q => [q.mode, q.w, q.l]), [['', 0, 0], ['', 0, 0]]);
  assert.deepEqual(i.end.map(q => q.res), ['draw', 'draw']); assert.ok(i.sec > DL1.time);
});
test('말이 오가는 사이 둘 다 쓰러져도 한쪽만 이김: 덜 깊이 맞은 쪽, 기록도 두 폰이 맞음', async () => {
  const L = await Promise.all([[.05, .03], [.03, .05], [.04, .04]].map(ko => fight({ cls: 'knight', lv: 200 }, { cls: 'knight', lv: 200 }, 3, { ko: ko as [number, number], idle: [true, true] }))); assert.deepEqual(L.map(r => r.end.map(e => e.res)), [['lose', 'win'], ['win', 'lose'], ['win', 'lose']]); for (const r of L) { const [x, y] = r.fin; assert.deepEqual([x.w + x.l, y.w + y.l, x.w - y.l], [1, 1, 0]); }
});

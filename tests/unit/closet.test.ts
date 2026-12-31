import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), C: any = await import('../../src/game/closet.ts'), { newLook } = await import('../../src/data/look.ts'), { IT } = await import('../../src/data/defs.ts'), { COLS } = await import('../../src/data/content.ts');
// 282 옷장
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P;
const reset = (cls = 'knight') => { P.cls = cls; P.lv = 300; P.look = newLook(); P.gear = []; P.col = []; P.wep = { id: 'great', e: 7, g: 3 }; P.arm = { id: 'plate', e: 5, g: 2 }; C.closetSync(); };
test('고르면 모습만 바뀌고 능력치·강화·등급은 낀 장비 그대로, 다시 누르면 풀림', () => {
  reset(); const a = S.atk(), d = S.def(), w = S.power(); S.addGear('dagger', 0); S.addGear('leather', 0); assert.ok(C.closetPick('dagger')); assert.ok(C.closetPick('leather'));
  assert.equal(C.LK.wep.id, 'dagger'); assert.equal(C.LK.wep.e, 7); assert.equal(C.LK.wep.g, 3); assert.equal(C.LK.arm.id, 'leather'); assert.equal(P.wep.id, 'great'); assert.deepEqual([S.atk(), S.def(), S.power()], [a, d, w]);
  P.wep.e = 8; assert.equal(C.LK.wep.e, 8, '강화하면 빛도 따라감'); assert.equal(C.LK.wep, C.LK.wep, '같은 때는 같은 물건(매 장면 새로 쥐지 않게)'); assert.ok(C.closetPick('dagger')); assert.equal(C.LK.wep, P.wep); P.wep = null; C.closetPick('dagger'); assert.equal(C.LK.wep, null, '맨손이면 맨손');
});
test('가진 적 없는 것·장비가 아닌 것은 못 고름. 판 뒤에도 남고, 컬렉션에 넣은 것도 가졌던 것', () => {
  reset(); assert.ok(!C.closetPick('sword')); assert.ok(!C.closetPick('red')); assert.ok(!C.closetPick('')); S.addGear('sword', 1); P.gear = []; assert.ok(C.closetPick('sword'));
  const i = COLS.findIndex((c: any) => ['wep', 'arm'].includes(IT[c.req[0][0]].k)), id = COLS[i].req[0][0]; P.look = newLook(); P.col = [`${i}:0`]; C.closetSync(); assert.ok(P.look.got.includes(id));
});
test('활·지팡이는 모양까지 고름. 칼은 모양 이름표를 받아도 되지만 없는 모양은 거절', () => {
  reset('archer'); const id = Object.keys(IT).find(k => IT[k].k === 'wep' && !['dagger', 'sword', 'great', 'ember'].includes(k) && !IT[k].cls)!; S.addGear(id, 3); for (const s of ['l', 'm', 'h']) { assert.ok(C.closetPick(`${id}~${s}`)); assert.equal(C.LK.wep.s, s); } assert.ok(!C.closetPick(`${id}~z`)); assert.ok(!C.closetPick('great~l'));
  P.look.wep = id; P.wep.s = 'h'; assert.equal(C.LK.wep.s, undefined, '낀 활의 모양이 고른 활로 옮지 않음');
});
test('옛 저장: 없으면 낀 것과 가방으로 채우고, 이상한 값은 버림', () => {
  assert.deepEqual(C.fixLook(undefined), newLook()); const f = C.fixLook({ wep: 'zzz', arm: 'plate', got: ['plate', 'nope', 3 as never, 'plate', 'red'] }); assert.deepEqual(f, { wep: '', arm: 'plate', got: ['plate'], ttl: 0 });
  reset(); assert.deepEqual([...P.look.got].sort(), ['great', 'plate']); for (const k of ['wep', 'arm']) assert.ok(C.closetAll(k) >= C.closetList(k).length);
});

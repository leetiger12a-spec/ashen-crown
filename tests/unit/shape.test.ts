// 239 활·지팡이 모양: 주울 때 고르게 나오고, 더스트로 바꾸며, 능력치·강화·각인은 그대로. 옛 저장은 타고난 모양
import { test } from 'node:test'; import assert from 'node:assert/strict'; import '../sim/tshook.mjs';
const S: any = await import('../../src/game/state.ts'), { shotKind, wepLook, TEMPO } = await import('../../src/data/heft.ts'), { cleanWho } = await import('../../src/net/room.ts'), { cleanOffer } = await import('../../src/net/trade.ts'), P = S.P;
const as = (cls: string) => { Object.assign(P, { cls, lv: 60, gear: [], dust: 0, wep: null }); S.applyClass(); };
test('239 엘프·마법사가 주운 무기는 세 모양이 고르게 나오고, 기사 무기와 기본 네 단계에는 모양이 없음', () => {
  for (const [cls, of] of [['archer', 'arrow'], ['mage', 'bolt']] as const) for (const id of ['tide', 'orwb', 'csmb']) { as(cls); const n: Record<string, number> = {}; for (let i = 0; i < 900; i++) { const k = shotKind(wepLook(S.addGear(id, 1)), of); n[k] = (n[k] || 0) + 1; } for (const k of ['light', 'mid', 'heavy']) assert.ok(n[k] > 220 && n[k] < 380, `${id} ${k} ${n[k]}`); }
  as('knight'); for (let i = 0; i < 30; i++) assert.equal(S.addGear('tide', 0).s, undefined); as('archer'); for (const id of ['dagger', 'sword', 'great', 'ember', 'leather']) assert.equal(S.addGear(id, 0).s, undefined);
});
test('239 모양 바꾸기: 더스트를 쓰고 빠르기·이름만 바뀌며, 타고난 모양으로 돌아가면 표시가 지워짐', () => {
  as('archer'); P.wep = { id: 'rimeb', e: 7, g: 2, c: 1 }; const atk = S.atk(), k0 = S.wepK(); assert.equal(S.reshape('h'), false); P.dust = 100;
  assert.ok(S.reshape('h')); assert.deepEqual(P.wep, { id: 'rimeb', e: 7, g: 2, c: 1, s: 'h' }); assert.equal(P.dust, 100 - S.SHAPE_DUST); assert.equal(S.atk(), atk); assert.ok(S.wepK() > k0 * 1.4); assert.equal(S.gn(P.wep), '+7 할바른 프로스트 롱보우'); assert.equal(S.trait(), 'pierce');
  assert.equal(S.reshape('h'), false); assert.ok(S.reshape('l') && S.trait() === 'volley'); assert.ok(S.reshape('m')); assert.equal(P.wep.s, undefined); assert.equal(S.gn(P.wep), '+7 할바른 프로스트 보우');
  P.wep = { id: 'sword', e: 0, g: 0 }; assert.equal(S.reshape('l'), false); as('knight'); P.dust = 99; P.wep = { id: 'rimeb', e: 0, g: 0, s: 'h' }; assert.equal(S.wepK(), TEMPO.long); assert.equal(S.reshape('l'), false); assert.equal(S.gn(P.wep), '할바른 프로스트 소드');
});
test('239 가족 방과 교환으로 모양이 전해지고, 이상한 값은 버림', () => {
  const K = { cls: () => true, item: () => true }, w = (s: unknown) => cleanWho({ nick: 'a', cls: 'archer', lv: 1, pow: 1, wep: { id: 'tide', e: 1, g: 1, s }, arm: null }, K)!.wep; assert.deepEqual([w('h'), w('<b>'), w(undefined)], [{ id: 'tide', e: 1, g: 1, s: 'h' }, { id: 'tide', e: 1, g: 1 }, { id: 'tide', e: 1, g: 1 }]);
  const o = (s: unknown) => cleanOffer({ gear: [{ id: 'tide', e: 1, g: 1, s }], items: [], gold: 0 }, () => true)!.gear[0]; assert.deepEqual([o('l'), o(3)], [{ id: 'tide', e: 1, g: 1, s: 'l' }, { id: 'tide', e: 1, g: 1 }]);
});

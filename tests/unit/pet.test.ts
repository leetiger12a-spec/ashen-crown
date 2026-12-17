import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PET, petMul, petCost, petPick, petTop } from '../../src/data/balance.ts';

test('05 동료 수치: 피해 배율·줍기 반경·강화 비용', () => {
  assert.equal(petMul(1), .06); assert.equal(petMul(5), .1); assert.equal(petMul(10), .15);
  assert.equal(petPick(1), 3.3); assert.equal(petPick(10), 6);
  assert.equal(petCost(1), 300); assert.equal(petCost(5), 7500); assert.equal(petCost(9), 24300);
  let s = 0; for (let l = 1; l < PET.max; l++) s += petCost(l); assert.equal(s, 85500);
  assert.equal(PET.joinLv, 5);
});

test('86 동료 2단계: 주인 Lv 100 부터 20단계 · 피해 20% · 비용은 오르기만', () => {
  assert.equal(petTop(99), 10); assert.equal(petTop(100), 20); assert.equal(petMul(11), .155); assert.equal(petMul(20), .2);
  for (let l = 10; l < PET.max2; l++) assert.ok(petCost(l) > petCost(l - 1), `비용 ${l}`);
  assert.ok(petPick(20) <= 9);
});

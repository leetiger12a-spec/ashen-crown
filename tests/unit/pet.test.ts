import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PET, petMul, petCost, petPick } from '../../src/data/balance.ts';

test('05 동료 수치: 피해 배율·줍기 반경·강화 비용', () => {
  assert.equal(petMul(1), .06); assert.equal(petMul(5), .1); assert.equal(petMul(10), .15);
  assert.equal(petPick(1), 3.3); assert.equal(petPick(10), 6);
  assert.equal(petCost(1), 300); assert.equal(petCost(5), 7500); assert.equal(petCost(9), 24300);
  let s = 0; for (let l = 1; l < PET.max; l++) s += petCost(l); assert.equal(s, 85500);
  assert.equal(PET.joinLv, 5);
});

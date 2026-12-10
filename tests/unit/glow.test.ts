import { test } from 'node:test';
import assert from 'node:assert/strict';
import { glowOf, ringOf, pulseK } from '../../src/render/glow.ts';

test('11 강화 빛 단계표', () => {
  assert.equal(glowOf(4).c, null); assert.equal(glowOf(0, 'ember').c, '#ff7a3d');
  assert.deepEqual(glowOf(5), { c: '#f4ecd8', pulse: 0, sparks: 0 });
  assert.deepEqual(glowOf(7), { c: '#7fd0ff', pulse: 2, sparks: 0 });
  assert.deepEqual(glowOf(9), { c: '#ff7a3d', pulse: 1.4, sparks: 1 });
  assert.deepEqual(glowOf(12), { c: '#ffb040', pulse: 1, sparks: 2 });
  assert.equal(ringOf(4), null); assert.equal(ringOf(5), 0xf4ecd8); assert.equal(ringOf(8), 0x7fd0ff);
  for (let t = 0; t < 3; t += .1) { const k = pulseK(t, 1.4); assert.ok(k >= .55 - 1e-9 && k <= 1 + 1e-9); }
  assert.equal(pulseK(1, 0), 1);
});

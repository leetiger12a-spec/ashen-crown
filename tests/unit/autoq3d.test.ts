import { test } from 'node:test'; import assert from 'node:assert/strict'; import { AutoQ } from '../../src/render3d/autoq3d.ts'; import { isAutoQ } from '../../src/render3d/parity3d.ts';
const run = (ms: (i: number) => number, n: number, q = 0) => { const a = new AutoQ(), out: number[] = []; for (let i = 0; i < n; i++) { const r = a.push(ms(i), q); if (r !== null) { out.push(r); q = r; } } return out; };
test('자동 화질: 빠르면 그대로, 조금 느리면 한 단계씩, 아주 느리면 바로 가볍게, 잠깐 끊긴 것은 무시', () => {
  assert.deepEqual(run(() => 16, 2000), []); assert.deepEqual(run(() => 33, 2000), [], '초당 30장은 그대로'); assert.deepEqual(run(() => 60, 400), [1, 2, 3]);
  assert.deepEqual(run(() => 500, 30), [3]); assert.deepEqual(run(i => i % 12 === 0 ? 900 : 17, 1200), [], '가끔 끊김'); assert.deepEqual(run(() => 3000, 40, 3), [], '가볍게보다 아래는 없음');
});
test('자동 화질은 설정에서 고른 적이 없을 때만', () => { assert.equal(isAutoQ({ getItem: () => null }), true); assert.equal(isAutoQ({ getItem: () => '0' }), false); assert.equal(isAutoQ(undefined), true); });

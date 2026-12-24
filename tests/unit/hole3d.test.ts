import { test } from 'node:test'; import assert from 'node:assert/strict';
import { nearHole, holeRect } from '../../src/render3d/hole3d.ts';
const h = { x: 0, y: 0, z: -10, w: 1.75 };
test('190 비춰 보기 원: 앞에서 겹치는 물체만, 뒤·옆·꺼짐은 아님', () => {
  assert.equal(nearHole(0, 0, -6, 1, h), true); assert.equal(nearHole(0, 0, -14, 1, h), false); assert.equal(nearHole(6, 0, -6, 1, h), false); assert.equal(nearHole(0, -6, -6, 1, h), false); assert.equal(nearHole(2, 0, -6, 1, h), true); assert.equal(nearHole(9, 0, -9, 12, h), true); assert.equal(nearHole(0, 0, -6, 1, { ...h, w: 0 }), false);
});
test('190 비춰 보기 네모: 원을 다 담고 화면 안으로 자름', () => {
  const e = [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, -1, -1, 0, 0, 0, 0], q = holeRect([h, { x: 0, y: 0, z: 0, w: 0 }], e, 400, 400)!; assert.ok(q[0] < 130 && q[0] > 110 && q[0] + q[2] > 270 && q[1] === q[0], q.join());
  assert.equal(holeRect([{ ...h, x: 30 }], e, 400, 400), null); assert.equal(holeRect([{ ...h, w: 0 }], e, 400, 400), null); const c = holeRect([{ ...h, x: 5 }], e, 400, 400)!; assert.equal(c[0] + c[2], 400);
});

import { test } from 'node:test'; import assert from 'node:assert/strict'; import { portalGeo, portalTint, makePortal, PORTAL } from '../../src/render3d/portal3d.ts';
const sane = (a: ArrayLike<number>) => Array.from(a).every(Number.isFinite);
test('이동 문: 돌 제단은 발에 걸리지 않게 낮고, 막힌 자리에는 선돌을 세우지 않음', () => {
  const all = portalGeo(1, [true, true, true, true]), none = portalGeo(1, [false, false, false, false]); for (const g of [all, none]) { assert.ok(sane(g.attributes.position.array) && sane(g.attributes.normal.array)); g.computeBoundingBox(); }
  assert.ok(none.boundingBox!.max.y < .09, `바닥 ${none.boundingBox!.max.y}`); assert.ok(all.boundingBox!.max.y > .9 && all.boundingBox!.max.y < 1.4); assert.ok(all.index!.count / 3 < 6500, `${all.index!.count / 3}`);
  assert.equal(makePortal(0, 1, [false, false, false, false], { value: 0 }).children.length, 3); assert.equal(makePortal(9, 1, [true, false, false, false], { value: 0 }).children.length, 4);
});
test('이동 문 빛: 깊은 곳은 푸른빛, 돌아가는 문은 금빛', () => { assert.equal(portalTint(18), PORTAL.down); assert.equal(portalTint(0), PORTAL.up); });

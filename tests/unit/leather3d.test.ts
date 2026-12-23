// 가죽 차림(v90): 뼈대에 제대로 묶이고, 판금보다 무겁지 않고, 한 가지 색 통짜가 아님
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { armorGeo } from '../../src/render3d/armor3d.ts'; import { KBONES } from '../../src/render3d/knight3d.ts';
for (const id of ['none', 'leather']) test(`${id}: 무게 합 1 · 면 수 · 부위마다 다른 재질`, () => {
  const g = armorGeo(id), W = g.attributes.skinWeight, I = g.attributes.skinIndex, P = g.attributes.position, C = g.attributes.aC, n = g.index!.count / 3, seen = new Set<string>(), B = new Set<number>();
  for (let i = 0; i < P.count; i++) { let s = 0; for (let c = 0; c < 4; c++) { s += W.getComponent(i, c); if (W.getComponent(i, c) > .3) B.add(I.getComponent(i, c)); } assert.ok(Math.abs(s - 1) < 1e-3, `무게 ${s}`); assert.ok(Number.isFinite(P.getX(i) + P.getY(i) + P.getZ(i))); assert.ok(P.getY(i) > -.01 && P.getY(i) < 2.25); const m = Math.max(C.getX(i), C.getY(i), C.getZ(i)) || 1; seen.add([C.getX(i), C.getY(i), C.getZ(i)].map(v => Math.round(v / m * 6)).join()); }
  assert.equal(B.size, KBONES.length, '모든 뼈가 옷을 움직임'); assert.ok(n < armorGeo('plate').index!.count / 3 * 1.6, `면 ${n}`); assert.ok(seen.size >= 5, `빛깔 ${seen.size}`);
});

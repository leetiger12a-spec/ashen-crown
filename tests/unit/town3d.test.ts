import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { bedGeo, fountainGeo, JET, lampGeo, stallGeo } from '../../src/render3d/town3d.ts';
const all = { ...Object.fromEntries(Object.entries(fountainGeo()).map(([k, g]) => ['분수 ' + k, g])), ...Object.fromEntries(Object.entries(stallGeo()).map(([k, g]) => ['가판대 ' + k, g])), ...Object.fromEntries(Object.entries(bedGeo()).map(([k, g]) => ['꽃밭 ' + k, g])), ...Object.fromEntries(Object.entries(lampGeo()).map(([k, g]) => ['가로등 ' + k, g])) } as Record<string, THREE.BufferGeometry>;
test('광장 소품: 수가 바르고 면 수·크기가 정한 안에 있음', () => {
  let n = 0; for (const [k, g] of Object.entries(all)) { const t = g.index!.count / 3; n += t; assert.ok(t > 8 && t < 60000, `${k} ${t}`); for (const a of ['position', 'normal', 'color'] as const) if (g.attributes[a]) for (const v of g.attributes[a].array) assert.ok(Number.isFinite(v), k);
    g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(b.min.y > -.15 && b.max.y < 2.8 && b.max.x < 1.3 && b.min.x > -1.3, `${k} ${b.min.toArray()} ${b.max.toArray()}`); }
  assert.ok(n < 150000, String(n));
});
test('분수: 물이 못 안에 있고 물줄기가 위 그릇에서 못으로 떨어짐', () => {
  const w = all['분수 water'], P = w.attributes.position, A = w.attributes.aW; for (let i = 0; i < P.count; i++) { const r = Math.hypot(P.getX(i), P.getZ(i)); assert.ok(r < .9); if (A.getX(i) === 2) assert.ok(P.getY(i) < JET.y0 + .05 && P.getY(i) > JET.y1 - .05); }
});

import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { houseGeo, bridgeGeo, fenceInto, Wood } from '../../src/render3d/house3d.ts';
import { onLand } from '../../src/render3d/deco3d.ts';
import { decos } from '../../src/world/map.ts';
/** 면 감는 방향과 법선이 반대인 비율 */
const flipped = (g: THREE.BufferGeometry) => { const P = g.attributes.position, N = g.attributes.normal, I = g.index, n = I ? I.count : P.count, a = new THREE.Vector3(), b = a.clone(), c = a.clone(), q = a.clone(); let bad = 0; for (let i = 0; i < n; i += 3) { const [x, y, z] = [0, 1, 2].map(j => I ? I.getX(i + j) : i + j); a.fromBufferAttribute(P, x); b.fromBufferAttribute(P, y).sub(a); c.fromBufferAttribute(P, z).sub(a); b.cross(c); if (b.length() > 1e-9 && b.normalize().dot(q.fromBufferAttribute(N, x)) < -.1) bad++; } return bad / (n / 3); };
const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
test('집: 네 채 모두 칸(2x2)+처마 안에 있고 면이 뒤집히지 않으며 3만 면 이하', () => {
  for (let v = 0; v < 4; v++) { const L = Object.values(houseGeo(v, 0x7a3b2a)); let n = 0; for (const g of L) { n += tri(g); assert.ok(flipped(g) < .01); assert.ok(Array.from(g.attributes.position.array).every(Number.isFinite)); g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(b.min.x > -1.45 && b.max.x < 1.45 && b.min.z > -1.45 && b.max.z < 1.5 && b.max.y < 3.7, `${v}`); } assert.ok(n < 30000, `${n}`); }
});
test('다리: 널은 발밑(0~0.15m)에 깔리고 기둥은 물속까지, 울타리는 땅에 박힘', () => {
  const { wood, iron } = bridgeGeo(8, 3.1, 1); wood.computeBoundingBox(); const b = wood.boundingBox!; assert.ok(b.min.y < -1 && b.max.y > .7 && b.max.y < 1.1); assert.ok(flipped(wood) < .01 && flipped(iron) < .01);
  const w = new Wood(); for (let i = 0; i < 9; i++) fenceInto(w, new THREE.Vector3(i * 2, 0, 0), i % 2 > 0, i); const g = w.wood(); g.computeBoundingBox(); assert.ok(g.boundingBox!.min.y < 0 && g.boundingBox!.max.y < 1); assert.equal(g.attributes.uv.count, g.attributes.position.count);
});
test('다리 판자 위에는 풀이 나지 않음', () => { const off = decos.filter(d => !onLand(d)); assert.ok(off.length > 0 && off.length < 60, `${off.length}`); assert.ok(off.some(d => d.x > 22 && d.x < 30 && d.y > 40 && d.y < 42)); });

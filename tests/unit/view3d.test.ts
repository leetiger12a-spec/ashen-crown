import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { SLACK, View3D } from '../../src/render3d/view3d.ts';
const cam = new THREE.PerspectiveCamera(45, 16 / 9, .1, 200), at = new THREE.Vector3(50, 1, 80); cam.position.set(50 + 9.4, 1 + 13.3, 80 + 9.4); cam.lookAt(at); cam.updateMatrixWorld(true);
test('시야: 화면에 들어오는 땅은 모두 보이는 것으로 치고, 카메라 뒤쪽 먼 것은 뺌', () => {
  const v = new View3D(); assert.ok(v.sees(500, 500), '시야를 넣기 전에는 모두 그림'); v.set(cam, at); let on = 0, cut = 0; const p = new THREE.Vector3();
  for (let dx = -24; dx <= 24; dx++) for (let dz = -24; dz <= 24; dz++) { p.set(50 + dx, 0, 80 + dz).project(cam); const vis = Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 && p.z < 1; if (vis) { on++; assert.ok(v.sees(dx, dz, .1), `${dx},${dz}`); for (const [mx, mz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) assert.ok(v.sees(dx + mx, dz + mz, .1), '3 m 움직여도 빠지지 않음'); } else if (!v.sees(dx, dz, .1)) cut++; }
  assert.ok(on > 100); assert.ok(cut > 700, `뺀 자리 ${cut}`); assert.ok(SLACK >= 4);
});
test('시야: 확대·화면비가 바뀌면 판 번호가 늘고, 흔들림만으로는 안 늚', () => {
  const v = new View3D(); v.set(cam, at); const n = v.ver; cam.position.x += .05; v.set(cam, at); assert.equal(v.ver, n); cam.position.y += 4; v.set(cam, at); assert.equal(v.ver, n + 1); cam.aspect = 1; v.set(cam, at); assert.equal(v.ver, n + 2);
});

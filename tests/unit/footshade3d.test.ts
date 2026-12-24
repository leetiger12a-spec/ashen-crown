// 절약 화질 발밑 그늘(3D v140)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { FootShade } from '../../src/render3d/footshade3d.ts';
test('해 그림자가 있으면 안 그리고, 없으면 몸마다 하나씩(최대 72)', () => {
  const f = new FootShade(new THREE.Scene()); let asked = 0; const L = (n: number) => () => { asked++; return Array.from({ length: n }, (_, i) => ({ x: i, z: 2, ry: 0, k: 1, mid: i ? 'wolf' : undefined })); };
  f.update(false, L(3)); assert.equal(f.mesh.visible, false); assert.equal(asked, 0); f.update(true, L(3)); assert.equal(f.mesh.count, 3); assert.ok(f.mesh.visible); f.update(true, L(200)); assert.equal(f.mesh.count, 72);
  const m = new THREE.Matrix4(), s = new THREE.Vector3(); f.mesh.getMatrixAt(1, m); s.setFromMatrixScale(m); assert.ok(s.z > s.x, '네발 짐승은 앞뒤로 긴 얼룩'); assert.ok(Math.abs(m.elements[13]) < .1);
});

// 석벽: 켜켜이 쌓은 돌 모양이 칸을 덮고, 면 수·높이 한도를 지킴
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { courses, kerbGeo, kerbSpots, pillarGeo, wallGeo } from '../../src/render3d/wall3d.ts';
import { Near3D } from '../../src/render3d/near3d.ts';

const chk = (g: THREE.BufferGeometry, h: number, max: number, r: number) => {
  g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(b.max.y <= h + .05 && b.min.y > -.08, `높이 ${b.min.y}~${b.max.y}`); assert.ok(Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) < r, '칸 밖으로 너무 나감');
  assert.ok(g.index!.count / 3 < max, `${g.index!.count / 3}면`); for (const k of ['position', 'normal', 'color']) for (const v of g.getAttribute(k).array) assert.ok(Number.isFinite(v), k);
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.index!, a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3(); let bad = 0; for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); c.fromBufferAttribute(P, I.getX(i + 1)).sub(a); d.fromBufferAttribute(P, I.getX(i + 2)).sub(a); c.cross(d); n.fromBufferAttribute(N, I.getX(i)); if (c.length() > 1e-7 && c.normalize().dot(n) < -.2) bad++; }
  assert.ok(bad / (I.count / 3) < .05, `뒤집힌 면 ${bad}`);
};
test('벽 돌: 온전·윗켜 빠짐·폐허', () => { for (const h of [2, 2.2, 2.4, 2.6]) for (const s of [1, 2]) chk(wallGeo(h, 1, s), h, 1300, .6); chk(wallGeo(1.7, 0, 1), 1.7, 1000, .6); for (const h of [.55, .7, .8, 1.05, 1.3, 1.55]) chk(wallGeo(h, 2, 1), h, 1100, 1.05); assert.equal(courses(2), 7); });
test('돌기둥: 부러진 것·온전한 것', () => { for (const h of [.9, 1.35, 1.8, 2.25]) chk(pillarGeo(h, false, h * 3), h, 2500, .85); chk(pillarGeo(2.7, true, 8), 2.7, 2500, .6); });
test('가까운 것만 그림', () => {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3); [10, 20, 60].forEach((x, i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0, 40))); im.userData.band = 0;
  const n = new Near3D(15); n.add('t', im, 3); n.update(12, 40); assert.equal(im.count, 2); n.update(60, 40); assert.equal(im.count, 1); assert.equal(im.instanceMatrix.array[12], 60); n.setFar(100); n.update(60, 40); assert.equal(im.count, 3);
});
test('물길 돌 턱: 돌바닥에 닿은 물 가장자리에만', () => {
  const m = new Uint8Array(25).fill(12); m[12] = 2; m[13] = 0; const K = kerbSpots(m, 5, 5, 2, [12, 4]); assert.equal(K.length, 3); assert.ok(K.every(k => k.dark)); const g = kerbGeo(1); g.computeBoundingBox(); assert.ok(g.boundingBox!.max.y < .09 && g.index!.count / 3 === 132);
});

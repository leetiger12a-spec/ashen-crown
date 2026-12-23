// 나무(3D v118): 정밀·가벼운 모양과 사진판, 가까운 순서로 나눠 그리기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { treeMatrices, treeCards, Trees3D, TREE_LOD } from '../../src/render3d/tree3d.ts';
import { oakGeo, pineGeo } from '../../src/render3d/treegeo3d.ts';

const m4 = (x: number, z: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1), new THREE.Vector3(1, 1.4, 1));
test('나무 모양: 면 수 한도, 뿌리는 땅속, 두 벌의 크기가 같음, 법선 정상', () => {
  for (const f of [oakGeo, pineGeo]) { const hi = f(3, true), lo = f(3, false); hi.computeBoundingBox(); lo.computeBoundingBox(); const a = hi.boundingBox!, b = lo.boundingBox!;
    assert.ok(hi.index!.count / 3 < 16000 && lo.index!.count / 3 < 5000, `${f.name} ${hi.index!.count / 3} ${lo.index!.count / 3}`); assert.ok(a.min.y < 0 && a.max.y > 2.8 && a.max.y < 4); for (const k of ['x', 'y', 'z'] as const) assert.ok(Math.abs(a.max[k] - b.max[k]) < .3, `${f.name} ${k}`);
    for (const g of [hi, lo]) { assert.equal(g.attributes.uv.count, g.attributes.position.count); assert.ok((g.attributes.normal.array as Float32Array).every(Number.isFinite)); } }
});
test('행렬: 위치 그대로, 같은 배율, 판은 회전 없음', () => {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); treeMatrices([m4(3, 5)], false)[0].decompose(p, q, s); assert.deepEqual(p.toArray(), [3, 0, 5]); assert.ok(Math.abs(q.w - 1) < 1e-6 && Math.abs(s.x - s.y) < 1e-9);
  treeMatrices([m4(3, 5)], true)[0].decompose(p, q, s); assert.ok(q.w < .95);
});
test('가까운 나무는 정밀, 먼 나무는 사진판, 모두 한 번씩만', () => {
  const sc = new THREE.Scene(), tex = new THREE.DataTexture(new Uint8Array(4), 1, 1), L = Array.from({ length: 400 }, (_, i) => m4(i % 20 * 2, Math.floor(i / 20) * 2)); const T = new Trees3D(sc, { oak: L.slice(0, 200), pine: L.slice(200) }, () => tex, () => 1);
  T.update(20, 20); const c = T.counts(20); assert.equal(c.hi + c.lo + c.card, 400); assert.ok(c.hi > 5 && c.hi <= TREE_LOD.near && c.lo > 20 && c.lo <= TREE_LOD.mid);
  T.setLow(true); T.update(20, 20); const l = T.counts(20); assert.equal(l.hi, 0); assert.ok(l.lo <= TREE_LOD.low); assert.equal(l.lo + l.card, 400);
  const card = treeCards(sc, 3, tex); assert.equal(card.castShadow, false); assert.equal(card.parent, sc);
});

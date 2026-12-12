// 나무 사진판: 그림 파일·틀 비율이 맞고, 판은 자리마다 하나(회전 없이 같은 배율)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { TREE_CARD, cardMatrices, treeCards } from '../../src/render3d/tree3d.ts';

test('사진판 그림: 있음, 폰 부담 작음(100KB 이하), 2x2 칸 비율 = 틀 비율', () => {
  const f = `public/${TREE_CARD.url}`, b = readFileSync(f);
  assert.ok(statSync(f).size < 100 * 1024);
  assert.equal(b.toString('ascii', 12, 16), 'VP8X');
  const w = 1 + b.readUIntLE(24, 3), h = 1 + b.readUIntLE(27, 3);
  assert.ok(Math.abs((w / h) - TREE_CARD.w / (TREE_CARD.below + TREE_CARD.above)) < .02, `${w}x${h}`);
  assert.ok(readFileSync('docs/ASSETS.md', 'utf8').includes('tree_card.webp'));
});

test('판 행렬: 위치 그대로, 회전 없음, 같은 배율', () => {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(3, .2, 5), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 1), new THREE.Vector3(1, 1.4, 1));
  const [c] = cardMatrices([m]), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); c.decompose(p, q, s);
  assert.deepEqual(p.toArray(), [3, .2, 5]); assert.ok(Math.abs(q.w - 1) < 1e-6);
  assert.ok(Math.abs(s.x - s.y) < 1e-9 && Math.abs(s.x - TREE_CARD.H / TREE_CARD.h * 1.2) < 1e-6);
});

test('사진판 묶음: 자리 수만큼, 그림자 안 드리움, 방향 4종', () => {
  const sc = new THREE.Scene(), list = Array.from({ length: 40 }, (_, i) => new THREE.Matrix4().makeTranslation(i, 0, 0));
  const im = treeCards(sc, list, new THREE.DataTexture(new Uint8Array(4), 1, 1));
  assert.equal(im.count, 40); assert.equal(im.castShadow, false); assert.equal(im.parent, sc);
  const v = new Set(Array.from((im.geometry.getAttribute('aView') as THREE.InstancedBufferAttribute).array)); assert.equal(v.size, 4);
});

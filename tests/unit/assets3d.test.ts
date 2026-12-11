// 3D 자산 한 곳: 모델 자리 이름이 변환 목록과 맞고, 모델을 키에 맞춰 바닥에 세움
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { STILL, STILL_IDS, fitStill, slot, at } from '../../src/render3d/assets3d.ts';

const list = JSON.parse(readFileSync('tools/art/k3d/convert-list.json', 'utf8')).items.map((i: { id: string }) => i.id) as string[];
const doc = readFileSync('docs/ASSETS.md', 'utf8');

test('모델 자리 이름 = 변환 목록 id, 담당표에 있음', () => {
  for (const id of STILL_IDS) { assert.ok(list.includes(id), `변환 목록에 없음: ${id}`); assert.ok(doc.includes(id), `ASSETS.md 에 없음: ${id}`); }
  for (const id of Object.keys(STILL)) assert.ok((STILL_IDS as readonly string[]).includes(id), `자리 없는 모델: ${id}`);
});

test('모델을 키 h 로 맞추고 바닥 가운데를 원점에', () => {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 2), new THREE.MeshStandardMaterial());
  m.position.set(5, 10, -3); g.add(m); g.scale.setScalar(.5);
  const [p] = fitStill(g, 3); p.geo.computeBoundingBox(); const b = p.geo.boundingBox!;
  assert.ok(Math.abs(b.min.y) < 1e-6 && Math.abs(b.max.y - 3) < 1e-6, `${b.min.y} ${b.max.y}`);
  assert.ok(Math.abs(b.min.x + b.max.x) < 1e-6 && Math.abs(b.min.z + b.max.z) < 1e-6);
});

test('모델 없는 자리는 대체물만 그림', () => {
  const sc = new THREE.Scene(); let drawn = 0;
  const g = slot(sc, 'house', [at(1, 2)], gg => { drawn++; gg.add(new THREE.Object3D()); });
  assert.equal(drawn, 1); assert.equal(g.children.length, 1); assert.equal(g.parent, sc);
});

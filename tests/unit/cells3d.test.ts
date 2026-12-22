import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { cells, at, CELL, mergeStatic } from '../../src/render3d/assets3d.ts';
test('많이 까는 소품은 구역별 묶음: 하나도 안 빠지고, 묶음마다 한 구역 안(12-23)', () => {
  const g = new THREE.SphereGeometry(1, 16, 12), L = Array.from({ length: 900 }, (_, i) => at((i * 37) % 80, (i * 53) % 300)), C = cells(g, L);
  assert.ok(C.length > 20, `${C.length}`); assert.deepEqual(C.flat().sort((a, b) => a - b), L.map((_, i) => i));
  for (const ix of C) { const X = ix.map(i => L[i].elements[12]), Z = ix.map(i => L[i].elements[14]); assert.ok(Math.max(...X) - Math.min(...X) < CELL && Math.max(...Z) - Math.min(...Z) < CELL); }
  assert.equal(cells(new THREE.PlaneGeometry(), L).length, 1, '가벼운 모양은 한 묶음');
});
test('집 조각 합치기: 재질별 한 덩어리, 모양·자리 그대로(12-23)', () => {
  const g = new THREE.Group(), a = new THREE.MeshBasicMaterial(), b = new THREE.MeshBasicMaterial();
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), i % 2 ? a : b); m.position.set(i * 3, 0, 0); m.rotation.y = i; g.add(m); }
  const box = new THREE.Box3().setFromObject(g, true), tri = 6 * 12; mergeStatic(g); assert.equal(g.children.length, 2);
  assert.equal(g.children.reduce((s, o) => s + (o as THREE.Mesh).geometry.index!.count / 3, 0), tri); const c = new THREE.Box3().setFromObject(g, true); assert.ok(box.min.distanceTo(c.min) < 1e-5 && box.max.distanceTo(c.max) < 1e-5);
});

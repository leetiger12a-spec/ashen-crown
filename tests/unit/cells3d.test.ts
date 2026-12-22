import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { cells, at, CELL } from '../../src/render3d/assets3d.ts';
test('많이 까는 소품은 구역별 묶음: 하나도 안 빠지고, 묶음마다 한 구역 안(12-23)', () => {
  const g = new THREE.SphereGeometry(1, 16, 12), L = Array.from({ length: 900 }, (_, i) => at((i * 37) % 80, (i * 53) % 300)), C = cells(g, L);
  assert.ok(C.length > 20, `${C.length}`); assert.deepEqual(C.flat().sort((a, b) => a - b), L.map((_, i) => i));
  for (const ix of C) { const X = ix.map(i => L[i].elements[12]), Z = ix.map(i => L[i].elements[14]); assert.ok(Math.max(...X) - Math.min(...X) < CELL && Math.max(...Z) - Math.min(...Z) < CELL); }
  assert.equal(cells(new THREE.PlaneGeometry(), L).length, 1, '가벼운 모양은 한 묶음');
});

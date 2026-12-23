import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type * as THREE from 'three';
import { lordBase, lordGeo, mageBase, mageGeo, MBONES } from '../../src/render3d/hero3d.ts';
import { KBONES } from '../../src/render3d/knight3d.ts';

const box = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!; };
test('코드 군주·마법사(v81): 값이 온전하고, 뼈 무게 합이 1, 면 수 한도', () => {
  for (const [n, L, max] of [['군주', lordGeo(), 60000], ['마법사', [mageGeo()], 36000]] as [string, THREE.BufferGeometry[], number][]) {
    let tri = 0; for (const g of L) { tri += g.index!.count / 3; const w = g.attributes.skinWeight; for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite), n); for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .02, `${n} 무게 ${i}`); }
    assert.ok(tri < max, `${n} 면 ${tri}`);
  }
});
test('코드 군주·마법사: 발이 땅에 닿고 키가 기사와 비슷, 뼈 이름은 기사와 같음, 군주 방패는 왼 아래팔', () => {
  const [plate, head] = lordGeo(); assert.ok(Math.abs(box(plate).min.y) < .02); assert.ok(box(head).max.y > 2.15 && box(head).max.y < 2.4, String(box(head).max.y));
  const m = box(mageGeo()); assert.ok(Math.abs(m.min.y) < .02 && m.max.y > 2 && m.max.y < 2.25, `${m.min.y}~${m.max.y}`);
  assert.deepEqual(MBONES.map(b => b.slice(0, 2)), KBONES.map(b => b.slice(0, 2)));
  const L = lordBase(), M = mageBase(); for (const [n] of KBONES) { assert.ok(L.getObjectByName(n), n); assert.ok(M.getObjectByName(n), n); }
  assert.equal(L.getObjectByName('shield')!.parent!.name, 'farmL'); assert.equal((L.getObjectByName('folk') as THREE.SkinnedMesh).skeleton, (L.getObjectByName('knight2') as THREE.SkinnedMesh).skeleton);
});
test('직업 → 코드 몸 연결', () => { const s = readFileSync('src/render3d/scene3d.ts', 'utf8'); assert.match(s, /lord: 'lord2', mage: 'mage2'/); assert.match(readFileSync('src/render3d/mx3d.ts', 'utf8'), /mage2: true/); });

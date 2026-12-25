// 195 바닥 전리품: 모양·자세·등급 빛
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { allKeys, lootGeo, lootKey, poseOf, skinOf } from '../../src/render3d/lootgeo3d.ts';
import { FALL, Loot3D, PILLAR_G, SHINE, fallAt, type Drop } from '../../src/render3d/loot3d.ts';
import { DROP, IT } from '../../src/data/defs.ts'; import { GRADE } from '../../src/data/content.ts';

test('떨어질 수 있는 모든 물건에 입체 모양이 있고, 면 수·크기·숫자가 정상', () => {
  const K = allKeys(); assert.ok(K.length > 120, `${K.length}`); let most = ['', 0] as [string, number];
  for (const k of K) {
    const g = lootGeo(k), n = g.index!.count / 3, P = g.attributes.position.array as Float32Array; assert.ok(n > 60 && (n < 9000 || poseOf(k) === 'spin'), `${k} 면 ${n}`); if (n > most[1] && poseOf(k) !== 'spin') most = [k, n];
    for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite), k + ' 숫자'); const m = g.attributes.position.count; for (let i = 0; i < g.index!.count; i++) assert.ok(g.index!.getX(i) < m, k + ' 색인');
    if (skinOf(k) === 'knight') for (const a of ['aC', 'aM', 'aQ']) assert.equal(g.attributes[a]?.count, m, `${k} ${a}`); else assert.equal(g.attributes.aK?.count, m, k + ' aK');
    if (poseOf(k) === 'spin') continue; g.computeBoundingBox(); const b = g.boundingBox!, s = b.getSize(new THREE.Vector3()), L = Math.max(s.x, s.y, s.z); assert.ok(L > .25 && L < 1.2, `${k} 크기 ${L}`); assert.ok(Math.min(s.x, s.y, s.z) > .015, `${k} 납작함 ${s.toArray()}`); assert.ok(P.length > 0);
    if (poseOf(k) === 'stand' || poseOf(k) === 'flat') assert.ok(Math.abs(b.min.y) < 1e-4, k + ' 밑면'); else assert.ok(Math.abs(b.min.y + b.max.y) < 1e-3, k + ' 가운데');
  }
  console.log('가장 촘촘한 모양', ...most);
});
test('드롭 표의 물건은 모두 제 종류의 모양: 무기와 갑옷은 직업을 따라감', () => {
  for (const L of Object.values(DROP)) for (const [id] of L) if (id !== 'cpot') { const k = lootKey({ id }, 'knight').split(':')[0], w = IT[id].k; assert.ok({ use: ['pot', 'scr', 'item'], wep: ['swd'], arm: ['plt'], ring: ['ring'], neck: ['neck'] }[w].includes(k), id + ' ' + k); }
  assert.deepEqual(['knight', 'lord', 'archer', 'mage'].map(c => lootKey({ id: 'voidb' }, c).split(':')[0]), ['swd', 'swd', 'bow', 'stf']); assert.deepEqual(['knight', 'lord', 'archer', 'mage'].map(c => lootKey({ id: 'plate' }, c).split(':')[0]), ['plt', 'plt', 'lite', 'robe']);
  assert.deepEqual([80, 900, 5000].map(gold => lootKey({ gold }, 'knight')), ['gold:0', 'gold:1', 'gold:2']); assert.notEqual(lootKey({ id: 'sw' }, 'knight'), lootKey({ id: 'sa' }, 'knight'));
});
test('떨어지는 움직임: 끊김 없이 내려와 튀고 멈춤', () => {
  let p = fallAt(0).h; assert.ok(p > .5); for (let t = 0; t < 1; t += .005) { const { h, spin } = fallAt(t); assert.ok(h >= 0 && Math.abs(h - p) < .06, `${t} ${h}`); assert.ok(spin >= 0 && spin <= 1); p = h; } assert.deepEqual(fallAt(FALL.t + FALL.hop), { h: 0, spin: 0 }); assert.deepEqual(fallAt(1e3), { h: 0, spin: 0 });
});
test('빛기둥은 영웅·전설 장비에만, 등급이 오를수록 셈', () => {
  assert.equal(SHINE.length, GRADE.length); SHINE.forEach((s, g) => assert.equal(s.h > 0 && s.a > 0, g >= PILLAR_G)); for (let g = 1; g < SHINE.length; g++) assert.ok(SHINE[g].glow > SHINE[g - 1].glow); assert.ok(SHINE[4].h > SHINE[3].h);
});
test('같은 모양은 한 번에 그림: 100개가 떨어져도 그리는 묶음은 종류 수 + 2, 주우면 사라짐', () => {
  const sc = new THREE.Scene(), L = new Loot3D(sc, { value: 0 }), fx = { emit() { }, ring() { } }, D: Drop[] = Array.from({ length: 100 }, (_, i) => { const id = ['', 'red', 'blue', 'sword'][i % 4]; return id ? { x: i % 10, y: i / 10, id, g: id === 'sword' ? i % 5 : 0, t: 0, uid: i } : { x: i % 10, y: i / 10, gold: 50, t: 0, uid: i }; });
  const shown = () => sc.children.filter(o => o.visible) as THREE.InstancedMesh[]; for (let i = 0; i < 40; i++) L.update(.05, i * .05, D, 5, 5, 22, 'knight', 0, fx);
  assert.equal(L.at.size, 100); assert.equal(shown().length, 3 + 2, shown().map(o => o.name).join()); const n = shown().filter(o => o.name === 'loot').map(o => o.count).sort((a, b) => a - b); assert.deepEqual(n, [25, 25, 50], '붉은·푸른 물약은 같은 병');
  const e = new THREE.Vector3(); for (const im of shown()) if (im.name === 'loot') for (let i = 0; i < im.count; i++) { const m = new THREE.Matrix4(); im.getMatrixAt(i, m); e.setFromMatrixPosition(m); assert.ok(e.y >= 0 && e.y < 1.3 && Number.isFinite(m.determinant()) && Math.abs(m.determinant()) > .5, `${i} ${e.y}`); assert.ok(im.boundingSphere!.containsPoint(e)); }
  assert.equal(shown().find(o => o.name === 'lootpillar')!.count, D.filter(l => (l.g ?? 0) >= PILLAR_G).length); L.update(.05, 3, D.slice(0, 1), 5, 5, 22, 'knight', 0, fx); assert.equal(L.at.size, 1); assert.equal(shown().length, 2);
  const tri = () => shown().filter(o => o.name === 'loot').reduce((a, o) => a + o.geometry.index!.count / 3, 0), t0 = tri(); L.setLow(true); for (let i = 0; i < 20; i++) L.update(.05, 3 + i * .05, D, 5, 5, 22, 'knight', 0, fx); assert.equal(shown().length, 3 + 2, shown().map(o => o.name).join()); assert.ok(tri() < 2100, `절약 면 ${tri()}`); L.setLow(false); L.update(.05, 3, D.slice(0, 1), 5, 5, 22, 'knight', 0, fx); assert.equal(tri(), t0, '돌아오면 원래 면');
  L.update(.05, 3, [], 5, 5, 22, 'knight', 0, fx); assert.equal(shown().length, 0); for (let i = 0; i < 70; i++) L.update(1, 4 + i, [], 5, 5, 22, 'knight', 0, fx); assert.equal(sc.children.filter(o => o.name === 'loot').length, 2, '안 쓰는 모양은 치우고 늘 쓰는 둘만 남김');
});

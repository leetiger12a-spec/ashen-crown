import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three'; import { BANDS, bandOf, ceilBand, rowMarks, showBand } from '../../src/render3d/bands.ts'; import { seeThru, rimGlow } from '../../src/render3d/see3d.ts'; import { map, W, H, Tl } from '../../src/world/map.ts'; import { cells, at, CELL, mergeStatic } from '../../src/render3d/assets3d.ts';
test('많이 까는 소품은 구역별 묶음: 하나도 안 빠지고, 묶음마다 한 구역 안(12-23)', () => {
  const g = new THREE.SphereGeometry(1, 16, 12), L = Array.from({ length: 900 }, (_, i) => at((i * 37) % 80, (i * 53) % 300)), C = cells(g, L);
  assert.ok(C.length > 20, `${C.length}`); assert.deepEqual(C.flat().sort((a, b) => a - b), L.map((_, i) => i));
  for (const ix of C) { const X = ix.map(i => L[i].elements[12]), Z = ix.map(i => L[i].elements[14]); assert.ok(Math.max(...X) - Math.min(...X) < CELL && Math.max(...Z) - Math.min(...Z) < CELL); }
  const N = new Set(L.map(m => bandOf(m.elements[14]))); assert.equal(cells(new THREE.PlaneGeometry(), L).length, N.size, '가벼운 모양은 지도 띠마다 한 묶음');
});
test('집 조각 합치기: 재질별 한 덩어리, 모양·자리 그대로(12-23)', () => {
  const g = new THREE.Group(), a = new THREE.MeshBasicMaterial(), b = new THREE.MeshBasicMaterial();
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), i % 2 ? a : b); m.position.set(i * 3, 0, 0); m.rotation.y = i; g.add(m); }
  const box = new THREE.Box3().setFromObject(g, true), tri = 6 * 12; mergeStatic(g); assert.equal(g.children.length, 2);
  assert.equal(g.children.reduce((s, o) => s + (o as THREE.Mesh).geometry.index!.count / 3, 0), tri); const c = new THREE.Box3().setFromObject(g, true); assert.ok(box.min.distanceTo(c.min) < 1e-5 && box.max.distanceTo(c.max) < 1e-5);
});
test('지도 띠(12-23): 빈 줄로 나뉘고, 걷는 칸은 모두 어느 띠 안, 천장은 던전 띠로', () => {
  assert.ok(BANDS.length > 10); assert.deepEqual(BANDS[0], [0, 80]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 7) if (map[y * W + x] !== Tl.VD) { const [a, b] = BANDS[bandOf(y)]; assert.ok(y >= a && y < b, `${y}`); }
  assert.equal(ceilBand(BANDS[0][1]), 1); assert.equal(ceilBand(BANDS[1][1]), 1);
});
test('띠만 그리기: 다른 띠 묶음은 숨고, 한 장짜리 그물은 그 띠 줄만', () => {
  const sc = new THREE.Group(), a = new THREE.Mesh(), b = new THREE.Mesh(), g = new THREE.Mesh(); a.userData.band = 0; b.userData.band = 1; sc.add(a, b, g);
  const r = rowMarks(); let n = 0; for (let y = 0; y < H; y++) { r.mark(y, n); n += 6; } g.userData.rows = r.done(n); assert.equal(g.userData.rows.length, BANDS.length + 1);
  let sum = 0; for (let i = 0; i < BANDS.length; i++) { showBand(sc, i); sum += g.geometry.drawRange.count; } assert.equal(sum, n); showBand(sc, 1); assert.ok(!a.visible && b.visible);
});
test('셰이더 조각 잇기: 먼저 붙은 것도 남고, 다른 재질과 섞이지 않게 이름이 갈림', () => {
  const m = new THREE.MeshStandardMaterial(); let hit = 0; m.onBeforeCompile = () => { hit++; }; m.customProgramCacheKey = () => 'x'; seeThru(m); const u = rimGlow([m]);
  const s = { uniforms: {} as Record<string, unknown>, vertexShader: '', fragmentShader: '#include <common>\n#include <clipping_planes_fragment>\n#include <emissivemap_fragment>' }; m.onBeforeCompile(s as never, null as never);
  assert.equal(hit, 1); assert.equal(s.uniforms.uRim, u); assert.ok(/discard/.test(s.fragmentShader) && /uRim\)/.test(s.fragmentShader)); assert.ok(/^x\|see.*\|rim$/.test(m.customProgramCacheKey()));
});

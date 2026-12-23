import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KBONES } from '../../src/render3d/knight3d.ts';
import { wraithBase, wraithGeo, wraithOf } from '../../src/render3d/wraith3d.ts';
import { priestBase, priestGeo, priestOf } from '../../src/render3d/priest3d.ts';
import { CODED, RIGGED, mobModel } from '../../src/render3d/models3d.ts';
import { MD } from '../../src/data/defs.ts';

test('코드 망령: 흑기사(11,792면)보다 가볍고, 값과 정점 묶음이 맞고, 뼈가 기사와 같음', () => {
  const g = wraithGeo(), w = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(g.index!.count / 3 < 9000, `면 ${g.index!.count / 3}`); assert.ok(b.min.y > 0 && b.min.y < .1 && b.max.y > 2 && b.max.y < 2.3, `키 ${b.min.y}~${b.max.y}`);
  for (const k of ['position', 'normal', 'aC', 'aM', 'aQ']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`);
  const o = wraithBase(); for (const [n] of KBONES) assert.ok(o.getObjectByName(n), n);
});
test('망령 몸을 쓰는 종: sh 로 빌린 종 모두, 종마다 빛깔이 다름', () => {
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'wraith').map(x => x[0]);
  assert.equal(CODED.wraith, 'mag'); assert.equal(L.length, Object.entries(MD).filter(([k, d]) => (k === 'wraith' || d.sh === 'wraith') && !(k in RIGGED)).length); assert.ok(L.length >= 18, String(L.length));
  assert.equal(new Set(L.map(k => JSON.stringify(wraithOf(k, MD[k])))).size, L.length);
});
test('코드 사제: 흑기사보다 가볍고, 값과 묶음이 맞고, 몸을 쓰는 종마다 빛깔이 다름', () => {
  const g = priestGeo(), w = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(g.index!.count / 3 < 11792, `면 ${g.index!.count / 3}`); assert.ok(b.min.y > 0 && b.min.y < .08 && b.max.y > 2.2 && b.max.y < 2.5, `키 ${b.min.y}~${b.max.y}`);
  for (const k of ['position', 'normal', 'aC', 'aM', 'aQ']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`);
  const o = priestBase(); for (const [n] of KBONES) assert.ok(o.getObjectByName(n), n);
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'priest').map(x => x[0]); assert.ok(L.length >= 21, String(L.length)); assert.equal(new Set(L.map(k => JSON.stringify(priestOf(k, MD[k])))).size, L.length);
});

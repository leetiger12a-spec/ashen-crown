import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KBONES } from '../../src/render3d/knight3d.ts';
import { wraithBase, wraithGeo, wraithOf } from '../../src/render3d/wraith3d.ts';
import { dknightBase, dknightGeoOf, dknightGeo, dkOf } from '../../src/render3d/dknight3d.ts';
import { ORNS, queenBase, queenGeoOf, queenOf } from '../../src/render3d/queen3d.ts';
import { drownGeo } from '../../src/render3d/drown3d.ts';
import { BBONES, bogGeoOf, ghoulBase, hideOf, leechBase } from '../../src/render3d/bog3d.ts';
import { LICH_ORNS, lichBase, lichGeoOf, lichOf } from '../../src/render3d/lich3d.ts';
import { fleshPut, type FleshId } from '../../src/render3d/flesh3d.ts';
import { IBONES, impBase, impGeo, impOf } from '../../src/render3d/imp3d.ts';
import { priestBase, priestGeo, priestOf } from '../../src/render3d/priest3d.ts';
import { CODED, RIGGED, mobModel } from '../../src/render3d/models3d.ts';
import { MD } from '../../src/data/defs.ts';

for (const f of readdirSync('src/assets/flesh')) if (f.endsWith('.bin')) fleshPut(f.slice(0, -6) as FleshId, f.at(-5) === 'l', readFileSync(`src/assets/flesh/${f}`));   // 구워 둔 몸
test('코드 망령: 가벼운 몸이 한도 안이고, 값과 정점 묶음이 맞고, 뼈가 기사와 같음', () => {
  const g = wraithGeo(true), w = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(g.index!.count / 3 < 26000, `면 ${g.index!.count / 3}`); assert.ok(b.min.y > -.05 && b.min.y < .1 && b.max.y > 2 && b.max.y < 2.3, `키 ${b.min.y}~${b.max.y}`);
  for (const k of ['position', 'normal', 'aC', 'aM', 'aQ']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`);
  const o = wraithBase(); for (const [n] of KBONES) assert.ok(o.getObjectByName(n), n);
});
test('망령 몸을 쓰는 종: sh 로 빌린 종 모두, 종마다 빛깔이 다름', () => {
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'wraith').map(x => x[0]);
  assert.equal(CODED.wraith, 'mag'); assert.equal(L.length, Object.entries(MD).filter(([k, d]) => (k === 'wraith' || d.sh === 'wraith' || k === 'pilgr' || k === 'mirage') && !(k in RIGGED) && k !== 'chrgls' && k !== 'drkvip' /* 243·256 제 몸 */).length); assert.ok(L.length >= 18, String(L.length));
  assert.equal(new Set(L.map(k => JSON.stringify(wraithOf(k, MD[k])))).size, L.length);
});
test('코드 사제: 가벼운 몸이 한도 안이고, 값과 묶음이 맞고, 몸을 쓰는 종마다 빛깔이 다름', () => {
  const g = priestGeo(true), w = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(g.index!.count / 3 < 26000, `면 ${g.index!.count / 3}`); assert.ok(b.min.y > -.02 && b.min.y < .08 && b.max.y > 2.2 && b.max.y < 2.5, `키 ${b.min.y}~${b.max.y}`);
  for (const k of ['position', 'normal', 'aC', 'aM', 'aQ']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`);
  const o = priestBase(); for (const [n] of KBONES) assert.ok(o.getObjectByName(n), n);
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'priest').map(x => x[0]); assert.ok(L.length >= 21, String(L.length)); assert.equal(new Set(L.map(k => JSON.stringify(priestOf(k, MD[k])))).size, L.length);
});
test('코드 임프: 날개는 접은 게 기본(몸 너비 안), 편 자리는 양쪽으로 1.2m 넘게, 종마다 빛깔이 다름', () => {
  const g = impGeo(true), p = g.attributes.position, a = g.attributes.aW, w = g.attributes.skinWeight; let fold = 0, open = 0, n = 0, top = 0;
  for (let i = 0; i < p.count; i++) { top = Math.max(top, p.getY(i)); assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`); if (!a.getW(i)) continue; n++; fold = Math.max(fold, Math.abs(p.getX(i))); open = Math.max(open, Math.abs(p.getX(i) + a.getX(i))); }
  assert.ok(n > 300 && fold < .42 && open > 1.2, `${n} ${fold} ${open}`); assert.ok(top > 1.8 && top < 2.1, String(top)); assert.ok(g.index!.count / 3 < 25500, `면 ${g.index!.count / 3}`);
  for (const k of Object.keys(g.attributes)) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  assert.deepEqual(IBONES.map(b => b[0]), KBONES.map(b => b[0])); const o = impBase(); for (const [k] of IBONES) assert.ok(o.getObjectByName(k), k);
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'imp').map(x => x[0]); assert.ok(L.length >= 2, String(L.length)); assert.equal(new Set(L.map(k => JSON.stringify(impOf(k, MD[k])))).size, L.length);
});
test('코드 흑기사: 칼·방패까지 한 몸이고 가벼운 몸은 3만 면 아래, 종마다 빛깔이 다르고 투구 장식 셋을 다 씀', () => {
  const g = dknightGeo(true), w = g.attributes.skinWeight, z = g.attributes.aM, L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'dknight2').map(x => x[0]);
  assert.ok(g.index!.count / 3 < 30000, `면 ${g.index!.count / 3}`); for (const k of Object.keys(g.attributes)) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  const kinds = new Set<number>(); for (let i = 0; i < w.count; i++) { kinds.add(z.getZ(i)); assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`); } for (const k of [6, 8, 10, 11, 12]) assert.ok(kinds.has(k), `종류 ${k}`);
  const o = dknightBase(); for (const [k] of KBONES) assert.ok(o.getObjectByName(k), k);
  assert.ok(L.length >= 22 && L.includes('dknight') && L.includes('aurel'), String(L.length)); assert.equal(new Set(L.map(k => JSON.stringify(dkOf(k, MD[k])))).size, L.length); assert.equal(new Set(L.map(k => dkOf(k, MD[k]).helm)).size, 3);
  for (const h of [0, 1, 2]) { const q = dknightGeoOf(h, true), n = new Set(Array.from(q.index!.array, i => z.getZ(i))); assert.ok(n.has(10 + h) && ![10, 11, 12].some(k => k !== 10 + h && n.has(k)), `투구 ${h}`); assert.equal(q.attributes.position, g.attributes.position); }
  assert.equal(mobModel('gob', MD.gob, 'dknight') === 'dknight2', false);
});
test('코드 여왕: 9종 모두 빛깔과 등 장식이 다르고, 장식을 바꿔도 뼈 묶음이 온전함', () => {
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'queen').map(x => x[0]); assert.equal(L.length, 9);
  assert.equal(new Set(L.map(k => queenOf(k, MD[k]).orn)).size, ORNS); assert.equal(new Set(L.map(k => JSON.stringify(queenOf(k, MD[k])))).size, 9);
  for (let o = 0; o < ORNS; o++) { const g = queenGeoOf(o, true), w = g.attributes.skinWeight; assert.ok(g.index!.count / 3 < 50000, `장식 ${o} 면 ${g.index!.count / 3}`); for (const k of Object.keys(g.attributes)) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), `${o} ${k}`); for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `장식 ${o} 정점 ${i} 묶음 합`); }
  const o = queenBase(); for (const [k] of KBONES) assert.ok(o.getObjectByName(k), k);
});
test('코드 리치: 9종 모두 빛깔과 등 장식이 다르고, 장식을 바꿔도 뼈 묶음이 온전함', () => {
  const L = Object.entries(MD).filter(([k, d]) => mobModel(k, d, 'dknight') === 'lich').map(x => x[0]); assert.equal(L.length, 9);
  assert.equal(new Set(L.map(k => lichOf(k, MD[k]).orn)).size, LICH_ORNS); assert.equal(new Set(L.map(k => JSON.stringify(lichOf(k, MD[k])))).size, 9);
  for (let o = 0; o < LICH_ORNS; o++) { const g = lichGeoOf(o, true), w = g.attributes.skinWeight; assert.ok(g.index!.count / 3 < 45000, `장식 ${o} 면 ${g.index!.count / 3}`); for (const k of Object.keys(g.attributes)) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), `${o} ${k}`); for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `장식 ${o} 정점 ${i} 묶음 합`); }
  const o = lichBase(); for (const [k] of KBONES) assert.ok(o.getObjectByName(k), k);
});
test('코드 늪·무덤 짐승: 종마다 맞는 몸을 쓰고 뼈 묶음이 온전함', () => {
  const id = (k: string) => mobModel(k, MD[k], 'dknight'); assert.deepEqual(['ghoul', 'leech', 'scale', 'crystal', 'drown', 'pilgr', 'mirage'].map(id), ['ghoul', 'leech', 'leech', 'leech', 'drown', 'wraith', 'wraith']);
  assert.deepEqual(['ghoul', 'leech', 'scale', 'crystal'].map(k => hideOf(k, MD[k]).geo), [0, 1, 2, 3]);
  for (const g of [0, 1, 2, 3].map(n => bogGeoOf(n, true)).concat(drownGeo(true))) { const w = g.attributes.skinWeight; assert.ok(g.index!.count / 3 > 5000 && g.index!.count / 3 < 30000, `면 ${g.index!.count / 3}`); for (const k of Object.keys(g.attributes)) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k); for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`); }
  for (const o of [ghoulBase(), leechBase()]) for (const [k] of BBONES) assert.ok(o.getObjectByName(k), k);
});

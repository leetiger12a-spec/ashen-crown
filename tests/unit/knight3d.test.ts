import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { KBONES } from '../../src/render3d/knight3d.ts'; import { ARMORS, armorGeo, armorOf, armorShield, knightBase, wear } from '../../src/render3d/armor3d.ts';
import { SWORDS, swordArt, swordGeoOf, swordOf } from '../../src/render3d/sword3d.ts'; import { IT } from '../../src/data/defs.ts';

test('코드 기사: 뼈 이름·키·정점 묶음이 맞고, 방패는 왼 아래팔에 붙음', () => {
  const g = armorGeo('plate'), w = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(g.index!.count / 3 < 32000, `면 ${g.index!.count / 3}`); assert.ok(b.min.y > -.01 && b.min.y < .02 && b.max.y > 2.15 && b.max.y < 2.35, `키 ${b.min.y}~${b.max.y}`);
  for (const k of ['position', 'normal', 'aC', 'aM']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`);
  const o = knightBase(); for (const [n] of KBONES) assert.ok(o.getObjectByName(n), n); assert.equal(o.getObjectByName('shield')!.parent!.name, 'farmL');
});
test('새 칼: 길이만큼 길고 대검은 더 넓음', () => {
  const box = (L: number, w: number) => { const g = swordArt(L, w); g.computeBoundingBox(); return g.boundingBox!.getSize(new THREE.Vector3()); };
  assert.ok(Math.abs(box(1, 1).y - 1.25) < .1, String(box(1, 1).y)); assert.ok(box(1.4, 1.35).x > box(1, 1).x);
});
test('무기마다 다른 검(v83): 검 35자루가 모두 가방 그림대로 제 모양·색을 갖고, 길이와 쥐는 자리는 같음', () => {
  const ids = Object.keys(IT).filter(k => IT[k].k === 'wep'); assert.deepEqual(Object.keys(SWORDS).sort(), [...ids].sort());
  assert.equal(new Set(ids.map(k => JSON.stringify(swordOf(k)))).size, ids.length); assert.equal(new Set(ids.map(k => SWORDS[k].b)).size, 7, '칼날 7가지 모두 씀');
  // 가방 그림의 특징: 불(잿불검·불꽃 두 자루)·날개·해·빛고리·덩굴·새싹·번개, 휜 외날은 공허검뿐
  assert.deepEqual(Object.fromEntries(ids.filter(k => SWORDS[k].x).map(k => [k, SWORDS[k].x])), { ember: 'fire', ignw: 'fire', flameb: 'fire', dawnb: 'wings', sunb: 'sun', halob: 'halo', veyb: 'roots', orwb: 'sprout', urvb: 'bolt', glab: 'halo', drdb: 'bolt', phxb: 'fire', csmb: 'sun', aeob: 'gear', immb: 'jaws' });
  assert.deepEqual(ids.filter(k => SWORDS[k].b === 'saber'), ['voidb']);
  for (const k of ids) { const g = swordGeoOf(1, 1, k); g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(g.index!.count / 3 < 2700, `${k} 면 ${g.index!.count / 3}`); assert.ok(Math.abs(b.max.y - 1.085) < .01 && b.min.y > -.2 && b.min.y < -.12, `${k} ${b.min.y}~${b.max.y}`); assert.ok(b.max.x < (SWORDS[k].x ? .27 : .2) && b.max.z < (SWORDS[k].x === 'fire' ? .09 : .04), `${k} 너비 ${b.max.x} ${b.max.z}`);   // 불길은 형체가 없어 두께 여유
    for (const a of ['position', 'normal', 'aC']) assert.ok((g.attributes[a].array as Float32Array).every(Number.isFinite), `${k} ${a}`); }
  assert.equal(swordGeoOf(1, 1, 'sword'), swordGeoOf(1, 1, 'sword'), '다시 씀');
});
test('갑옷마다 다른 모습(v84): 갑옷 35벌과 맨몸이 저마다 다르고, 몸 크기·뼈 묶음은 같음', () => {
  const ids = Object.keys(IT).filter(k => IT[k].k === 'arm'); assert.deepEqual(Object.keys(ARMORS).sort(), [...ids, 'none'].sort());
  assert.equal(new Set(Object.values(ARMORS).map(k => JSON.stringify(k))).size, 36); assert.ok(new Set(ids.map(k => ARMORS[k].helm + (ARMORS[k].top ?? ''))).size >= 20, '투구 모양'); assert.equal(armorOf('없는 것'), ARMORS.plate);
  for (const k of ['none', ...ids]) { const g = armorGeo(k), w = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(g.index!.count / 3 < 34000, `${k} 면 ${g.index!.count / 3}`); assert.ok(b.min.y > -.01 && b.min.y < .02 && b.max.y > 2.15 && b.max.y < 2.5, `${k} 키 ${b.max.y}`);
    for (const a of ['position', 'normal', 'aC', 'aM']) assert.ok((g.attributes[a].array as Float32Array).every(Number.isFinite), `${k} ${a}`); for (let i = 0; i < w.count; i += 3) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `${k} 정점 ${i} 묶음 합`); }
});
test('갈아입기: 몸·가림 실루엣·방패가 함께 바뀌고, 같은 갑옷은 다시 만들지 않음', () => {
  const o = knightBase(), m = o.getObjectByName('knight2') as THREE.SkinnedMesh, x = new THREE.SkinnedMesh(m.geometry, m.material); x.userData.xr = true; m.add(x); const g0 = m.geometry;
  wear(o, 'sunp'); assert.notEqual(m.geometry, g0); assert.equal(m.geometry, armorGeo('sunp')); assert.equal(x.geometry, m.geometry); assert.equal((o.getObjectByName('shield') as THREE.Mesh).geometry, armorShield('sunp')); wear(o, null); assert.equal(m.geometry, armorGeo(null));
});
test('변환 대기열: 얼굴이 보이는 사람과 고블린·와이번만 남고 나머지는 코드 제작(사용자 12-23)', () => {
  const L = JSON.parse(readFileSync('tools/art/k3d/convert-list.json', 'utf8')).items as { id: string; by?: string; kind: string; done?: boolean; base?: string; rig?: string }[];
  const left = L.filter(e => !e.done && !e.base && e.rig !== 'proc' && e.by !== 'code').map(e => e.id).sort();
  assert.deepEqual(left, ['archer', 'lord', 'mage', 'skel']);   // archer·skel 은 이미 변환 완료(보내기 기록 있음)
});

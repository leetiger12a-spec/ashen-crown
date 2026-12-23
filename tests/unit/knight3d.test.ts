import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { KBONES, knightBase, knightGeo } from '../../src/render3d/knight3d.ts';
import { SWORDS, swordArt, swordGeoOf, swordOf } from '../../src/render3d/sword3d.ts'; import { IT } from '../../src/data/defs.ts';

test('코드 기사: 뼈 이름·키·정점 묶음이 맞고, 방패는 왼 아래팔에 붙음', () => {
  const g = knightGeo(), w = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!;
  assert.ok(g.index!.count / 3 < 32000, `면 ${g.index!.count / 3}`); assert.ok(b.min.y > -.01 && b.min.y < .02 && b.max.y > 2.15 && b.max.y < 2.35, `키 ${b.min.y}~${b.max.y}`);
  for (const k of ['position', 'normal', 'aC', 'aM']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), k);
  for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .01, `정점 ${i} 묶음 합`);
  const o = knightBase(); for (const [n] of KBONES) assert.ok(o.getObjectByName(n), n); assert.equal(o.getObjectByName('shield')!.parent!.name, 'farmL');
});
test('새 칼: 길이만큼 길고 대검은 더 넓음', () => {
  const box = (L: number, w: number) => { const g = swordArt(L, w); g.computeBoundingBox(); return g.boundingBox!.getSize(new THREE.Vector3()); };
  assert.ok(Math.abs(box(1, 1).y - 1.25) < .1, String(box(1, 1).y)); assert.ok(box(1.4, 1.35).x > box(1, 1).x);
});
test('무기마다 다른 검(v82): 검 25자루가 모두 제 모양·색을 갖고, 길이와 쥐는 자리는 같음', () => {
  const ids = Object.keys(IT).filter(k => IT[k].k === 'wep'); assert.deepEqual(Object.keys(SWORDS).sort(), [...ids].sort());
  assert.equal(new Set(ids.map(k => JSON.stringify(swordOf(k)))).size, ids.length); assert.ok(new Set(ids.map(k => SWORDS[k].b + SWORDS[k].g)).size >= 20, '칼날+코등이 조합');
  for (const k of ids) { const g = swordGeoOf(1, 1, k); g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(g.index!.count / 3 < 2700, `${k} 면 ${g.index!.count / 3}`); assert.ok(Math.abs(b.max.y - 1.085) < .01 && b.min.y > -.2 && b.min.y < -.12, `${k} ${b.min.y}~${b.max.y}`); assert.ok(b.max.x < .2 && b.max.z < .04, k);
    for (const a of ['position', 'normal', 'aC']) assert.ok((g.attributes[a].array as Float32Array).every(Number.isFinite), `${k} ${a}`); }
  assert.equal(swordGeoOf(1, 1, 'sword'), swordGeoOf(1, 1, 'sword'), '다시 씀');
});
test('변환 대기열: 얼굴이 보이는 사람과 고블린·와이번만 남고 나머지는 코드 제작(사용자 12-23)', () => {
  const L = JSON.parse(readFileSync('tools/art/k3d/convert-list.json', 'utf8')).items as { id: string; by?: string; kind: string; done?: boolean; base?: string; rig?: string }[];
  const left = L.filter(e => !e.done && !e.base && e.rig !== 'proc' && e.by !== 'code').map(e => e.id).sort();
  assert.deepEqual(left, ['archer', 'lord', 'mage', 'skel']);   // archer·skel 은 이미 변환 완료(보내기 기록 있음)
});

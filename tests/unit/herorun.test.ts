import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { clipOf, runMix, castStart, CAST_LEAD, CAST_TS, MAG_CAST, MX_FILES, MX_SET, RUN_LEGS, idleLife, idleUndo } from '../../src/render3d/mx3d.ts';
import { SK } from '../../src/data/content.ts'; import { MOVE } from '../../src/data/balance.ts';
const C = (n: string) => clipOf(JSON.parse(readFileSync(`public/lab/3d/motion/clips/${n}.json`, 'utf8')));
test('기사 달리기: 다리는 달리기·팔은 칼 든 걷기, 발 속도가 이동 속도와 맞음(12-23)', () => {
  const L = C(RUN_LEGS), sp = (L.userData as { speed: number }).speed; assert.ok(sp > 0 && Math.abs(MOVE.base / sp - 1) < .15, `배속 ${(MOVE.base / sp).toFixed(2)}`);
  for (const k of ['1h', '2h'] as const) { const U = C(MX_SET[k].walk), r = runMix(L, U); assert.equal(r.duration, L.duration); assert.equal(new Set(r.tracks.map(t => t.name)).size, r.tracks.length);
    assert.deepEqual(r.tracks.map(t => t.name).sort(), U.tracks.map(t => t.name).sort()); for (const t of r.tracks) assert.ok(t.values.every(Number.isFinite), t.name); }
});
test('마법사 스킬 동작: 시전 스킬마다 서로 다른 동작, 내지르는 때가 곧바로(12-23)', () => {
  const ids = SK.filter(s => s.cls === 'mage' && s.cast).map(s => s.id); for (const id of ids) assert.ok(MAG_CAST[id], id); assert.equal(new Set(ids.map(i => MAG_CAST[i])).size, ids.length);
  for (const n of Object.values(MAG_CAST)) { assert.ok(MX_FILES.includes(n), n); const c = C(n), k = (c.userData as { contact: number }).contact, s = castStart(c.duration, k); assert.ok(s >= 0 && Math.abs((k * c.duration - s) / CAST_TS - CAST_LEAD) < .01, n); }
});
test('엘프 대기 둘러보기: 되돌리면 원래 자세(쌓이지 않음)', () => {
  const o = new THREE.Group(); let p: THREE.Object3D = o; const B: THREE.Object3D[] = []; for (const n of ['hips', 'spine', 'chest', 'head']) { const b = new THREE.Object3D(); b.name = n; b.position.y = .3; b.rotation.x = .1; p.add(b); p = b; B.push(b); }
  const q0 = B.map(b => b.quaternion.clone()); for (let i = 0; i < 200; i++) { idleUndo(o); idleLife(o, i * .1, 1); assert.ok(B[3].quaternion.angleTo(q0[3]) < .4); } assert.ok(B[3].quaternion.angleTo(q0[3]) > .001); idleUndo(o);
  B.forEach((b, i) => assert.ok(b.quaternion.angleTo(q0[i]) < 1e-6));
});

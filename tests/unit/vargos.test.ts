// 180 바르고스: 공격 고르기·저장본·몸·동작 시간·둥지·효과
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { VG, VMK, EGGS, newVargos, fixVargos, type VAct } from '../../src/data/vargos.ts';
import { vargosClips, vargosBase } from '../../src/render3d/vargos3d.ts';
import { nestGeos } from '../../src/render3d/nest3d.ts';
import { Fx3D } from '../../src/render3d/fx3d.ts';

test('180 저장본 바로잡기: 없거나 깨진 값', () => {
  assert.deepEqual(fixVargos(null), newVargos());
  assert.deepEqual(fixVargos({ wk: 3 as never, done: 1 as never, n: -4, best: 1e12 }), { wk: '', done: true, n: 0, best: 1e6 });
});
test('180 동작 길이가 규칙표와 같음: 알림이 터지는 순간에 발·꼬리가 닿음', () => {
  const C = vargosClips(), base = vargosBase(); assert.ok(base);
  for (const [k, a] of Object.entries(VG.act) as [VAct, { dur: number; hit: number }][]) { assert.ok(C[k], k); assert.ok(Math.abs(C[k].duration - a.dur) < .05, `${k} ${C[k].duration} ${a.dur}`); assert.ok(a.hit >= .6 && a.hit < a.dur, `${k}: 피할 틈`); }
  for (const c of Object.values(C)) for (const t of c.tracks) for (const v of t.values) if (!Number.isFinite(v)) assert.fail(c.name + ' ' + t.name);
});
test('180 둥지: 깨진 점 없음, 세모 수 한도, 알 수 = 새끼 수', () => {
  assert.equal(EGGS.length, VG.pups);
  for (const [k, g] of Object.entries(nestGeos()) as [string, THREE.BufferGeometry][]) { for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail(k); assert.ok((g.index?.count ?? g.attributes.position.count) / 3 < 100000, `${k} ${(g.index?.count ?? 0) / 3}`); }
});
test('180 공격마다 알림·터짐·먼지가 보이고 5초 안에 사라짐', () => {
  const run = (f: object, n: string) => { const fx = new Fx3D(new THREE.Scene()); fx.handle({ x: 6, y: 6, ...f } as never); let seen = 0; for (let i = 0; i < 90; i++) { fx.update(1 / 60, []); const a = fx.active(); seen = Math.max(seen, a.parts + a.rings + a.shapes); } assert.ok(seen > 0, n); for (let i = 0; i < 300; i++) fx.update(1 / 60, []); const a = fx.active(); assert.equal(a.parts + a.rings + a.later + a.shapes, 0, n); };
  for (const mk of VMK) run({ k: 'warn', r: 1.6, t: 1, c: '#ffb050', mk }, mk); for (const v of ['wing', 'crack', 'roar', 'egg']) /* 앞발·꼬리·물기·숨결은 자리 알림이 터지며 보임 */ run({ k: 'vargos', v, dir: 1 }, v);
});

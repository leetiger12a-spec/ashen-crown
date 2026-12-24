// 181 공성전 「로웬 성」: 주마다 공격→방어, 저장본, 막힌 길, 모양
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SG, SMK, newSiege, fixSiege, siegeKind, siegeHeld } from '../../src/data/siege.ts';
import { CASTLE, at, gateCells } from '../../src/world/siege.ts';
import { blocked, shut, findPath, W } from '../../src/world/map.ts';
import { castleGeos } from '../../src/render3d/castlegeo3d.ts';
import { manGeo, manBase, MAN_MX, type ManLook } from '../../src/render3d/siegemen3d.ts';
import { Fx3D } from '../../src/render3d/fx3d.ts';

test('181 차지한 주는 연습, 다음 주는 방어, 그 뒤는 다시 공격', () => {
  assert.deepEqual(['', '10', '9', '8', '11'].map(w => siegeKind(w, '10')), ['atk', 'done', 'def', 'atk', 'atk']); assert.equal(siegeHeld('9', '10'), true); assert.equal(siegeHeld('8', '10'), false);
  assert.deepEqual(fixSiege(null), newSiege()); assert.deepEqual(fixSiege({ wk: 3 as never, n: -4, d: 2.7, best: 1e12, tax: null as never }), { wk: '', n: 0, d: 2, best: 1e6, tax: '' });
});
test('181 성문과 안문이 닫혀 있으면 길이 없고, 열리면 이어짐', () => {
  const s = at(CASTLE.start), y = at({ x: 40.5, y: 28 }), t = at(CASTLE.throne), go = (a: { x: number; y: number }, b: { x: number; y: number }) => !!findPath(Math.floor(a.x), Math.floor(a.y), Math.floor(b.x), Math.floor(b.y) + 2);
  const set = (k: 'gate' | 'inner', v: number) => { for (const c of gateCells(k)) shut[c.y * W + c.x] = v; };
  assert.deepEqual([go(s, y), go(y, t)], [false, false]); set('gate', 0); assert.deepEqual([go(s, y), go(y, t)], [true, false]); set('inner', 0); assert.equal(go(s, t), true); set('gate', 1); set('inner', 1); assert.equal(go(s, y), false);
  for (const w of CASTLE.ward) { const q = at(w); assert.ok(!blocked(Math.floor(q.x) + 2, Math.floor(q.y)) && !blocked(Math.floor(q.x) - 2, Math.floor(q.y)), '탑 둘레로 돌아갈 길'); }
});
test('181 성과 병사 모양: 깨진 점 없음, 세모 수 한도, 가벼운 판이 더 가벼움', () => {
  const sum = (o: Record<string, THREE.BufferGeometry>) => { let n = 0; for (const [k, g] of Object.entries(o)) { for (const v of g.attributes.position.array) if (!Number.isFinite(v)) assert.fail(k); const c = (g.index?.count ?? g.attributes.position.count) / 3; assert.ok(c > 0 && c < 100000, `${k} ${c}`); n += c; } return n; };
  const hi = sum(castleGeos()), lo = sum(castleGeos(true)); assert.ok(lo < hi, `${lo} ${hi}`);
  for (const k of ['halb', 'xbow', 'capt', 'lord', 'lord2', 'rhalb', 'rxbow', 'rcapt'] as ManLook[]) { sum({ [k]: manGeo(k) }); assert.ok(manBase(k), k); } assert.ok(Object.keys(MAN_MX).length);
});
test('181 공격은 1초 가까이 먼저 알리고, 효과가 보였다가 사라짐', () => {
  for (const [k, a] of Object.entries(SG.act)) assert.ok(a.hit >= .75 && a.hit < a.dur, k); assert.ok(SG.wardWarn >= 1 && SG.volley.warn >= 1);
  const run = (f: object, n: string) => { const fx = new Fx3D(new THREE.Scene()); fx.handle({ x: 6, y: 6, ...f } as never); let seen = 0, a = fx.active(); for (let i = 0; i < 120; i++) { fx.update(1 / 60, []); a = fx.active(); seen = Math.max(seen, a.parts + a.rings + a.shapes); } assert.ok(seen > 0, n); for (let i = 0; i < 500; i++) fx.update(1 / 60, []); a = fx.active(); assert.equal(a.parts + a.rings + a.shapes, 0, n); };
  for (const mk of SMK) run({ k: 'warn', r: 1.6, t: 1, c: '#ffb050', mk }, mk); for (const v of ['gate', 'gatehit', 'tower', 'claim', 'flaghit', 'roar']) run({ k: 'siege', v }, v);
});

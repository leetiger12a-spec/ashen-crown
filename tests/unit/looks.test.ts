// 231 남녀 모습: 고르기 규칙, 옛 저장·옛 판 가족과 맞물림, 여자 기사·군주 몸
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { canSex, lookId, OWN, SEXES, sexOf } from '../../src/data/looks.ts'; import { CLS } from '../../src/data/content.ts'; import { cleanWho } from '../../src/net/room.ts';
import { ARMORS, armorGeo, chestAt, knightBase, wear } from '../../src/render3d/armor3d.ts'; import { KBONES } from '../../src/render3d/knight3d.ts'; import { FBONES } from '../../src/render3d/fem3d.ts'; import { heroOf } from '../../src/render3d/models3d.ts';

test('231 고르기: 안 골랐거나 아직 없는 모습이면 처음 모습 그대로', () => {
  assert.deepEqual(Object.keys(OWN).sort(), Object.keys(CLS).sort()); for (const c in OWN) { assert.ok(SEXES[c].includes(OWN[c])); for (const s of [undefined, null, '', 'x']) { assert.equal(sexOf(c, s), OWN[c]); assert.equal(lookId(c, s), c); } }
  assert.equal(lookId('knight', 'f'), 'knight_f'); assert.equal(lookId('lord', 'f'), 'lord_f'); assert.equal(heroOf('knight', 'f'), 'knight2f'); assert.equal(heroOf('lord', ''), 'knight2'); assert.equal(heroOf('archer', 'm'), canSex('archer') ? heroOf('archer', 'm') : 'archer');
});
test('231 가족 방: 남녀 모습은 정해진 값만 받고, 안 보내는 옛 판은 처음 모습', () => {
  const k = { cls: () => true, item: () => true }, w = (sex: unknown) => cleanWho({ nick: '엄마', cls: 'knight', lv: 1, pow: 1, wep: null, arm: null, sex }, k as never)!.sex; assert.equal(w('f'), 'f'); assert.equal(w('m'), 'm'); assert.equal(w('<b>'), undefined); assert.equal(w(undefined), undefined);
});
const wide = (g: THREE.BufferGeometry, y0: number, y1: number, bones: string[]) => { const id = new Set(bones.map(n => KBONES.findIndex(b => b[0] === n))), P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight; let x = 0; for (let i = 0; i < P.count; i++) { if (P.getY(i) < y0 || P.getY(i) > y1 || P.getZ(i) < -.03) continue; let w = 0; for (let k = 0; k < 4; k++) if (id.has(I.getComponent(i, k))) w += W.getComponent(i, k); if (w > .95) x = Math.max(x, Math.abs(P.getX(i))); } return x; };
test('231 여자 몸: 갑옷 34벌이 모두 남자와 다른 모양이고 더 무겁지 않으며, 뼈·무게가 맞음', () => {
  assert.deepEqual(FBONES.map(b => b.slice(0, 2)), KBONES.map(b => b.slice(0, 2)));
  for (const lord of [false, true]) for (const id in ARMORS) {
    const m = armorGeo(id, lord), n = m.index!.count / 3, ns = m.attributes.position.count, g = armorGeo(id, lord, false, true), W = g.attributes.skinWeight; g.computeBoundingBox(); const b = g.boundingBox!;
    assert.notEqual(g.attributes.position.count, ns, id); assert.ok(g.index!.count / 3 < Math.max(n, 30000) * 1.06, `${id} 면 ${g.index!.count / 3} / ${n}`); assert.ok(b.min.y > -.01 && b.min.y < .02 && b.max.y > 2 && b.max.y < 2.45, `${id} 키 ${b.min.y}~${b.max.y}`);
    for (const a of ['position', 'normal', 'aC', 'aM']) assert.ok((g.attributes[a].array as Float32Array).every(Number.isFinite), `${id} ${a}`); for (let i = 0; i < W.count; i += 3) assert.ok(Math.abs(W.getX(i) + W.getY(i) + W.getZ(i) + W.getW(i) - 1) < .01, `${id} ${i}`);
  }
});
test('231 여자 윤곽: 어깨가 좁고 허리가 가슴·골반보다 잘록함(줄이기만 한 몸이 아님)', () => {
  for (const id of ['leather', 'plate', 'kaira']) {
    const f = armorGeo(id, false, false, true), m = armorGeo(id), T = ['chest', 'spine', 'hips'], chest = wide(f, 1.5, 1.62, T), waist = wide(f, 1.39, 1.42, T); assert.ok(waist < chest * .86, `${id} 허리 ${waist} 가슴 ${chest}`);
    const sf = Math.max(...Array.from(f.attributes.position.array as Float32Array).filter((_, i, a) => i % 3 === 0 && a[i + 1] > 1.6 && a[i + 1] < 1.8)), sm = Math.max(...Array.from(m.attributes.position.array as Float32Array).filter((_, i, a) => i % 3 === 0 && a[i + 1] > 1.68 && a[i + 1] < 1.9)); assert.ok(sf < sm * .85, `${id} 어깨 ${sf} / ${sm}`);
  }
  const p = chestAt(.05, 1.66); armorGeo('sunp', false, false, true); assert.deepEqual(chestAt(.05, 1.66), p, '여자 몸을 지은 뒤에도 남자 가슴 자리는 그대로');
});
test('231 갈아입기: 남녀 몸을 따로 기억하고, 뼈 자리도 다름', () => {
  const o = knightBase('plate', true), M = o.getObjectByName('knight2') as THREE.Mesh; assert.equal(M.geometry, armorGeo('plate', false, false, true)); wear(o, 'plate', true, false, true); assert.equal(M.geometry, armorGeo('plate', true, false, true)); assert.notEqual(M.geometry, armorGeo('plate', true));
  assert.ok(Math.abs(o.getObjectByName('uarmL')!.position.x) < Math.abs(knightBase('plate').getObjectByName('uarmL')!.position.x) * .85);
});

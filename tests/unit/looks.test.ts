// 231 남녀 모습: 고르기 규칙, 옛 저장·옛 판 가족과 맞물림, 여자 기사·군주 몸
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { existsSync } from 'node:fs'; import { FACES } from '../../src/data/faces.ts'; import { poise } from '../../src/render3d/poise3d.ts';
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
/** 45° 위에서 내려다본(게임 카메라) 그림자. 보통 거리의 휴대폰에서 몇 화소로 보이는 크기의 칸으로 셈 */
const far = (g: THREE.BufferGeometry, yaw: number) => { const P = g.attributes.position, I = g.index!.array, s = new Set<number>(), c = Math.cos(yaw), n = Math.sin(yaw), h = Math.SQRT1_2, X = (i: number) => P.getX(i) * c + P.getZ(i) * n, Y = (i: number) => P.getY(i) * h - (P.getZ(i) * c - P.getX(i) * n) * h; for (let i = 0; i < I.length; i += 3) for (let a = 0; a < 6; a++) { const u = a / 6, v = (a * .37) % (1 - u + 1e-6), w = 1 - u - v, at = (f: (i: number) => number) => u * f(I[i]) + v * f(I[i + 1]) + w * f(I[i + 2]); s.add(Math.round(at(X) / .06 + 100) * 1000 + Math.round(at(Y) / .06 + 100)); } return s; };
test('231 투구를 써도 멀리서 갈림: 여자는 치마가 다리를 덮고 밝은 속치마가 넓게 보이며, 내려다본 윤곽이 남자와 다름', () => {
  for (const lord of [false, true]) for (const id of ['leather', 'chain', 'plate', 'arvp']) {
    const f = armorGeo(id, lord, false, true), m = armorGeo(id, lord), leg = ['hips', 'thighL', 'thighR'], a = wide(f, .72, .95, leg), b = wide(m, .72, .95, leg); assert.ok(a > b * 1.2, `${id} 치마 ${a} / ${b}`);
    const q = Math.min(...[0, 1.57, 3.14].map(y => { const A = far(f, y), B = far(m, y), both = [...A].filter(x => B.has(x)).length; return both / (A.size + B.size - both); })); assert.ok(q < .78, `${id} ${lord} 윤곽 겹침 ${q.toFixed(2)}`);
  }
});
test('231 얼굴이 드러나는 여자 투구: 갑옷마다 값이 온전하고 얼굴 앞을 가리지 않음, 얼굴 파일이 없으면 쓰지 않음', () => {
  for (const lord of [false, true]) for (const id in ARMORS) { const g = armorGeo(id, lord, false, true, true), P = g.attributes.position; assert.ok((P.array as Float32Array).every(Number.isFinite), id); let n = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < .05 && P.getY(i) > 1.85 && P.getY(i) < 1.89 && P.getZ(i) > .07) n++; assert.ok(n < 8, `${id} 얼굴 앞 ${n}`); }
  for (const c of ['knight_f', 'lord_f']) assert.equal(!!FACES[c], existsSync(`public/lab/3d/head/${c}.glb`), c);
});
test('231 서 있는 자세: 두 발 사이는 좁아지고, 발이 땅에 닿는 높이와 윗몸은 그대로', () => {
  const o = knightBase('plate', true), z = (a: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-.3, 0, a)).toArray(), Z = (n: string, a: number) => new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, [0, 1], [...z(a), ...z(a * .9)]), hp = o.getObjectByName('hips')!.position;
  const c = new THREE.AnimationClip('t', 1, [new THREE.VectorKeyframeTrack('hips.position', [0, 1], [hp.x, hp.y - .2, hp.z, hp.x, hp.y - .19, hp.z]), Z('thighL', .5), Z('thighR', -.5), Z('chest', .1)]), feet = (k: THREE.AnimationClip) => { const m = new THREE.AnimationMixer(o); m.clipAction(k).play(); m.setTime(.5); o.updateMatrixWorld(true); const [l, r] = ['footL', 'footR'].map(n => o.getObjectByName(n)!.getWorldPosition(new THREE.Vector3())), q = o.getObjectByName('chest')!.quaternion.clone(); m.stopAllAction(); return { gap: Math.abs(l.x - r.x), low: Math.min(l.y, r.y), q }; }, a = feet(c), b = feet(poise(c, o));
  assert.ok(b.gap < a.gap * .8, `${a.gap} → ${b.gap}`); assert.ok(Math.abs(a.low - b.low) < .004, `${a.low} ${b.low}`); assert.ok(a.q.angleTo(b.q) < 1e-3);
});

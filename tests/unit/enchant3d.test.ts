// 193 무기 강화 빛: 단계표와 모양(띠·겉면·궤적). 예전 문제(흰 막대·흰 판)가 돌아오지 않는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enchOf, trailK } from '../../src/render3d/enchtier.ts';

test('193 강화 빛 단계표: +5부터, 단계마다 색이 다르고 오를수록 세짐', () => {
  assert.equal(enchOf(0), null); assert.equal(enchOf(4), null); assert.equal(enchOf(0, 'ember')!.k, .5, '잿불검은 타고난 불씨');
  const at = [5, 7, 9, 10, 12, 15].map(e => enchOf(e)!); assert.deepEqual(at.map(t => t.k), [1, 2, 3, 4, 5, 6]);
  assert.equal(new Set(at.map(t => t.core)).size, 6); assert.equal(new Set(at.map(t => t.rim)).size, 6);
  for (let e = 6; e <= 15; e++) { const a = enchOf(e - 1)!, b = enchOf(e)!; for (const k of ['w', 'halo', 'skin', 'mote', 'trail'] as const) assert.ok(b[k] >= a[k], `+${e} ${k} ${a[k]} → ${b[k]}`); }
  assert.deepEqual([5, 7, 9, 10, 12].filter(e => enchOf(e)!.two), [], '두 색이 흐르는 것은 +15 만'); assert.equal(enchOf(15)!.two!.length, 2); assert.equal(enchOf(14)!.two, undefined);
  for (let e = 5; e <= 15; e++) assert.ok(enchOf(e)!.w <= .3, '번지는 폭은 30cm 안(판처럼 퍼지지 않음)');
});
test('193 궤적은 휘두를 때만: 숨쉬기·걷기 흔들림에는 0, 빠른 칼끝에 1', () => {
  assert.equal(trailK(0), 0); assert.equal(trailK(2.5), 0); assert.ok(trailK(5) > 0 && trailK(5) < 1); assert.equal(trailK(12), 1);
});
test('193 빛 모양: 띠는 날을 따라가고, 겉면은 무기 모양 그대로, 만들기는 처음 빛날 때만', async () => {
  const THREE = await import('three'), { enchGroup, haloGeo, skinGeo, smooth, EnchFx } = await import('../../src/render3d/enchant3d.ts'), { swordMid, swordGeoOf } = await import('../../src/render3d/sword3d.ts');
  const line = Array.from({ length: 13 }, (_, i) => new THREE.Vector3(0, .085 + i / 12 * .9, 0)), h = haloGeo(line, () => 1);
  assert.ok(Math.abs(h.L - .9) < 1e-6); assert.equal(h.g.attributes.position.count, 45); assert.ok([...h.g.index!.array].every(i => i < 45)); assert.ok([...h.g.attributes.position.array].every(Number.isFinite));
  assert.equal(smooth(0, 1, 2, 3, 0), 1); assert.equal(smooth(0, 1, 2, 3, 1), 2); assert.ok(Math.abs(smooth(0, 1, 2, 3, .5) - 1.5) < 1e-9);
  assert.equal(swordMid('sword', .7, 1), 0, '곧은 칼'); assert.ok(Math.abs(swordMid('voidb', 1, 1)) > .1, '휜 칼은 빛도 휨');
  const g = swordGeoOf(.9, 1, 'sword'), s = skinGeo([g]); assert.equal(s.attributes.position, g.attributes.position, '자료를 베끼지 않고 같이 씀'); assert.ok(skinGeo([new THREE.BoxGeometry(), new THREE.BoxGeometry().toNonIndexed()]).attributes.position.count === 72);
  let made = 0; const gl = enchGroup(() => { made++; return { line, prof: () => 1, skin: [g], y: [.085, .985], mode: 0, hw: .064, cut: [line[4], line[12]] }; }), sc = new THREE.Scene(), body = new THREE.Group(); sc.add(body); body.add(gl);
  const fx = new EnchFx(sc); let motes = 0; const run = (e: number, n: number, f?: (i: number) => void) => { for (let i = 0; i < n; i++) { f?.(i); fx.update(1 / 30, T += 1 / 30, gl, body, enchOf(e), !!f, 0, false, 1, () => motes++); } }; let T = 0;
  run(0, 5); assert.equal(made, 0); assert.equal(gl.visible, false);
  run(5, 10); assert.equal(made, 1); assert.ok(gl.visible); assert.equal(fx.trail.visible, false, '가만히 있으면 궤적 없음'); assert.equal(motes, 0, '+5 는 알갱이 없음');
  run(15, 30); assert.equal(made, 1, '단계가 바뀌어도 모양은 다시 안 만듦'); assert.ok(motes > 15);
  run(15, 6, i => { gl.rotation.z = -i * .5; }); assert.ok(fx.trail.visible, '휘두르면 궤적'); assert.ok([...(fx.trail.geometry.attributes.position.array as Float32Array)].every(Number.isFinite));
  run(15, 12); assert.equal(fx.trail.visible, false, '멈추면 사라짐');
  run(15, 6, i => { body.position.x += i * .25; }); assert.equal(fx.trail.visible, false, '몸이 움직인 것은 궤적이 아님');
  run(0, 1); assert.equal(gl.visible, false);
});

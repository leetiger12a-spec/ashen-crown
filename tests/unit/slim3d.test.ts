import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { slimIndex, slimReady, slimTarget, Slim3D } from '../../src/render3d/slim3d.ts';
import { LOW, pick, setLight } from '../../src/render3d/lowdraw.ts';
import { lightRatio, LIGHT_PX, weakGpu, qualityOf, weakOnce, Q3D_NAMES, readQ, fastRatio, FAST_Q } from '../../src/render3d/parity3d.ts';
const ball = () => { const g = new THREE.SphereGeometry(1, 64, 48); return g; };
test('가볍게: 삼각형은 줄고 크기는 그대로, 작은 모형은 안 건드림', async () => {
  await slimReady; const g = ball(), n = g.index!.count / 3, ix = slimIndex(g, slimTarget(n))!; assert.ok(ix.length / 3 < n * .45, `${ix.length / 3} / ${n}`); assert.equal(slimTarget(200), 200); assert.ok(slimTarget(30, 'tuft') < 15);
  const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of ix) box.expandByPoint(v.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i)); assert.ok(box.max.y > .97 && box.min.x < -.97);
});
test('가볍게: 뒤에 붙은 그림자용 면은 빼고 줄이며, 뼈대 있는 몸은 그대로, 끄면 원래 모형', async () => {
  await slimReady; await new Promise(r => setTimeout(r)); const g = ball(), F = g.index!.count, A = new Uint32Array(F * 2); A.set(g.index!.array); A.set(g.index!.array, F); g.setIndex(new THREE.BufferAttribute(A, 1)); g.setDrawRange(0, F);
  const sc = new THREE.Scene(), m = new THREE.Mesh(g), sk = new THREE.SkinnedMesh(ball()), kg = sk.geometry; sc.add(m, sk); const s = new Slim3D(); await slimReady; await new Promise(r => setTimeout(r)); s.on = true; for (let i = 0; i < 8; i++) s.tick(sc, 1);
  assert.notEqual(m.geometry, g); assert.ok(m.geometry.index!.count < F * .45); assert.equal(sk.geometry, kg); s.off(sc); assert.equal(m.geometry, g);
});
test('가볍게에서만 작은 몸을 가장 가벼운 면으로, 크게 보이면 원래 면', () => {
  const l = { full: 90, mid: [90, 40], low: [130, 9], nano: [139, 9], tall: 1, cy: 0 } as Parameters<typeof pick>[0]; assert.deepEqual(pick(l, 60), l.mid); setLight(true); try { assert.deepEqual(pick(l, 60), l.nano); assert.deepEqual(pick(l, 120), l.mid); assert.deepEqual(pick(l, 900), [0, 90]); } finally { setLight(false); } assert.equal(LOW.light, 1);
});
test('약한 그래픽 장치는 처음부터 가볍게, 그림 크기는 정해 둔 점 수 아래', () => {
  for (const g of ['ANGLE (ARM, Mali-G52 MC2, OpenGL ES 3.2)', 'Adreno (TM) 506', 'Adreno (TM) 610', 'PowerVR Rogue GE8320']) assert.ok(weakGpu(g), g);
  for (const g of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060)', 'Adreno (TM) 740', 'Mali-G710', 'Apple GPU', 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)']) assert.ok(!weakGpu(g), g);
  const k = lightRatio(1200, 750); assert.ok(1200 * k * 750 * k <= LIGHT_PX * 1.01); assert.equal(lightRatio(640, 360), 1); assert.equal(qualityOf(3, 2).shadow, false); assert.equal(Q3D_NAMES[3], '가볍게'); assert.equal(readQ({ getItem: () => '3' }), 3);
});
test('190 약한 기기에 예전 화질이 골라져 있으면 한 번만 자동으로, 그 뒤에 고른 것은 그대로. 센 기기는 안 건드림', () => {
  const ls = (o: Record<string, string>) => ({ o, getItem: (k: string) => o[k] ?? null, setItem: (k: string, v: string) => { o[k] = v; }, removeItem: (k: string) => { delete o[k]; } }), W = 'ANGLE (ARM, Mali-G52 MC2)';
  const a = ls({ 'ac3d.q': '1' }); assert.equal(weakOnce(a, W), true); assert.equal(a.getItem('ac3d.q'), null); a.setItem('ac3d.q', '1'); assert.equal(weakOnce(a, W), false); assert.equal(a.getItem('ac3d.q'), '1');
  const c = ls({ 'ac3d.q': '1' }); assert.equal(weakOnce(c, 'Adreno (TM) 740'), false); assert.equal(c.getItem('ac3d.q'), '1');
});
test('가장 빠르게: 가볍게와 같고 해상도만 절반, 약한 기기에서 골라 둔 것을 되돌리지 않음', () => {
  assert.equal(Q3D_NAMES[FAST_Q], '가장 빠르게'); assert.equal(fastRatio(3), 1); assert.equal(fastRatio(FAST_Q), .5); assert.deepEqual(qualityOf(FAST_Q, 2), qualityOf(3, 2)); assert.equal(readQ({ getItem: () => '4' }), 4); assert.equal(readQ({ getItem: () => '5' }), 0);
  const m = new Map([['ac3d.q', '4']]); assert.equal(weakOnce({ getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k) }, 'Adreno (TM) 610'), false); assert.equal(m.get('ac3d.q'), '4');
});

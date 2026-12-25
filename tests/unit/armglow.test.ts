// 195 갑옷 강화 빛: 무기와 같은 단계 색, 몸 뒤에서만 번지고, 무기 빛도 높으면 줄어듦
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { armGlow, enchOf } from '../../src/render3d/enchtier.ts';
import { ringOf } from '../../src/render/glow.ts';
import { ArmFx, SEG } from '../../src/render3d/armglow3d.ts';
import { knightBase } from '../../src/render3d/armor3d.ts';
import { knightSkin } from '../../src/render3d/knight3d.ts';
import { heroTint } from '../../src/render3d/tint3d.ts';

const KEYS = ['rim', 'vein', 'sweep', 'aura', 'w', 'mote'] as const;
test('195 단계표: +5부터, 색은 무기 빛 그대로, 오를수록 세짐', () => {
  assert.equal(armGlow(4), null); assert.equal(armGlow(0), null);
  for (let e = 5; e <= 15; e++) { const g = armGlow(e)!; assert.equal(g.t.core, enchOf(e)!.core); assert.equal(g.t.rim, enchOf(e)!.rim); assert.ok(g.w <= .3 && g.aura < enchOf(e)!.halo, '몸을 덮지 않게 무기보다 약함'); if (e > 5) for (const k of KEYS) assert.ok(g[k] >= armGlow(e - 1)![k], `+${e} ${k}`); }
  assert.deepEqual([9, 10, 12, 15].map(ringOf), [9, 10, 12, 15].map(e => enchOf(e)!.core), '2D 고리와 변신 중 고리도 같은 색');
});
test('195 무기 빛도 높으면 번지는 빛과 알갱이만 줄어듦(겉면은 그대로)', () => {
  const a = armGlow(15)!, b = armGlow(15, 15)!, c = armGlow(15, 7)!; assert.ok(b.aura < c.aura && c.aura < a.aura && b.mote < a.mote); assert.ok(b.aura > a.aura * .6); assert.equal(b.rim, a.rim); assert.equal(b.vein, a.vein);
  assert.equal(armGlow(9, 4)!.aura, armGlow(9)!.aura);
});
test('195 겉면: 코드 갑옷과 변환 모델 재질에 붙고 셰이더 자리가 모두 바뀜', () => {
  const fx = new ArmFx(new THREE.Scene()), sh = () => ({ uniforms: {} as Record<string, unknown>, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader });
  const k = new THREE.MeshStandardMaterial(); knightSkin(k, { value: 0 }); const key0 = k.customProgramCacheKey(); fx.light(k, 'knight'); assert.notEqual(k.customProgramCacheKey(), key0); const s = sh(); k.onBeforeCompile(s as never, null as never); assert.match(s.fragmentShader, /if \(uAg\.x > 0\.\)[\s\S]*#include <opaque_fragment>/); assert.ok(s.uniforms.uAg && s.uniforms.uAgY); assert.equal(s.fragmentShader.split('float n3(').length, sh().fragmentShader.split('float n3(').length + (s.fragmentShader.includes('#else\nfloat n3(') ? 2 : 1), '잡음은 한 번만 넣음');
  const o = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); heroTint(o); fx.light(o.material, 'glb', 0, 1); const q = sh(); o.material.onBeforeCompile(q as never, null as never); assert.match(q.vertexShader, /vAg = position/); assert.match(q.fragmentShader, /vBlade[\s\S]*uAgO/);
});
test('195 번지는 빛: 몸 뒤에 선 막 한 장이 뼈를 모두 덮고, 갑옷이 없거나 몸이 안 보이면 꺼짐', () => {
  const sc = new THREE.Scene(), fx = new ArmFx(sc), body = knightBase('plate'); body.position.set(12, 0, 7); sc.add(body); sc.updateMatrixWorld(true); let n = 0; const run = (g: ReturnType<typeof armGlow>, i = 1) => { for (; i > 0; i--) fx.update(1 / 30, 1, body, g, 0, false, 1, 1, (x, z, h) => { n++; assert.ok(Math.hypot(x - 12, z - 7) < 1.2 && h > -.2 && h < 2.6); }); };
  run(null); assert.equal(fx.aura.visible, false); run(armGlow(5), 30); assert.ok(fx.aura.visible); assert.equal(n, 0, '+5 는 알갱이 없음'); run(armGlow(15), 60); assert.ok(n >= 16 && n <= 19, `알갱이 ${n}`);
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 120); cam.position.set(20, 11, 15); cam.lookAt(12, 1, 7); cam.updateMatrixWorld(true); fx.aura.onBeforeRender(null as never, sc, cam, null as never, null as never, null as never);
  const u = (fx.aura.material as THREE.ShaderMaterial).uniforms, S = u.uS.value as THREE.Vector4[], bx = u.uBx.value as THREE.Vector4; assert.equal(S.length, SEG.length); assert.ok(S.every(q => q.toArray().every(Number.isFinite)));
  assert.ok(S[1].w > S[0].y, '머리가 골반보다 위'); assert.ok(bx.x < -.4 && bx.y > .4 && bx.z > 2 && bx.z < 3.6, `막 ${bx.toArray()}`); const f = u.uFw.value as THREE.Vector3; assert.ok(Math.abs(f.length() - 1) < 1e-6 && f.x < 0 && f.z < 0, '카메라 반대쪽으로 물러남');
  body.visible = false; run(armGlow(15)); assert.equal(fx.aura.visible, false); assert.equal((fx.aura.material as THREE.ShaderMaterial).depthWrite, false);
});

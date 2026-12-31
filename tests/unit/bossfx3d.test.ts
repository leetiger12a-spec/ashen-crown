import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three'; import { readFileSync } from 'node:fs';
import { AURA, BOSS_FX, auraK, bossIn, bossOut, crackK, goneK, goneSkin, outCamK } from '../../src/render3d/bossfx3d.ts'; import { Shapes } from '../../src/render3d/fxshape3d.ts'; import { BOSS_CAM, bossBack, tallBack } from '../../src/render3d/cine3d.ts'; import * as BAL from '../../src/data/balance.ts'; import { MD } from '../../src/data/defs.ts';
const bosses = Object.entries(MD).filter(([, d]) => d.boss);

import { LEGENDS, isLegend } from '../../src/data/legend.ts';
test('모든 보스에 제 기운이 있고, 이웃한 지역 보스는 기운이나 빛깔이 다름', () => {
  for (const [k] of bosses) assert.ok(AURA[k], k); for (const l of LEGENDS) assert.ok(AURA[l.k], l.k); assert.deepEqual(Object.keys(AURA).filter(k => k !== 'sgl' /* 181 로웬 성주 */ && k !== 'tbo' /* 182 대사제 오르벤 */ && !MD[k]?.boss && !isLegend(k) /* 236 레전드 */ && !BAL.DEPTH.boss[+k.slice(1) - 1]), []); assert.equal(new Set(Object.values(AURA)).size, 10);
  const L = [...bosses].sort((a, b) => a[1].lv - b[1].lv); for (let i = 1; i < L.length; i++) assert.notEqual(AURA[L[i][0]] + L[i][1].col, AURA[L[i - 1][0]] + L[i - 1][1].col, L[i][0]);
});
test('시간표: 금이 번지고 → 무너지고 → 흩어진 뒤에 몸을 치움', () => {
  assert.equal(goneK(BOSS_FX.fall), 0); assert.equal(goneK(BOSS_FX.gone[1]), 1); assert.ok(BOSS_FX.stay >= BOSS_FX.gone[1]); assert.equal(crackK(0), 0); assert.equal(crackK(BOSS_FX.fall), 1);
  assert.equal(auraK(0), 0); assert.equal(auraK(BOSS_FX.peak + .05), 1); assert.equal(auraK(BOSS_CAM.t), 0); assert.equal(outCamK(0), 0); assert.ok(outCamK(1) > .9); assert.equal(outCamK(BOSS_FX.camOut), 0);
  for (const [k, v] of Object.entries(BAL)) if (/^END\d$/.test(k)) assert.ok((v as { delay: number }).delay > BOSS_FX.stay, k + ' 엔딩 창이 쓰러지는 장면을 가림');
  assert.ok(bossBack(4) < 0, '가까우면 다가감'); assert.ok(bossBack(14) > 0, '멀면 물러남'); assert.ok(1 + bossBack(0) > .8);
});
test('효과는 정해진 칸 안에서 나오고 모두 사라짐, 낮은 화질은 더 적게', () => {
  const run = (key: string, k: number) => { const S = new Shapes(new THREE.Scene()); S.k = k; bossIn(S, key, 0x80a0ff, 5, 5, 1.5); const a = S.live(); S.update(6); assert.equal(S.live(), 0, key); bossOut(S, key, 0x80a0ff, 5, 5, 1.5); const b = S.live(); assert.ok(b > 40, key); S.update(6); assert.equal(S.live(), 0, key); return Math.max(a, b); };
  for (const [k] of bosses) { const hi = run(k, 1), lo = run(k, .55); assert.ok(hi < 300, `${k} ${hi}`); assert.ok(lo < hi, k); }
});
test('몸 흩어짐 셰이더: 제자리에 끼워지고 다른 조각을 지우지 않음', () => {
  const m = new THREE.MeshStandardMaterial(), u = goneSkin(m), sh = { uniforms: {} as Record<string, unknown>, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader }; m.onBeforeCompile(sh as never, null as never);
  assert.equal(sh.uniforms.uGone, u.uGone); assert.match(sh.fragmentShader, /if \(uGone > 0\.\)/); assert.match(sh.vertexShader, /vGo = position;/); assert.match(sh.fragmentShader, /#include <dithering_fragment>/);
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8'); assert.match(s, /bossIn\(/); assert.match(s, /bossOut\(/); assert.equal(s.match(/m\.die > dieStay\(m\)/g)?.length, 2);
});
test('244 키 큰 보스가 화면 위쪽이면 물러나고, 아래쪽이거나 멀면 그대로', () => { assert.equal(tallBack(-3, -3), 1); assert.ok(tallBack(-1, -1) > .4 && tallBack(-1, -1) < 1); assert.equal(tallBack(2, 2), 0); assert.equal(tallBack(-9, -9), 0); });

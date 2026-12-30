import test from 'node:test';
import assert from 'node:assert/strict';
import { AURA_SEG, auraMode, auraOf, dimArm, dimAura, formLv } from '../../src/render3d/formaura3d.ts';
import { HB } from '../../src/render3d/human3d.ts';

const rgb = (c: number) => [c >> 16 & 255, c >> 8 & 255, c & 255];
test('변신 아우라: 레벨이 오를수록 세고 넓고, 낮은 레벨은 없음', () => {
  assert.equal(auraOf(15), null); assert.equal(auraOf(85), null); const L = [165, 195, 245, 350, 400, 600].map(l => auraOf(l)!);
  for (let i = 1; i < L.length; i++) for (const k of ['a', 'w', 'up', 'mote', 'r'] as const) assert.ok(L[i][k] > L[i - 1][k], `${k} ${i}`);
  assert.equal(auraOf(195)!.star, 0); assert.ok(auraOf(600)!.star === 1);
});
test('빛깔: 195 는 은빛(푸른 기), 600 은 금빛', () => { const [r, , b] = rgb(auraOf(195)!.rim), [R, G, B] = rgb(auraOf(600)!.rim); assert.ok(b > r); assert.ok(R > G && G > B * 3); });
test('변신이 열리는 레벨은 직업 표에서', () => { assert.deepEqual(['dknight', 'islgol', 'meadg'].map(formLv), [15, 195, 600]); });
test('윤곽을 재는 뼈가 사람 뼈대에 다 있음', () => { const N = new Set(HB.map(b => b[0])); for (const n of ['hips', 'chest', 'head', 'uarmL', 'handR', 'thighL', 'footR', 'hk1', 'hk2', 'hk3']) assert.ok(N.has(n), n); assert.ok(AURA_SEG.every(s => s[0] < 20 && s[1] < 20)); });
test('242 아우라 설정: 끄면 없음, 약하게는 모두 절반 안팎, 켜기는 그대로. 옛 저장(값 없음)은 켜기', () => {
  assert.deepEqual([undefined, 2, 1, 0, 'x'].map(auraMode), [2, 2, 1, 0, 2]); const L = auraOf(600)!, w = dimAura(L, 1)!; assert.equal(dimAura(L, 0), null); assert.equal(dimAura(null, 2), null); assert.equal(dimAura(L, 2), L); assert.ok(w.a < L.a * .5 && w.w < L.w && w.up < L.up * .6 && w.mote < L.mote * .3 && w.core === L.core);
  const g = { rim: 1, vein: 1, sweep: 1, aura: 1, w: .2, mote: 8 }; assert.equal(dimArm(g, 0), null); assert.ok(dimArm(g, 1)!.aura < .4 && dimArm(g, 1)!.rim > .5); assert.equal(dimArm(g, 2), g);
});

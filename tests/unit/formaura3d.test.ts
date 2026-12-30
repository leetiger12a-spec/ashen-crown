import test from 'node:test';
import assert from 'node:assert/strict';
import { AURA_SEG, auraOf, formLv } from '../../src/render3d/formaura3d.ts';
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

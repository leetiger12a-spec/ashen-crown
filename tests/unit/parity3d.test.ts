// 3D 를 2D 와 맞추는 규칙: 지역 알갱이, 화질 단계, 30 FPS 제한, 순간이동 판정
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { envOf, qualityOf, readQ, frameDue, isJump, monGlow, emberRate, squashOf } from '../../src/render3d/parity3d.ts';

test('지역 알갱이: 2D 와 같은 지역에만', () => {
  assert.equal(envOf(4, 0)[0].rate, 30);
  assert.equal(envOf(2, 0).length, 0); assert.equal(envOf(2, .5).length, 1);   // 반딧불은 밤에만
  assert.equal(envOf(-1, 0).length, 1); assert.equal(envOf(8, 0).length, 0);
});

test('화질: 절약은 30 FPS·그림자 끔·해상도 1', () => {
  assert.deepEqual(qualityOf(2, 3), { ratio: 1, shadow: false, fpsCap: 30, fx: .5 });
  assert.equal(qualityOf(0, 3).ratio, 2); assert.equal(qualityOf(1, 3).ratio, 1.5); assert.equal(qualityOf(0, 1).fpsCap, 0);
  const ls = (v: string | null) => ({ getItem: () => v });
  assert.equal(readQ(ls(null)), 0); assert.equal(readQ(ls('2')), 2); assert.equal(readQ(ls('9')), 0); assert.equal(readQ(undefined), 0);
});

test('30 FPS 제한: 60Hz 화면에서 한 칸 건너 그림', () => {
  let last = 0, drawn = 0;
  for (let i = 1; i <= 120; i++) { const now = i * 1000 / 60; if (frameDue(now, last, 30)) { drawn++; last = now; } }
  assert.ok(drawn >= 58 && drawn <= 61, `${drawn}`);
  assert.ok(frameDue(16, 0, 0));
});

test('순간이동 판정: 8칸 넘게 옮기면', () => { assert.ok(!isJump(3, 4)); assert.ok(isJump(6, 6)); });

test('몬스터 몸빛·불티·눌림은 2D 와 같은 규칙', () => {
  assert.equal(monGlow('slime', false), null);
  assert.equal(monGlow('wraith', false)!.c, 0x8fa8ff);
  assert.ok(monGlow('wyrm', true)!.r > monGlow('wyrm', false)!.r);
  assert.equal(emberRate('imp', false), 3); assert.equal(emberRate('pyre', true), 14); assert.equal(emberRate('wraith', false), 0);
  assert.deepEqual(squashOf(0, false), [1, 1]); assert.deepEqual(squashOf(.14, true), [1, 1]);
  const [x, y] = squashOf(.14, false); assert.ok(Math.abs(x - 1.12) < 1e-9 && Math.abs(y - .9) < 1e-9);
  const [x2] = squashOf(.05, false); assert.ok(x2 > 1 && x2 < x);
});

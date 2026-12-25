import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hueOf, wallOf, snowOf, EARTH } from '../../src/render3d/zonelook.ts';
import { ZN } from '../../src/data/defs.ts';
import { STYLE } from '../../src/render/style.ts';
const lum = (c: { r: number; g: number; b: number }) => .2126 * c.r + .7152 * c.g + .0722 * c.b;
test('지역 돌색: 밝기는 그대로, 1~2장은 예전 색, 지역끼리는 다름', () => {
  for (let z = 0; z < ZN.length; z++) { const c = hueOf(z, .5); assert.ok(Math.abs(lum(c) - 1) < 1e-6, ZN[z]); for (const v of [c.r, c.g, c.b]) assert.ok(v > .3 && v < 2.6, `${ZN[z]} ${v}`); if (z < 9) assert.ok(c.r === 1 && c.b === 1); }
  assert.ok(Math.abs(hueOf(10, .5).b - hueOf(12, .5).b) > .2);
});
test('벽: 하늘 아래 지역은 지하보다 밝고, 눈은 설원에만', () => {
  for (let z = 9; z < ZN.length; z++) if (!STYLE.dark[z]) assert.ok(lum(wallOf(z)) > 2.5 * lum(wallOf(5)), ZN[z]);
  assert.deepEqual(ZN.map((_, z) => z).filter(z => snowOf(z) > 0), [ZN.indexOf('스노우 필드')]); assert.ok(Object.keys(EARTH).every(z => +z < ZN.length && !STYLE.dark[+z]));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER, WX, weatherOf } from '../../src/data/weather.ts';
import { ZN } from '../../src/data/defs.ts';

test('89 날씨: 구역 수와 같은 길이 · 설원은 늘 눈 · 비는 4분 내리고 2분 갬 · 지하·마을은 없음', () => {
  assert.equal(WEATHER.length, ZN.length); assert.match(WEATHER, /^[.rsa]+$/);
  assert.equal(weatherOf(11, 0), 'snow'); assert.equal(weatherOf(11, 999), 'snow'); assert.equal(weatherOf(4, 5), 'ash');
  assert.equal(weatherOf(6, 10), 'rain'); assert.equal(weatherOf(6, WX.on + 10), ''); assert.equal(weatherOf(6, WX.cycle + 10), 'rain');
  for (const z of [0, 5, 8, 36, 38]) assert.equal(weatherOf(z, 10), '', ZN[z]);
});

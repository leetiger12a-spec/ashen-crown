import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER, WX, weatherOf, weatherLeft, weatherText } from '../../src/data/weather.ts';
import { ZN } from '../../src/data/defs.ts';

test('89 날씨: 구역 수와 같은 길이 · 설원은 늘 눈 · 비는 4분 내리고 2분 갬 · 지하·마을은 없음', () => {
  assert.equal(WEATHER.length, ZN.length); assert.match(WEATHER, /^[.rsa]+$/);
  assert.equal(weatherOf(11, 0), 'snow'); assert.equal(weatherOf(11, 999), 'snow'); assert.equal(weatherOf(4, 5), 'ash');
  assert.equal(weatherOf(6, 10), 'rain'); assert.equal(weatherOf(6, WX.on + 10), ''); assert.equal(weatherOf(6, WX.cycle + 10), 'rain');
  for (const z of [0, 5, 8, 36, 38]) assert.equal(weatherOf(z, 10), '', ZN[z]);
});

test('94 날씨 표시: 비 구역은 그칠 때까지·올 때까지 남은 시간, 눈·재는 이름만, 없는 구역은 빈 글자', () => {
  assert.equal(weatherLeft(6, 0), WX.on); assert.equal(weatherText(6, 0), '비 4:00'); assert.equal(weatherText(6, 89), '비 2:31');
  assert.equal(weatherLeft(6, WX.on), WX.cycle - WX.on); assert.equal(weatherText(6, WX.on + 55), '갬 1:05');
  assert.equal(weatherText(11, 0), '눈'); assert.equal(weatherText(4, 0), '재'); assert.equal(weatherText(0, 0), ''); assert.equal(weatherLeft(0, 0), -1);
});

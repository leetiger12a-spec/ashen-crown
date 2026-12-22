import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { a3d, holdStill } from '../../src/render3d/assets3d.ts';
test('3D 파일은 내용 표시 주소로 받아 업데이트 때 바뀐 것만 다시 받음(12-23)', () => {
  assert.equal(a3d('lab/3d/x.glb'), 'lab/3d/x.glb', '표시가 없으면 그대로');
  for (const f of readdirSync('src/render3d')) assert.doesNotMatch(readFileSync('src/render3d/' + f, 'utf8'), /\?v=\$\{/, `${f}: 판 번호 주소 대신 a3d()`);
  assert.match(readFileSync('vite.config.ts', 'utf8'), /__A3D__/); const sw = readFileSync('public/sw.js', 'utf8'); assert.match(sw, /k !== C3/); assert.match(sw, /ignoreSearch: true/);
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8'); assert.ok(s.indexOf('goStill();') > s.indexOf('const goStill = holdStill()'), '소품 받기를 다시 풂'); holdStill()();
});

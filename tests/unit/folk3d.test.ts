import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { FOLKS, folkGeo } from '../../src/render3d/folkbody3d.ts';
import { FOLK_LOOK, FOLK_ACTS, FOLK_FACE, FOLK_FAR, FOLK_WAVE, FOLK_MIX, reactLen } from '../../src/render3d/folk3d.ts';

test('마을 사람 3D: 지도의 모든 마을 사람 종류에 겉모습·동작이 있고 동작 파일이 있음', () => {
  const src = readFileSync('src/world/map.ts', 'utf8'), body = src.slice(src.indexOf('export const folk'), src.indexOf('export const townProps'));
  const kinds = [...new Set([...body.matchAll(/k: '(\w+)'/g)].map(m => m[1]))];
  assert.ok(kinds.length >= 8, `마을 사람 종류 ${kinds.length}`);
  for (const k of kinds) assert.ok(FOLK_LOOK[k], `${k} 겉모습 없음`);
  for (const a of FOLK_ACTS) assert.ok(existsSync(`public/lab/3d/motion/clips/${a}.json`), `${a} 동작 파일 없음`);
  for (const [k, l] of Object.entries(FOLK_LOOK)) { assert.ok(l.sc >= .7 && l.sc <= 1.15, `${k} 키 ${l.sc}`); assert.ok(FOLKS[k], `${k} 몸 없음`); }
  assert.ok(FOLK_FACE > 0 && FOLK_FAR > FOLK_FACE);
});

test('마을 사람 3D: 장면이 3D 마을 사람을 세우면 같은 자리 그림 판을 숨김(못 받으면 그림 판 그대로)', () => {
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(s, /this\.folkUp\(\)/); assert.doesNotMatch(s, /this\.make\(this\.KN, [^\n]*'(folk|npc)'/, '갑옷 기사를 마을 사람으로 쓰지 않음(v80)');
  assert.match(s, /loadMx\('lab\/3d\/motion\/clips\/', FOLK_ACTS\)/);
  assert.match(s, /sp\.s\.visible = false/);
  assert.match(s, /f\.u\.mx\.update\(dt\)/);
});

test('마을 사람 반응(v34): 반응 동작 파일이 있고, 누르면·상인은 다가오면 한 번 한 뒤 되풀이 동작으로 돌아옴', () => {
  assert.ok(FOLK_ACTS.includes(FOLK_WAVE) && FOLK_ACTS.includes('mx_ges_hard_nod'));
  assert.ok(FOLK_LOOK.merchant, '상인 겉모습');
  assert.equal(reactLen(2), 2 - FOLK_MIX); assert.equal(reactLen(.1), .3);
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(s, /talk\(i: number\)[^\n]*this\.folkReact\(f\)/, '누르면 반응');
  assert.match(s, /put\(this\.npc, FOLK_LOOK\.merchant, -1/, '상인도 마을 동작');
  assert.match(s, /if \(!this\.npcF\)/, '상인 동작을 못 받으면 예전대로');
  assert.match(s, /f\.loop\.reset\(\)\.fadeIn\(FOLK_MIX\)/, '반응 끝나면 되풀이 동작으로');
});

test('마을 사람 몸(v80): 종류마다 제 몸이 있고, 발이 땅에 닿고, 뼈 무게 합이 1', () => {
  assert.deepEqual(Object.keys(FOLKS).sort(), Object.keys(FOLK_LOOK).sort());
  for (const k of Object.keys(FOLKS)) {
    const g = folkGeo(k), w = g.attributes.skinWeight; assert.ok(g.index!.count / 3 < 20000, `${k} 면 ${g.index!.count / 3}`);
    for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite), k);
    for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .02, `${k} 무게 ${i}`);
    g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox!.min.y) < .01 && g.boundingBox!.max.y > 1.7 && g.boundingBox!.max.y < 2, `${k} 높이`);
  }
});

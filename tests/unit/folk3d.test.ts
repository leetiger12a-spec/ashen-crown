import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { FOLK_LOOK, FOLK_ACTS, FOLK_FACE, FOLK_FAR, FOLK_WAVE, FOLK_MIX, reactLen } from '../../src/render3d/folk3d.ts';

test('마을 사람 3D: 지도의 모든 마을 사람 종류에 겉모습·동작이 있고 동작 파일이 있음', () => {
  const src = readFileSync('src/world/map.ts', 'utf8'), body = src.slice(src.indexOf('export const folk'), src.indexOf('export const townProps'));
  const kinds = [...new Set([...body.matchAll(/k: '(\w+)'/g)].map(m => m[1]))];
  assert.ok(kinds.length >= 8, `마을 사람 종류 ${kinds.length}`);
  for (const k of kinds) assert.ok(FOLK_LOOK[k], `${k} 겉모습 없음`);
  for (const a of FOLK_ACTS) assert.ok(existsSync(`public/lab/3d/motion/clips/${a}.json`), `${a} 동작 파일 없음`);
  for (const [k, l] of Object.entries(FOLK_LOOK)) { assert.ok(l.sc >= .7 && l.sc <= 1.15, `${k} 키 ${l.sc}`); assert.ok(l.w === 'none' || k === 'guard', `${k} 무기는 경비병만`); }
  assert.ok(FOLK_FACE > 0 && FOLK_FAR > FOLK_FACE);
});

test('마을 사람 3D: 장면이 3D 마을 사람을 세우면 같은 자리 그림 판을 숨김(못 받으면 그림 판 그대로)', () => {
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(s, /this\.folkUp\(\)/);
  assert.match(s, /loadMx\('lab\/3d\/motion\/clips\/', V3D, FOLK_ACTS\)/);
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

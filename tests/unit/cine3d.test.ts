// 3D 연출: 부활 일어서기 배율, 보스 등장 카메라 세기·초점·발동 조건
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { riseRate, RISE_T, BOSS_CAM, bossCamK, bossFocus, bossIntroDue } from '../../src/render3d/cine3d.ts';

test('부활: 사망 동작을 거꾸로, RISE_T 안에 끝나게', () => {
  assert.ok(riseRate(2.6) < 0);
  assert.equal(riseRate(2.6), -2.6 / RISE_T);
  assert.equal(riseRate(.1), -.4); assert.equal(riseRate(50), -3);
});

test('보스 카메라: 0 → 1 → 0, 범위 밖은 0', () => {
  assert.equal(bossCamK(0), 0); assert.equal(bossCamK(-1), 0); assert.equal(bossCamK(BOSS_CAM.t), 0);
  assert.equal(bossCamK(BOSS_CAM.t / 2), 1);
  assert.ok(bossCamK(BOSS_CAM.in / 2) > 0 && bossCamK(BOSS_CAM.in / 2) < 1);
  for (let t = 0; t < BOSS_CAM.t; t += .05) { const k = bossCamK(t); assert.ok(k >= 0 && k <= 1); }
});

test('보스 카메라 초점: 주인공과 보스 사이, 보스를 넘지 않음', () => {
  assert.deepEqual(bossFocus(0, 0, 10, 0, 0), { x: 0, z: 0 });
  const f = bossFocus(0, 0, 10, 4, 1); assert.ok(f.x > 0 && f.x < 10 && f.z > 0 && f.z < 4);
  assert.ok(BOSS_CAM.pull < 1 && BOSS_CAM.back > 0);
});

test('보스 등장 발동: 막 쫓기 시작한 가까운 산 보스만, 한 생애 한 번', () => {
  const o = { boss: true, dead: false, chase: true, wasChase: false, done: false, d: 6, since: 1e9 };
  assert.ok(bossIntroDue(o));
  assert.ok(!bossIntroDue({ ...o, boss: false }));
  assert.ok(!bossIntroDue({ ...o, dead: true }));
  assert.ok(!bossIntroDue({ ...o, wasChase: true }));
  assert.ok(!bossIntroDue({ ...o, done: true }));
  assert.ok(!bossIntroDue({ ...o, d: BOSS_CAM.near + 1 }));
  assert.ok(!bossIntroDue({ ...o, since: BOSS_CAM.gap - 1 }));
});

test('화면에 연결됨: 사망·부활·보스 연출을 scene3d 가 씀', () => {
  const s = readFileSync('src/render3d/scene3d.ts', 'utf8');
  assert.match(s, /riseRate\(L\)/); assert.match(s, /this\.fx\.rise\(/); assert.match(s, /bossIntroDue\(/); assert.match(s, /bossFocus\(/);
  assert.match(readFileSync('src/render3d/fx3d.ts', 'utf8'), /\brise\(x: number, y: number\)/);
});

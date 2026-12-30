import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayTime, playWord } from '../../src/game/playtime.ts';
test('215 경과 시간: 5분마다 한 번 바뀌고, 새로고침해도 이어지며, 화면을 벗어난 시간은 빼고, 10분 쉬면 처음부터', () => {
  assert.deepEqual([0, 4.9, 5, 10, 59, 60, 65, 95, 120].map(m => playWord(m * 60e3)), ['0분', '0분', '5분', '10분', '55분', '1시간', '1시간 5분', '1시간 35분', '2시간']);
  const m = new Map<string, string>(), ls = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
  let now = 1e12, p = new PlayTime(now, ls), hit = 0; const run = (min: number) => { for (let i = 0; i < min * 60; i++) { now += 1000; if (p.tick(now)) hit++; } };
  run(23); assert.equal(hit, 4); assert.equal(playWord(p.ms), '20분');
  now += 30e3; p = new PlayTime(now, ls); run(3); assert.equal(hit, 5); assert.equal(playWord(p.ms), '25분');
  const a = p.ms; now += 300e3; p.tick(now); assert.equal(p.ms, a, '벗어난 5분은 안 셈');
  now += 600e3; p.tick(now); assert.equal(p.ms, 0); m.set('ac.play', '망가짐'); assert.equal(new PlayTime(now, ls).ms, 0);
});

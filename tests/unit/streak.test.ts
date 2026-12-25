// 196 치명타 짧은 멈춤과 연속 처치: 멈춤은 게임이 선 시간 안에서만·몰려도 간격, 처치 수는 보여 주기만
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FLAMES, flameOf, ST, STREAK, streakKill, streakTick } from '../../src/game/streak.ts';
import { CSTOP, CritStop } from '../../src/render3d/critstop.ts';
import { streakOut } from '../../src/render3d/streakfx3d.ts';
import type { Shapes } from '../../src/render3d/fxshape3d.ts';

/** 게임 고리 흉내: at 초마다 치명타(게임이 stop 초 섬). 그림이 선 장들을 묶어 [길이(초)] 로 */
function play(fps: number, at: (t: number) => boolean, sec: number, stop = .12, off = false) {
  const c = new CritStop(), dt = 1 / fps; let left = 0, run = 0, flow = 0; const runs: number[] = [], starts: number[] = [];
  for (let i = 0; i < sec * fps; i++) {
    const t = i * dt; let crit = false; const frozen = left > 0; if (frozen) left -= dt; else if (at(t)) { crit = true; left = Math.max(left, stop); }
    const d = c.step(dt, crit, left, off); assert.ok(d === 0 || d === dt); flow += d; if (!d) { assert.ok(frozen, '게임이 흐르는 장에는 서지 않음'); if (!run) starts.push(t); run += dt; } else if (run) { runs.push(run); run = 0; }
  }
  return { runs, starts, flow };
}
test('196 치명타 한 번: 때린 장은 그리고 그다음 0.05~0.13초 섬. 60장·30장 모두', () => {
  for (const fps of [30, 60, 120]) for (const stop of [.075, .12]) { let done = false; const r = play(fps, () => !done && (done = true), 2, stop); assert.equal(r.runs.length, 1, `${fps}`); assert.ok(r.runs[0] > .03 && r.runs[0] <= stop + 1e-6, `${fps}장 ${stop}: ${r.runs[0]}`); }
});
test('196 치명타가 몰려도 0.6초 안에 다시 서지 않고, 느린 기기·연출 줄이기에서는 안 섬', () => {
  const r = play(60, () => true, 20); assert.ok(r.runs.length > 10); for (let i = 1; i < r.starts.length; i++) assert.ok(r.starts[i] - r.starts[i - 1] >= CSTOP.gap, `${r.starts[i] - r.starts[i - 1]}`);
  assert.ok(20 - r.flow < 20 * .2, `선 시간 ${20 - r.flow}초`); assert.ok(Math.max(...r.runs) <= .12 + 1e-6);
  assert.equal(play(20, () => true, 5).runs.length, 0, '초당 20장'); assert.equal(play(60, () => true, 5, .12, true).runs.length, 0, '연출 줄이기');
});
const reset = () => streakTick(0, false, true);
test('196 연속 처치: 10초 안에 이으면 쌓이고 넘으면 0. 보스전 동안은 안 줄고, 쓰러지면 끝', () => {
  reset(); for (let i = 0; i < 12; i++) { streakKill(); streakTick(9.9, false, false); } assert.equal(ST.n, 12); streakTick(.2, false, false); assert.equal(ST.n, 0);
  streakKill(); streakTick(60, true, false); assert.equal(ST.n, 1); streakTick(0, true, true); assert.equal(ST.n, 0);
});
test('196 단계: 5·10·20·40·80 에서 한 번씩 오르고, 그 뒤 100마다', () => {
  reset(); const up: Record<number, number> = {}; for (let i = 1; i <= 300; i++) { streakKill(); if (ST.up) up[i] = ST.up; } reset();
  assert.deepEqual(up, { 5: 1, 10: 2, 20: 3, 40: 4, 80: 5, 100: 5, 200: 5, 300: 5 }); assert.deepEqual([0, 4, 5, 39, 80, 999].map(flameOf), [0, 0, 1, 3, 5, 5]); assert.equal(FLAMES.length, STREAK.tiers.length); assert.equal(new Set(FLAMES.map(f => f.c)).size, 5);
});
test('196 효과: 단계가 오를수록 많고, 연속이 아니면 아무것도 없음. 화면 흔들림 없음', () => {
  const n = (tier: number, up = 0) => { let k = 0; const S = new Proxy({}, { get: (_t, w) => (...a: number[]) => { k += w === 'spray' ? a[4] : 1; } }) as unknown as Shapes; streakOut(S, tier, up, 1, 1, 1, { x: 0, y: 0 }); return k; };
  const L = [0, 1, 2, 3, 4, 5].map(t => n(t)); assert.equal(L[0], 0); for (let i = 1; i < 6; i++) assert.ok(L[i] > L[i - 1], `${L}`); assert.ok(L[5] < 40, `가장 높은 단계도 가볍게 ${L[5]}`); assert.ok(n(5, 5) > n(5));
});
test('196 보여 주기만: 게임 계산(src/game, src/data)은 연속 처치·그림 멈춤을 읽지 않고, 진동도 없음', () => {
  const dir = (d: string) => readdirSync(new URL(`../../src/${d}/`, import.meta.url)).filter(f => f.endsWith('.ts')).map(f => [f, readFileSync(new URL(`../../src/${d}/${f}`, import.meta.url), 'utf8')] as const);
  for (const [f, s] of [...dir('game'), ...dir('data')]) if (f !== 'streak.ts') assert.doesNotMatch(s, /from '[^']*(streak|critstop)/, f);
  for (const d of ['game', 'render3d', '.']) for (const [f, s] of dir(d)) assert.doesNotMatch(s, /\.vibrate\(/, f);
});

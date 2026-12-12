// 자동 사냥 회귀 시험(브라우저 없음, 약 12초, npm run test:auto · CI): 2026-12-12 "몬스터를 안 찾아", "길에 끼여"
// 퀘스트 자동 진행이 닿을 수 없는 몬스터 옆에서 멈추거나(처치 6 / 30분), 벽 너머 몬스터를 쫓다 포기하길 되풀이하던 문제
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runAuto } from './auto.ts';

test('자동 사냥: 사냥터마다 계속 잡고, 퀘스트 자동이 멈추지 않는다', async () => {
  const rows = await runAuto(2, 1);
  const bad = rows.filter(r => r.name !== 'quest q0' && (r.kills < 5 || r.stuck > 6));
  assert.deepEqual(bad.map(r => `${r.name} kills ${r.kills} stuck ${r.stuck}`), []);
  const q = rows.find(r => r.name === 'quest q0')!;
  assert.ok(q.kills >= 40 && q.gap < 300, `퀘스트 자동: 처치 ${q.kills}, 최장 멈춤 ${q.gap}초 (${q.note})`);
});

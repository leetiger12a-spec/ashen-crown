// 293 휴대폰 속도 재기: 셈·글·저장 잠금
import test from 'node:test';
import assert from 'node:assert/strict';
import { lockStore } from '../../src/storelock.ts';
import { gpuShort, grade, hotWord, rowOf, saverWord, slowest, speedText, whyOf } from '../../src/game/speedsum.ts';
const shot = (n: string, gap: number[], cpu = 5) => ({ n, gap, sim: gap.map(() => cpu / 2), draw: gap.map(() => cpu / 2), calls: 120, tri: 350000, mons: 7 });
test('293 장면 셈: 평균 장수, 느린 5%, 가장 긴 멈춤, 계산 시간', () => {
  const r = rowOf(shot('마을', [...Array(95).fill(20), ...Array(5).fill(100)])); assert.deepEqual([r.fps, r.low, r.max, r.cpu], [42, 10, 100, 5]); assert.equal(rowOf(shot('빈', [])).fps, 0);
  assert.equal(slowest([r, { ...r, n: '보스', fps: 20 }]).n, '보스');
});
test('293 판정: 30장 제한 화질은 30장이 기준, 까닭은 해상도를 반으로 줄여 가름', () => {
  assert.deepEqual([58, 40, 20].map(fps => grade({ fps }, 0)), [0, 1, 2]); assert.deepEqual([29, 20, 10].map(fps => grade({ fps }, 30)), [0, 1, 2]);
  const s = rowOf(shot('보스', Array(50).fill(50), 40)); assert.match(whyOf(s, 40, 0), /^그래픽/); assert.match(whyOf(s, 21, 0), /^계산/); assert.match(whyOf({ ...s, cpu: 5 }, 21, 0), /^해상도와 상관없음/); assert.equal(whyOf({ ...s, fps: 60 }, 0, 0), '느린 장면 없음'); assert.match(whyOf(s, 60, 0, { ...s, fps: 58 }), /^처음 들어갈 때/); assert.match(whyOf({ ...s, fps: 10 }, 21, 0, s), /^계산/);
  assert.ok(hotWord({ ...s, fps: 60 }, { ...s, fps: 40 })); assert.equal(hotWord({ ...s, fps: 60 }, { ...s, fps: 58 }), ''); assert.ok(saverWord(30)); assert.equal(saverWord(60), '');
});
test('293 보낼 글: 장면·화질·기기가 들어가고 짧음', () => {
  const R = Array.from({ length: 10 }, (_, i) => rowOf(shot(`사냥터(풀밭)${i}`, Array(60).fill(25)))), t = speedText({ ver: 233, at: '1/1 02:00', dev: 'SM-S928N', gpu: 'Adreno 750', scr: '780x360 그림 1560x720', q: '자동(높음)', cap: 0, hz: 120, plain: '', why: '느린 장면 없음' }, R);
  for (const w of ['SM-S928N', 'Adreno 750', '자동(높음)', 'v233', '40/40장']) assert.ok(t.includes(w), w); assert.ok(t.length < 900, `${t.length}`);
  assert.equal(gpuShort('ANGLE (Qualcomm, Adreno (TM) 750, OpenGL ES 3.2)'), 'Adreno 750'); assert.equal(gpuShort('Mali-G715-Immortalis MC11'), 'Mali-G715-Immortalis MC11');
});
test('293 저장 잠금: 이 저장소에는 쓰기·지우기가 안 되고 다른 저장소는 그대로', () => {
  class St { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); } clear() { this.m.clear(); } }
  const a = new St(), b = new St(); a.setItem('save', '1');
  lockStore(a as unknown as Storage, St.prototype as unknown as Storage);
  a.setItem('save', '2'); a.removeItem('save'); a.clear(); b.setItem('x', '1'); assert.equal(a.getItem('save'), '1'); assert.equal(b.getItem('x'), '1');
});

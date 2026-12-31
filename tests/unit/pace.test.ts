import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), { paceTick, paceMin, paceWord } = await import('../../src/game/pace.ts');
// 285 다음 레벨까지 남은 시간
test('1분 넘게 사냥해야 나오고, 빠르기가 바뀌면 5분 안에 따라오고, 새로 세면 다시 모음', () => {
  const { P, HL } = S; P.lv = 50; P.xp = 0; Object.assign(HL, { t: 0, xp: 0 }); const go = (s: number, r: number) => { for (let i = 0; i < s; i++) { HL.t++; HL.xp += r / 60; paceTick(); } }, n = S.need(50);
  paceTick(); go(50, n / 20); assert.equal(paceMin(), 0); go(30, n / 20); assert.ok(Math.abs(paceMin() - 20) < .5); P.xp = n / 2; assert.ok(Math.abs(paceMin() - 10) < .3); go(320, n / 10); assert.ok(Math.abs(paceMin() - 5) < .3); go(330, 0); assert.equal(paceMin(), 0, '사냥을 멈추면 사라짐');
  Object.assign(HL, { t: 0, xp: 0 }); paceTick(); assert.equal(paceMin(), 0);
});
test('글: 분·시간', () => { assert.deepEqual([0, .4, 7.2, 60, 95, 900, 9999].map(paceWord), ['', '곧', '8분', '1시간', '1시간 35분', '15시간', '']); });

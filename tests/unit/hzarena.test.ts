import '../sim/tshook.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts');
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
test('190 사냥터를 지정해 둔 채 첨탑에 들어가도 자동 사냥이 싸움(서서 맞기만 하던 문제)', () => {
  G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P; Object.assign(P, { lv: 60, hz: 4, zs: [1, 2, 3, 4], auto: false, qAuto: false }); P.inv.red = 500; P.hp = S.maxHp(); A.enterTower(); assert.equal(A.AR.mode, 'tower'); P.auto = true; const k = P.kills; for (let i = 0; i < 20 * 40; i++) { P.hp = S.maxHp(); S.update(.05); } assert.ok(P.kills > k, `처치 ${P.kills - k}`);
});

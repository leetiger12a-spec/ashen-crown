// 240 변신 도감: 21종, 등록 두 길(변신 · 레전드 격파), 보상 한 번씩, 저장
import { test } from 'node:test'; import assert from 'node:assert/strict'; import '../sim/tshook.mjs';
import { FD_LIST, FD_SET, FD_STEP, fdCount, fdHas, fixFormDex, newFormDex } from '../../src/data/formdex.ts'; import { LEGENDS, LG_BY, newLegend } from '../../src/data/legend.ts';
const S: any = await import('../../src/game/state.ts'), F: any = await import('../../src/game/formdex.ts'), P = S.P;
const zero = (cls: string, lv: number) => { Object.assign(P, { cls, lv, fdx: newFormDex(), lgd: newLegend(), form: '', bufs: {}, inv: { poly: 50 }, doll: { ...P.doll, cur: '' }, ach: [] }); S.applyClass(); };
test('240 21종이 모두 있고 저마다 같은 자리의 레전드가 있음', () => { assert.equal(FD_LIST.length, 21); assert.equal(new Set(FD_LIST.map(x => x.id)).size, 21); for (const x of FD_LIST) assert.ok(x.f && LG_BY['lg_' + x.id], x.id); assert.equal(LEGENDS.length, 21); assert.equal(FD_STEP.at(-1)![0], 21); });
test('240 변신하면 등록되고(바꾸기도), 못 쓰는 모습·다른 직업은 안 되며, 레전드를 이기면 등록됨', () => {
  zero('mage', 400); assert.ok(S.transform('seed') && S.transform('reap')); assert.ok(!S.transform('cosm') && !S.transform('guard')); assert.deepEqual(P.fdx.s, ['seed', 'reap']); assert.equal(fdCount(P.fdx, P.lgd), 2); P.lgd.n.guard = 1; P.lgd.n.seed = 3; assert.ok(fdHas(P.fdx, P.lgd, 'guard')); assert.equal(fdCount(P.fdx, P.lgd), 3);
});
test('240 직업 묶음과 전체 단계: 다 채워야 받고 한 번만, 능력치는 곱해짐', () => {
  zero('mage', 620); const hp = S.maxHp(), atk = S.atk(); assert.equal(F.fdReady(), 0); assert.ok(!F.claimFdSet('mage') && !F.claimFdStep()); for (const id of ['seed', 'halo', 'storm', 'reap', 'cosm']) S.transform(id); P.bufs.form = 0;
  assert.equal(F.fdReady(), 2); assert.ok(F.claimFdSet('mage') && !F.claimFdSet('mage')); assert.ok(Math.abs(S.maxHp() / hp - 1.02) < .002); assert.equal(S.atk(), atk); const n = P.inv.poly; assert.ok(F.claimFdStep() && !F.claimFdStep()); assert.equal(P.inv.poly, n + FD_STEP[0][2]); assert.equal(P.inv.bsw, 1);
  for (const x of FD_LIST) P.lgd.n[x.id] = 1; for (const c of Object.keys(FD_SET)) F.claimFdSet(c); while (F.claimFdStep()); assert.equal(P.fdx.g, 4); assert.equal(F.fdReady(), 0); assert.ok(S.atk() / atk < 1.021 && S.atk() / atk > 1.019);
});
test('240 옛 저장·망가진 값', () => { assert.deepEqual(fixFormDex(undefined), newFormDex()); assert.deepEqual(fixFormDex({ s: ['seed', 'seed', 'zz', 3], c: ['mage', 'xx'], g: 99 }), { s: ['seed'], c: ['mage'], g: 4 }); });

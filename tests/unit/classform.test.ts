import '../sim/tshook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'); S.hooks.shop = () => { }; S.load(); const P = S.P;
test('227 고른 모습: 다른 직업 모습의 저장은 내 직업의 가장 높은 모습으로 · 변신도 내 직업 것만', () => {
  const o = [P.cls, P.lv, P.form, P.bufs, P.inv.poly] as const;
  try { Object.assign(P, { cls: 'mage', lv: 200, form: 'wolf', bufs: { form: 99 }, dead: 0 }); assert.equal(S.curForm()?.id, 'storm'); assert.equal(S.transform('guard'), false); assert.ok(S.transform('halo')); assert.equal(S.curForm()?.id, 'halo'); P.lv = 20; assert.equal(S.curForm()?.id, 'seed'); P.lv = 10; assert.equal(S.curForm(), undefined); assert.equal(S.bestForm(), ''); }
  finally { [P.cls, P.lv, P.form, P.bufs, P.inv.poly] = o as never; }
});

import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), T: any = await import('../../src/game/steed.ts'), D = await import('../../src/data/steed.ts');
// 248 스티드: 먼 길에서 저절로 타고, 싸우면 내림
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, tick = (s: number) => { for (let t = 0; t < s; t += .05) { P.hp = S.maxHp(); S.update(.05); } };
const ready = (lv = 60, id = 'ash') => { if (A.AR.mode) A.leave(); Object.assign(P, { cls: 'knight', lv, dead: 0, auto: false, tgt: null, path: [], gold: 1e12, swing: 0, castT: 0, hitT: 0 }); S.applyClass(); S.toTown(); P.steed = { own: [id], cur: id, on: true }; T.ride(false); S.input.kx = S.input.ky = 0; S.input.hold = null; tick(2); };
const far = () => { for (const [x, y] of [[62, 20], [40, 30], [30, 20], [70, 30], [50, 34]]) if (S.setPath(x, y) && P.path.length >= D.SD.far + 4) return true; return false; };
test('레벨과 값이 순서대로 오르고, 살 때 레벨·골드를 봄', () => {
  D.STEEDS.forEach((s, i) => { if (i) { const q = D.STEEDS[i - 1]; assert.ok(s.lv > q.lv && s.mv > q.mv && T.steedCost(s) > T.steedCost(q)); } });
  ready(); P.steed = D.newSteed(); P.lv = 59; assert.equal(T.steedBuy('ash'), false); P.lv = 60; P.gold = T.steedCost(D.STEEDS[0]) - 1; assert.equal(T.steedBuy('ash'), false); P.gold += 1; assert.ok(T.steedBuy('ash')); assert.equal(P.gold, 0); assert.deepEqual(P.steed, { own: ['ash'], cur: 'ash', on: true }); assert.equal(T.steedBuy('ash'), false);
});
test('먼 길이면 타고 그만큼 빨라지며, 가까우면 안 탐', () => {
  const go = (on: boolean) => { ready(); P.steed.on = on; assert.ok(far()); const n = P.path.length; tick(1.6); return { n, left: P.path.length, r: D.RIDE.on }; }; const a = go(true), b = go(false); assert.ok(a.r); assert.ok(!b.r); assert.equal(a.n, b.n); assert.ok(a.left < b.left, `${a.left} ${b.left}`);
  ready(); S.setPath(P.x + 2, P.y); tick(.4); assert.ok(!D.RIDE.on); assert.equal(D.RIDE.k, 1);
});
test('손으로 계속 움직여도 타고, 가만히 있으면 잠시 뒤 내림', () => { ready(); S.input.kx = .7; S.input.ky = -.7; tick(1); assert.ok(D.RIDE.on); S.input.kx = S.input.ky = 0; tick(2); assert.ok(D.RIDE.on); tick(D.SD.rest); assert.ok(!D.RIDE.on); assert.equal(D.RIDE.k, 1); });
test('공격하거나 맞거나 적이 가까우면 바로 내리고, 도전 전장에서는 못 탐', () => {
  for (const f of [() => { P.swing = .4; }, () => { P.hitT = .3; }, () => { P.castT = .5; }]) { ready(); T.ride(true); assert.ok(D.RIDE.on); f(); T.steedTick(.05); assert.ok(!D.RIDE.on); }
  ready(100); T.ride(true); assert.ok(A.enterRush()); T.steedTick(.05); assert.ok(!D.RIDE.on); assert.equal(T.steedPlace(), false); A.leave();
});
test('쉬게 하면 안 타고, 옛 저장과 망가진 값은 고쳐 읽음', () => {
  ready(); T.steedSet('ash'); assert.equal(P.steed.on, false); assert.ok(far()); tick(1); assert.ok(!D.RIDE.on); assert.deepEqual(D.fixSteed(undefined), D.newSteed()); assert.deepEqual(D.fixSteed({ own: ['ash', 'zz', 'ash', 'iron'], cur: 'zz' }), { own: ['ash', 'iron'], cur: 'iron', on: true });
});

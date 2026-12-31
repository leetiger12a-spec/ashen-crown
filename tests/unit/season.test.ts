import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), T: any = await import('../../src/game/season.ts'), D: any = await import('../../src/data/season.ts'), M: any = await import('../../src/data/trial.ts'), { IT, MD }: any = await import('../../src/data/defs.ts');
// 260 시즌 타워: 달마다 조건이 바뀌고 카드를 골라 가며 한 번에 오름
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, RD = Date;
const at = (y: number, m: number, d = 15) => { (globalThis as any).Date = class extends RD { constructor(...a: any[]) { if (a.length) super(...a as [any]); else super(y, m - 1, d, 12); } }; };
const ready = () => { if (A.AR.mode) A.leave(); Object.assign(P, { cls: 'knight', lv: 300, dead: 0, auto: false, tgt: null, path: [] }); S.applyClass(); P.hp = S.maxHp(); };
const kill = () => { for (const m of S.mons) if (m.inst && !m.dead) S.testHit(m, 1e18); }, tick = (s: number) => { for (let t = 0; t < s; t += .05) { P.hp = Math.max(1, P.hp); S.update(.05); } };
const climb = (to: number) => { for (let i = 0; i < 4000 && A.AR.mode === 'season' && !(P.season.best >= to); i++) { if (T.ST.offer.length) T.pickCard(T.ST.offer[0]); else kill(); tick(.2); P.hp = S.maxHp(); } };
test('열두 달의 이름·적의 힘·카드가 모두 있고, 적의 힘은 달마다 다름', () => {
  assert.equal(D.SEASONS.length, 12); assert.equal(new Set(D.SEASONS.map((s: any) => s.r)).size, 12); assert.equal(new Set(D.SEASONS.map((s: any) => s.n)).size, 12);
  for (const s of D.SEASONS) assert.ok(D.RULES[s.r] && D.CARDS[s.c]); assert.equal(D.seasonOf('2027-01'), D.SEASONS[0]); assert.equal(D.seasonOf('2026-12'), D.SEASONS[11]);
  D.SE_REW.forEach((r: any, i: number) => { assert.ok(!i || r.n > D.SE_REW[i - 1].n); for (const k in r.items) assert.ok(IT[k], k); });
});
test('층이 오를수록 적이 세지고, 식구는 내 레벨 가까이에서 달과 층마다 바뀜', () => {
  for (let f = 2; f < 99; f++) assert.ok(D.seasonHp(f) > D.seasonHp(f - 1) && D.seasonAtk(f) > D.seasonAtk(f - 1));
  for (const lv of [60, 200, 420, 700]) { P.lv = lv; for (const m of [1, 7]) { at(2027, m); const seen = new Set<string>(); for (let f = 1; f <= 20; f++) { const c = T.seasonCast(f); assert.notEqual(c.keys[0], c.keys[1]); assert.ok(MD[c.boss].boss); for (const k of c.keys) { assert.ok(!MD[k].boss); seen.add(k); } } assert.ok(seen.size >= 5, `${lv} ${seen.size}`); } }
});
test('층을 넘으면 시간이 차고, 세 층마다 카드 셋이 떠 고르는 동안 시간이 멈춤', () => {
  at(2027, 1); ready(); P.season = D.newSeason(); assert.ok(A.enterSeason()); assert.equal(T.ST.f, 1); for (let i = 0; i < 400 && !T.ST.offer.length; i++) { kill(); tick(.1); } assert.equal(P.season.best, 3); assert.equal(T.ST.offer.length, 3); assert.equal(new Set(T.ST.offer).size, 3);
  const t = A.AR.t; assert.ok(t > D.SE.t0); tick(1); assert.equal(A.AR.t, t); const c = T.ST.offer[1]; assert.ok(!T.pickCard('none')); assert.ok(T.pickCard(c)); assert.equal(T.ST.cards[c], 1); tick(.2); assert.equal(T.ST.f, 4); A.leave();
});
test('고르지 않으면 저절로 골라지고, 배율은 나오면 1로 돌아옴', () => {
  at(2027, 1); ready(); A.enterSeason(); for (let i = 0; i < 400 && !T.ST.offer.length; i++) { kill(); tick(.1); } tick(D.SE.wait + .3); assert.equal(Object.values(T.ST.cards).reduce((a: any, b: any) => a + b, 0), 1); T.ST.cards.might = 3; T.ST.cards.guard = 2; T.ST.offer = ['might']; T.ST.cards.might = 2; T.pickCard('might'); assert.ok(M.MODS.atk > 1.3 && M.MODS.hurt < .8); A.leave(); assert.deepEqual([M.MODS.atk, M.MODS.pot, M.MODS.hurt], [1, 1, 1]);
});
test('층 보상은 한 달에 한 번, 쓰러지거나 시간이 다 되면 기록을 남기고 나옴', () => {
  at(2027, 2); ready(); P.season = D.newSeason(); const s0 = P.inv.sshard || 0; A.enterSeason(); climb(5); const got = (P.inv.sshard || 0) - s0; assert.ok(got >= 4); P.dead = 3; S.update(.05); assert.ok(!A.AR.mode); assert.equal(P.season.best, 5); P.dead = 0;
  ready(); const s1 = P.inv.bsw || 0, h1 = P.gold; A.enterSeason(); climb(7); A.AR.t = .01; tick(1.6); assert.ok(!A.AR.mode); assert.equal(P.season.best, 7); assert.equal(P.inv.bsw || 0, s1); assert.ok(P.gold >= h1);
});
test('달이 바뀌면 지난 기록이 남고 이달은 새로, 옛 저장본은 처음 값', () => {
  at(2027, 3); T.seasonMonth(); assert.deepEqual([P.season.mo, P.season.best, P.season.top, P.season.log[0]], ['2027-03', 0, 7, { m: '2027-02', f: 7 }]);
  P.season = undefined; S.save(); S.load(); assert.deepEqual(P.season, D.newSeason()); assert.deepEqual(D.fixSeason({ best: -3, log: [{ m: 1, f: 2 }, { m: '2027-01', f: 9 }] } as any).log, [{ m: '2027-01', f: 9 }]);
});
test('Lv 60 아래는 못 들어감', () => { ready(); P.lv = D.SE.lv - 1; assert.equal(A.enterSeason(), false); assert.ok(!A.AR.mode); });

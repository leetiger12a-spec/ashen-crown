import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), T: any = await import('../../src/game/trial.ts'), D = await import('../../src/data/trial.ts'), { IT, MD } = await import('../../src/data/defs.ts');
// 246 엠버 크루서블: 매주 조건이 바뀌는 짧은 던전
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P;
const ready = (at = 1) => { if (!!A.AR.mode) A.leave(); Object.assign(P, { cls: 'knight', lv: 200, dead: 0, auto: false, tgt: null, path: [] }); S.applyClass(); P.hp = S.maxHp(); T.trialWeek(); P.trial.at = at; };
const kill = () => { for (const m of S.mons) if (m.inst && !m.dead) S.testHit(m, 1e15); }, tick = (s: number) => { for (let t = 0; t < s; t += .05) { P.hp = S.maxHp(); S.update(.05); } };
const clear = () => { for (let i = 0; i < 60 && A.AR.mode === 'trial'; i++) { kill(); tick(.5); } };
test('주 조건: 두 짐이 겹치지 않고, 여덟 짐과 다섯 은총이 모두 나오며, 잇단 두 주는 다름', () => {
  const a = new Set<string>(), b = new Set<string>(), g = new Set<string>(); let p = '';
  for (let w = 2951; w < 2951 + 280; w++) { const c = D.trialOf(w); assert.notEqual(c.a, c.b, String(w)); assert.ok(D.BURDENS[c.a] && D.BURDENS[c.b] && D.BOONS[c.g]); a.add(c.a); b.add(c.b); g.add(c.g); const s = [c.a, c.b, c.g].join(); assert.notEqual(s, p); p = s; } assert.deepEqual([a.size, b.size, g.size], [8, 8, 5]);
});
test('단계가 오를수록 적이 세지고, 보상은 단계 순서이며 물건은 모두 있음', () => {
  for (let n = 2; n <= D.TR.max; n++) { assert.ok(D.trialHp(n) > D.trialHp(n - 1)); assert.ok(D.trialAtk(n) > D.trialAtk(n - 1)); }
  D.TR_REW.forEach((r, i) => { assert.ok(!i || r.n > D.TR_REW[i - 1].n); for (const k in r.items) assert.ok(IT[k], k); }); assert.equal(D.TR_REW.at(-1)!.n, D.TR.max);
});
test('레벨이 모자라면 못 들어가고, 식구는 내 레벨 가까이에서 고름', () => {
  ready(); P.lv = D.TR.lv - 1; assert.equal(A.enterTrial(), false); assert.ok(!A.AR.mode);
  for (const lv of [60, 200, 420, 620, 700]) { P.lv = lv; const c = T.trialCast(); assert.notEqual(c.keys[0], c.keys[1]); for (const k of c.keys) assert.ok(MD[k] && !MD[k].boss && Math.abs(MD[k].lv - Math.min(lv, 265)) < 40, `${lv} ${k}`); assert.ok(MD[c.boss].boss, c.boss); }
});
test('방 셋을 넘으면 단계가 오르고 첫 보상은 한 번만, 배율은 밖에서 1로 돌아옴', () => {
  ready(1); P.trial.wb = 0; P.trial.top = 0; const s0 = P.inv.sshard || 0; assert.ok(A.enterTrial()); assert.equal(T.TS.room, 1); assert.equal(S.mons.filter((m: any) => m.inst && !m.dead).length, D.TR.mobs); clear();
  assert.ok(!A.AR.mode); assert.deepEqual([P.trial.wb, P.trial.top, P.trial.at], [1, 1, 2]); const got = (P.inv.sshard || 0) - s0; assert.ok(got >= 2); assert.deepEqual([D.MODS.atk, D.MODS.pot], [1, 1]); assert.ok(!S.mons.some((m: any) => m.inst && !m.dead));
  ready(5); const w0 = P.inv.bsw || 0; assert.ok(A.enterTrial()); clear(); assert.equal(P.trial.wb, 5); assert.ok((P.inv.bsw || 0) > w0); const w1 = P.inv.bsw; ready(5); A.enterTrial(); clear(); assert.equal(P.trial.wb, 5); assert.equal(P.inv.bsw, w1);
});
test('시간이 다 되거나 쓰러지면 한 단계 내려가되 이미 넘은 단계 아래로는 안 감', () => {
  ready(9); P.trial.wb = 5; assert.ok(A.enterTrial()); A.AR.t = .01; tick(.2); assert.ok(!A.AR.mode); assert.equal(P.trial.at, 8); assert.equal(P.trial.wb, 5);
  ready(6); P.trial.wb = 5; assert.ok(A.enterTrial()); P.dead = 3; S.update(.05); assert.ok(!A.AR.mode); assert.equal(P.trial.at, 6); P.dead = 0; assert.deepEqual([D.MODS.atk, D.MODS.pot], [1, 1]);
});
test('주가 바뀌면 이번 주 기록만 지워지고, 옛 저장본은 처음 값으로 읽힘', () => {
  ready(); Object.assign(P.trial, { wk: '1', wb: 12, top: 14, at: 13 }); T.trialWeek(); assert.deepEqual([P.trial.wb, P.trial.top, P.trial.at], [0, 14, 11]);
  P.trial = undefined; S.save(); S.load(); assert.deepEqual(P.trial, { wk: '', wb: 0, top: 0, at: 1 });
});

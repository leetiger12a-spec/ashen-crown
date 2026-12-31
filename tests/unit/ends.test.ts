import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), A: any = await import('../../src/game/arena.ts'), { END_BOSS, wrongEnds } = await import('../../src/data/ends.ts'), { QUESTS } = await import('../../src/data/content.ts'), { MD } = await import('../../src/data/defs.ts');
// 247 이야기 엔딩은 사냥터의 진짜 보스를 잡았을 때만
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, E = Object.entries(END_BOSS) as [string, string][], at = (b: string) => QUESTS.findIndex((q: any) => q.k === 'kill' && q.t === b);
const kill = (m: any) => { for (let i = 0; i < 8 && !m.dead; i++) S.testHit(m, 1e15); };
test('엔딩 보스를 어느 도전 전장에서 잡아도 엔딩·메인 퀘스트가 그대로, 사냥터에서 잡으면 열림', () => {
  Object.assign(P, { cls: 'knight', lv: 700 }); S.applyClass(); S.hiSync();
  for (const [e, b] of E) {
    P[e] = 0; P.q = { i: at(b), c: 0 }; P.hp = S.maxHp();
    for (const mode of ['tower', 'hard', 'raid', 'beacon', 'rush', 'trial']) { A.AR.mode = mode; const m = S.addInst(b, MD[b], P.x + 2, P.y); kill(m); assert.ok(m.dead); if (mode === 'raid') assert.equal(P.bounty.boss[b] ?? !G.bossBountyOk(b), true, `${b} 현상금은 예전대로`); assert.equal(P[e], 0, `${mode} ${b}`); assert.deepEqual(P.q, { i: at(b), c: 0 }, `${mode} ${b} 퀘스트`); }
    A.AR.mode = ''; S.clearInst(); const f = S.mons.find((m: any) => m.key === b && !m.inst && !m.tmp); assert.ok(f, b); f.dead = false; f.hp = f.mhp; kill(f); assert.equal(P[e], 1, `사냥터 ${b}`);
  }
});
test('잘못 열린 엔딩만 되돌림: 도감에 있거나 메인 퀘스트가 지난 것은 그대로, 다른 값은 안 건드림', () => {
  const b = END_BOSS.end5, base = { end2: 2, end5: 2, end8: 1, dex: { [END_BOSS.end2]: 1 } as Record<string, number>, q: { i: at(b) - 3 } }, was = JSON.stringify(base);
  assert.deepEqual(wrongEnds(base, QUESTS), ['end5', 'end8']); assert.equal(JSON.stringify(base), was);
  assert.deepEqual(wrongEnds({ ...base, dex: { ...base.dex, [b]: 1, [END_BOSS.end8]: 1 } }, QUESTS), []); assert.deepEqual(wrongEnds({ ...base, q: { i: at(END_BOSS.end8) + 1 } }, QUESTS), []); assert.deepEqual(wrongEnds({ q: { i: 0 } }, QUESTS), []);
});
test('잘못 적힌 저장을 열면 그 엔딩만 되돌아오고 골드·레벨·가방은 그대로', () => {
  A.AR.mode = ''; Object.assign(P, { lv: 130, gold: 7654321, dex: { orden: 2 }, q: { i: at('solen'), c: 0 }, end2: 2, end3: 2, end4: 1, end5: 0, end6: 0, end7: 0, end8: 2 }); P.inv.bsw = 9; S.save(); const was = [P.lv, P.gold, P.inv.bsw]; Object.assign(P, { lv: 1, gold: 0 }); assert.ok(S.load());
  assert.deepEqual([P.end2, P.end3, P.end4, P.end8], [2, 2, 0, 0]); assert.deepEqual([P.lv, P.gold, P.inv.bsw], was);
});

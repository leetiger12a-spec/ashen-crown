import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), B: any = await import('../../src/data/branch.ts'), C: any = await import('../../src/data/content.ts'), { solidAt } = await import('../../src/world/map.ts');
// 259 스킬 갈래
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P;
const open = (x: number, y: number) => { for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (solidAt(x + i, y + j)) return false; return true; };
test('모든 스킬에 서로 다른 두 갈래: 이름이 겹치지 않고, 단계마다 세지며, 값이 온전함', () => {
  assert.deepEqual(Object.keys(B.BRANCH).sort(), C.SK.map((s: any) => s.id).sort());
  for (const s of C.SK) { const [a, b] = B.BRANCH[s.id]; assert.notEqual(a[0], b[0], s.id); assert.notEqual(a[1], b[1], s.id);
    for (const i of [1, 2]) { let last = ''; for (const pts of B.BR.step) { const r: any = [i, 0, 0]; r[i] = pts; const q = B.branched(s, r), t = JSON.stringify({ ...q, base: 0 }); assert.equal(q.base, s); assert.notEqual(t, last, `${s.id} ${i}`); last = t; for (const [k, v] of Object.entries(q)) if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= 0, `${s.id} ${k}`); assert.ok(q.cd >= s.cd * .75 && q.mul <= s.mul * 1.26 + 1e-9, s.id); assert.ok(B.brText(s, i - 1, B.brTier(pts)).length < 30, s.id); } }
    const have: Record<string, unknown> = { wide: s.r, many: s.cnt, far: s.len, long: s.dur ?? s.mark, heal: s.kind === 'heal' }; for (const [, k] of [a, b]) if (k in have) assert.ok(have[k], `${s.id} ${k}: 바꿀 칸이 없음`); for (const [, k] of [a, b]) if (['dot', 'stun', 'weak', 'spl'].includes(k)) assert.ok(k === 'spl' ? ['melee', 'dash'].includes(s.kind) : ['melee', 'dash', 'aoe', 'area', 'proj'].includes(s.kind), `${s.id} ${k}: 그 종류에는 걸리지 않음`); }
  assert.deepEqual(B.BR.step.map((p: number) => B.brTier(p)), [0, 1, 2, 3, 4]); assert.equal(B.BR.k.length, B.BR.step.length);
});
test('고르기: 배운 스킬만, 다시 누르면 풀림, 쓸수록 고른 갈래만 숙련이 오르고 저장됨', () => {
  Object.assign(P, { cls: 'knight', lv: 60, skb: {}, dead: 0 }); assert.ok(!S.setBranch('judge', 1), '못 배운 스킬'); assert.ok(!S.setBranch('bolt', 1), '다른 직업'); assert.ok(S.setBranch('strike', 2)); assert.equal(S.mySkills().find((s: any) => s.id === 'strike').cd, +(4 * (1 - .22 * .4)).toFixed(2));
  S.hiSync(); const m = S.mons.find((m: any) => m.key === 'yeti' && open(m.sx, m.sy)) ?? S.mons.find((m: any) => !m.d.boss && open(m.sx, m.sy)); for (const o of S.mons) if (o !== m && !o.inst) Object.assign(o, { dead: true, die: 9, resp: 1e9 }); Object.assign(m, { x: m.sx, y: m.sy, dead: false, hp: 1e12, mhp: 1e12 }); Object.assign(P, { x: m.sx - .8, y: m.sy, tgt: m, hp: S.maxHp(), mp: S.maxMp(), auto: false, scd: {}, cd: 0 });
  assert.ok(S.useSkill('strike')); assert.deepEqual(P.skb.strike, [2, 0, 4]); assert.ok(Math.abs(P.scd.strike - 3.65) < .01); P.scd = {}; P.mp = 999; P.skb.strike[2] = 598; assert.ok(S.useSkill('strike')); assert.equal(S.mySkills().find((s: any) => s.id === 'strike').cd, +(4 * (1 - .22 * .55)).toFixed(2), '단계가 오르면 바로 세짐');
  S.save(); P.skb = {}; S.load(); assert.deepEqual(P.skb.strike, [2, 0, 602]); P.lv = 60; P.cls = 'knight'; S.setBranch('strike', 2); assert.equal(P.skb.strike[0], 0); assert.equal(S.mySkills().find((s: any) => s.id === 'strike').cd, 4); assert.equal(P.skb.strike[2], 602, '숙련은 남음');
});
test('망가진 저장: 모르는 스킬·이상한 값은 버리고 열림', () => { assert.deepEqual(B.fixBranch({ strike: [3, 'a', -5], nope: [1, 1, 1], spin: 'x', bash: [1, 700, 2] }), { strike: [0, 0, 0], bash: [1, 700, 2] }); assert.deepEqual(B.fixBranch(null), {}); });

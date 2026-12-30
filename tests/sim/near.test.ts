// 210 (npm run test:auto · CI) 2026-12-26 사용자 "오토버튼 누르면 근처에서 계속 오토사냥할수 있도록 이상한데로 자꾸 간다", "미리 보스를 처치하고 없으면 캐릭터가 멍을 때림"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { env, reset, run, spots } from './near.ts';
const { S, G, M, D, C, P } = env, Q = C.QUESTS, ALL = [...S.mons], boss = (k: string) => ALL.find((m: any) => m.key === k);
const LIM = 36;   // 자리 고리 26 + 달려든 적을 쫓거나 전리품을 주우러 가는 몇 칸

test('210 오토를 누른 자리 근처에서만 사냥: 레벨에 맞는 곳·한참 낮은 곳·고레벨 사냥터, 근접·원거리', () => {
  const bad: string[] = [];
  for (const [z, lv] of [[1, 3], [1, 614], [3, 14], [3, 614], [5, 614], [31, 614], [60, 614]]) for (const cls of ['knight', 'mage']) for (const s of spots(z)) {
    reset(cls, lv, s.x, s.y); S.toggleAuto(); const r = run(120, s.x, s.y);
    if (!r.world || r.far > LIM || r.still > 8 || !r.dead && r.kills < 3) bad.push(`z${z} lv${lv} ${cls} ${JSON.stringify(r)}`);
  }
  assert.deepEqual(bad, []);
});
test('210 지나가다 밟은 포털로 다른 지역에 가지 않음', () => {
  for (const po of M.portals.slice(0, 4)) {
    reset('knight', 614, po.x, po.y); const w = M.worldOf(po.y), a = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ x: po.x + 3 * Math.cos(k * .785), y: po.y + 3 * Math.sin(k * .785) })).find(q => M.zoneOf(q.x, q.y) > 0 && M.findPath(Math.floor(q.x), Math.floor(q.y), Math.floor(po.x), Math.floor(po.y)))!;
    S.mons.length = 0; P.x = a.x; P.y = a.y; S.toggleAuto(); S.loots.push({ x: po.x, y: po.y, gold: 1, t: 0, uid: 1e6 + po.x }); run(20, a.x, a.y); assert.equal(S.loots.length, 0, po.n + ' 전리품'); assert.equal(M.worldOf(P.y), w, po.n);
    S.walkTo?.(po.x, po.y); run(4, a.x, a.y); assert.notEqual(M.worldOf(P.y), w, po.n + ': 손으로 가면 탐');
  }
});
test('210 예전에 정한 사냥터가 있어도 오토를 누르면 그 자리에서, 마을에서 누르면 정한 사냥터로', () => {
  const [s] = spots(3); reset('mage', 614, s.x, s.y); P.hz = 1; S.toggleAuto(); let r = run(60, s.x, s.y); assert.ok(r.far < LIM && r.world, JSON.stringify(r)); assert.equal(P.hz, 0);
  // 정한 사냥터로 가서 거기서 사냥하는지: 마지막 한순간이 아니라 30초 뒤부터 내내 잼. 사냥터 2 는 1 과 맞닿아 있어 쫓다가 몇 초 넘어가는 일은 예전(v197)에도 있음(잰 값 72~100%)
  for (const cls of ['mage', 'knight', 'archer']) for (const seed of [7, 101, 202]) { reset(cls, 614, S.START.x, S.START.y, seed); P.hz = 2; S.toggleAuto(); let n = 0, there = 0; run(90, P.x, P.y, P.lv, t => { if (t >= 30) { n++; if (M.zoneOf(P.x, P.y) === 2) there++; } }); assert.equal(P.hz, 2); assert.ok(there / n > .6, `${cls} ${seed} 정한 사냥터에 ${Math.round(there / n * 100)}%`); }
});
test('210 손으로 옮기면 옮긴 자리에서: 땅 누르기·조이스틱, 정한 사냥터에서 걸어 나와도 끌려가지 않음', () => {
  const [a, b] = [spots(3)[0], spots(2)[0]]; reset('knight', 614, a.x, a.y); S.setHunt(3); run(10, a.x, a.y); P.tgt = null; S.clickGround(b.x, b.y); let t = 0; for (; t < 90 && Math.hypot(P.x - b.x, P.y - b.y) > 3; t += .05) { P.hp = S.maxHp(); S.update(.05); if (P.tgt) P.tgt.hp = 0; }
  const r = run(60, b.x, b.y); assert.ok(r.far < LIM, JSON.stringify(r)); assert.equal(P.hz, 0);
  reset('knight', 614, a.x, a.y); S.toggleAuto(); run(5, a.x, a.y); S.input.kx = 1; for (let i = 0; i < 60; i++) S.update(.05); S.input.kx = 0; const c = { x: P.x, y: P.y }; assert.ok(run(60, c.x, c.y).far < LIM);
});
test('210 퀘스트 자동: 보스가 이미 쓰러져 없으면 서 있지 않고 둘레를 사냥하다, 다시 나오면 잡고 퀘스트를 이어감', () => {
  const bad: string[] = [];
  for (const [k, lv] of [['wyrm', 24], ['lich', 34], ['queen', 614], ['halv', 614], ['hesrin', 614]] as const) for (const cls of ['knight', 'mage']) {
    const b = boss(k), i = Q.findIndex((q: any) => q.k === 'kill' && q.t === k); if (i < 0) { bad.push(`${k} 퀘스트 없음`); continue; }
    const go = (seed?: number) => { reset(cls, lv, b.sx, b.sy + 3, seed); P.q.i = i; P.q.c = 0; Object.assign(b, { dead: true, die: 5, resp: 100 }); S.startQuestAuto(); return run(92, b.sx, b.sy, lv); }; let r = go();
    if (r.kills < 5) r = [r, go(101), go(202)].sort((p, q) => p.kills - q.kills)[1];   // 92초 처치 수는 운에 따라 4~13(2026-12-31 잼, 예전 판도 같음): 모자라면 씨앗 셋의 가운데 값으로
    if (r.still > 8 || r.kills < 5 || !r.world) bad.push(`${k} ${cls} 기다림 ${JSON.stringify(r)}`);
    let t = 0; for (; t < 150 && P.q.i === i; t += .05) { P.hp = S.maxHp(); if (!b.dead && b.hp < b.mhp * .9) b.hp = Math.min(b.hp, 1); S.update(.05); }   // 싸움이 시작되면 빨리 끝냄(보스 세기는 다른 시험)
    if (P.q.i === i) bad.push(`${k} ${cls} 다시 나온 보스를 못 잡음 ${P.x.toFixed(0)},${P.y.toFixed(0)}`);
  }
  assert.deepEqual(bad, []);
});
test('210 퀘스트 자동을 끄면 예전 자리로 돌아가지 않고 지금 자리에서', () => {
  const [a] = spots(1), [b] = spots(3); reset('knight', 614, a.x, a.y); S.toggleAuto(); run(5, a.x, a.y); P.qAuto = true; P.q.i = Q.findIndex((q: any) => q.t === 'wyrm'); P.x = b.x; P.y = b.y; P.path = []; P.tgt = null; run(2, b.x, b.y); P.qAuto = false; P.path = []; const c = { x: P.x, y: P.y };
  assert.ok(run(60, c.x, c.y).far < LIM);
});

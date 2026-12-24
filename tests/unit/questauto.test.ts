import '../sim/tshook.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), M: any = await import('../../src/world/map.ts'), { QUESTS }: any = await import('../../src/data/content.ts'), { MD }: any = await import('../../src/data/defs.ts');
let sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P;
test('188 「잿불의 길」 퀘스트 자동: 무너진 성채(3구역)까지 실제로 들어가 싸움(문턱에 서서 맞기만 하던 문제)', () => {
  P.q.i = QUESTS.findIndex((q: any) => q.k === 'level' && q.c === 16); P.q.c = 0; assert.ok(P.q.i > 0); P.lv = 13; P.x = 46.5; P.y = 40.5; P.inv.red = 500; S.startQuestAuto(); let in3 = 0; const k0 = P.kills;
  for (let t = 0; t < 20 * 240; t++) { P.hp = S.maxHp(); P.lv = 13; S.update(.05); if (M.zoneOf(P.x, P.y) === 3) in3++; }
  assert.ok(in3 > 20 * 60, `3구역 ${in3}`); assert.ok(P.kills - k0 >= 5, `처치 ${P.kills - k0}`);
});
test('188 수련: 퀘스트 보스에게 지면 레벨 2를 올릴 때까지 지나온 사냥감을 잡고, 다 올리면 보스로. 수련 중 쓰러져도 목표는 그대로', () => {
  P.q.i = QUESTS.findIndex((q: any) => q.t === 'lich'); P.q.c = 0; P.lv = 26; assert.equal(G.plan().key, 'lich'); P.auto = P.qAuto = true; P.dead = 3; for (let i = 0; i < 10; i++) S.update(.05);   // 앞 시험의 타격 멈춤이 남아 있을 수 있어 몇 번
  assert.equal(P.qAuto, false);
  const k = G.plan().key; assert.ok(!MD[k].boss && MD[k].lv <= 26 && MD[k].lv >= 20, k); P.lv = 27; G.fell(); assert.equal(G.train.lv, 28); P.lv = 28; assert.equal(G.plan().key, 'lich'); P.q.i++; assert.notEqual(G.plan()?.key, 'lich'); P.dead = 0;
});
const run = (n: number, lv: number) => { const k0 = P.kills; let x = P.x, y = P.y, still = 0, mx = 0; for (let i = 0; i < 20 * n; i++) { P.hp = S.maxHp(); P.lv = lv; P.xp = 0; S.update(.05); if (Math.hypot(P.x - x, P.y - y) > .3 || (P.tgt && P.tgt.hp < P.tgt.mhp)) { x = P.x; y = P.y; still = 0; } else mx = Math.max(mx, still += .05); } return { mx, kills: P.kills - k0, z: M.zoneOf(P.x, P.y) }; };
const at = (i: number, lv: number, x = M.TC.x + .5, y = M.TC.y + 3.5) => { G.train.i = -1; Object.assign(P, { lv, x, y, dead: 0, path: [], tgt: null, npc: false, gold: 0, zs: [], dex: {} }); P.q.i = i; P.q.c = 0; P.inv.red = 50; S.startQuestAuto(); };
const qi = (t: string) => QUESTS.findIndex((q: any) => q.t === t);
test('188 레벨이 모자라 다음 지역이나 보스에게 못 가면 서 있지 않고 사냥하며, 던전 안에서 누르면 마을로 나가서 시작', () => {
  at(qi('leech'), 26); let r = run(60, 26); assert.ok(r.mx < 8 && r.kills > 0, `포털 ${JSON.stringify(r)}`); assert.equal(G.train.lv, 28);
  at(qi('queen'), 34); r = run(60, 34); assert.ok(r.mx < 8, `보스 ${JSON.stringify(r)}`);
  at(qi('lich'), 60, 14.5, 1412.5); assert.ok(M.zoneOf(P.x, P.y) < 49); r = run(20, 60); assert.ok(r.mx < 8 && r.z < 49, `던전 ${JSON.stringify(r)}`);
});
test('188 뒤쪽 장의 「레벨 달성」은 내 레벨에 맞는 사냥감으로, 두 지역 넘게 먼 가 본 곳은 골드를 내고 바로 이동', () => {
  const i = QUESTS.findIndex((q: any) => q.k === 'level' && q.c === 130); at(i, 129); const p = G.plan(); assert.ok(p.k === 'kill' && MD[p.key].lv >= 110 && MD[p.key].lv <= 129, JSON.stringify(p));
  P.zs = [MD[p.key].z]; P.gold = 1e5; const r = run(20, 129); assert.equal(r.z, MD[p.key].z); assert.ok(P.gold < 1e5 + 1e5 && r.mx < 8); assert.ok(r.kills > 0 || P.tgt);
});

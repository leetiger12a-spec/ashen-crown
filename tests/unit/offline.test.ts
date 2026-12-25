import '../sim/tshook.mjs'; import { test } from 'node:test'; import assert from 'node:assert/strict';
// 191 휴식 보상: 창을 띄운 채 닫아도 보상이 남고, 두 번 받을 수는 없음
const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, String(v)); }, removeItem: (k: string) => { mem.delete(k); } };
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts');
const KEY = 'ashen-crown-iso-v1', MIN = 60e3, P = S.P, real = Date.now; let now = real();
Date.now = () => now;
/** 게임을 새로 엶: 저장에 없는 값은 처음 값으로 돌아감(main.ts 와 같은 순서: 불러오기 → 휴식 계산) */
const reopen = () => { Object.assign(P, { rest: 0, ts: 0, gold: 0, xp: 0 }); assert.ok(S.load()); return G.offline(); };
/** 예전 저장본(rest 칸 없음)을 심음 */
const old = (ago: number, o: object = {}) => { mem.clear(); mem.set(KEY, JSON.stringify({ lv: 30, cls: 'knight', gold: 100, xp: 0, hp: 9999, mp: 9999, x: 50.5, y: 20.5, bv: P.bv, ts: now - ago, ...o })); };
const saved = () => JSON.parse(mem.get(KEY)!);

test('191 휴식 보상 창을 띄운 채 저장되고 닫혀도, 다시 열면 보상이 그대로 있음', () => {
  old(120 * MIN); const a = reopen(); assert.equal(a.min, 120); assert.ok(a.gold > 0 && a.xp > 0);
  now += 8000; S.save(); now += 8000; S.save();   // 8초 자동 저장, 화면 숨김 저장
  now += 5000; const b = reopen(); assert.ok(b, '보상이 사라짐'); assert.deepEqual([b.min, b.gold, b.xp], [a.min, a.gold, a.xp]); assert.equal(P.gold, 100, '받기 전에는 골드가 그대로');
});
test('191 받은 뒤에는 다시 열어도, 같은 창을 또 눌러도 두 번 주지 않음', () => {
  old(120 * MIN); const a = reopen(); S.save(); G.claimOffline(a, 1); assert.equal(P.gold, 100 + a.gold); G.claimOffline(a, 1); assert.equal(P.gold, 100 + a.gold, '두 번 누름');
  assert.equal(saved().gold, 100 + a.gold); now += 5000; assert.equal(reopen(), null); assert.equal(P.gold, 100 + a.gold);
});
test('191 보상으로 레벨이 올라 받는 도중에 저장돼도, 그 저장에 보상이 남아 있지 않음', () => {
  old(480 * MIN, { lv: 5 }); const a = reopen(), set = localStorage.setItem, seen: any[] = []; (localStorage as any).setItem = (k: string, v: string) => { if (k === KEY) seen.push(JSON.parse(v)); set(k, v); };
  try { G.claimOffline({ gold: a.gold, xp: 1e6 }, 1); } finally { localStorage.setItem = set; }
  assert.ok(seen.length >= 2, `도중 저장 ${seen.length}`); for (const o of seen) assert.equal(o.rest || 0, 0);
});
test('191 창을 띄운 채 플레이한 시간은 휴식으로 세지 않고, 새로 쉰 시간만 더함(합쳐서 최대 8시간)', () => {
  old(60 * MIN); reopen(); for (let i = 0; i < 90; i++) { now += MIN; S.save(); }   // 창 뒤에서 90분 플레이
  now += 30 * MIN; assert.equal(reopen().min, 90, '60분 + 새로 쉰 30분'); S.save();
  now += 1000 * MIN; assert.equal(reopen().min, 480);
});
test('191 예전 저장본과 이상한 값: 1분 미만은 없음, 시계가 뒤로 가도 깨지지 않음', () => {
  old(30e3); assert.equal(reopen(), null); old(0, { ts: 0 }); assert.equal(reopen(), null); old(-60 * MIN); assert.equal(reopen(), null);
  for (const rest of [-50, 'x', null, 1e9]) { old(10 * MIN, { rest }); const r = reopen(); assert.ok(r.min >= 10 && r.min <= 480 && r.gold > 0, String(rest)); }
  old(10 * MIN); const o = reopen(); assert.equal(o.min, 10); assert.equal(G.offline().min, 10, '두 번 계산해도 같음');
});

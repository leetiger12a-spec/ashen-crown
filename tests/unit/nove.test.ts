import '../sim/tshook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), D = await import('../../src/data/nove.ts'), N = await import('../../src/game/nove.ts'), { IT, MD } = await import('../../src/data/defs.ts');
// 289 첫걸음: 새로 시작한 캐릭터만
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P;
test('목표 표: 이름표가 겹치지 않고, 잡는 수와 레벨은 뒤로 갈수록 크며, 보상 물건이 모두 있음', () => {
  assert.equal(new Set(D.NOVE.map(g => g.id)).size, D.NOVE.length); const K = D.NOVE.filter(g => g.k === 'kill'); for (let i = 1; i < K.length; i++) assert.ok(K[i].c > K[i - 1].c && K[i].lv >= K[i - 1].lv, K[i].id);
  for (const g of D.NOVE) { assert.ok(g.items || g.gear, g.id); for (const k of [...Object.keys(g.items ?? {}), ...g.gear ? [g.gear.id] : []]) assert.ok(IT[k], k); assert.ok(g.how.length <= 34 && g.n.length <= 18, g.id); }
});
test('응원 배율: Lv 5 까지와 Lv 20 부터는 1, 그 사이만 최대 2배 안', () => {
  for (const l of [1, 5, 20, 21, 300, 700]) assert.equal(D.earlyK(l), 1); for (let l = 6; l < 20; l++) { const k = D.earlyK(l); assert.ok(k > 1 && k <= 2, `Lv ${l} ${k}`); }
});
test('하던 캐릭터는 아무것도 달라지지 않음: 경험치·목표·장비', () => {
  const m = { ...S.mons.find((x: any) => x.d.lv === MD.gob.lv), xn: 1 }; P.nv = null; P.lv = 12; assert.equal(S.xpOf(m), m.d.xp); assert.deepEqual(N.nvList(), []); assert.equal(N.nvNow(), null); assert.equal(N.nvTry(), null);
  const was = JSON.stringify([P.gold, P.xp, P.inv, P.wep]); P.auto = true; S.addGear('great', 3); N.nvCheck(); P.kills = 999; N.nvCheck(); assert.equal(JSON.stringify([P.gold, P.xp, P.inv, P.wep]), was); P.gear.length = 0; P.kills = 0; P.auto = false;
});
test('새 캐릭터: 레벨에 맞는 목표만 보이고, 채우면 한 번만 받고, 저장에 남음', () => {
  N.startNove(); P.lv = 4; assert.equal(N.nvList().length, 0); P.lv = 8; P.xp = 0; const L = N.nvList().map(g => g.id); assert.deepEqual(L, D.NOVE.filter(g => g.lv <= 8).map(g => g.id)); assert.equal(N.nvNow()!.id, 'k1'); assert.equal(N.nvTry()!.id, 'ench');
  P.kills = 50; const r = P.inv.red || 0; N.nvCheck(); assert.deepEqual(P.nv.d, ['k1']); assert.equal(P.inv.red, r + 10); assert.ok(P.xp > 0 || P.lv > 8); N.nvCheck(); assert.equal(P.inv.red, r + 10); assert.equal(N.nvNow()!.id, 'k2');
  S.save(); const d = P.nv; P.nv = null; S.load(); assert.deepEqual(P.nv, d); const m = S.mons.find((x: any) => !x.d.boss); P.lv = 12; assert.equal(S.xpOf({ ...m, xn: 1 }), Math.round(m.d.xp * 1.7));
});
test('더 좋은 장비를 얻으면 저절로 입고(자동 사냥 중, Lv 20 전), 스스로 고른 약한 장비는 그대로 둠', () => {
  P.lv = 10; P.kills = 0; P.auto = true; N.nvCheck(); S.addGear('great', 1); N.nvCheck(); assert.equal(P.wep.id, 'great'); const i = P.gear.findIndex((x: any) => IT[x.id].k === 'wep'); S.equip(i); const w = P.wep; N.nvCheck(); assert.equal(P.wep, w);
  P.lv = 20; S.addGear('ember', 1); N.nvCheck(); assert.equal(P.wep, w); P.auto = false;
});

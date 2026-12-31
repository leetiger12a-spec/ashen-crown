import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, statSync } from 'node:fs';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), L = await import('../../src/data/legend.ts'), X: any = await import('../../src/game/legend.ts'), M = await import('../../src/render3d/models3d.ts'), F = await import('../../src/data/aura.ts'), K = await import('../../src/audio/kind.ts'), D = await import('../../src/data/defs.ts'), R = await import('../../src/render3d/mob3d.ts');
const { solidAt } = await import('../../src/world/map.ts');
// 236 레전드: 예전 변신 21종이 사냥터의 떠돌이 보스로
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P;
/** 둘레 네 칸에 바위가 없는 자리: 보스를 벽 속에 놓지 않게 */
const open = (x: number, y: number) => { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if (solidAt(x + i, y + j)) return false; return true; };
/** 예티 자리는 켤 때마다 달라, 둘레가 트인 예티가 하나도 없는 날이 있음(295): 그때는 예티 둘레에서 트인 자리를 찾음 */
const spot = () => { const L = S.mons.filter((m: any) => m.key === 'yeti'); for (let r = 0; r < 30; r++) for (const m of L) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (open(m.sx + i * r, m.sy + j * r)) return { sx: m.sx + i * r, sy: m.sy + j * r }; throw new Error('트인 자리가 없음'); };
const field = (lv: number) => { P.lv = lv; S.hiSync(); const m = spot(); P.x = m.sx; P.y = m.sy; P.dead = 0; P.hp = S.maxHp(); P.auto = false; P.tgt = null; P.path = []; X.LS.m = null; X.LS.soon = 0; for (const b of S.mons) if (b.d.boss) { b.dead = true; b.resp = 1e9; } };
test('21종: 레벨 순서, 저마다 다른 몸·간판 공격 묶음, 이야기 몬스터와 섞이지 않음, 소리·기운·포효·그림이 있음', () => {
  assert.equal(L.LEGENDS.length, 21); assert.deepEqual(L.LEGENDS.map(l => l.lv), [...L.LEGENDS.map(l => l.lv)].sort((a, b) => a - b)); assert.equal(new Set(L.LEGENDS.map(l => l.body)).size, 21); assert.equal(new Set(L.LEGENDS.map(l => [...l.mv].sort().join())).size, 21);
  for (const l of L.LEGENDS) { assert.ok(!(l.k in D.MD), l.k); assert.equal(M.mobModel(l.k, undefined, '?'), l.body); assert.ok(F.AURA[l.k] && R.BOSS_ROAR[l.k], l.k); assert.notEqual(K.famOf(l.k) + K.matOf(l.k), 'gruntf', l.k); assert.ok(existsSync(`src/assets/look/legend_${l.id}.webp`) && statSync(`src/assets/look/legend_${l.id}.webp`).size < 2e4, l.id); for (const m of l.mv) assert.ok(X.MOVES[m], m); }
});
test('공격 열아홉 가지: 모두 바닥에 먼저 뜨고(0.9초 이상), 한 자리에만 몰리지 않으며, 값이 온전함', () => {
  field(60); const m = X.legendCome(L.LEGENDS[2], { x: P.x + 3, y: P.y }); m.st = 'chase';
  for (const k of Object.keys(X.MOVES)) for (const rg of [0, 1]) { S.hazards.length = 0; m.x = P.x + 3; m.y = P.y; X.MOVES[k](m, Math.PI, rg); for (let i = 0; i < 3; i++) { P.hp = S.maxHp(); S.update(.02); } const H = S.hazards.filter((h: any) => h.a > 0); assert.ok(H.length >= 1, k); for (const h of H) { assert.ok(h.t > .85, `${k} ${h.t}`); assert.ok([h.x, h.y, h.r, h.a].every(Number.isFinite), k); } for (let i = 0; i < 120; i++) { P.hp = S.maxHp(); P.dead = 0; S.update(.05); m.hp = m.mhp; } }
  S.hazards.length = 0; X.gone?.(m); m.dead = true; m.die = 9; X.LS.m = null;
});
test('만남: 내 레벨에 맞는 몬스터를 정한 수만큼 잡으면 나타나고, 끄면 안 나타나며, 떠나면 절반부터, 쓰러지면 두 배 뒤', () => {
  field(57); P.lgd = L.newLegend(); const mob = (lv: number) => ({ d: { lv, boss: false } }); X.legendCount(mob(57)); assert.equal(P.lgd.m, 1); X.legendCount(mob(40)); assert.equal(P.lgd.m, 1); P.lgd.off = true; X.legendCount(mob(57)); assert.equal(P.lgd.m, 1); P.lgd.off = false; for (let i = 0; i < 300; i++) X.legendCount(mob(57)); assert.equal(P.lgd.m, L.LG.need);
  for (let i = 0; i < 100 && !X.LS.m; i++) { P.hp = S.maxHp(); S.update(.05); } const m = X.LS.m; assert.ok(m, '나타남'); assert.equal(m.key, 'lg_wolf'); assert.equal(m.d.lv, 57); assert.equal(P.lgd.m, 0);
  X.LS.left = .01; S.update(.05); assert.equal(X.LS.m, null); assert.equal(P.lgd.m, 50); P.lgd.m = 100; for (let i = 0; i < 100 && !X.LS.m; i++) { P.hp = S.maxHp(); S.update(.05); } P.dead = 3; S.update(.05); assert.equal(X.LS.m, null); assert.equal(P.lgd.w, 2); assert.equal(X.legendNeed(), 200); P.dead = 0;
});
test('이기면: 격파 수·첫 보상·단계 보상, 도감과 이야기 보스 수에는 안 섞임. 피닉스는 한 번 되살아남', () => {
  field(57); P.lgd = L.newLegend(); const dex = JSON.stringify(P.dex), g0 = P.gold, m = X.legendCome(L.LEGENDS[0], { x: P.x + 2, y: P.y }); S.testHit(m, 1e12); assert.ok(m.dead); assert.equal(P.lgd.n.wolf, 1); assert.ok(P.gold > g0); assert.equal(JSON.stringify(P.dex), dex); assert.equal(P.bossK.lg_wolf, undefined);
  S.update(.05); const f = X.legendCome(L.LG_BY.lg_phnx, { x: P.x + 2, y: P.y }); S.testHit(f, 1e12); assert.ok(!f.dead && f.hp > 0); S.testHit(f, 1e12); assert.ok(f.dead); assert.equal(P.lgd.n.phnx, 1);
  assert.equal(X.legendStep(), 0); P.lgd.n.guard = 1; assert.equal(X.legendStep(), 1); const b = P.inv.bsw || 0; assert.ok(X.claimLegend()); assert.equal(P.inv.bsw, b + 1); assert.ok(!X.claimLegend());
});
test('만날 차례: 못 이긴 것부터 낮은 레벨 순, 다 이겼으면 가장 적게 이긴 것. 세기는 레벨을 따라 끊기지 않고 오름', () => {
  const r = L.newLegend(); assert.equal(L.legendNext(r, 10), null); assert.equal(L.legendNext(r, 100)!.id, 'wolf'); r.n = { wolf: 2, guard: 1, giant: 2, star: 2 }; assert.equal(L.legendNext(r, 100)!.id, 'guard'); assert.equal(L.legendNext(r, 120)!.id, 'flame');
  let p = L.legendDef(L.LEGENDS[0], 15); for (let lv = 16; lv < 800; lv++) { const d = L.legendDef(L.LEGENDS[0], lv); assert.ok(d.hp > 0 && d.hp / p.hp < 1.35 && d.hp / p.hp > .7, `체력 ${lv} ${d.hp / p.hp}`); assert.ok(d.atk / p.atk < 1.25 && d.atk / p.atk > .85, `공격 ${lv} ${d.atk / p.atk}`); p = d; }
});
test('저장: 없던 저장은 빈 기록, 이상한 값은 고침', () => { assert.deepEqual(L.fixLegend(undefined), L.newLegend()); assert.deepEqual(L.fixLegend({ n: { wolf: 3.7, nope: 5, guard: -1 }, m: 1e9, w: 9, s: 99, off: 'x' }), { n: { wolf: 3 }, m: 200, w: 1, s: 5, off: false }); });

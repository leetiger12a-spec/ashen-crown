import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), R: any = await import('../../src/game/roam.ts'), D: any = await import('../../src/data/roam.ts'), X: any = await import('../../src/game/legend.ts'), DF: any = await import('../../src/data/defs.ts'), B: any = await import('../../src/data/balance.ts'), M: any = await import('../../src/render3d/models3d.ts');
const { solidAt } = await import('../../src/world/map.ts');
// 258 들판에서 만나는 일
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, RS = R.RS, RO = D.RO;
const open = (x: number, y: number) => { for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (solidAt(x + i, y + j)) return false; return true; };
/** 예티 자리는 켤 때마다 달라, 둘레가 트인 예티가 하나도 없는 날이 있음(295): 그때는 예티 둘레에서 트인 자리를 찾음 */
const spot = () => { const L = S.mons.filter((m: any) => m.key === 'yeti'); for (let r = 0; r < 30; r++) for (const m of L) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (open(m.sx + i * r, m.sy + j * r)) return { sx: m.sx + i * r, sy: m.sy + j * r }; throw new Error('트인 자리가 없음'); };
const field = (lv = 57) => { P.lv = lv; S.hiSync(); const m = spot(); for (const o of S.mons) if (!o.inst) Object.assign(o, { dead: true, die: 9, resp: 1e9 }); Object.assign(P, { x: m.sx, y: m.sy, dead: 0, hp: S.maxHp(), auto: false, tgt: null, path: [], bufs: {} }); P.lgd.off = true; X.LS.m = null; X.LS.soon = 0; RS.k = null; RS.m = null; P.roam = D.newRoam(); };
const run = (s: number, f = () => false) => { for (let t = 0; t < s && !f(); t += .05) { P.hp = S.maxHp(); S.update(.05); } };
test('차례: 내 레벨에 맞는 몬스터를 정한 수만큼 잡으면 미믹 → 별 → 상인이 돌아가며 나타남', () => {
  field(); const mob = (lv: number, o = {}) => ({ d: { lv, boss: false }, ...o }); R.roamCount(mob(57)); R.roamCount(mob(40)); R.roamCount(mob(57, { inst: true })); assert.equal(P.roam.m, 1); P.lv = 10; R.roamCount(mob(10)); assert.equal(P.roam.m, 1); P.lv = 57;
  for (const k of ['gob', 'star', 'mer', 'gob']) { P.roam.m = RO.need; run(3, () => !!RS.k); assert.equal(RS.k, k); assert.equal(P.roam.m, 0); R.roamCount(mob(57)); assert.equal(P.roam.m, 0, '나와 있는 동안은 안 셈'); RS.left = .01; run(.2); assert.equal(RS.k, null, k + ' 떠남'); }
});
test('골드 미믹: 달아나고, 때리지 않고, 맞을 때마다 금화를 흘리며, 잡으면 보상. 도감·이야기 처치에는 안 섞임', () => {
  field(); const hp = S.maxHp(); assert.ok(R.roamCome('gob', { x: P.x + 2, y: P.y })); const m = RS.m; assert.equal(m.key, 'gmimic'); assert.equal(M.mobModel('gmimic', m.d, '?'), 'lootmimic'); let far = 0; for (let t = 0; t < 6; t += .05) { S.update(.05); far = Math.max(far, Math.hypot(m.x - P.x, m.y - P.y)); assert.ok(!solidAt(m.x, m.y)); } assert.ok(far > 4, String(far)); assert.ok(P.hp >= hp, '다치지 않음');
  const n0 = S.loots.length, dex = JSON.stringify(P.dex), g = P.roam.n.gob; S.testHit(m, m.mhp * .35); for (let i = 0; i < 8; i++) S.update(.05); const a = S.loots.length - n0; assert.ok(a >= 3, `흘린 금화 ${a}`); S.testHit(m, 1e15); assert.ok(m.dead); S.update(.05); assert.equal(P.roam.n.gob, g + 1); assert.equal(RS.k, null); const sum = S.loots.slice(n0).reduce((q: number, l: any) => q + (l.gold || 0), 0), want = D.roamGold(57); assert.ok(sum > want * .85 && sum < want * 1.15, `${sum} / ${want}`); assert.equal(JSON.stringify(P.dex), dex); S.loots.length = 0;
});
test('떨어진 별: 다 떨어진 뒤에만 줍고, 사냥 경험치가 늘며, 자동 사냥은 스스로 주우러 감', () => {
  field(); const p = { x: P.x + 5, y: P.y }; R.roamCome('star', p); assert.ok(!R.starDown()); run(RO.star.fall + .2, R.starDown); P.auto = true; assert.ok(R.starDown() && R.roamHold()); run(6, () => !RS.k); assert.equal(RS.k, null); assert.equal(P.roam.n.star, 1); assert.ok(P.bufs.star > 170); assert.equal(R.starXp(), RO.star.xp); P.bufs.star = .01; run(.2); assert.equal(R.starXp(), 1); P.auto = false;
});
test('떠돌이 페들러: 물건 셋, 하나씩만, 골드만큼만. 가까이 가면 창이 열림', () => {
  field(320); let opened = 0; S.hooks.roam = () => opened++; R.roamCome('mer', { x: P.x + 5, y: P.y }); assert.equal(RS.goods.length, 3); for (const g of RS.goods) { assert.ok(DF.IT[g.id], g.id); assert.ok(g.cost > 0 && Number.isInteger(g.cost)); } R.tapRoam(); assert.equal(opened, 0); run(6, () => opened > 0); assert.equal(opened, 1);
  P.gold = 0; assert.ok(!R.buyRoam(0)); P.gold = RS.goods[0].cost + 5; const id = RS.goods[0].id, n = P.inv[id] || 0; assert.ok(R.buyRoam(0)); assert.equal(P.gold, 5); assert.equal(P.inv[id], n + RS.goods[0].n); assert.ok(!R.buyRoam(0), '두 번은 안 팜'); assert.ok(!R.buyRoam(7)); P.gold = 1e12; const w = P.gear.length; for (let i = 0; i < 40; i++) { RS.goods = D.rollGoods(320, () => 'crmb'); assert.ok(R.buyRoam(2)); } assert.ok(P.gear.length > w); assert.equal(P.roam.n.mer, 41);
});
test('값과 저장: 레벨이 오르면 값도 오르고, 옛 저장·망가진 저장도 열림', () => {
  for (const w of D.WARES) { let b = 0; for (const lv of [20, 60, 150, 320, 700]) { const c = D.wareCost(w, lv); assert.ok(c >= b || w.slot === 0, w.id); b = c; } } for (const w of D.WARES.filter((w: any) => w.slot === 0 && w.id !== 'sshard')) assert.ok(D.wareCost(w, 700) <= DF.IT[w.id].price * w.n, w.id);
  assert.deepEqual(D.fixRoam(undefined), D.newRoam()); assert.deepEqual(D.fixRoam({ m: -3, i: NaN, n: { gob: 'x' } }), D.newRoam()); assert.equal(D.fixRoam({ m: 9999, i: 4, n: { gob: 2 } }).m, RO.need); void B;
  S.save(); P.roam = null; S.load(); assert.equal(typeof P.roam.m, 'number');
});

import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), F: any = await import('../../src/game/fest.ts'), D: any = await import('../../src/data/fest.ts'), M: any = await import('../../src/render3d/festgeo3d.ts'), { IT, MD }: any = await import('../../src/data/defs.ts'), { solidAt, zoneOf }: any = await import('../../src/world/map.ts');
// 281 계절 축제
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, RD = Date, day = (y: number, m: number, d: number) => new RD(y, m - 1, d, 12);
const at = (y: number, m: number, d: number) => { (globalThis as any).Date = class extends RD { constructor(...a: any[]) { if (a.length) super(...a as [any]); else super(y, m - 1, d, 12); } }; };
test('날짜: 네 축제가 겹치지 않고, 스타라이트는 해를 넘겨도 한 축제, 남은 날은 끝 날에 1', () => {
  const n: Record<string, number> = {}; for (let i = 0; i < 365; i++) { const d = new RD(2027, 0, 1 + i, 12), f = D.festOf(d); if (f) n[f.id] = (n[f.id] ?? 0) + 1; assert.ok(D.FESTS.filter((x: any) => D.festOf(d)?.id === x.id).length <= 1); } assert.deepEqual(n, { star: 22, bloom: 18, fire: 22, crop: 19 });
  const f = D.festOf(day(2026, 12, 31)); assert.equal(f.id, 'star'); assert.equal(D.festKey(f, day(2026, 12, 31)), D.festKey(f, day(2027, 1, 5))); assert.equal(D.festDays(f, day(2027, 1, 14)), 1); assert.equal(D.festDays(f, day(2026, 12, 31)), 15); assert.equal(D.festOf(day(2027, 1, 15)), null); assert.equal(D.festOf(day(2027, 2, 3)), null);
});
test('교환 물건은 모두 있고, 하루 수를 모두 모으면 축제 안에 모자와 주문서를 바꿀 수 있음', () => { for (const s of D.FE_SHOP) assert.ok(s.item ? IT[s.item] : s.min, s.id); const all = D.FE_SHOP.reduce((a: number, s: any) => a + s.cost * s.max, D.FE.hat); assert.ok(18 * (D.FE.cap + D.FE.giftTok) > all * .8, `${all}`); });
test('사냥하면 조각이 나오고 하루 수에서 멈추며, 선물은 하루 한 번', () => {
  at(2026, 12, 31); P.lv = 100; P.fest = D.newFest(); F.festSync(); assert.equal(F.FS.f.id, 'star'); const m = { d: { ...MD.wolf, lv: 100 }, x: P.x, y: P.y }; for (let i = 0; i < 9000; i++) F.festKill(m); assert.equal(P.fest.tok, D.FE.cap); F.festKill({ ...m, d: { ...MD.wolf, lv: 3 } });
  assert.ok(F.festGift()); assert.equal(P.fest.tok, D.FE.cap + D.FE.giftTok); assert.ok(!F.festGift()); at(2027, 1, 1); assert.ok(F.giftReady()); F.festSync(); assert.equal(P.fest.tok, D.FE.cap + D.FE.giftTok, '해가 바뀌어도 이어짐'); for (let i = 0; i < 9000; i++) F.festKill(m); assert.equal(P.fest.tok, 2 * D.FE.cap + D.FE.giftTok);
});
test('교환은 수를 넘기지 않고, 모자는 축제가 끝나도 남으며, 남은 조각은 골드로', () => {
  P.fest.tok = 400; const b = P.inv.gsw || 0; assert.ok(F.festBuy('gsw')); assert.ok(F.festBuy('gsw')); assert.ok(!F.festBuy('gsw')); assert.equal(P.inv.gsw, b + 2); assert.ok(F.festBuy('hat')); assert.ok(!F.festBuy('hat')); assert.equal(P.fest.hat, 'star'); assert.ok(!F.festHat('crop')); F.festHat('star'); assert.equal(P.fest.hat, ''); F.festHat('star');
  const g = P.gold, t = P.fest.tok; assert.ok(t > 0); at(2027, 1, 20); F.festSync(); assert.equal(F.FS.f, null); assert.ok(P.gold > g); assert.deepEqual([P.fest.tok, P.fest.hats, P.fest.hat], [0, ['star'], 'star']); assert.ok(!F.festGift()); assert.ok(!F.festBuy('exp'));
});
test('옛 저장본은 처음 값, 이상한 값은 버림', () => { P.fest = undefined; S.save(); S.load(); assert.deepEqual(P.fest, D.newFest()); const x = D.fixFest({ tok: -5, hats: ['star', 'zzz'], hat: 'crop', buy: { gsw: 2, zz: 9 } } as any); assert.deepEqual([x.tok, x.hats, x.hat, x.buy], [0, ['star'], '', { gsw: 2 }]); });
test('장식 모양: 넷 모두 면 수가 정해 둔 안쪽이고 값이 성하며, 큰 장식 자리는 마을 안 막히지 않은 곳', () => {
  assert.equal(zoneOf(F.FSP.x, F.FSP.y), 0); assert.ok(!solidAt(F.FSP.x, F.FSP.y)); for (const f of D.FESTS) { const n = (g: any) => (g.kit.index.count + g.leaf.index.count) / 3, c = M.festCenter(f.id), l = M.festLines(f.id), h = M.petHat(f.id); assert.ok(n(c) + n(l) < 70000, `${f.id} ${n(c) + n(l)}`); assert.ok(n(h) < 5200 && n(h) > 300, `${f.id} ${n(h)}`); for (const g of [c, l, h]) for (const q of [g.kit, g.leaf]) assert.ok(q.attributes.position.array.every(Number.isFinite)); }
});
test('모자: 동료마다 머리뼈가 있어 네 모자가 모두 씌워짐', async () => {
  const { HEAD } = await import('../../src/render3d/festgeo3d.ts') as any, T: any = await import('../../src/render3d/pets3d.ts'), { WBONES } = await import('../../src/render3d/wolf3d.ts'), { PETS } = await import('../../src/data/pets.ts');
  const B: Record<string, readonly any[]> = { wolf: WBONES, drakeling: T.DLB, runeowl: T.OWB, irontort: T.TTB }; for (const p of PETS as any[]) assert.ok(B[p.body].some(b => b[0] === HEAD[p.body][0]), p.id);
});

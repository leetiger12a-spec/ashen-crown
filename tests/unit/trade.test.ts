import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanOffer, newRec, RECLAIM, Trade, type Bag, type Mine, type Offer, type TG } from '../../src/net/trade.ts';
type W = { gear: TG[]; inv: Record<string, number>; gold: number };
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/** 두 사람. 저장은 진짜처럼 한 덩어리: 끄면(reboot) 마지막 저장으로 돌아감 */
function duo() {
  const g = { t: 1e6, on: true, q: [] as (() => void)[], drop: (_: number, __: { k: string }) => false };
  const mk = (id: number, w: W) => {
    const s = { w, rec: newRec(), disk: '', says: [] as string[] }; const save = () => { s.disk = JSON.stringify([s.w, s.rec]); }; save();
    const bag: Bag = { rec: () => s.rec, can: () => true, save, tradable: (i, k) => k === 'gear' ? ['sword', 'plate'].includes(i) : i === 'red', has: (o: Mine) => o.gear.every(x => s.w.gear.includes(x)) && [...o.items].every(([i, n]) => (s.w.inv[i] || 0) >= n) && s.w.gold >= o.gold,
      take: o => { s.w.gear = s.w.gear.filter(x => !o.gear.includes(x)); for (const [i, n] of o.items) s.w.inv[i] -= n; s.w.gold -= o.gold; }, give: (o: Offer) => { s.w.gear.push(...clone(o.gear)); for (const [i, n] of o.items) s.w.inv[i] = (s.w.inv[i] || 0) + n; s.w.gold += o.gold; } };
    const me = { id, s, t: null as never as Trade, boot() { const [w, r] = JSON.parse(s.disk); s.w = w; s.rec = r; me.make(); }, make() { me.t = new Trade((to, m) => { if (!g.on || g.drop(id, m)) return; const c = clone(m); g.q.push(() => P[to].t.on(id, c)); }, bag, () => g.t); me.t.nameOf = i => 'P' + i; me.t.ids = () => g.on ? [3 - id] : []; me.t.onSay = k => { s.says.push(k); }; } }; me.make(); return me;
  };
  const A = mk(1, { gear: [{ id: 'sword', e: 5, g: 3 }], inv: { red: 10 }, gold: 1000 }), B = mk(2, { gear: [{ id: 'plate', e: 0, g: 1 }], inv: { red: 0 }, gold: 50 }), P: Record<number, typeof A> = { 1: A, 2: B };
  const run = () => { while (g.q.length) g.q.shift()!(); }, tick = (n = 1) => { for (let i = 0; i < n; i++) { g.t += 5000; A.t.tick(); B.t.tick(); run(); } };
  const open = () => { A.t.ask(2, 'P2'); run(); B.t.accept(); run(); A.t.edit(m => { m.gear.push(A.s.w.gear[0]); m.items.set('red', 4); }); run(); B.t.edit(m => { m.gold = 50; }); run(); }, lock = () => { A.t.confirm(); run(); B.t.confirm(); run(); };
  const sum = () => { const n = { sword: 0, plate: 0, red: 0, gold: 0 } as Record<string, number>; for (const x of [A, B]) { for (const q of x.s.w.gear) n[q.id]++; n.red += x.s.w.inv.red || 0; n.gold += x.s.w.gold; for (const p of x.s.rec.pend) { for (const q of p.give.gear) n[q.id]++; for (const [, c] of p.give.items) n.red += c; n.gold += p.give.gold; } } return n; };
  return { g, A, B, run, tick, open, lock, sum };
}
const ALL = { sword: 1, plate: 1, red: 10, gold: 1050 };
test('217 교환: 둘 다 두 번 눌러야 이루어지고 물건이 그대로 옮겨짐', () => {
  const { A, B, run, open, lock, sum } = duo(); open(); assert.equal(B.t.theirs.gear[0].e, 5); A.t.finish(); assert.equal(A.t.held, '', '확인 전에는 안 됨'); lock(); assert.ok(A.t.lock && A.t.pLock); A.t.finish(); run(); assert.ok(A.t.held); assert.equal(B.s.w.gear.length, 1, '한 사람만 누르면 안 옮겨짐');
  B.t.finish(); run(); assert.deepEqual(sum(), ALL); assert.deepEqual(A.s.w, { gear: [], inv: { red: 6 }, gold: 1050 }); assert.equal(B.s.w.gear[1].id, 'sword'); assert.equal(B.s.w.inv.red, 4); assert.equal(B.s.w.gold, 0); assert.equal(A.t.ph + B.t.ph, 'nonenone'); assert.equal(A.s.rec.pend.length + B.s.rec.pend.length, 0);
});
test('217 물건을 바꾸면 확인이 풀리고, 마지막까지 누른 사람의 물건은 돌아옴. 그만두기도 마찬가지', () => {
  const { A, B, run, tick, open, lock, sum } = duo(); open(); lock(); A.t.finish(); B.t.edit(m => { m.gold = 1; }); run(); assert.ok(!A.t.held && !A.t.lock && !B.t.pLock); assert.deepEqual(sum(), ALL); assert.equal(A.s.w.gear.length, 1); assert.equal(B.t.held, '');
  A.t.edit(m => { m.gear = [A.s.w.gear[0]]; }); run(); lock(); A.t.finish(); run(); A.t.stop(); run(); assert.equal(A.t.ph, 'none'); assert.equal(B.t.ph, 'none'); assert.equal(A.s.w.gear.length, 1); assert.deepEqual(sum(), ALL);
  open(); lock(); A.t.finish(); run(); B.t.stop(); run(); tick(3); assert.equal(A.s.w.gear.length, 1); assert.equal(A.t.ph, 'none'); assert.deepEqual(sum(), ALL);
});
test('217 끊김: 어느 말에서 끊기거나 꺼져도 다시 만나면 물건이 하나도 안 늘고 안 줄어듦', () => {
  for (let cut = 0; cut < 40; cut++) for (const reboot of [0, 1, 2, 3]) for (const first of [0, 1]) {
    const d = duo(), { g, A, B, run, tick, open, lock, sum } = d; let n = 0; open(); g.drop = () => { if (n++ >= cut) g.on = false; return !g.on; }; lock(); const [x, y] = first ? [B, A] : [A, B]; x.t.finish(); if (cut % 3) run(); y.t.finish(); run(); g.on = false; g.drop = () => false;
    if (reboot & 1) A.boot(); if (reboot & 2) B.boot(); tick(3); g.on = true; tick(6); const at = `끊긴 곳 ${cut} 다시켜기 ${reboot} 차례 ${first}`;
    assert.deepEqual(sum(), ALL, at); assert.equal(A.s.rec.pend.length + B.s.rec.pend.length, 0, at + ' 남은 기록'); assert.equal(A.s.w.gear.length === 0, B.s.w.gear.length === 2, at + ' 한쪽만 이루어짐');
    A.boot(); B.boot(); assert.deepEqual(sum(), ALL, at + ' 저장본');
  }
});
test('217 다른 가족의 물음에는 답하지 않고, 하루가 지나야 스스로 되돌림', () => {
  const { g, A, B, run, tick, open, lock } = duo(); open(); lock(); A.t.finish(); g.q.length = 0; g.on = false; tick(); const p = A.s.rec.pend[0]; A.t.reclaim(p.tid); assert.equal(A.s.rec.pend.length, 1); B.s.rec.me = 'other'; g.on = true; tick(3); assert.equal(A.s.rec.pend.length, 1, '다른 사람은 모름'); g.t += RECLAIM + 1; A.t.reclaim(p.tid); run(); assert.equal(A.s.rec.pend.length, 0); assert.equal(A.s.w.gear.length, 1);
});
test('217 받은 물건 고치기: 없는 물건·못 넘기는 물건·겹친 물건·너무 많은 물건은 통째로 안 받음', () => {
  const ok: Bag['tradable'] = (i, k) => k === 'gear' ? i === 'sword' : i === 'red'; assert.deepEqual(cleanOffer({ gear: [{ id: 'sword', e: 99, g: -3, x: 1 }], items: [['red', 2.7]], gold: -5 }, ok), { gear: [{ id: 'sword', e: 15, g: 0 }], items: [['red', 2]], gold: 0 });
  for (const o of [null, {}, { gear: [{ id: '__proto__' }], items: [] }, { gear: [], items: [['red', 1], ['red', 1]] }, { gear: [], items: [['red', 0]] }, { gear: Array(9).fill({ id: 'sword', e: 0, g: 0 }), items: [] }]) assert.equal(cleanOffer(o, ok), null);
});

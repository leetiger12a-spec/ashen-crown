import { liftLabels } from '../../src/render3d/hud3d.ts';
import '../sim/tshook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const V = await import('../../src/world/village.ts'), { TC, folk, houses, solidAt } = await import('../../src/world/map.ts'), { FOLK_LOOK, FOLK_ACTS, VIL_ACT, vilWalk } = await import('../../src/render3d/folk3d.ts'), G = await import('../../src/render3d/village3d.ts');
// 290 살아 움직이는 마을
const home = folk.map(f => ({ x: f.x, y: f.y })), DAY = 240, run = (v: InstanceType<typeof V.Village>, t0: number, sec: number, p: { x: number; y: number }, say = '', each?: (t: number) => void) => { for (let t = t0; t < t0 + sec; t += 1 / 30) { v.step(1 / 30, t, (t / DAY) % 1, p, say); each?.(t); } return t0 + sec; }, far = { x: 40, y: 60 };
test('하루 일과: 아홉 사람 모두 있고, 자리는 걸을 수 있는 곳이며, 다음 자리까지 길이 있고 늦지 않음', () => {
  assert.deepEqual(Object.keys(V.DAY).sort(), folk.map(f => f.n).sort());
  for (const [n, L] of Object.entries(V.DAY)) { const S = [...L].sort((a, b) => a.at - b.at); assert.ok(S.length >= 4, n); S.forEach((s, i) => { const q = S[(i + 1) % S.length], r = S[(i + 2) % S.length], a = { x: TC.x + s.x, y: TC.y + s.y }, b = { x: TC.x + q.x, y: TC.y + q.y }; assert.ok(s.at >= 0 && s.at < 1 && !solidAt(a.x, a.y), `${n} ${s.at}`); for (const h of houses) for (const [bx, by] of [[h.x + (h.v % 2 ? 2.3 : -.3), h.y + 1.6], [h.x + (h.v % 2 ? -.25 : 2.25), h.y + 1.7]]) assert.ok(Math.hypot(bx - a.x, by - a.y) > .6, `${n} ${s.at} 통·상자와 겹침`); assert.ok(s.act === 'home' || VIL_ACT[s.act], s.act); const p = V.walkPath(a, b); assert.ok(p, `${n} ${s.at} → ${q.at} 길 없음`); let len = 0, c = a; for (const z of p!) { len += Math.hypot(z.x - c.x, z.y - c.y); c = z; } assert.ok(len / V.V_WALK < ((r.at - q.at + 1) % 1) * DAY * .75, `${n} ${s.at} → ${q.at} ${len.toFixed(1)}칸`); }); }
  for (const f of folk) for (const c of [false, true]) assert.ok(FOLK_ACTS.includes(vilWalk(f.k, c)[0])); assert.ok(FOLK_LOOK.keeper);
});
test('하루를 돌려 보면: 걷는 동안 벽·분수를 지나지 않고, 저마다 네 자리 넘게 다니며, 밤에는 불 곁에 있음', () => {
  const v = new V.Village(), seen = folk.map(() => new Set<string>()); let worst = 9; run(v, DAY * 3, DAY, far, '', () => { for (const q of v.L) { const d = folk[q.i]; assert.ok(!solidAt(d.x, d.y), `${q.n} ${d.x} ${d.y}`); if (q.walk) worst = Math.min(worst, Math.hypot(d.x - TC.x - .5, d.y - TC.y - .5)); else seen[q.i].add(`${d.x.toFixed(1)},${d.y.toFixed(1)}`); } });
  assert.ok(worst > 1.1, `분수에 ${worst.toFixed(2)}칸까지`); seen.forEach((s, i) => assert.ok(s.size >= 3, `${folk[i].n} ${s.size}곳`)); v.reset(.72); const near = folk.filter(f => [[-1.6, 5.5], [3.6, 5.5], [-1.6, -5]].some(([x, y]) => Math.hypot(f.x - TC.x - x, f.y - TC.y - y) < 2)); assert.ok(near.length >= 6, `불 곁 ${near.length}명`);
});
test('말을 걸면 서서 듣고, 창을 닫으면 제 일로 돌아감. 길을 막고 서 있어도 언젠가는 지나감', () => {
  const v = new V.Village(), i = folk.findIndex(f => f.n === '가드 카일'), d = folk[i]; run(v, DAY * 5 + DAY * .1 - 3, 4, far); const k = v.L.find(q => q.i === i)!; assert.ok(k.walk, '걷는 중'); const at = { x: d.x, y: d.y }; run(v, DAY * 5.1 + 1, 6, far, '가드 카일'); assert.ok(Math.hypot(d.x - at.x, d.y - at.y) < .3, '이야기하는 동안 그대로'); run(v, DAY * 5.1 + 7, 6, far); assert.ok(!k.walk && Math.hypot(d.x - TC.x - k.stop.x, d.y - TC.y - k.stop.y) < .01, '제자리로');
  const w = new V.Village(); let t = DAY * 7 + DAY * .1 - 2; for (let n = 0; n < 30 * 26; n++, t += 1 / 30) w.step(1 / 30, t, (t / DAY) % 1, { x: d.x + .5, y: d.y }); const q = w.L.find(q => q.i === i)!; assert.ok(!q.walk || Math.hypot(d.x - TC.x + 1, d.y - TC.y - 9) > 2, '막혀 있지 않음'); w.talk(i); assert.ok(q.hold >= V.V_HOLD.say);
});
test('아이 둘은 낮에 분수 둘레를 뛰고 주인공을 비켜 가며, 밤에는 집에 들어감', () => {
  const k = new V.Kids(), p = { x: TC.x + 2.5, y: TC.y + .5 }; let run1 = 0, laugh = 0, close = 9; for (let i = 0; i < 30 * 60; i++) { k.step(1 / 30, .3, p); for (const c of k.K) { assert.ok(c.show && !solidAt(c.x, c.y)); const r = Math.hypot(c.x - TC.x - .5, c.y - TC.y - .5); assert.ok(i < 40 || r > 1.5 && r < 3.7, `${r}`); if (i > 60) close = Math.min(close, Math.hypot(c.x - p.x, c.y - p.y)); if (c.act === 'run') run1++; if (c.act === 'laugh') laugh++; } } assert.ok(run1 > 1000 && laugh > 60, `뛰기 ${run1} 웃기 ${laugh}`); assert.ok(close > .45, `주인공에 ${close.toFixed(2)}`);
  for (let i = 0; i < 30 * 12; i++) k.step(1 / 30, .7, p); assert.ok(k.K.every(c => !c.show), '밤에는 집'); k.step(1 / 30, .95, p); assert.ok(k.K.every(c => c.show));
});
test('닭·비둘기: 부위마다 번호가 있고 무겁지 않으며, 가까이 가면 달아나고, 밤에는 비둘기가 없음', () => {
  for (const [hen, c] of [[true, G.HEN], [false, G.DOVE]] as const) { const g = G.fowlGeo(hen, c); assert.ok(g.index!.count / 3 < 3500); assert.deepEqual([...new Set(g.attributes.aPt.array as Float32Array)].sort(), [0, 1, 2, 3, 4, 5]); g.computeBoundingBox(); assert.ok(Math.abs(g.boundingBox!.min.y) < .01); for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite)); }
  const add = { add() { } } as never, d = new G.Flock(add, false, 1), h = new G.Flock(add, true, 1), c = { x: TC.x + G.DOVES.x, y: TC.y + G.DOVES.y }; let t = 700; const go = (n: number, night: number, who: { x: number; y: number }[]) => { for (let i = 0; i < n * 30; i++, t += 1 / 30) { d.update(1 / 30, t, night, who); h.update(1 / 30, t, night, who); } };
  go(5, 0, []); assert.ok(d.B.every(b => b.h === 0)); go(3, 0, [c]); assert.ok(d.B.every(b => b.h > 2), '날아오름'); go(22, 0, []); assert.ok(d.B.every(b => b.h < .05 && b.show && Math.hypot(b.x - c.x, b.y - c.y) < 2), '다시 앉음'); go(15, 1, []); assert.ok(d.B.every(b => !b.show), '밤'); go(12, 0, []); assert.ok(d.B.every(b => b.show && b.h < .1), '아침');
  const b = h.B[0], p = { x: b.x + .3, y: b.y }; go(1, 0, [p]); assert.ok(Math.hypot(b.x - p.x, b.y - p.y) > .7, '달아남'); assert.ok(h.B.every(q => !solidAt(q.x, q.y)));
});
test('한 묶음 세간은 가볍고, 옛 자리(folk)는 표 그대로 돌려놓을 수 있음', () => { const { kit, leaf } = G.villageKit(); assert.ok(kit.index!.count / 3 < 12000 && leaf.index!.count / 3 < 3000); folk.forEach((f, i) => { f.x = home[i].x; f.y = home[i].y; }); });

test('모인 사람들의 이름표가 겹치지 않고 위로 비킴', () => {
  const L = [{ x: 100, y: 100, text: '머천트 휴고' }, { x: 110, y: 101, text: '! 파머 한나', up: true }, { x: 95, y: 104, text: '! 셀린', up: true }, { x: 400, y: 100, text: '가드 도윈', up: true }], u = liftLabels(L);
  assert.equal(u[0], 0); assert.equal(u[3], 0); const y = L.map((l, i) => l.y - u[i]).slice(0, 3).sort((a, b) => a - b); assert.ok(y[1] - y[0] >= 15 && y[2] - y[1] >= 15, y.join());
});

test('짐을 들 때 두 손이 상자 옆에 닿음', async () => {
  const { holdArms, crateGeo } = await import('../../src/render3d/village3d.ts'), { J } = await import('../../src/render3d/folkbody3d.ts'), Q = Object.fromEntries(holdArms()), g = crateGeo(); g.computeBoundingBox(); const bb = g.boundingBox!;
  for (const s of ['L', 'R']) { const [a, b, c] = ['uarm', 'farm', 'hand'].map(n => J[n + s]), h = c.clone().sub(b).applyQuaternion(Q['farm' + s]).add(b).sub(a).applyQuaternion(Q['uarm' + s]).add(a);   // 손목 자리
    const y = h.y - 1.28 + .2, z = h.z - .37 - J.chest.z; assert.ok(y > bb.min.y && y < bb.max.y, `높이 ${y}`); assert.ok(z < 0 && z > bb.min.z - .12, `앞뒤 ${z}`); assert.ok(Math.abs(h.x) > bb.max.x && Math.abs(h.x) < bb.max.x + .06, `옆 ${h.x} ${bb.max.x}`); }
});

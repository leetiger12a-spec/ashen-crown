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

test('291 쥔 손: 망치·집게·상자·모종삽을 쥐는 동안 손바닥이 손잡이에서 떨어지지 않음', async () => {
  const THREE = await import('three'), M = await import('../../src/render3d/village3d.ts'), { folkBase, folkGrab, folkGeo } = await import('../../src/render3d/folkbody3d.ts'), { FOLK_K, VIL_ACT, VIL_WALK, digTime } = await import('../../src/render3d/folk3d.ts'), { rigScene, mxClip } = await import('../sim/rig.ts'), { retarget } = await import('../../src/render3d/mx3d.ts'), rig = rigScene();
  const set = { g: new THREE.Group(), kit: new THREE.MeshBasicMaterial() } as never, day = (n: string) => V.DAY[n];
  for (const [k, n, sc] of [['smith', '블랙스미스 브론', 1.04], ['keeper', '스토어키퍼 오스윈', 1], ['woman2', '파머 한나', .92]] as const) {
    const root = folkBase(k), s = day(n)[0], mx = new THREE.AnimationMixer(root), clip = mx.clipAction(retarget(mxClip(k === 'smith' ? VIL_ACT.hammer : k === 'keeper' ? VIL_ACT.box : VIL_ACT.plant), rig, root)).play(), walk = retarget(mxClip(VIL_WALK.carry[0]), rig, folkBase(k)); root.scale.setScalar(sc * FOLK_K); const w = new M.Worker(k, root, set), stop = k === 'keeper' ? day(n).find(q => q.box === 1 && q.carry)! : s;
    root.position.set(TC.x + stop.x, 0, TC.y + stop.y); const yaw = Math.atan2(stop.to[0] - stop.x, stop.to[1] - stop.y); root.rotation.y = yaw; const v = { i: 0, n, day: day(n), stop, path: [], yaw, walk: false, act: stop.act, carry: false, hold: 0, tired: 0, busy: false, leave: false, next: stop, jump: true };
    if (k === 'keeper') { v.leave = true; v.next = day(n).find(q => q.box === 0 && q.carry)!; } let far = 0, seen = 0, slip = 0; const prev: Record<string, InstanceType<typeof THREE.Vector3>> = {};
    for (let i = 0; i < 160; i++) { if (k === 'keeper' && i === 90) { v.walk = v.carry = true; w.po.undo(); mx.stopAllAction(); mx.clipAction(walk).play(); prev.L = prev.R = undefined as never; } w.po.undo(); if (k === 'woman2') { clip.timeScale = 0; clip.time = digTime(i / 30); } mx.update(1 / 30); w.step(1 / 30, v, .05, true); if (k === 'smith' ? w.w < .5 : k === 'keeper' ? w.l < .37 : w.w < .5) continue; seen++; root.updateMatrixWorld(true);
      for (const h of k === 'woman2' ? ['R'] as const : ['L', 'R'] as const) { const m = w.M[k === 'smith' && h === 'L' ? 1 : 0], c = k === 'keeper' ? new THREE.Vector3((h === 'L' ? 1 : -1) * M.CRATE.bar, .02, M.CRATE.back) : new THREE.Vector3(), g = c.clone().applyQuaternion(m.quaternion).add(m.position), p = w.po.palm(h), d = p.c.distanceTo(g); if (process.env.SHOW && d > .01 && i % 6 === 0) console.log(k, h, w.l.toFixed(2), d.toFixed(3)); if (d > far) far = d; const ax = new THREE.Vector3(...(k === 'keeper' ? [0, 0, 1] : [0, 1, 0]) as [number, number, number]).applyQuaternion(m.quaternion); slip = Math.max(slip, p.d.angleTo(ax)); const q = prev[h]; if (q) assert.ok(q.distanceTo(p.c) < .3, `${k} ${h} 손이 튐 ${q.distanceTo(p.c).toFixed(2)} (${i})`); prev[h] = p.c.clone(); } }
    if (process.env.SHOW) console.log(k, seen, far, slip);
    assert.ok(seen > 40, `${k} ${seen}`); if (!process.env.SHOW) assert.ok(far < .012, `${k} 손과 손잡이 사이 ${(far * 100).toFixed(1)}cm`); assert.ok(slip < .05, `${k} 손잡이 기울기 ${slip}`); assert.ok(folkGrab(k, 'R') !== folkGeo(k));
  }
});

test('292 농부 아내 치마: 허벅지·정강이를 감싸고 따라가고, 윗옷은 치마 속으로 내려오지 않음', async () => {
  const { folkGeo, FBONES } = await import('../../src/render3d/folkbody3d.ts'), g = folkGeo('woman2'), P = g.attributes.position, I = g.attributes.skinIndex, W = g.attributes.skinWeight, C = g.attributes.aC, id = (n: string) => FBONES.findIndex(b => b[0] === n), leg = new Set(['thighL', 'thighR', 'shinL', 'shinR'].map(id)); let n = 0, low = 9, apr = 0;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), r = Math.hypot(P.getX(i), P.getZ(i)), green = C.getY(i) > C.getX(i) * 1.15 && C.getY(i) > C.getZ(i) * 2; let w = 0; for (let k = 0; k < 4; k++) if (leg.has(I.getComponent(i, k))) w += W.getComponent(i, k); if (y > .2 && y < .75 && r > .17) { n++; assert.ok(w > .8, `치마가 다리를 덜 따라감 y ${y.toFixed(2)} ${w.toFixed(2)}`); } if (!green && Math.abs(C.getX(i) - .578) < .1 && r < .16 && y < 1.2) low = Math.min(low, y); if (y < .9) apr++; }
  assert.ok(n > 150, `${n}`); assert.ok(low > .97, `윗옷 끝 ${low}`); assert.ok(apr > 0);
});

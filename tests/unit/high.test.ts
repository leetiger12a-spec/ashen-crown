import '../sim/tshook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), H = await import('../../src/data/high.ts'), D = await import('../../src/data/defs.ts'), C = await import('../../src/data/content.ts'), { map, W, Tl, zoneAt, spawnPos, HI_SPOT } = await import('../../src/world/map.ts');
// 208 고레벨 구간: 내 레벨을 따라 세지는 사냥터와 Lv 300~600 장비
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, at = (lv: number) => { P.lv = lv; S.hiSync(); };
test('몬스터가 내 레벨을 따라 세지고, 600 을 넘어도 멈추지 않으며, 들어가기 전 레벨에서는 바탕 수치 아래로 내려가지 않음', () => {
  assert.equal(H.HI_KEYS.length, 17); let was: Record<string, number> = {};
  for (const lv of [20, 250, 300, 496, 600, 700, 900]) { at(lv); for (const k of H.HI_KEYS) { const d = D.MD[k], lo = d.hiLo ?? 250; assert.equal(d.lv, Math.max(d.hiLo ?? H.HI.base, lv) + d.hi!, k); if (lv > lo) assert.ok(d.hp > was[k + 'h'] && d.xp > was[k + 'x'] && d.atk > was[k + 'a'], `${k} ${lv}`); was[k + 'h'] = d.hp; was[k + 'x'] = d.xp; was[k + 'a'] = d.atk; } }
});
test('레벨이 올라 다시 맞출 때 다친 몬스터는 남은 체력 비율을 지키고, 다른 지역 몬스터는 그대로', () => {
  at(300); const m = S.mons.find((m: any) => m.key === 'eclman' && !m.inst), o = JSON.stringify(D.MD.reedg); m.dead = false; m.hp = m.mhp * .4; const h0 = m.mhp; at(400); assert.ok(m.mhp > h0 && Math.abs(m.hp / m.mhp - .4) < 1e-6); assert.equal(JSON.stringify(D.MD.reedg), o);
});
test('Lv 496 은 300·350·400·450 단계를 바로 얻을 수 있고 500 단계는 아직 안 나옴. 600 은 600 단계, 650 부터는 650 단계(245)', () => {
  const ids = () => new Set(H.HI_KEYS.filter(k => !D.MD[k].hiLo /* 243 은 Lv 600 부터라 아래에서 따로 봄 */).flatMap(k => D.DROP[k].map(d => d[0]))); at(496); const a = ids(); for (const [i, t] of H.TIERS.entries()) for (const id of H.tierIds(i)) assert.equal(a.has(id), t <= 450, `${t} ${id}`); at(640); assert.ok(H.tierIds(6).every(id => ids().has(id)) && !H.tierIds(7).some(id => ids().has(id))); at(690); assert.ok(H.tierIds(7).every(id => ids().has(id)), '245 650 단계'); assert.ok(!H.tierIds(8).some(id => ids().has(id))); at(700); assert.ok(H.tierIds(8).every(id => ids().has(id)), '257 700 단계'); at(260); assert.ok(!H.tierIds(0).some(id => ids().has(id)) && ids().has('hesb'));
});
test('장비 아홉 단계: 네 부위 모두 앞 단계보다 뚜렷이 세고, 네 직업의 이름이 있음', () => {
  const I = D.IT as Record<string, { atk?: number; def?: number; n: string }>; for (let i = 0; i < 9; i++) { const a = H.tierIds(i - 1), b = H.tierIds(i); for (const j of [0, 1, 2, 3]) { const v = (id: string) => (I[id].atk ?? 0) + (I[id].def ?? 0); assert.ok(v(b[j]) >= v(a[j]) * 1.07 && v(b[j]) - v(a[j]) >= 10, `${a[j]} ${v(a[j])} → ${b[j]} ${v(b[j])}`); } }
  assert.ok(C.SETS.length >= 7);
});
test('사냥터 셋에 몬스터가 딛는 칸에 놓이고 보스는 제 광장에 있음', () => {
  for (const k of H.HI_KEYS) { const L = S.mons.filter((m: any) => m.key === k && !m.inst); assert.equal(L.length, D.COUNTS[k]); for (const m of L) { const t = map[Math.floor(m.sy) * W + Math.floor(m.sx)]; assert.ok(t !== Tl.VD && t !== Tl.DW, k); assert.equal(zoneAt(Math.floor(m.sx), Math.floor(m.sy)), D.MD[k].z, k); } if (D.MD[k].boss) assert.ok(Math.hypot(L[0].sx - HI_SPOT[k].x, L[0].sy - HI_SPOT[k].y) < 2, k); }
});
test('고레벨 사냥터: 몬스터가 한자리에 몰리지 않고, 다시 나타날 때도 늘 제 지역 안', () => {
  for (const z of [60, 61, 62, 63, 64]) { const L = S.mons.filter((m: any) => m.d.z === z && !m.d.boss && !m.inst); let near = 0; for (const m of L) near = Math.max(near, L.filter((o: any) => o !== m && Math.hypot(o.sx - m.sx, o.sy - m.sy) < 4).length); assert.ok(near <= 3, `지역 ${z}: 4칸 안에 ${near}`); for (let i = 0; i < 2000; i++) { const p = spawnPos(z); assert.equal(zoneAt(Math.floor(p.x), Math.floor(p.y)), z); } }
});
test('243 크로노 루인스: Lv 600 부터 바로 갈 수 있고, 그 아래 레벨에서는 600 의 세기와 전리품으로 기다림. 스텔라 시타델보다 세고 더 줌', async () => {
  const { portals, chrSol, G31 } = await import('../../src/world/map.ts'), K = H.HI_KEYS.filter(k => D.MD[k].z === 63); assert.equal(K.length, 4); assert.equal(H.hiOpen(63), 600); assert.equal(H.hiOpen(62), 250); P.zs = [];
  at(599); assert.ok(!S.hzKnown(63) && S.hzKnown(62)); for (const k of K) { assert.equal(D.MD[k].lv, 600 + D.MD[k].hi!); assert.ok(D.DROP[k].some((d: any) => d[0] === 'csma')); } at(600); assert.ok(S.hzKnown(63));
  const p = portals.find(p => p.to.y > G31 && p.y < G31)!; assert.equal(p.lv, 600);
  const L = (z: number) => Object.values(D.MD).filter(d => d.z === z && !d.boss), av = (z: number, f: (d: any) => number) => L(z).reduce((a, d) => a + f(d), 0) / L(z).length; assert.ok(av(63, d => d.xp / d.hp) > 1.1 * av(62, d => d.xp / d.hp)); assert.ok(av(63, d => d.hp) > 1.08 * av(62, d => d.hp)); assert.ok(D.MD.chronov.hp > D.MD.ordion.hp);
  for (let y = G31 + 1; y < G31 + 33; y++) for (let x = 2; x < W - 2; x++) if (map[y * W + x] !== Tl.VD && Math.hypot(x - 40, y - G31 - 4) > 6) assert.ok(chrSol(x + .5, y + .5) > 0, `${x},${y}`);
});
test('243 크로노바스: 네 공격이 차례로 나오고, 저마다 피할 자리가 있으며, 지나온 길은 되감겨 터짐', async () => {
  at(620); P.cls = 'knight'; const m = S.mons.find((q: any) => q.key === 'chronov' && !q.inst), h = HI_SPOT.chronov, { hiSpecial } = await import('../../src/game/high.ts'); m.dead = false; m.rage = false; m.sl = 3; m.x = h.x; m.y = h.y; m.st = 'chase'; P.dead = false;
  for (const [i, safe] of [[0, 7.6], [1, 5], [2, 0], [3, 0]] as const) { S.hazards.length = 0; P.x = h.x + 4; P.y = h.y; P.hp = 1e9; hiSpecial(m); if (i === 1) for (let t = 0; t < 40; t++) { P.x = h.x + 4 - t * .1; m.sp = 9; S.update(.05); }
    assert.ok(S.hazards.length >= (i === 1 ? 5 : 12), `${i} ${S.hazards.length}`); const T = [...S.hazards] as any[], t0 = Math.min(...T.map(z => z.t)); let free = 0; for (let a = 0; a < 6.28; a += .2) for (const d of [1.5, 3, 4.5, safe]) if (!T.some(z => z.t < t0 + .3 && Math.hypot(z.x - h.x - Math.cos(a) * d, z.y - h.y - Math.sin(a) * d) < z.r)) free++; assert.ok(free > 20, `${i} 빈자리 ${free}`); }
});
test('256 드래곤 본야드: Lv 700 부터, 크로노 루인스보다 세고 더 줌. 걷는 땅은 그림의 뼈 위', async () => {
  const { portals, bydSol, G32 } = await import('../../src/world/map.ts'), K = H.HI_KEYS.filter(k => D.MD[k].z === 64); assert.equal(K.length, 4); assert.equal(H.hiOpen(64), 700); P.zs = [];
  at(699); assert.ok(!S.hzKnown(64) && S.hzKnown(63)); for (const k of K) assert.equal(D.MD[k].lv, 700 + D.MD[k].hi!); at(700); assert.ok(S.hzKnown(64)); assert.equal(portals.find(p => p.to.y > G32 && p.y < G32)!.lv, 700);
  const L = (z: number) => Object.values(D.MD).filter(d => d.z === z && !d.boss), av = (z: number, f: (d: any) => number) => L(z).reduce((a, d) => a + f(d), 0) / L(z).length; assert.ok(av(64, d => d.xp / d.hp) > 1.03 * av(63, d => d.xp / d.hp)); assert.ok(av(64, d => d.hp) > 1.08 * av(63, d => d.hp)); assert.ok(D.MD.mordrx.hp > D.MD.chronov.hp);
  for (let y = G32 + 1; y < G32 + 33; y++) for (let x = 2; x < W - 2; x++) if (map[y * W + x] !== Tl.VD && Math.hypot(x - 40, y - G32 - 4) > 6) assert.ok(bydSol(x + .5, y + .5) > 0, `${x},${y}`);
});
test('256 모르디락스: 네 공격마다 피할 자리가 있고, 뼈 울타리는 한쪽이 뚫렸으며, 소용돌이는 걸어 나올 수 있음', async () => {
  at(720); P.cls = 'knight'; const m = S.mons.find((q: any) => q.key === 'mordrx' && !q.inst), h = HI_SPOT.mordrx, { hiSpecial } = await import('../../src/game/high.ts'); m.dead = false; m.rage = false; m.sl = 3; m.x = h.x; m.y = h.y; m.st = 'chase'; P.dead = false;
  for (const i of [0, 1, 2, 3]) { S.hazards.length = 0; P.x = h.x + 4; P.y = h.y; P.hp = 1e9; hiSpecial(m); if (i === 0) for (let t = 0; t < 4; t++) { m.sp = 9; S.update(.05); }
    if (i === 3) { for (let t = 0; t < 30; t++) { m.sp = 9; m.cd = 9; P.hp = 1e9; S.update(.05); } const d = Math.hypot(P.x - h.x, P.y - h.y); assert.ok(d < 3.4 && d > 1.6, `끌림 ${d}`); }
    const T = [...S.hazards] as any[]; assert.ok(T.length >= (i === 3 ? 1 : 9), `${i} ${T.length}`); let free = 0; for (let a = 0; a < 6.28; a += .2) for (const d of [1.5, 3, 4.5, 6, 8]) if (!T.some(z => Math.hypot(z.x - h.x - Math.cos(a) * d, z.y - h.y - Math.sin(a) * d) < z.r)) free++; assert.ok(free > 20, `${i} 빈자리 ${free}`);
    if (i === 1) { let open = 0; for (let a = 0; a < 6.28; a += .1) if ([1.6, 2.2, 2.7, 3.4, 4.1, 4.8].every(d => !T.some(z => Math.hypot(z.x - P.x - Math.cos(a) * d, z.y - P.y - Math.sin(a) * d) < z.r))) open++; assert.ok(open >= 2, `뚫린 쪽 ${open}`); } }
});

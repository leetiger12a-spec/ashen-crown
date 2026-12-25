import '../sim/tshook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), H = await import('../../src/data/high.ts'), D = await import('../../src/data/defs.ts'), C = await import('../../src/data/content.ts'), { map, W, Tl, zoneAt, spawnPos, HI_SPOT } = await import('../../src/world/map.ts');
// 208 고레벨 구간: 내 레벨을 따라 세지는 사냥터와 Lv 300~600 장비
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, at = (lv: number) => { P.lv = lv; S.hiSync(); };
test('몬스터가 내 레벨을 따라 세지고, 600 을 넘어도 멈추지 않으며, 들어가기 전 레벨에서는 바탕 수치 아래로 내려가지 않음', () => {
  assert.equal(H.HI_KEYS.length, 9); let was: Record<string, number> = {};
  for (const lv of [20, 250, 300, 496, 600, 900]) { at(lv); for (const k of H.HI_KEYS) { const d = D.MD[k]; assert.equal(d.lv, Math.max(H.HI.base, lv) + d.hi!, k); if (lv > 250) assert.ok(d.hp > was[k + 'h'] && d.xp > was[k + 'x'] && d.atk > was[k + 'a'], `${k} ${lv}`); was[k + 'h'] = d.hp; was[k + 'x'] = d.xp; was[k + 'a'] = d.atk; } }
});
test('레벨이 올라 다시 맞출 때 다친 몬스터는 남은 체력 비율을 지키고, 다른 지역 몬스터는 그대로', () => {
  at(300); const m = S.mons.find((m: any) => m.key === 'eclman' && !m.inst), o = JSON.stringify(D.MD.reedg); m.dead = false; m.hp = m.mhp * .4; const h0 = m.mhp; at(400); assert.ok(m.mhp > h0 && Math.abs(m.hp / m.mhp - .4) < 1e-6); assert.equal(JSON.stringify(D.MD.reedg), o);
});
test('Lv 496 은 300·350·400·450 단계를 바로 얻을 수 있고 500 단계는 아직 안 나옴. 600 이상은 600 단계', () => {
  const ids = () => new Set(H.HI_KEYS.flatMap(k => D.DROP[k].map(d => d[0]))); at(496); const a = ids(); for (const [i, t] of H.TIERS.entries()) for (const id of H.tierIds(i)) assert.equal(a.has(id), t <= 450, `${t} ${id}`); at(700); assert.ok(H.tierIds(6).every(id => ids().has(id))); at(260); assert.ok(!H.tierIds(0).some(id => ids().has(id)) && ids().has('hesb'));
});
test('장비 일곱 단계: 네 부위 모두 앞 단계보다 뚜렷이 세고, 네 직업의 이름이 있음', () => {
  const I = D.IT as Record<string, { atk?: number; def?: number; n: string }>; for (let i = 0; i < 7; i++) { const a = H.tierIds(i - 1), b = H.tierIds(i); for (const j of [0, 1, 2, 3]) { const v = (id: string) => (I[id].atk ?? 0) + (I[id].def ?? 0); assert.ok(v(b[j]) >= v(a[j]) * 1.07 && v(b[j]) - v(a[j]) >= 10, `${a[j]} ${v(a[j])} → ${b[j]} ${v(b[j])}`); } }
  assert.ok(C.SETS.length >= 7);
});
test('사냥터 셋에 몬스터가 딛는 칸에 놓이고 보스는 제 광장에 있음', () => {
  for (const k of H.HI_KEYS) { const L = S.mons.filter((m: any) => m.key === k && !m.inst); assert.equal(L.length, D.COUNTS[k]); for (const m of L) { const t = map[Math.floor(m.sy) * W + Math.floor(m.sx)]; assert.ok(t !== Tl.VD && t !== Tl.DW, k); assert.equal(zoneAt(Math.floor(m.sx), Math.floor(m.sy)), D.MD[k].z, k); } if (D.MD[k].boss) assert.ok(Math.hypot(L[0].sx - HI_SPOT[k].x, L[0].sy - HI_SPOT[k].y) < 2, k); }
});
test('고레벨 사냥터: 몬스터가 한자리에 몰리지 않고, 다시 나타날 때도 늘 제 지역 안', () => {
  for (const z of [60, 61, 62]) { const L = S.mons.filter((m: any) => m.d.z === z && !m.d.boss && !m.inst); let near = 0; for (const m of L) near = Math.max(near, L.filter((o: any) => o !== m && Math.hypot(o.sx - m.sx, o.sy - m.sy) < 4).length); assert.ok(near <= 3, `지역 ${z}: 4칸 안에 ${near}`); for (let i = 0; i < 2000; i++) { const p = spawnPos(z); assert.equal(zoneAt(Math.floor(p.x), Math.floor(p.y)), z); } }
});

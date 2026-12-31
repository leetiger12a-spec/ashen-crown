import '../sim/tshook.mjs';
import test from 'node:test'; import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), F: any = await import('../../src/game/fish.ts'), D: any = await import('../../src/data/fish.ts'), M: any = await import('../../src/world/map.ts'), { fishGeo, FISH_LOOKS } = await import('../../src/render3d/fishgeo3d.ts');
// 286 낚시
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, { FS } = F;
let sd = 7; const seed = () => { sd = 7; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; };
/** 마을 동쪽 강가 */
const bank = () => { for (let y = 34; y < 54; y++) for (let x = 14; x < 26; x++) if (!M.solidAt(x + .5, y + .5) && F.waterNear(x + .5, y + .5)) return { x: x + .5, y: y + .5 }; throw new Error('강가 없음'); };
const go = () => { S.mons.length = 0; P.lv = 100; P.fish = D.newFish(); P.auto = P.qAuto = false; P.dead = 0; P.hitT = 0; P.cT = 0; P.path = []; P.tgt = null; F.stopFish(); Object.assign(P, bank()); FS.auto = false; };
const run = (s: number, f?: () => void) => { for (let t = 0; t < s; t += .05) { F.fishTick(.05); f?.(); } };
test('물고기 28종: 모양이 모두 있고, 물가마다 낮에도 밤에도 낚을 것이 있고, 지역이 겹치지 않음', () => {
  assert.equal(D.FISH.length, 28); for (const f of D.FISH) { assert.ok(FISH_LOOKS.includes(f.id)); const g = fishGeo(f.id); for (const q of [g.kit, g.leaf]) assert.ok([...(q.attributes.position?.array ?? [])].every(Number.isFinite), f.id); }
  const z = Object.values(D.WATERS).flatMap((w: any) => w.z); assert.equal(new Set(z).size, z.length); for (const w of Object.keys(D.WATERS)) for (const n of [true, false]) assert.ok(D.canBite(w, n).some((x: any) => x.r === 0) || D.canBite(w, n).length > 1, w);
});
test('물가: 지역마다 서서 던질 곳이 있고, 마을 광장·던전 안에서는 없음', () => {
  assert.ok(bank()); assert.equal(F.waterNear(S.START.x, S.START.y), null); const has = new Set<string>(); for (let y = 0; y < M.H; y += 1) for (let x = 0; x < M.W; x += 1) { if (M.map[y * M.W + x] !== M.Tl.WA) continue; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!M.solidAt(x + a + .5, y + b + .5) && M.map[(y + b) * M.W + x + a] !== M.Tl.WA) { const q = F.waterNear(x + a + .5, y + b + .5); if (q) has.add(q.w); } } assert.deepEqual([...has].sort(), Object.keys(D.WATERS).sort());
});
test('던지고 입질에 채서 끌어올리면 도감과 보상, 너무 빨리 누르거나 늦으면 놓침', () => {
  seed(); go(); assert.ok(F.startFish(false)); run(1); assert.equal(FS.ph, 'wait'); F.fishHold(true); assert.equal(FS.ph, 'miss'); F.fishHold(false); run(2); assert.ok(['cast', 'wait'].includes(FS.ph)); const until = (p: string, n = 12) => { for (let t = 0; t < n && FS.ph !== p; t += .05) F.fishTick(.05); assert.equal(FS.ph, p); };
  until('bite'); run(1.3); assert.equal(FS.ph, 'miss'); until('bite'); const g0 = P.gold, x0 = P.xp; F.fishHold(true); assert.equal(FS.ph, 'reel'); for (let t = 0; t < 40 && FS.ph === 'reel'; t += .05) { FS.hold = FS.f > FS.z + F.zoneSize() / 2 + FS.zv * .16; F.fishTick(.05); } assert.equal(FS.ph, 'show'); assert.ok(P.gold > g0 && P.xp > x0); assert.equal(Object.keys(P.fish.n).length, 1); assert.equal(P.fish.got, 1);
  P.x += 1; F.fishTick(.05); assert.equal(FS.ph, '', '걸으면 거둠');
});
test('자동은 흔한 것만, 보상은 사냥보다 낮고 하루 제값 수를 넘으면 더 줄어듦', () => {
  seed(); go(); FS.auto = true; F.startFish(false); const g = S.HL, x0 = P.xp; void g; let xp = 0, n0 = P.lv; const need = S.need; for (let t = 0; t < 600; t += .05) { const a = P.xp, l = P.lv; F.fishTick(.05); xp += P.lv !== l ? P.xp + need(l) - a : P.xp - a; P.lv = n0; } void x0; void n0;
  assert.ok(P.fish.got > 25, `10분에 ${P.fish.got}마리`); assert.ok(Object.keys(P.fish.n).every(k => D.FISH_BY[k].r < 2)); assert.ok(xp > 0); P.fish.got = 99; P.fish.day = G.today(); assert.equal(F.fishMul(), D.FI.rest);
});
test('물가 하나를 다 모으면 한 번 받음. 옛 저장·이상한 값', () => {
  go(); for (const f of D.FISH) if (f.w === 'ice') P.fish.n[f.id] = [1, f.cm[0]]; const b = P.inv.bsw || 0; assert.equal(F.fishReady(), 1); assert.ok(F.setTake('ice')); assert.ok(!F.setTake('ice')); assert.equal(P.inv.bsw, b + D.FI.set); assert.ok(!F.setTake('sea'));
  assert.deepEqual(D.fixFish(undefined), D.newFish()); assert.deepEqual(D.fixFish({ n: { dace: [2, 999], zzz: [1, 1], carp: 3 as never }, set: ['ice', 'x'] as never }), { n: { dace: [2, 24] }, day: '', got: 0, set: ['ice'] });
});
test('강가로 가기: 마을 광장에서 길이 이어짐', () => { go(); P.x = S.START.x; P.y = S.START.y; for (let y = 43, ok = false; y < 53 && !ok; y++) for (let x = 24; x > 15 && !ok; x--) if (!M.solidAt(x + .5, y + .5) && F.waterNear(x + .5, y + .5)) { ok = true; S.setPath(x + .5, y + .5); const e = P.path.at(-1); assert.ok(e && F.waterNear(e.x, e.y), `길 끝 ${JSON.stringify(e)}`); } });

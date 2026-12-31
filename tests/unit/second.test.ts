import '../sim/tshook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const S: any = await import('../../src/game/state.ts'), G: any = await import('../../src/game/progress.ts'), H = await import('../../src/game/high.ts'), { HI_SPOT } = await import('../../src/world/map.ts'), D = await import('../../src/data/defs.ts');
// 287 고레벨 보스의 둘째 모습
G.initProgress(); S.hooks.shop = () => { }; S.load(); const P = S.P, KEYS = ['zarveth', 'bazelas', 'ordion', 'chronov', 'mordrx'];
const face = (k: string, dx = 3) => { P.lv = 720; S.hiSync(); P.cls = 'knight'; P.auto = false; P.dead = false; const m = S.mons.find((q: any) => q.key === k && !q.inst), h = HI_SPOT[k]; Object.assign(m, { dead: false, hp: m.mhp, rage: false, ph2: 0, s2: 0, sl: 0, x: h.x, y: h.y, sx: h.x, sy: h.y, st: 'chase', roar: 0, rd: true, sp: 9, cd: 9, br: 9, stun: 0 }); P.x = h.x + dx; P.y = h.y; P.hp = 1e9; S.hazards.length = 0; return m; };
test('다섯 보스 모두 체력 절반에서 한 번 바뀌고, 바뀌는 동안은 피해가 안 들어가며, 제자리로 돌아가 다 나으면 처음 모습', () => {
  assert.deepEqual(Object.keys(H.WAKE_N).sort(), [...KEYS].sort());
  for (const k of KEYS) {
    const m = face(k); m.hp = m.mhp * .51; S.update(.05); assert.ok(!m.ph2, k); assert.equal(H.monName(m), D.MD[k].n); m.hp = m.mhp * .49; S.update(.05); assert.equal(m.ph2, 1, k); assert.equal(H.monName(m), H.WAKE_N[k]);
    const h0 = m.hp; m.dot = { v: 1e6, n: 9, t: 0, c: '#fff' }; P.tgt = m; for (let t = 0; t < 45; t++) { P.hp = 1e9; P.x = m.x + 1.2; P.y = m.y; P.cd = 0; S.attackNearest(); S.update(.05); } assert.equal(m.hp, h0, `${k} 바뀌는 동안`);
    for (let t = 0; t < 60 && m.ph2 !== 2; t++) { P.hp = 1e9; P.x = m.x + 1.2; P.y = m.y; S.update(.05); } assert.equal(m.ph2, 2, `${k} ${m.st} ${m.roar}`); m.hp = m.mhp * .3; assert.equal(H.hiWake(m), false, '한 번만');
    P.tgt = null; P.path = []; P.x = m.sx + 40; for (let t = 0; t < 40; t++) S.update(.05); face(k); m.ph2 = 2; m.st = 'home'; m.x = m.sx; m.y = m.sy; m.hp = m.mhp; P.x = m.sx + 40; for (let t = 0; t < 20 && m.ph2; t++) S.update(.05); assert.equal(m.ph2, 0, `${k} 처음 모습`); S.hazards.length = 0; S.fx.length = 0;
  }
  const m = face('zarveth'); m.look = '3:zarveth!'; m.hp = m.mhp * .2; assert.equal(H.hiWake(m), false, '지하던전 층 보스는 그대로'); m.look = undefined;
});
test('둘째 모습의 큰 기술 다섯: 네 번에 한 번 나오고, 제자리에 있으면 맞지만 걸어서 피할 길이 늘 있음', () => {
  for (const k of KEYS) for (let r = 0; r < 12; r++) {
    const m = face(k, 2.5 + r % 3); m.ph2 = 2; m.rage = r % 2 === 1; H.hiSpecial(m); if (k === 'mordrx') for (let t = 0; t < 40 && !S.hazards.length; t++) { P.hp = 1e9; S.update(.05); } const T = [...S.hazards] as any[], x = P.x, y = P.y; assert.ok(T.length >= (k === 'mordrx' ? 1 : 9), `${k} ${T.length}`);
    assert.ok(T.some(z => Math.hypot(z.x - x, z.y - y) < z.r + (k === 'bazelas' ? 1 : 0)), `${k} 제자리`); const v = k === 'chronov' ? 2 : 3; let ok = 0;   // 걷는 빠르기(칸/초). 멈춰 선 뒤 0.5초에 알아챔
    for (let a = 0; a < 6.28; a += .1) for (const d of [0, .8, 1.6, 2.4, 3.2, 4.4, 5.4]) { const at = (t: number) => Math.min(d, Math.max(0, t - .5) * v); if (T.every(z => { const q = at(z.t); return Math.hypot(z.x - x - Math.cos(a) * q, z.y - y - Math.sin(a) * q) >= z.r + .05; })) ok++; }
    if (k === 'bazelas') { let w = 0; const T1 = T.filter(z => z.t < 1.9); for (let a = 0; a < 6.28; a += .1) for (const d of [0, .8, 1.6]) if (T1.every(z => Math.hypot(z.x - x - Math.cos(a) * d, z.y - y - Math.sin(a) * d) >= z.r + .05)) w++; ok = w; }   // 빛줄기는 물결마다 자리를 옮김
    assert.ok(ok >= 3, `${k} ${r} 피할 길 ${ok}`); S.hazards.length = 0;
  }
  const m = face('ordion'); m.ph2 = 2; m.s2 = 1; const n: number[] = []; for (let i = 0; i < 8; i++) { S.hazards.length = 0; S.fx.length = 0; let big = false; const o = S.hooks.msg; S.hooks.msg = (s: string) => { if (s.startsWith('슈퍼노바')) big = true; }; H.hiSpecial(m); S.hooks.msg = o; if (big) n.push(i); m.x = m.sx; m.y = m.sy; } assert.deepEqual(n, [3, 7]);
});
test('붙는 조각: 다섯 몸에 모두 있고 가벼우며, 따라가는 뼈가 그 몸에 있음', async () => {
  const { WAKE } = await import('../../src/render3d/wakegeo3d.ts'), A: any = await import('../../src/render3d/hiboss3d.ts'), C: any = await import('../../src/render3d/chrono3d.ts'), B: any = await import('../../src/render3d/boneyard3d.ts'), { mobModel } = await import('../../src/render3d/models3d.ts');
  const bones: Record<string, any[]> = { tyrant: A.ZVB, hydra: A.HYB, emperor: A.ORB, chronarch: C.CHB, dracolich: B.DLK };
  for (const k of KEYS) { const mid = mobModel(k, D.MD[k], 'dknight'), L = WAKE[mid](); let tri = 0; for (const p of L) { tri += p.geo.index!.count / 3; assert.ok((p.geo.attributes.position.array as Float32Array).every(Number.isFinite), mid); if (p.bone) assert.ok(bones[mid].some(b => b[0] === p.bone), `${mid} ${p.bone}`); } assert.ok(L.length >= 3 && tri < 14000, `${mid} ${L.length} ${tri}`); }
});

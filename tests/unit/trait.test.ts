// 238 무기 특기: 종류마다 다르고, 이득이 비슷하며, 스킬에는 붙지 않음
import { test } from 'node:test'; import assert from 'node:assert/strict';
import '../sim/tshook.mjs';
import { TRAIT, traitOf } from '../../src/data/trait.ts';
const S: any = await import('../../src/game/state.ts'), { WEP } = await import('../../src/data/heft.ts'), { MD } = await import('../../src/data/defs.ts'), P = S.P;
const spot = (() => { const m = S.mons.find((o: any) => o.key === 'leech'); return { x: m.sx, y: m.sy }; })(), rnd = Math.random; test.after(() => { Math.random = rnd; });
const seed = (s: number) => { let sd = s * 7919; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647; };
/** 안 쓰러지는 적 n 마리를 앞에 세우고 T 초 때림: 첫째가 받은 피해, 나머지가 받은 피해, 특기 효과 횟수 */
function duel(cls: string, wep: string, on: boolean, n = 1, T = 40) {
  seed(7); const keep = JSON.parse(JSON.stringify(TRAIT)); if (!on) for (const t of Object.values(TRAIT) as any[]) for (const f of ['mul', 'solo', 'step', 'p', 'more']) if (f in t) t[f] = 0;
  Object.assign(P, { ...spot, cd: 0, tgt: null, cls, lv: 60, auto: false, qAuto: false, path: [], dead: 0, wep: { id: wep, e: 0, g: 0 }, arm: null, ring: null, neck: null, bufs: {}, scd: {}, queued: '' }); S.applyClass(); S.mons.length = 0; S.proj.length = 0; S.fx.length = 0;
  const at = (MD as any).leech, L: any[] = []; for (let i = 0; i < n; i++) { const m = S.addInst('leech', { ...at, hp: 1e9, atk: cls === 'knight' ? 40 : 0, def: 10, spd: 0 }, P.x + .9 + i * .7, P.y + (i ? .3 : 0)); m.st = 'chase'; L.push(m); }
  let fx = 0; for (let t = 0; t < T; t += .05) { P.hp = 1e7; if (P.tgt !== L[0]) P.tgt = L[0]; S.update(.05); fx += S.fx.filter((f: any) => f.k === 'trait').length; S.fx.length = 0; L.forEach((m, i) => { m.x = P.x + .9 + i * .7; m.y = P.y + (i ? .3 : 0); m.stun = 0; }); }
  Object.assign(TRAIT, keep); return { a: 1e9 - L[0].hp, b: L.slice(1).reduce((x, m) => x + 1e9 - m.hp, 0), fx };
}
test('238 무기 열 갈래의 특기가 모두 다르고, 모든 무기에 특기가 있음', () => {
  const all = [...['dagger', 'phtb', 'sword', 'great'].map(i => traitOf(i)), ...['hesb', 'phtb', 'csmb'].map(i => traitOf(i, 'arrow')), ...['starb', 'hesb', 'csmb'].map(i => traitOf(i, 'bolt'))];
  assert.deepEqual(all, ['combo', 'keen', 'parry', 'sweep', 'volley', 'calm', 'pierce', 'flow', 'echo', 'blast']); assert.equal(new Set(Object.values(TRAIT).map(t => t.n)).size, 10);
  for (const id of Object.keys(WEP)) for (const w of [undefined, 'arrow', 'bolt']) assert.ok(TRAIT[traitOf(id, w)]); for (const t of Object.values(TRAIT)) assert.ok(t.d.length < 45 && /다\.$/.test(t.d), t.n);
});
test('238 적이 하나일 때 특기의 이득은 6~20% 로 서로 비슷함(마력 흐름은 스킬이 빨라짐)', () => {
  const g: Record<string, number> = {}; for (const [c, w] of [['knight', 'dagger'], ['knight', 'phtb'], ['knight', 'sword'], ['knight', 'great'], ['archer', 'hesb'], ['archer', 'phtb'], ['archer', 'csmb'], ['mage', 'hesb'], ['mage', 'csmb']]) { const a = duel(c, w, false, 1, 120), b = duel(c, w, true, 1, 120); g[TRAIT[S.trait() as keyof typeof TRAIT].n] = +(b.a / a.a - 1).toFixed(3); }
  if (process.env.SHOW) console.log(g); for (const [n, v] of Object.entries(g)) assert.ok(v > .06 && v < .2, `${n} ${v}`);
  Object.assign(P.scd, { a: 10 }); const c0 = P.scd.a; duel('mage', 'starb', true); assert.ok(c0 === 10);
});
test('238 휩쓸기·꿰뚫기·번짐만 뒤의 적까지 닿고, 셋을 넘지 않음', () => {
  for (const [c, w, yes] of [['knight', 'great', 1], ['archer', 'csmb', 1], ['mage', 'csmb', 1], ['knight', 'dagger', 0], ['knight', 'sword', 0], ['archer', 'hesb', 0], ['mage', 'hesb', 0]] as const) { const r = duel(c, w, true, 5, 12); assert.equal(r.b > 0, !!yes, `${c} ${w} ${r.b}`); const hit = S.mons.filter((m: any) => m.hp < 1e9).length; if (yes) assert.ok(hit >= 2 && hit <= 3, `${w} ${hit}`); assert.ok(r.fx > 0 || c === 'knight' && w === 'sword', `${w} 그림`); }
});
test('238 예약한 스킬을 마나가 모자라 못 쓰면 예약을 풀고 기본 공격으로 이어 침(몬스터 옆에 서 있기만 하던 것)', () => {
  seed(3); Object.assign(P, { cls: 'knight', lv: 30, dead: 0, auto: false, swing: 0, cd: 0, path: [], bufs: {}, scd: {}, x: spot.x, y: spot.y }); S.applyClass(); P.wep = { id: 'sword', e: 0, g: 0 }; const m = S.addInst('leech', { ...MD.leech, hp: 1e9, atk: 1 }, spot.x + .6, spot.y);
  const id = S.mySkills().find((s: any) => s.lv <= P.lv && s.mp > 0).id; P.queued = id; P.mp = 0; P.tgt = m; for (let i = 0; i < 40; i++) { P.mp = 0; P.hp = S.maxHp(); P.tgt = m; S.update(.05); } assert.ok(m.hp < m.mhp, '2초 안에 기본 공격이 나감'); assert.equal(P.queued, ''); m.dead = true;
});
test('238 벽 너머가 제자리인 몬스터도 돌아가서 다시 싸울 수 있게 됨(영영 "돌아가는 중"으로 굳지 않음)', () => {
  seed(5); Object.assign(P, { auto: false, dead: 0, x: 40.5, y: 40.5, path: [], tgt: null, hp: 1e6 }); const m = S.addInst('gob', { ...MD.gob, agg: false }, 44.5, 41.9); Object.assign(m, { sx: 44.5, sy: 43.5, st: 'home' });
  let t = 0; for (; t < 15 && m.st === 'home'; t += .05) S.update(.05); assert.equal(m.st, 'idle', `${t}초 뒤 ${m.x},${m.y}`); assert.ok(Math.hypot(m.x - 44.5, m.y - 43.5) < 1.5); m.dead = true;
});

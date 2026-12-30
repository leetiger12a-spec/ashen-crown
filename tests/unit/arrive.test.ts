// 237 사람 모습 변신의 등장: 갈래와 단계, 때, 그림의 양, 소리가 그림과 같은 때
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync } from 'node:fs';
import '../sim/tshook.mjs';
import { arriveOf, SWAP_K, type Arrive } from '../../src/data/arrive.ts';
import { FORMS, FORM_SET } from '../../src/data/balance.ts';
import { Morph, morphOut, type Beat, type MorphLook } from '../../src/render3d/morph3d.ts';
import type { Shapes } from '../../src/render3d/fxshape3d.ts';
const { arriveCues, formGroups } = await import('../../src/audio/sfx.ts');
const D = 1 / 60, ALL = FORMS.map(f => [f.mon, arriveOf(f.mon)!] as const);
test('237 변신 21종 모두 갈래(갑옷 10·숲 6·마법 5)와 단계가 있고, 레벨이 오르면 단계도 오름. 변신이 아닌 몬스터에는 없음', () => {
  assert.ok(ALL.every(([, a]) => a)); const n = (k: string) => ALL.filter(([, a]) => a.kin === k).length; assert.deepEqual([n('plate'), n('leaf'), n('rune')], [10, 6, 5]); assert.equal(arriveOf('jelly'), null);
  for (const L of Object.values(FORM_SET)) { const T = L.map(([, id]) => arriveOf(FORMS.find(f => f.id === id)!.mon)!.tier); assert.deepEqual(T, [...T].sort((a, b) => a - b)); assert.equal(T[0], 0); assert.equal(T.at(-1), 4); }
});
test('237 차례: 모임 → 번쩍 → 떨어짐 → 내려섬, 떠 있다가 바닥에서 끝나고 1초 안에 끝남. 바꾸기는 더 짧고, 풀림은 그대로', () => {
  for (const [mon, a] of ALL) { const run = (how: 'in' | 'swap' | 'out') => { const m = new Morph(); m.way = a; m.cue(how); const beats: Beat[] = []; let n = 0, top = 0, end = 0, land = 0; while (m.how && n < 200) { const p = m.step(D, true); if (p.beat) beats.push(p.beat); top = Math.max(top, p.lift ?? 0); end = p.lift ?? 0; n++; if (p.beat === 'land') land = n * D; assert.ok(p.heat >= 0 && p.heat <= 1 && p.y > .5 && (p.lift ?? 0) >= 0); } return { beats, t: n * D, top, end, land }; };
    const i = run('in'), s = run('swap'), o = run('out'); assert.deepEqual(i.beats, ['gather', 'burst', 'land'], mon); assert.ok(i.top > .2 && i.top < .7 && i.end === 0, `${mon} ${i.top}`); assert.ok(i.t < 1.2 && s.t < i.t, `${mon} ${i.t}`); assert.deepEqual(o.beats, ['shed']);
    const cue = Math.max(...arriveCues(a).filter(c => ['bfall', 'bow', 'step_g'].includes(c[0])).map(c => c[3]), a.kin === 'rune' ? a.in + a.fall : 0); assert.ok(Math.abs(cue - i.land) < .05, `${mon} 소리 ${cue} 그림 ${i.land}`); }
});
const draw = (A: Arrive, beat: Beat, low = false) => { const cols = new Set<number>(); let n = 0; const add = (c: number) => { n++; cols.add(c); }, S = { k: 1, disk: (_k: string, _x: number, _y: number, c: number) => add(c), arc: (...a: number[]) => add(a[8]), pillar: (_x: number, _y: number, c: number) => add(c), shoot: (_k: string, p: number[], v: number[], life: number, c: number) => { assert.ok([...p, ...v, life].every(Number.isFinite) && life > 0); add(c); }, spray: (_k: string, _x: number, _h: number, _y: number, k: number, c: number) => { n += k; cols.add(c); } } as unknown as Shapes, L: MorphLook = { glow: 0x90a8d0, hide: 0x505860, sub: 0x907040, mat: 'm', h: 1.95, r: .5, way: A }; const shake = morphOut(S, beat, 'in', 5, 5, L, low, () => { }); return { n, cols, shake }; };
test('237 단계가 오를수록 화려하고 묵직하며, 금빛은 높은 단계에서만. 연출 줄이기는 적고 안 흔들림', () => {
  for (const [kin, crown] of [['plate', false], ['plate', true], ['leaf', false], ['rune', false]] as const) { const L = ALL.filter(([, a]) => a.kin === kin && a.crown === crown).map(([, a]) => a).sort((a, b) => a.tier - b.tier); let p = 0, q = -1; for (const a of L) { const g = draw(a, 'gather'), b = draw(a, 'burst'), l = draw(a, 'land'), sum = g.n + b.n + l.n; assert.ok(sum >= p, `${kin} ${a.tier} ${sum} < ${p}`); assert.ok(sum < 190, `${kin} ${sum}`); p = sum; assert.ok(l.shake >= q); q = l.shake; const gold = [...g.cols, ...b.cols, ...l.cols].includes(0xffc860); assert.equal(gold && !a.crown, a.tier >= 3 && !a.crown, `${kin} ${a.tier}`); const lo = draw(a, 'land', true); assert.ok(lo.n < l.n && lo.shake === 0); } }
  const at = (k: string) => draw(ALL.find(([, a]) => a.kin === k && a.tier === 4)![1], 'land').shake; assert.ok(at('plate') > at('rune') * 4 && at('leaf') === 0);
});
test('237 소리: 새 녹음 없이 있는 묶음만 쓰고, 셋이 서로 다르며, 단계가 오르면 겹이 늚. 처음 변신할 때 쓸 묶음을 미리 받음', () => {
  const have = new Set(readdirSync('src/assets/sfx').map(f => f.replace(/\d*\.mp3$/, ''))); const sig = new Set<string>();
  for (const [mon, a] of ALL) { const C = arriveCues(a), G = formGroups(mon); assert.ok(C.length <= 13); for (const [g, v, r, t] of C) { assert.ok(have.has(g), g); assert.ok(v > 0 && v <= .8 && r > .5 && r < 1.6 && t >= 0 && t < 1.2, `${mon} ${g}`); } assert.ok(G.every(g => have.has(g)) && C.slice(0, 1).every(c => G.includes(c[0]))); if (!a.tier) sig.add(C.map(c => c[0]).join()); }
  assert.equal(sig.size, 3); const n = (t: number) => arriveCues(ALL.find(([, a]) => a.kin === 'plate' && a.tier === t)![1]).length; assert.ok(n(4) > n(2) && n(2) >= n(0)); assert.ok(SWAP_K < 1);
});

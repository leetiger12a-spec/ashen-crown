// 199 변신 연출: 차례(모임 → 터짐 → 식음), 몸이 늦게 와도 원래 몸이 보임, 연달아 눌러도 안 엉킴, 빛깔·재질은 몸에서, 금방 끝남
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { airOf, Morph, MORPH, morphOut, type Beat, type How, type MorphLook } from '../../src/render3d/morph3d.ts';
import type { Shapes } from '../../src/render3d/fxshape3d.ts';
import type { Mat } from '../../src/audio/kind.ts';
import { FORMS } from '../../src/data/balance.ts';
import { readFileSync } from 'node:fs';

const D = 1 / 60;
/** 끝까지(또는 n 장) 돌려 박자와 보인 몸을 적음 */
const play = (m: Morph, ready: (i: number) => boolean, n = 120) => { const beats: Beat[] = [], who: string[] = []; for (let i = 0; i < n; i++) { const p = m.step(D, ready(i)); if (p.beat) beats.push(p.beat); who.push(p.who); assert.ok(p.heat >= 0 && p.heat <= 1 && p.xz > .8 && p.xz < 1.2 && p.y > .65 && p.y < 1.2, JSON.stringify(p)); } return { beats, who }; };

test('199 차례: 변신은 모임 → 터짐, 풀림은 한 번에 더 짧게, 끝나면 크기와 빛이 제자리', () => {
  const m = new Morph(); m.cue('in'); const a = play(m, () => true); assert.deepEqual(a.beats, ['gather', 'burst']); assert.equal(a.who[0], 'old'); assert.ok(a.who.includes('form')); assert.equal(m.how, '');
  m.cue('out'); const b = play(m, () => true); assert.deepEqual(b.beats, ['shed']); assert.equal(b.who[0], 'form'); assert.ok(b.who.includes('hero'));
  const len = (q: string[]) => q.filter(x => x !== 'any').length * D; assert.ok(len(a.who) < .65, `${len(a.who)}`); assert.ok(len(b.who) < len(a.who) * .65); assert.ok(MORPH.swap < MORPH.in);
  assert.deepEqual(m.step(D, true), { who: 'any', heat: 0, xz: 1, y: 1, beat: '' });
});
test('199 몸을 받는 동안: 원래 몸이 계속 보이고 빛이 잔잔히 돌다가, 도착한 때 한 번 터짐', () => {
  const m = new Morph(); m.cue('in'); const r = play(m, i => i >= 90, 200), at = r.who.indexOf('form'); assert.ok(at >= 90 && at < 93); assert.ok(r.who.slice(0, at).every(w => w === 'old')); assert.ok(r.beats.filter(x => x === 'wait').length > 4); assert.equal(r.beats.filter(x => x === 'burst').length, 1); assert.equal(r.beats[r.beats.length - 1], 'burst');
});
test('199 연달아 누르기: 모이는 동안 바꿔도 한 번만 모이고 터짐. 모습이 바뀌기 전에 풀면 아무 일도 없음', () => {
  const m = new Morph(); m.cue('in'); m.step(D, true); m.cue('swap'); m.cue('swap'); assert.deepEqual(play(m, () => true).beats, ['burst']);
  m.cue('in'); m.step(D, true); m.cue('out'); assert.equal(m.how, ''); assert.deepEqual(play(m, () => true).beats, []);
  m.cue('out'); m.step(D, true); m.cue('in'); assert.equal(play(m, () => true).beats.at(-1), 'burst'); m.cue('in'); m.reset(); assert.equal(m.step(D, true).who, 'any');
});

function rec(k = 1) {
  const cols = new Set<number>(), n: Record<string, number> = {}; let end = 0, all = 0; const add = (w: string, c: number, m: number, t: number) => { cols.add(c); n[w] = (n[w] ?? 0) + m; all += m; end = Math.max(end, t); assert.ok(Number.isFinite(t) && t > 0 && Number.isFinite(c), w); };
  const S = { k, disk: (w: string, _x: number, _y: number, c: number, _a: number, _b: number, t: number, _al = 1, _h = 0, wait = 0) => add(w, c, 1, t + wait), arc: (...a: number[]) => add('arc', a[8], 1, a[7] + (a[11] ?? 0)), pillar: () => add('pillar', 0, 1, 1), spray: (w: string, _x: number, _h: number, _y: number, m: number, c: number, o: { life?: number; wait?: number }) => add(w, c, Math.max(1, Math.round(m * k)), (o.life ?? .6) * 1.15 + (o.wait ?? 0) * 1.5), shoot: (w: string, p: number[], v: number[], t: number, c: number, _s: number, _g = 0, wait = 0) => { assert.ok([...p, ...v].every(Number.isFinite)); add(w, c, 1, t + wait); }, bolt: (_p: unknown, _q: unknown, t: number, c: number, _s: number, wait = 0) => add('bolt', c, 1, t + wait) } as unknown as Shapes;
  return { S, cols, n, get end() { return end; }, get all() { return all; } };
}
const look = (o: Partial<MorphLook> = {}): MorphLook => ({ glow: 0x80b8ff, hide: 0x485870, sub: 0x8898b8, mat: 'm', h: 1.9, r: .5, ...o });
const run = (beat: Beat, how: How, L: MorphLook, low = false, k = 1) => { const r = rec(k), shake = morphOut(r.S, beat, how, 5, 5, L, low, () => { }); return { shake, cols: r.cols, n: r.n, end: r.end, all: r.all }; };

test('199 재질마다 다르고 몸의 빛깔이 드러남. 이동 빛(하늘색 기둥)은 쓰지 않음', () => {
  const G = 0x123456, sig = new Set<string>(); for (const mat of 'fbsmjwge'.split('') as Mat[]) for (const beat of ['gather', 'burst', 'shed'] as Beat[]) { const r = run(beat, beat === 'shed' ? 'out' : 'in', look({ mat, glow: G })); assert.ok(r.cols.has(G), mat + beat); assert.ok(!r.cols.has(0x9fd0ff) && !r.n.pillar); assert.ok(r.end < (beat === 'shed' ? .6 : 1.25), `${mat} ${beat} ${r.end}`); assert.ok(r.all < 110, `${mat} ${beat} ${r.all}`); if (beat === 'burst') sig.add(Object.keys(r.n).sort().join() + (r.n.arc ?? 0)); }
  assert.ok(sig.size >= 5, [...sig].join(' | '));
  assert.deepEqual([0xff7020, 0xfff060, 0xa8ff60, 0x80b8ff, 0xb070ff, 0xe0f0ff, 0xffdc88].map(airOf), ['fire', 'bolt', 'leaf', 'wind', 'shade', 'light', 'light']);
});
test('199 풀림이 가장 조용함. 연출 줄이기·낮은 화질은 적고, 줄이기면 안 흔들림', () => {
  const a = run('burst', 'in', look()), s = run('burst', 'swap', look()), o = run('shed', 'out', look()); assert.ok(o.all < s.all && s.all < a.all, `${a.all} ${s.all} ${o.all}`); assert.equal(o.shake, 0); assert.ok(a.shake > 0 && run('burst', 'in', look({ mat: 's', r: 1 })).shake > a.shake);
  const lo = run('burst', 'in', look(), true), li = run('burst', 'in', look(), false, .55); assert.equal(lo.shake, 0); assert.ok(lo.all < a.all * .8 && li.all < a.all * .8);
});
test('199 새 변신에도 저절로: 연출 코드에 모습·몬스터 이름을 적지 않음', () => {
  const src = readFileSync(new URL('../../src/render3d/morph3d.ts', import.meta.url), 'utf8'), sc = readFileSync(new URL('../../src/render3d/scene3d.ts', import.meta.url), 'utf8'), part = sc.slice(sc.indexOf('private formU?'), sc.indexOf('private doll!'));
  assert.ok(part.length > 1000); for (const f of FORMS) for (const k of [f.id, f.mon]) if (k !== 'wind') for (const t of [src, part]) assert.ok(!t.includes(`'${k}'`), k);
  const st = readFileSync(new URL('../../src/game/state.ts', import.meta.url), 'utf8'); assert.ok(!/변신했다![^\n]*k: 'warp'/.test(st));
});

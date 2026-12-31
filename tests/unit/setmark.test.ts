// 201 세트 문양: 세트마다 모양이 다르고(색을 빼고 견줘도), 새 세트는 저절로 다른 문양을 받으며, 4개를 맞췄을 때만 뜸
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { SETS, type SetDef } from '../../src/data/content.ts';
import { setCounts } from '../../src/data/stats.ts';
import { ARMORS } from '../../src/render3d/armor3d.ts';
import { bake, M, setLook, setOn, tierOf } from '../../src/render3d/setmark.ts';
import { MARK, SetMark, TIER } from '../../src/render3d/setmark3d.ts';

const N = 96, shape = (id: string, all?: SetDef[]) => { const d = bake(setLook(id, all)!.strokes.filter(s => !s.fr), N); return Uint8Array.from({ length: N * N }, (_, i) => d[i * 2] > 100 ? 1 : 0); };
/** 천천히 돌므로 돌려 보아도 겹치지 않아야 다른 그림: 겹친 넓이 ÷ 합친 넓이의 가장 큰 값 */
const alike = (a: Uint8Array, b: Uint8Array) => { let best = 0; for (let g = 0; g < 360; g += 10) { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180); let i = 0, u = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const X = x - N / 2 + .5, Y = y - N / 2 + .5, p = Math.round(X * c - Y * s + N / 2 - .5), q = Math.round(X * s + Y * c + N / 2 - .5), v = p >= 0 && q >= 0 && p < N && q < N ? b[q * N + p] : 0, w = a[y * N + x]; i += w & v; u += w | v; } best = Math.max(best, i / u); } return best; };
const next = (id: string, arm = 'none201'): SetDef => ({ id, n: id, pieces: [id + 'b', arm, 'ring99', 'neck99'], b2: { atk: 52 }, b4: { atk: 104, def: 51, hp: 1020 } });

test('201 세트마다 모양이 다름: 색을 빼고 돌려 보아도 안 겹침', () => {
  const S = SETS.map(s => [s.id, shape(s.id)] as const); assert.equal(new Set(SETS.map(s => setLook(s.id)!.k)).size, SETS.length, '같은 문양을 두 세트가 씀');
  for (const [id, a] of S) { const n = a.reduce((x, y) => x + y, 0) / a.length; assert.ok(n > .03 && n < .4, `${id} 넓이 ${n.toFixed(3)}`); }
  for (let i = 0; i < S.length; i++) for (let j = 0; j < i; j++) { const k = alike(S[i][1], S[j][1]); assert.ok(k < .6, `${S[i][0]} 와 ${S[j][0]} 가 비슷함 ${k.toFixed(2)}`); }
});
test('201 새 세트를 더하면 저절로 다른 문양이 나옴(갑옷 문장이 이미 쓰였거나 없어도)', () => {
  const ids = ['nova', 'moss2', 'tide9', 'ashq', 'zeph'], all = [...SETS, ...ids.map((d, i) => next(d, i ? undefined : 'rimep'))], old = SETS.map(s => shape(s.id)), got = ids.map(d => shape(d, all));
  ids.forEach((d, i) => { const l = setLook(d, all)!; assert.equal(l.k, 'seal'); assert.equal(l.tier, 5); assert.ok(l.c > 0); for (const [j, o] of [...old, ...got.slice(0, i)].entries()) assert.ok(alike(got[i], o) < .6, `${d} ↔ ${j}`); });
  assert.deepEqual(setLook('nova', all)!.strokes, setLook('nova', all)!.strokes, '다시 지어도 같은 그림');
});
test('201 단계: 센 세트일수록 짙고 겹이 많고, 색은 어둡지 않음', () => {
  const o = [...SETS].sort((a, b) => a.b4.atk! - b.b4.atk!).map(tierOf); assert.deepEqual(o, [...o].sort((a, b) => a - b)); assert.equal(o[0], 1); assert.equal(o[o.length - 1], 5); assert.equal(new Set(o).size, 5);
  for (let i = 1; i < 5; i++) for (const k of [0, 1, 2, 3, 4, 5]) assert.ok(TIER[i][k] >= TIER[i - 1][k]); assert.ok(TIER.every(t => t[0] <= 1.1 && t[2] <= .25 && t[3] <= MARK.layers), '발목 위로 올라오지 않음');
  for (const s of SETS) { const c = setLook(s.id)!.c; assert.ok(Math.max(c >> 16, c >> 8 & 255, c & 255) > 180, s.id); assert.ok(s.pieces.some(p => ARMORS[p]), `${s.id} 갑옷`); } assert.ok(Object.keys(M).length >= SETS.length);
});
test('201 네 개를 다 맞췄을 때만: 갈아입으면 스러진 뒤 바뀌고, 켤 때는 조용히, 연출 줄이기면 한 겹', () => {
  const eq = (p: string[]) => ({ wep: null, arm: null, ring: null, neck: null, ...Object.fromEntries((['wep', 'arm', 'ring', 'neck'] as const).map((k, i) => [k, p[i] ? { id: p[i], e: 0, g: 0 } : null])) }), id = (p: string[]) => setOn(setCounts(eq(p) as never)), H = SETS.find(s => s.id === 'hes')!.pieces, T = SETS.find(s => s.id === 'tide')!.pieces;
  assert.equal(id(H), 'hes'); assert.equal(id(H.slice(0, 3)), null); assert.equal(id([H[0], H[1], T[2], T[3]]), null); assert.equal(id([]), null);
  const m = new SetMark(new THREE.Scene()), at = { x: 3, z: 4, k: 1, yaw: 0, night: 0, low: false, q: 0, busy: false, under: false }, run = (id: string | null, n = 1, o = {}, show = true) => { let born = 0; for (let i = 0; i < n; i++) if (m.update(1 / 30, i / 30, id, show, { ...at, ...o }, () => { sp++; })) born++; return born; }, lay = () => m.mesh.geometry.drawRange.count / 6; let sp = 0;
  assert.equal(run('hes', 60), 0, '켤 때 이미 맞춘 세트'); assert.ok(m.mesh.visible && m.a > .9); assert.equal(lay(), TIER[4][3]); const s0 = sp; run('hes', 300); assert.ok(sp - s0 >= 30 && sp - s0 <= 36, `알갱이 ${sp - s0}`);
  run('hes', 90, { busy: true }); assert.ok(Math.abs(m.a - MARK.busy) < .02); { let lo = 1, hi = 0; for (let i = 0; i < 12; i++) { run('hes', 40, { busy: true }); run('hes', 45); lo = Math.min(lo, m.a); hi = Math.max(hi, m.a); } assert.ok(hi - lo < .02, `자동 사냥 중 깜빡임 ${lo}~${hi}`); } run('hes', 200); assert.ok(m.a > .95, '싸움이 끝나면 다시 짙어짐'); run('hes', 60, { under: true }); assert.ok(Math.abs(m.a - MARK.under) < .02);
  run(null, 40); assert.equal(m.mesh.visible, false); assert.equal(run('hes', 40), 1, '새로 맞춘 순간은 한 번'); assert.equal(run('tide', 60), 1); assert.equal(m.look!.id, 'tide'); assert.equal(lay(), 1);
  run('tide', 40, {}, false); assert.equal(m.mesh.visible, false, '쓰러지면 꺼짐'); assert.equal(run('tide', 40), 0, '일어나면 조용히 다시'); assert.ok(m.mesh.visible); assert.equal(run('hes', 60, { low: true }), 0); assert.equal(lay(), 1); run('hes', 5, { q: 3 }); assert.equal(lay(), 1, '절약 화질');
});
test('246 도전 전장 문양: 짐 여덟·건틀릿·대전이 저마다 다른 그림이고 판 안에 들어감, 은총마다 색이 다름', async () => {
  const { arenaLook, HALF } = await import('../../src/render3d/setmark.ts'), { BURDENS, BOONS } = await import('../../src/data/trial.ts'); const L = [...Object.keys(BURDENS).map(b => `@trial:${b}:chain`), '@rush', '@duel'].map(arenaLook);
  assert.equal(new Set(L.map(l => l.k)).size, L.length); for (const l of L) for (const s of l.strokes) for (const [x, y] of s.p) assert.ok(Math.abs(x) < HALF && Math.abs(y) < HALF, l.id); assert.equal(new Set(Object.keys(BOONS).map(g => arenaLook('@trial:swift:' + g).c)).size, Object.keys(BOONS).length);
});

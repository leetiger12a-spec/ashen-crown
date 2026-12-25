// 194 강화 성공·증발 연출: 색은 단계표에서, 단계가 높을수록 크게, 증발은 다르게, 모두 금방 끝남
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { burstOf, enchOf } from '../../src/render3d/enchtier.ts';
import { ringOf } from '../../src/render/glow.ts';
import { enchOut, wepAt, type EnchEv } from '../../src/render3d/enchfx3d.ts';
import { enchGroup } from '../../src/render3d/enchant3d.ts';
import { Fx3D } from '../../src/render3d/fx3d.ts';
import type { Shapes } from '../../src/render3d/fxshape3d.ts';

/** 부른 모양을 적어 두는 가짜 */
function rec(k = 1) {
  const cols = new Set<number>(), n: Record<string, number> = {}; let big = 0; const add = (w: string, c: number, m = 1) => { cols.add(c); n[w] = (n[w] ?? 0) + m; };
  const S = { k, disk: (w: string, _x: number, _y: number, c: number, _a: number, r: number) => { add('disk', c); if (w === 'shock') big = Math.max(big, r); }, arc: (...a: number[]) => add('arc', a[8]), pillar: (_x: number, _y: number, c: number) => add('pillar', c), spray: (w: string, _x: number, _h: number, _y: number, m: number, c: number) => add(w, c, Math.round(m)), shoot: (w: string, _p: unknown, _v: unknown, _l: number, c: number) => add(w, c), bolt: (_p: unknown, _q: unknown, _l: number, c: number) => add('bolt', c) } as unknown as Shapes;
  return { S, cols, n, get big() { return big; } };
}
const run = (f: Partial<EnchEv>, low = false) => { const r = rec(), rings: number[] = [], shake = enchOut(r.S, { x: 5, y: 5, slot: 'wep', id: 'sword', ...f }, null, low, c => rings.push(c)); return { cols: r.cols, n: r.n, big: r.big, rings, shake, all: Object.values(r.n).reduce((a, b) => a + b, 0) }; };

test('194 색: 무기는 무기 빛 단계표 그대로(바꾸면 따라감), 갑옷은 발밑 고리 빛깔', () => {
  for (const e of [5, 7, 9, 10, 12, 15]) { const t = enchOf(e)!, b = burstOf(e); assert.deepEqual([b.a, b.b, b.two, b.k, b.n], [t.core, t.rim, t.two, t.k, t.n]); const r = run({ r: 'ok', e, from: e - 1 }); const ok = new Set([t.core, t.rim, ...(t.two ?? [])]); assert.ok([...r.cols].every(c => ok.has(c)), `+${e} 단계표에 없는 색`); assert.ok(r.cols.has(t.core) && r.cols.has(t.rim)); }
  assert.equal(new Set([0, 5, 7, 9, 10, 12, 15].map(e => burstOf(e).n)).size, 7, '메시지의 빛 이름도 단계마다 다름');
  assert.equal(burstOf(7, 'arm').a, ringOf(7)); assert.equal(burstOf(12, 'arm').a, ringOf(12)); assert.equal(burstOf(12, 'arm').k, 5, '크기는 같은 단계'); assert.equal(burstOf(3, 'arm').a, burstOf(3).a);
  assert.doesNotMatch(readFileSync(new URL('../../src/render3d/enchfx3d.ts', import.meta.url), 'utf8').split('const run = ')[1].split('const pick')[0], /0x[0-9a-f]{6}/, '성공 연출에 색을 따로 적지 않음');
});
test('194 크기: 단계가 오를수록 고리가 넓고 조각이 많음. 같은 단계 안에서는 조금 작게. 연출 줄이기면 적고 안 흔들림', () => {
  const L = [1, 5, 7, 9, 10, 12, 15].map(e => run({ r: 'ok', e, from: e - 1 }));
  for (let i = 1; i < L.length; i++) { assert.ok(L[i].all > L[i - 1].all, `조각 ${L.map(q => q.all)}`); assert.ok(L[i].big > L[i - 1].big, `고리 ${L.map(q => q.big)}`); assert.ok(L[i].shake >= L[i - 1].shake); }
  assert.equal(L[0].n.pillar, undefined, '+4 까지는 빛기둥 없이 짧게'); assert.ok(run({ r: 'ok', e: 8, from: 7 }).big < run({ r: 'ok', e: 7, from: 6 }).big);
  const lo = run({ r: 'ok', e: 15, from: 14 }, true); assert.ok(lo.all < L[6].all * .7); assert.equal(lo.shake, 0); assert.ok((L[6].n.pillar ?? 0) <= 12, '빛기둥 칸(12) 안');
});
test('194 증발: 기둥 없이 재와 불씨로 풀리고 고리가 안으로. 축복 −1 은 더 조용함', () => {
  const g = run({ r: 'gone', e: 12, from: 12 }), d = run({ r: 'down', e: 11, from: 12 }); assert.equal(g.n.pillar, undefined); assert.ok(g.n.smoke > 5 && g.n.bolt > 3 && g.rings.length === 2); assert.ok(g.cols.has(enchOf(12)!.rim), '잃은 단계의 빛');
  assert.ok(d.all < g.all / 2); assert.equal(d.n.bolt, undefined); assert.equal(d.shake, 0); assert.ok(run({ r: 'gone', e: 14, from: 14 }).all > run({ r: 'gone', e: 6, from: 6 }).all);
});
test('194 무기 자리: 칼은 끝, 지팡이는 수정, 활은 손잡이에서 터짐. 1.7초 안에 끝나고 각인은 예전 그대로', () => {
  const line = Array.from({ length: 11 }, (_, i) => new THREE.Vector3(0, i / 10, 0)), body = new THREE.Group(); body.position.set(3, 0, 4);
  for (const [mode, h] of [[0, 1], [1, .8], [2, .5]] as const) { const g = enchGroup(() => ({ line, prof: () => 1, skin: [], y: [0, 1], mode, hw: 0 })); body.add(g); const w = wepAt(g)!; assert.ok(Math.abs(w.hot[1] - h) < 1e-6); assert.deepEqual([w.hot[0], w.hot[2]], [3, 4]); }
  assert.equal(wepAt(undefined), null); assert.equal(wepAt(new THREE.Object3D()), null);
  for (const f of [{ r: 'ok', e: 15, from: 14 }, { r: 'ok', e: 1, from: 0 }, { r: 'gone', e: 14, from: 14 }, { r: 'down', e: 11, from: 12 }, { r: 'ok', slot: 'arm', e: 7, from: 6 }]) { const fx = new Fx3D(new THREE.Scene()); fx.handle({ k: 'enchant', x: 5, y: 5, ok: f.r === 'ok', ...f } as never); fx.update(1 / 60, []); assert.ok(fx.active().shapes > 0); for (let i = 0; i < 102; i++) fx.update(1 / 60, []); const a = fx.active(); assert.equal(a.shapes + a.rings, 0, JSON.stringify(f)); }
  const fx = new Fx3D(new THREE.Scene()); fx.handle({ k: 'enchant', x: 5, y: 5, ok: true } as never); fx.update(1 / 60, []); assert.ok(fx.active().shapes > 30);
});
test('194 옆으로 민 화면: 보이는 쪽도 같이 밀림', async () => {
  const { View3D } = await import('../../src/render3d/view3d.ts'), cam = new THREE.PerspectiveCamera(40, 2, .1, 100), at = new THREE.Vector3(0, 1, 0); cam.position.set(8, 13, 8); cam.lookAt(at); const v = new View3D(); v.set(cam, at);
  const far = (k: number) => [k * 11, -k * 11] as const, base = v.sees(...far(1), 1, 0); cam.setViewOffset(800, 400, 240, 0, 800, 400); v.set(cam, at); assert.ok(!base && v.sees(...far(1), 1, 0), '오른쪽이 더 보임'); cam.clearViewOffset(); v.set(cam, at); assert.equal(v.sees(...far(1), 1, 0), base);
});

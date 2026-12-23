// 3D 장식: 지도 장식 종류마다 모양이 있고, 용암 틈·빛나는 버섯이 불빛이 됨
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { decos, map, Tl, W } from '../../src/world/map.ts';
import { bandOf } from '../../src/render3d/bands.ts';
import { cliffAt, rockSpot } from '../../src/render3d/envmap.ts';
import { shapes, Deco3D, DECO_R } from '../../src/render3d/deco3d.ts';

test('모든 장식 종류에 3D 모양이 있음', () => {
  const S = shapes(), kinds = new Set(decos.map(d => d.kind));
  for (const k of kinds) assert.ok(S[k], `모양 없음: ${k}`);
  for (const [k, g] of Object.entries(S)) { assert.ok(g.getAttribute('position').count > 0, k); assert.ok(g.getAttribute('color'), `${k} 색 없음`); }
});

test('장식이 한 번에 그려지고 불빛이 생김', () => {
  const sc = new THREE.Scene(), d = new Deco3D(sc);
  const ims: THREE.InstancedMesh[] = []; sc.traverse(o => { if ((o as THREE.InstancedMesh).isInstancedMesh) ims.push(o as THREE.InstancedMesh); });
  assert.equal(ims.reduce((a, m) => a + m.count, 0), decos.length);
  const by = new Map<number, number>(); for (const m of ims) by.set(m.userData.band, (by.get(m.userData.band) ?? 0) + 1);   // 한 번에 한 띠만 그림(bands.ts)
  assert.ok(!by.has(undefined as never) && Math.max(...by.values()) <= 12, `띠마다 그리기 묶음 ${[...by.values()]}`);
  const vents = decos.filter(x => x.kind === 'vent').length, glow = decos.filter(x => x.kind === 'mush' && x.v % 2 > 1).length;
  assert.equal(d.srcs.length, vents + glow);
});

test('장식 면 수 한도, 둘레 24 m 안만 그림', () => {
  for (const [k, g] of Object.entries(shapes())) { const n = g.index!.count / 3; assert.ok(n > 100 && n < 12000, `${k} ${n}면`); assert.ok(g.getAttribute('aK'), k); for (const v of g.getAttribute('normal').array) assert.ok(Number.isFinite(v), `${k} 법선`); }
  const sc = new THREE.Scene(), d = new Deco3D(sc), near = (d as unknown as { near: { im: THREE.InstancedMesh; at: THREE.Matrix4[] }[] }).near; const p = decos.find(x => x.kind === 'grass')!;
  d.update(1, 0, 0, { emit() {} } as never, p.x, p.y);
  for (const { im, at } of near) if (im.userData.band === bandOf(p.y)) { assert.equal(im.count, at.filter(m => Math.hypot(m.elements[12] - p.x, m.elements[14] - p.y) <= DECO_R).length); }
});

test('바위는 절벽 그물 높이에 앉음(뜨지 않음)', () => {
  for (let y = 1; y < 60; y++) for (let x = 1; x < W - 1; x++) if (map[y * W + x] === Tl.RK) { const r = rockSpot(x, y); assert.ok(r.h <= cliffAt(r.x, r.y) + 1e-6 && r.h > cliffAt(r.x, r.y) - .2, `${x},${y}`); }
});

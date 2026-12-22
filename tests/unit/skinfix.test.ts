// 뼈 묶음 바로잡기(skinfix.ts): 흑기사 칼이 다리에, 마법사 치마가 손에 묶여 있지 않은지. 실제 파일(lo·mid)로 확인
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { skinFix } from '../../src/render3d/skinfix.ts';

(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
async function load(id: string, q: string) {
  const b = readFileSync(`public/lab/3d/${id}_${q}.glb`), l = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + l).toString()), bin = b.subarray(28 + l);
  for (const k of ['images', 'textures', 'samplers']) delete j[k];
  for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) j[k] = j[k].filter((x: string) => !/texture|webp/i.test(x));
  j.materials = j.materials.map(() => ({})); j.buffers[0].uri = 'data:application/octet-stream;base64,' + bin.toString('base64');
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(j), ''); let m!: THREE.SkinnedMesh; g.scene.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh; });
  return { root: g.scene, m };
}
const wOf = (m: THREE.SkinnedMesh, i: number, names: RegExp) => { let w = 0; const { skinIndex: a, skinWeight: b } = m.geometry.attributes; for (let k = 0; k < 4; k++) if (names.test(m.skeleton.bones[a.getComponent(i, k)].name)) w += b.getComponent(i, k); return w; };
const sums = (m: THREE.SkinnedMesh) => { let bad = 0; for (let i = 0; i < m.geometry.attributes.position.count; i++) if (Math.abs(wOf(m, i, /./) - 1) > .02) bad++; return bad; };

for (const q of ['lo', 'mid']) test(`뼈 묶음 바로잡기(${q})`, async () => {
  const d = await load('dknight', q), P = d.m.geometry.attributes.position, tip: number[] = [];
  for (let i = 0; i < P.count; i++) if (P.getY(i) < -.05) tip.push(i);   // 원본 자세에서 발바닥 아래로 내려간 것 = 칼끝
  assert.ok(tip.length > 20 && tip.some(i => wOf(d.m, i, /^(foot|shin)/) > .5), '고치기 전에는 칼끝이 다리에 묶여 있음');
  const f0 = d.m.geometry.index!.count; assert.ok(skinFix('dknight', d.root) > 0);
  assert.equal(tip.filter(i => wOf(d.m, i, /^hand\.?_?R/) < .99).length, 0, '칼끝은 모두 오른손'); assert.ok(d.m.geometry.index!.count > f0 * .97, '면을 너무 많이 빼지 않음'); assert.equal(sums(d.m), 0);
  const g = await load('mage', q), R = g.m.geometry.attributes.position, f1 = g.m.geometry.index!.count; skinFix('mage', g.root);   // 다시 변환한 모델은 고칠 것이 없을 수도 있음
  let low = 0; for (let i = 0; i < R.count; i++) if (R.getY(i) < .6 && wOf(g.m, i, /^(hand|farm|uarm)/) > .01) low++;
  assert.equal(low, 0, '무릎 위 60cm 아래 치마는 팔에 안 묶임'); assert.ok(g.m.geometry.index!.count > f1 * .95); assert.equal(sums(g.m), 0);
  assert.equal(skinFix('knight', d.root), 0, '기사는 그대로');
});

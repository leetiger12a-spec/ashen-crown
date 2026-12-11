// 사람 모양 아닌 몬스터 실시간 3D 틀(public/lab/3d/mon/*.glb, tools/art/k3d/rigmon.py) 검사:
// 동작 5개(날개는 fly 추가), 면 15k 이하, 질감 1024 이하, 몸 뿌리(hips)가 선 자세 대비 대기 5°·다른 동작 15° 안, 쓰러짐 끝은 눕거나(60° 넘게) 납작(젤리, 높이 35% 아래)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { upright } from '../../src/render3d/upright.ts';

(globalThis as { ProgressEvent?: unknown }).ProgressEvent ??= class extends Event { constructor(t: string, o: object) { super(t); Object.assign(this, o); } };
const DIR = 'public/lab/3d/mon/';

type J = { images?: { bufferView: number }[]; bufferViews: { byteOffset?: number; byteLength: number }[]; accessors: { count: number }[]; meshes: { primitives: { indices?: number }[] }[] };
function parse(f: string) { const b = readFileSync(f), l = b.readUInt32LE(12); return { j: JSON.parse(b.subarray(20, 20 + l).toString()) as J, bin: b.subarray(20 + l + 8) }; }
/** WebP·PNG 머리에서 가로·세로 */
function imgSize(d: Buffer): [number, number] {
  if (d.toString('ascii', 1, 4) === 'PNG') return [d.readUInt32BE(16), d.readUInt32BE(20)];
  const k = d.toString('ascii', 12, 16);
  if (k === 'VP8X') return [1 + d.readUIntLE(24, 3), 1 + d.readUIntLE(27, 3)];
  if (k === 'VP8L') { const v = d.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  return [d.readUInt16LE(26) & 0x3fff, d.readUInt16LE(28) & 0x3fff];   // VP8
}
async function load(f: string) {   // 그림 뺀 glTF(노드에는 이미지 디코더가 없음)
  const { j, bin } = parse(f) as { j: Record<string, unknown> & J; bin: Buffer };
  delete j.images; delete j.textures; delete j.samplers; delete j.extensionsUsed; delete j.extensionsRequired;
  for (const m of (j.materials as { pbrMetallicRoughness?: Record<string, unknown>; [k: string]: unknown }[]) || []) { const p = m.pbrMetallicRoughness || {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.emissiveTexture; delete m.occlusionTexture; }
  (j as Record<string, unknown>).buffers = [{ byteLength: bin.length, uri: 'data:application/octet-stream;base64,' + bin.toString('base64') }];
  return new GLTFLoader().parseAsync(JSON.stringify(j), '');
}
const files = readdirSync(DIR).filter(n => n.endsWith('.glb'));
test('몬스터 3D 틀 5종이 모두 있음', () => { for (const t of ['quad', 'wing', 'float', 'blob', 'scorp']) assert.ok(files.includes(t + '.glb'), t); });

for (const f of files) {
  test(`몬스터 3D 틀 ${f}: 휴대폰 예산(면 15k·질감 1024)`, () => {
    const { j, bin } = parse(DIR + f);
    let faces = 0; for (const m of j.meshes) for (const p of m.primitives) faces += p.indices !== undefined ? j.accessors[p.indices].count / 3 : 0;
    assert.ok(faces > 500 && faces <= 15000, `면 ${faces}`);
    for (const im of j.images || []) { const v = j.bufferViews[im.bufferView], [w, h] = imgSize(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)); assert.ok(w <= 1024 && h <= 1024, `질감 ${w}x${h}`); }
  });
  test(`몬스터 3D 틀 ${f}: 동작 이름과 똑바로 서기`, async () => {
    const g = await load(DIR + f), o = SkeletonUtils.clone(g.scene); upright(o);
    const names = g.animations.map(c => c.name).sort(), want = ['atk', 'die', 'hit', 'idle', 'walk', ...(f === 'wing.glb' ? ['fly'] : [])].sort();
    assert.deepEqual(names, want);
    o.updateMatrixWorld(true);
    const hips = o.getObjectByName('hips')!, top = o.getObjectByName('top');
    const q0 = hips.getWorldQuaternion(new THREE.Quaternion()).invert(), y0 = top?.getWorldPosition(new THREE.Vector3()).y ?? 0;
    const tilt = () => { o.updateMatrixWorld(true); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(hips.getWorldQuaternion(new THREE.Quaternion()).multiply(q0)); return Math.acos(Math.min(1, up.y)) * 180 / Math.PI; };
    const mx = new THREE.AnimationMixer(o);
    for (const c of g.animations) {
      mx.stopAllAction(); mx.clipAction(c).reset().play();
      if (c.name !== 'die') for (const t of [0, .25, .5, .75, .99]) { mx.setTime(c.duration * t); const a = tilt(); assert.ok(a < (c.name === 'idle' ? 5 : 15), `${c.name} ${Math.round(t * 100)}% 에서 ${a.toFixed(0)}° 기울어짐`); }
      else { mx.setTime(c.duration * .99); const a = tilt(); o.updateMatrixWorld(true); const flat = top ? top.getWorldPosition(new THREE.Vector3()).y / y0 : 1; assert.ok(a > 60 || flat < .35, `die 끝: 기울기 ${a.toFixed(0)}°, 높이 ${(flat * 100).toFixed(0)}%`); }
    }
  });
}

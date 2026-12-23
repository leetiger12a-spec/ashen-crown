import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BBONES, VBONES, batBase, batClips, batGeoOf, birdBase, birdClips, birdGeoOf, wildOf } from '../../src/render3d/wing3d.ts';
import { SBONES, scorpBase, scorpClips, scorpGeoOf } from '../../src/render3d/scorp3d.ts';
import { plant } from '../../src/render3d/golem3d.ts';
import { mobModel } from '../../src/render3d/models3d.ts';
import { MD } from '../../src/data/defs.ts';
import { readFileSync } from 'node:fs';
import { fleshPut } from '../../src/render3d/flesh3d.ts';
for (const l of [true, false]) for (const k of ['scorp', 'bat'] as const) fleshPut(k, l, readFileSync(`src/assets/flesh/${k}_${l ? 'l' : 'h'}.bin`));   // 구워 둔 전갈·박쥐

test('3D v91 새·박쥐·전갈: 이름에 맞는 몸, 값 유한, 뼈 무게 합 1, 면 수 상한', () => {
  assert.deepEqual(['skyhk', 'isleh', 'ashcr', 'ashwg', 'lightb', 'obsid'].map(k => [mobModel(k, MD[k], '대역'), wildOf(k).geo]), [['bird', 0], ['bird', 1], ['bird', 2], ['bat', 0], ['bat', 1], ['scorp', 0]]);
  for (const k of Object.keys(MD)) if (/새$|매$|까마귀$|박쥐$|전갈$/.test(MD[k].n)) assert.ok(['bird', 'bat', 'scorp'].includes(mobModel(k, MD[k], '대역')), `${MD[k].n} 의 몸이 ${mobModel(k, MD[k], '대역')}`);
  for (const lite of [true, false]) for (const [g, n] of [...[0, 1, 2].map(i => [birdGeoOf(i, lite), BBONES.length] as const), [batGeoOf(lite), VBONES.length] as const, [scorpGeoOf(lite), SBONES.length] as const]) {
    const w = g.attributes.skinWeight, I = g.attributes.skinIndex.array; assert.ok((n === VBONES.length ? 0 : g.index!.count / 3) < (n === SBONES.length ? lite ? 34000 : 120000 : lite ? 34000 : 120000), `면 ${g.index!.count / 3}`); assert.ok((I as Uint16Array).every(i => i < n), '없는 뼈');
    for (const a of Object.values(g.attributes)) assert.ok((a.array as Float32Array).every(Number.isFinite)); for (let i = 0; i < w.count; i++) assert.ok(Math.abs(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i) - 1) < .02, `무게 ${i}`);
  }
});
test('3D v91 동작: 이음매, 쓰러지면 땅에 붙음, 전갈 침은 머리 앞을 찌름', () => {
  const at = (base: THREE.Object3D, c: THREE.AnimationClip, t: number) => { const mx = new THREE.AnimationMixer(base), a = mx.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); mx.setTime(c.duration * t); base.updateMatrixWorld(true); let m!: THREE.SkinnedMesh; base.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh; }); const p = new THREE.Vector3(), b = new THREE.Box3(); for (let i = 0; i < m.geometry.attributes.position.count; i += 3) b.expandByPoint(m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld)); return b; };
  for (const [mk, C, B] of [[birdBase, birdClips(), BBONES], [batBase, batClips(), VBONES], [scorpBase, scorpClips(), SBONES]] as const) {
    const names = new Set(B.map(b => b[0])); plant(mk(), C.die, true);
    for (const [k, c] of Object.entries(C)) for (const t of c.tracks) { assert.ok(names.has(t.name.split('.')[0]), t.name); const s = t.getValueSize(), v = t.values, e = v.length - s; assert.ok(v.every(Number.isFinite)); if (k === 'idle' || k === 'walk' || k === 'run') for (let i = 0; i < s; i++) assert.ok(Math.abs(v[i] - v[e + i]) < .02, `${k} ${t.name} 이음매`); }
    assert.ok(C.run.userData.speed > C.walk.userData.speed && C.atk.userData.raise < C.atk.userData.contact);
    const d = at(mk(), C.die, .999); assert.ok(d.min.y > -.05 && d.min.y < .05 && d.max.y < .8, `쓰러짐 ${d.min.y} ${d.max.y}`);
    if (B !== SBONES) assert.ok(at(mk(), C.idle, .25).min.y > .2, '떠 있음'); else for (const t of [0, .25, .5, .75]) { const y = at(mk(), C.walk, t).min.y; assert.ok(y > -.08 && y < .06, `발 ${y}`); }
  }
  const o = scorpBase(), c = scorpClips().atk; at(o, c, c.userData.contact as number); const q = o.getObjectByName('stn')!.getWorldPosition(new THREE.Vector3()); assert.ok(q.z > .5 && q.y > .35 && q.y < .9, `침 ${q.y} ${q.z}`);
});

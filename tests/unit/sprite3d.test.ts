// 정령 열(3D v93, 등나방 198): 몸·뼈·동작·종류 확인
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { spriteGeoOf, spriteBase, spriteClips, spriteOf, SPRITES, XBONES } from '../../src/render3d/sprite3d.ts';
import { mobModel, CODED } from '../../src/render3d/models3d.ts';
import { fleshPut } from '../../src/render3d/flesh3d.ts';
import { readFileSync } from 'node:fs';
import { MD } from '../../src/data/defs.ts';

for (const l of [true, false]) fleshPut('spirit', l, readFileSync(`src/assets/flesh/spirit_${l ? 'l' : 'h'}.bin`));   // 구워 둔 옷·손·가면
test('정령: 열 종이 모두 정령 몸이고 종마다 모양이 다르다', () => {
  assert.equal(SPRITES.length, 10); assert.equal(CODED.sprite, 'own');
  for (const k of SPRITES) { assert.equal(mobModel(k, MD[k as keyof typeof MD], 'dknight'), 'sprite', k); assert.ok(MD[k as keyof typeof MD], k); }
  assert.equal(new Set(SPRITES.map(k => spriteOf(k).geo)).size, 10);
});
test('정령: 최고 화질 몸은 촘촘하고 가벼운 몸은 절반 이하, 깨진 점·뼈 번호 없음', () => {
  for (let n = 0; n < 10; n++) { const a = spriteGeoOf(n), b = spriteGeoOf(n, true), fa = a.index!.count / 3, fb = b.index!.count / 3;
    assert.ok(fa > 35000 && fa < 145000, `${n}: ${fa}`); assert.ok(fb < fa * .52, `${n}: ${fb}/${fa}`);
    for (const g of [a, b]) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) assert.fail(`${n}: 점 ${i}`); g.computeBoundingBox(); assert.ok(g.boundingBox!.min.y > -.1 && g.boundingBox!.max.y < 2.75, `${n}: ${g.boundingBox!.min.y}~${g.boundingBox!.max.y}`);
      const s = g.attributes.skinIndex.array; for (let i = 0; i < s.length; i++) if (s[i] >= XBONES.length) assert.fail(`${n}: 뼈 ${s[i]}`); } }
});
test('정령: 여섯 동작이 있고 서 있기·이동은 이어지며 공격은 앞으로 나갔다 돌아온다', () => {
  const C = spriteClips(), base = spriteBase(), mx = new THREE.AnimationMixer(base), hip = base.getObjectByName('hips')!, wing = base.getObjectByName('xcL')!;
  const at = (k: keyof typeof C, t: number) => { mx.stopAllAction(); const a = mx.clipAction(C[k]); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play(); mx.setTime(0); mx.update(C[k].duration * t); base.updateMatrixWorld(true); return [hip.getWorldPosition(new THREE.Vector3()), wing.getWorldPosition(new THREE.Vector3())]; };
  for (const k of ['idle', 'walk', 'run', 'atk', 'die'] as const) assert.ok(C[k], k);
  for (const k of ['idle', 'walk', 'run'] as const) { const [a, w] = at(k, 0), [b, v] = at(k, .9999); assert.ok(a.distanceTo(b) < .01 && w.distanceTo(v) < .03, `${k} 이음매`); }
  const z = (t: number) => at('atk', t)[0].z; assert.ok(z(.55) > z(.32) + .2); assert.ok(Math.abs(z(.999) - z(0)) < .05);
  assert.ok(at('die', .999)[0].y < at('die', 0)[0].y - .3);
});

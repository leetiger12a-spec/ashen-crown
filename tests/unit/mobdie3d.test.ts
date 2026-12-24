// 일반 몬스터 쓰러짐(3D v140)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { matOf, type Mat } from '../../src/audio/kind.ts'; import { MD } from '../../src/data/defs.ts'; import { DIE_HIT } from '../../src/render3d/mob3d.ts'; import { DIE_BEAT, mobOut } from '../../src/render3d/mobdie3d.ts'; import { Shapes } from '../../src/render3d/fxshape3d.ts';
const ALL: Mat[] = ['f', 'b', 's', 'm', 'j', 'w', 'g', 'e'];
test('재질마다 다르게 쓰러지고, 여럿이 겹쳐도 넘치지 않으며 모두 사라짐', () => {
  const seen = new Set<string>(); for (const mat of ALL) { const run = (k: number) => { const S = new Shapes(new THREE.Scene()); S.k = k; const L: string[] = [], w = (n: 'spray' | 'shoot' | 'disk' | 'arc') => { const f = (S[n] as (...a: unknown[]) => void).bind(S); (S as unknown as Record<string, unknown>)[n] = (...a: unknown[]) => { L.push(n + a[0]); f(...a); }; }; (['spray', 'shoot', 'disk'] as const).forEach(w); mobOut(S, mat, 0x80a060, 3, 3, 1); const n = S.live(); S.update(5); assert.equal(S.live(), 0, mat); seen.add(mat + [...new Set(L)].sort().join()); return n; }; const hi = run(1), lo = run(.55); assert.ok(hi <= 52, `${mat} ${hi}`); assert.ok(lo < hi, mat); }
  assert.equal(seen.size, ALL.length);
});
test('먼지는 몸이 닿는 때에, 모든 재질이 실제 몬스터에 쓰임', () => { assert.ok(Math.abs(DIE_BEAT.land - DIE_HIT) < .1); assert.ok(DIE_BEAT.land < DIE_BEAT.sink); assert.deepEqual([...new Set(Object.keys(MD).map(matOf))].sort(), [...ALL].sort()); });

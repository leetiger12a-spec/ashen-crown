// 직업 스킬 고유 효과(3D v140)
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { SK } from '../../src/data/content.ts'; import { Shapes } from '../../src/render3d/fxshape3d.ts'; import { chainTo, SKILL_FX, skillOut } from '../../src/render3d/skillfx3d.ts';
test('스킬마다 서로 다른 효과가 있고, 넘치지 않으며 모두 사라짐', () => {
  assert.deepEqual(Object.keys(SKILL_FX).sort(), SK.map(s => s.id).sort()); const seen = new Map<string, string>();
  for (const s of SK) { const run = (k: number) => { const S = new Shapes(new THREE.Scene()), L: string[] = []; S.k = k; for (const n of ['spray', 'shoot', 'disk', 'arc', 'pillar', 'bolt'] as const) { const f = (S[n] as (...a: unknown[]) => void).bind(S); (S as unknown as Record<string, unknown>)[n] = (...a: unknown[]) => { L.push(n + (typeof a[0] === 'string' ? a[0] : '')); f(...a); }; } if (s.id === 'chain') chainTo(S, 0, 0, 3, 1); else skillOut(S, s.id, 0, 0, 3, 1, s.r ?? 1); const n = S.live(); assert.ok(n > 4, s.id); S.update(6); assert.equal(S.live(), 0, s.id); return [n, L.sort().join()] as const; };
    const [n, sig] = run(1); assert.ok(n < 190, `${s.id} ${n}`); assert.equal(seen.get(sig), undefined, `${s.id} = ${seen.get(sig)}`); seen.set(sig, s.id); assert.ok(run(.55)[0] <= n, s.id); }
});

import { test } from 'node:test'; import assert from 'node:assert/strict';
import { LAND, blocks, rockHue } from '../../src/render3d/lands.ts';
import { deadOak, landGeos, monAt } from '../../src/render3d/land3d.ts';
import { map, W, GH, Tl, zoneAt } from '../../src/world/map.ts';
test('후반 야외 지역은 모두 표가 있고 풀·나무·돌·햇빛이 서로 다름', () => {
  const out = new Set<number>(); for (let i = GH * W; i < map.length; i++) if (map[i] === Tl.G) out.add(zoneAt(i % W, Math.floor(i / W)));
  for (const z of out) if (z >= 25) assert.ok(LAND[z], `${z}번`);
  for (const k of ['grass', 'tree', 'rock', 'sun'] as const) assert.equal(new Set(Object.values(LAND).map(l => JSON.stringify(l[k]))).size, Object.keys(LAND).length, k);
  assert.equal(rockHue(1), null); assert.equal(rockHue(25)!.length, 3);
});
test('기념물: 떨어진 막힌 칸만 대신하고, 지역마다 하나 이상, 모양이 바르게 닫힘', () => {
  const G = landGeos(), seen = new Set<number>(); assert.ok(blocks.size > 100);
  for (const i of blocks) { assert.equal(map[i], Tl.DW); const x = i % W, y = Math.floor(i / W), k = monAt(x, y); assert.ok(G[k], k); if (!k.startsWith('heap')) seen.add(zoneAt(x, y)); }
  assert.deepEqual([...seen].sort((a, b) => a - b), Object.keys(LAND).map(Number).filter(z => z !== 56 /* 181 로웬 성: 기념물 대신 성 */ && z !== 57 /* 182 지하묘지: 봉인대 */));
  for (const [k, g] of [...Object.entries(G), ['doak', deadOak(1)] as const]) { const n = g.index!.count / 3; assert.ok(n < 14000, `${k} ${n}`); g.computeBoundingBox(); const b = g.boundingBox!; assert.ok(b.min.y < 0 && b.max.y > .4, k); for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v)); for (const v of g.attributes.normal.array) assert.ok(Number.isFinite(v));
    if (k.startsWith('heap') || k === 'spire') { const P = g.attributes.position.array, I = g.index!.array; let vol = 0; for (let i = 0; i < I.length; i += 3) { const [a, c, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; vol += P[a] * (P[c + 1] * P[d + 2] - P[c + 2] * P[d + 1]) - P[a + 1] * (P[c] * P[d + 2] - P[c + 2] * P[d]) + P[a + 2] * (P[c] * P[d + 1] - P[c + 1] * P[d]); } assert.ok(vol > 0, `${k} 뒤집힘`); } }
});

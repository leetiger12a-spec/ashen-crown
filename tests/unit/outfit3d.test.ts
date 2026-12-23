import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { CLOTH, OUTFITS, outfitGeo } from '../../src/render3d/outfit3d.ts'; import { IT } from '../../src/data/defs.ts';
test('엘프 경갑·마법사 로브: 모든 갑옷에 장식과 옷감 색이 있고, 모양이 서로 다르며 가볍다', () => {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), A = { l: V(.18, 1.52, 0), r: V(-.18, 1.52, 0), c: V(0, 1.33, .12), b: V(0, 1.44, -.12), k: 1.03 }, seen = new Set<string>();
  const arms = Object.keys(IT).filter(k => IT[k].k === 'arm'); assert.ok(arms.length >= 25);
  for (const id of arms) {
    assert.ok(OUTFITS[id], `${id} 장식`); assert.ok(CLOTH[id], `${id} 옷감 색`);
    const R = outfitGeo(id, A)!, n = (R.t.attributes.position.count + (R.g?.attributes.position.count ?? 0)) / 3; assert.ok(n < 16000, `${id} 면 ${n}`);
    for (const g of [R.t, R.g]) if (g) for (const v of g.attributes.position.array) assert.ok(Number.isFinite(v), id);
    R.t.computeBoundingBox(); const b = R.t.boundingBox!; assert.ok(b.min.y > .9 && b.max.y < 2.3 && b.max.x < .75, `${id} 크기`);
    const key = [n, OUTFITS[id].m[0], OUTFITS[id].g, CLOTH[id]].join(); assert.ok(!seen.has(key), `${id} 겹침`); seen.add(key);
  }
});

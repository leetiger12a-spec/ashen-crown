import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GATE, archY, bannerGeo, gateIron, gateStone, gateWood } from '../../src/render3d/gate3d.ts';
test('성문: 문 한 벌 면 수, 빈 값 없음, 사람이 지나갈 높이', () => {
  let tri = 0; for (const f of [gateStone, gateWood, gateIron, bannerGeo]) { const g = f(); tri += g.index!.count / 3; for (const k of ['position', 'normal']) assert.ok((g.attributes[k].array as Float32Array).every(Number.isFinite), `${f.name} ${k}`); }
  assert.ok(tri < 26000, `면 ${tri}`); assert.ok(Math.abs(archY(0) - GATE.spring - GATE.rise) < 1e-6);
  const p = gateIron().attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .9 && Math.abs(p.getZ(i) - .2) < .1) assert.ok(p.getY(i) > 1.95, '쇠살 끝이 머리에 닿음');
  const q = gateStone().attributes.position; for (let i = 0; i < q.count; i++) if (Math.abs(q.getX(i)) < 1.3) assert.ok(q.getY(i) > 1.95, '길 위에 돌');
});

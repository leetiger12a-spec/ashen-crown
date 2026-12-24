import { test } from 'node:test'; import assert from 'node:assert/strict';
import { map, W, H, Tl } from '../../src/world/map.ts'; import { shoreField, waterDepth, THIN } from '../../src/render3d/water3d.ts';
test('물가 거리 그림: 물 안은 +, 떨어진 땅은 −, 가운데로 갈수록 깊고, 돌바닥 물가만 곧게 표시', () => {
  const F = shoreField(), { d, wet } = waterDepth(); let inn = 0, deep = 0, dry = 0, kerb = 0, soft = 0;
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
    const v = F.at(x + .5, y + .5);
    if (d[y * W + x] === 3) { inn++; if (v > .9) deep++; }
    let far = true; for (let j = -2; j <= 2 && far; j++) for (let i = -2; i <= 2; i++) if (wet(x + i, y + j)) { far = false; break; }
    if (far) { dry++; assert.ok(v < -.9, `마른 땅 ${x},${y} ${v}`); }
    if (map[y * W + x] === Tl.WA && d[y * W + x] === 1) { const k = F.px[(y * 2 * F.w + x * 2) * 4 + 1], st = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => [Tl.DF, Tl.ST].includes(map[(y + j) * W + x + i] as 5)); if (st && k > 100) kerb++; else if (!st && k < 100) soft++; }
  }
  assert.ok(inn > 30 && deep / inn > .95, `${deep}/${inn}`); assert.ok(dry > 1000 && kerb > 20 && soft > 50, `${dry} ${kerb} ${soft}`);
});
test('좁은 물도 보임(v134): 막힌 물 칸은 모두 잡음보다 깊어 물이 그려짐', () => {
  const F = shoreField(); let n = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map[y * W + x] === Tl.WA) { n++; const v = Math.max(...[.25, .75].flatMap(i => [.25, .75].map(j => F.at(x + i, y + j)))); assert.ok(v >= THIN - 1e-3, `안 보이는 물 ${x},${y} ${v}`); } assert.ok(n > 100, `${n}`);
});

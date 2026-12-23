// 구워 둔 몬스터 몸(flesh3d): 파일이 코드와 같은 판이고, 압축을 풀면 깎은 몸 그대로이며, 크기·면 수가 정한 한도 안
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, statSync } from 'node:fs';
import { CARVE, stamp } from '../../tools/art/k3d/flesh.ts';
import { FLESH, unpack, type FleshId } from '../../src/render3d/flesh3d.ts';
const ids = Object.values(FLESH).flat() as FleshId[], file = (id: string, l: boolean) => `src/assets/flesh/${id}_${l ? 'l' : 'h'}.bin`;
test('몸 코드를 고쳤으면 다시 구웠음(node tools/art/k3d/flesh.ts)', () => { assert.equal(readFileSync('src/assets/flesh/stamp.txt', 'utf8').trim(), stamp()); assert.deepEqual(Object.keys(CARVE).sort(), [...ids].sort()); });
for (const id of ids) test(`${id}: 압축을 풀면 깎은 몸과 같음`, () => {
  const a = CARVE[id](true), b = unpack(readFileSync(file(id, true))), P = a.attributes.position, Q = b.attributes.position; assert.equal(P.count, Q.count); assert.deepEqual(Array.from(b.index!.array), Array.from(a.index!.array));
  const gap = (k: string, e: number) => { const x = a.attributes[k], y = b.attributes[k]; let m = 0; for (let i = 0; i < x.count; i++) for (let c = 0; c < x.itemSize; c++) m = Math.max(m, Math.abs(x.getComponent(i, c) - y.getComponent(i, c))); assert.ok(m < e, `${k} ${m}`); };
  gap('position', .0002); gap('normal', .02); gap('aC', .02); gap('aM', .01); gap('aQ', .002); gap('skinIndex', .5); gap('skinWeight', .02); if (a.attributes.aW) gap('aW', .0002);
});
test('촘촘한 몸: 면·파일 크기 한도, 값이 온전함', () => { let all = 0; for (const id of ids) { const g = unpack(readFileSync(file(id, false))), n = g.index!.count / 3; all += statSync(file(id, false)).size; assert.ok(n > 50000 && n < 120000, `${id} 면 ${n}`); for (const k of Object.keys(g.attributes)) assert.ok(Array.from(g.attributes[k].array).every(Number.isFinite), `${id} ${k}`); } assert.ok(all < 3.6e6, `모두 ${all}`); });

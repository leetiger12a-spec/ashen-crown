import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
// 전체 시험 묶음(tools/fulltest.sh): 어느 묶음에도 안 드는 시험이 있으면 돌지 않고, 맞는 시험이 없는 묶음은 끝나지 않고 매달림
test('모든 브라우저 시험이 어느 묶음엔가 들고, 빈 묶음이 없음', () => {
  const sh = readFileSync('tools/fulltest.sh', 'utf8').split('\n');
  for (const f of ['game', 'view3d']) {
    const line = sh.find(l => l.includes('for p in') && l.includes(`${f}.test.ts`))!, P = [...line.split('; do')[0].matchAll(/'([^']+)'/g)].map(m => new RegExp(m[1])), T = [...readFileSync(`tests/e2e/${f}.test.ts`, 'utf8').matchAll(/\btest\(\s*(['"`])(.+?)\1,/g)].map(m => m[2]); assert.ok(T.length > 15 && P.length > 2, `${f} ${T.length} ${P.length}`);
    assert.deepEqual(T.filter(t => !P.some(p => p.test(t))), [], `${f} 빠진 시험`); assert.deepEqual(P.filter(p => !T.some(t => p.test(t))).map(String), [], `${f} 빈 묶음`);
  }
});

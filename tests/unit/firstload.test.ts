import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs'; import { dirname, join } from 'node:path';
// 251 첫 화면에서 받는 코드: 바로 이어진 import 만 따라감(형식만 쓰는 것과 나중에 부르는 import() 는 빼고)
const graph = (from: string) => { const seen = new Set<string>(), out = new Set<string>(), go = (f: string, via: string) => {
  if (seen.has(f)) return; seen.add(f); const s = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of s.matchAll(/(?:^|[\n;}]\s*)(?:import|export)\s+(?!type\b)(?:[\w*{}\s,$]+?\s+from\s+)?'([^']+)'/g)) { const u = m[1]; if (!u.startsWith('.')) { out.add(`${u} ← ${via} ${f}`); continue; } const b = join(dirname(f), u), p = [b, b + '.ts', b + '/index.ts'].find(q => q.endsWith('.ts') && existsSync(q)); if (p) go(p, via); } }; go(from, from); return { seen, out: [...out] }; };
test('첫 화면은 2D 엔진(pixi)도 3D 엔진(three)도 바로 묶지 않음: 3D 는 따로, 2D 는 켰을 때만', () => {
  const m = graph('src/main.ts'); assert.ok(m.seen.size > 60, `따라간 파일 ${m.seen.size}`); assert.deepEqual(m.out.filter(x => /^(pixi|three)/.test(x)), []);
  const g = graph('src/render3d/scene3d.ts'); assert.ok(g.out.some(x => x.startsWith('three'))); assert.deepEqual(g.out.filter(x => x.startsWith('pixi')), []);
});

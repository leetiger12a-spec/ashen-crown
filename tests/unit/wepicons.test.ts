import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { IT } from '../../src/data/defs.ts';
test('무기마다 엘프 활·마법사 지팡이 가방 아이콘이 있음(12-23)', () => {
  const W = Object.keys(IT).filter(k => IT[k].k === 'wep');
  for (const p of ['bow', 'staff']) for (const id of W) assert.ok(existsSync(`src/assets/icons/${p}_${id}.webp`), `${p}_${id}: tools/art/wep/wep.json 에 더하고 icons_wep.py·packicons_wep.py 다시`);
  const seen = new Set(W.map(id => readFileSync(`src/assets/icons/bow_${id}.webp`).toString('base64'))); assert.equal(seen.size, W.length, '보스 활 배경·보석 색이 서로 다름');
});
test('바닥에 떨어진 그림: 아이콘마다 짝이 있고 서로 다름(12-23, 예전엔 보스 장비 43종이 4장을 나눠 씀)', () => {
  const I = readdirSync('src/assets/icons'), seen = new Map<string, string>();
  for (const f of I) { assert.ok(existsSync(`src/assets/loot/${f}`), `${f}: tools/art/loot_cut.py(활·지팡이는 packicons_wep.py)로 만들 것`); const h = readFileSync(`src/assets/loot/${f}`).toString('base64'); assert.ok(!seen.has(h), `${f} = ${seen.get(h)}`); seen.set(h, f); }
});
test('갑옷마다 마법사 로브·엘프 경갑 아이콘이 있고 서로 다름(12-23)', () => {
  const W = Object.keys(IT).filter(k => IT[k].k === 'arm'), seen = new Set<string>();
  for (const p of ['robe', 'lite']) for (const id of W) { assert.ok(existsSync(`src/assets/icons/${p}_${id}.webp`), `${p}_${id}: tools/art/icons_robe.py 의 TH 에 더하고 다시`); seen.add(readFileSync(`src/assets/icons/${p}_${id}.webp`).toString('base64')); }
  assert.equal(seen.size, W.length * 2);
});

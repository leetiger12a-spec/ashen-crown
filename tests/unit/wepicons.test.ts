import { test } from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { IT } from '../../src/data/defs.ts';
test('무기마다 엘프 활·마법사 지팡이 가방 아이콘이 있음(12-23)', () => {
  const W = Object.keys(IT).filter(k => IT[k].k === 'wep');
  for (const p of ['bow', 'staff']) for (const id of W) assert.ok(existsSync(`src/assets/icons/${p}_${id}.webp`), `${p}_${id}: tools/art/wep/wep.json 에 더하고 icons_wep.py·packicons_wep.py 다시`);
  const seen = new Set(W.map(id => readFileSync(`src/assets/icons/bow_${id}.webp`).toString('base64'))); assert.equal(seen.size, W.length, '보스 활 배경·보석 색이 서로 다름');
});

// 마법사 보스 무기 이름(사용자 12-23 "마법사 보스 무기 이름도 지팡이로"): 전부 지팡이, 다른 직업은 원래 이름
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IT } from '../../src/data/defs.ts';
import { ARM_IDS, WEP_IDS, bossArmName, bossWepName } from '../../src/data/content.ts';

test('보스 무기 이름: 마법사는 지팡이, 엘프는 활, 기사·군주는 그대로', () => {
  const L = Object.keys(IT).filter(k => IT[k].k === 'wep' && !WEP_IDS.includes(k)).map(k => IT[k].n); assert.ok(L.length >= 21, String(L.length));
  const M = L.map(n => bossWepName(n, 'mage')); for (const n of M) assert.match(n, /[^검] 지팡이$/, n);
  assert.equal(new Set(M).size, L.length); assert.equal(bossWepName('카이렌의 잿빛 왕검', 'mage'), '카이렌의 잿빛 왕의 지팡이');
  const A = L.map(n => bossWepName(n, 'archer')); for (const n of A) assert.match(n, /[^검]활$|왕의 활$/, n);
  assert.equal(new Set(A).size, L.length); assert.equal(bossWepName('세르벨의 조류검', 'archer'), '세르벨의 조류활');
  for (const c of ['knight', 'lord'] as const) for (const n of L) assert.equal(bossWepName(n, c), n);
});
test('보스 갑옷 이름: 마법사는 로브, 엘프는 경갑, 기사·군주는 그대로(12-23)', () => {
  const L = Object.keys(IT).filter(k => IT[k].k === 'arm' && !ARM_IDS.includes(k)).map(k => IT[k].n); assert.ok(L.length >= 21);
  for (const [c, end] of [['mage', '로브'], ['archer', '경갑'], ['knight', '판금'], ['lord', '판금']] as const) { const N = L.map(n => bossArmName(n, c)); for (const n of N) assert.ok(n.endsWith(end), n); assert.equal(new Set(N).size, L.length); }
});

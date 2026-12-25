// 마법사 보스 무기 이름(사용자 12-23 "마법사 보스 무기 이름도 지팡이로"): 전부 지팡이, 다른 직업은 원래 이름
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IT } from '../../src/data/defs.ts';
import { ARM_IDS, WEP_IDS, bossArmName, bossWepName } from '../../src/data/content.ts';

test('보스 무기 이름: 마법사는 스태프, 엘프는 보우, 기사·군주는 그대로', () => {
  const L = Object.keys(IT).filter(k => IT[k].k === 'wep' && !WEP_IDS.includes(k)).map(k => IT[k].n); assert.ok(L.length >= 21, String(L.length));
  const M = L.map(n => bossWepName(n, 'mage')); for (const n of M) assert.match(n, /^((?!소드).)+ 스태프$/, n);
  assert.equal(new Set(M).size, L.length); assert.equal(bossWepName(IT.kairb.n, 'mage'), '카이렌 크라운 스태프');
  const A = L.map(n => bossWepName(n, 'archer')); for (const n of A) assert.match(n, /^((?!소드).)+ 보우$/, n);
  assert.equal(new Set(A).size, L.length); assert.equal(bossWepName(IT.tide.n, 'archer'), '세르벨 타이드 보우');
  for (const c of ['knight', 'lord'] as const) for (const n of L) assert.equal(bossWepName(n, c), n);
});
test('보스 갑옷 이름: 마법사는 로브, 엘프는 튜닉, 기사·군주는 그대로(12-23)', () => {
  const L = Object.keys(IT).filter(k => IT[k].k === 'arm' && !ARM_IDS.includes(k)).map(k => IT[k].n); assert.ok(L.length >= 21);
  for (const [c, end] of [['mage', '로브'], ['archer', '튜닉'], ['knight', '아머'], ['lord', '아머']] as const) { const N = L.map(n => bossArmName(n, c)); for (const n of N) assert.ok(n.endsWith(end), n); assert.equal(new Set(N).size, L.length); }
});

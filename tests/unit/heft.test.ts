// 15 설계서: 무기 무게감 → 공격 빠르기, 갑옷 무게 → 이동 빠르기 (게임 규칙)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEP, heftOf, natSwingT, TEMPO, wepKind, wepTempo, armMove, armClass, ARM_MOVE } from '../../src/data/heft.ts';
import { swingOf, swingTotal } from '../../src/render3d/motion3d.ts';

test('칼 종류마다 빠르기가 다름: 단검 < 세검 < 장검 < 대검, 장검은 배율 1', () => {
  assert.equal(wepTempo('sword'), 1); assert.ok(TEMPO.dagger < TEMPO.thin && TEMPO.thin < TEMPO.long && TEMPO.long < TEMPO.great);
  assert.deepEqual(['dagger', 'sword', 'great', 'starb', 'phtb', 'csmb', 'kairb', undefined].map(wepKind), ['dagger', 'long', 'great', 'thin', 'thin', 'great', 'long', 'dagger']);
});
test('레벨이 높은 칼이라고 느려지지 않음: 같은 종류면 같은 빠르기', () => { assert.equal(wepTempo('phxb'), wepTempo('sword')); assert.equal(wepTempo('csmb'), wepTempo('great')); });
test('자연 칼질 길이 공식이 동작 4토막 합과 같음', () => {
  for (const w of Object.values(WEP)) assert.ok(Math.abs(natSwingT(heftOf(w)) - swingTotal(swingOf(w))) < 1e-9);
});
test('초당 피해 유지: 주기 ×k, 한 번 피해 ×k', () => {
  const dps = (k: number) => (100 * k) / (.85 * k);
  for (const id of Object.keys(WEP)) assert.ok(Math.abs(dps(wepTempo(id)) - dps(1)) < 1e-9);
});
test('갑옷이 무거울수록 느림, 궁수·마법사는 이름처럼 가벼운 옷', () => {
  assert.ok(armMove('leather') > armMove('chain') && armMove('chain') > armMove('plate'));
  assert.equal(armMove('chain'), 1); assert.equal(armMove(undefined), ARM_MOVE[0]);
  assert.equal(armClass('plate', 'mage'), 0); assert.equal(armClass('plate', 'archer'), 1); assert.equal(armClass('plate', 'lord'), 3);
});

// 14 속도 체계: 배율 단일 함수, 동작 연동, 상한, 둔화 상쇄, 사냥터 추격 속도 규칙
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IT, SHOP, CPOT } from '../../src/data/defs.ts';
import { speedOf } from '../../src/data/stats.ts';
import { MOVE, HASTE, CHASE } from '../../src/data/balance.ts';
import { CLS } from '../../src/data/content.ts';
import { MD } from '../../src/data/defs.ts';
import { ATK } from '../../src/render/dir.ts';

test('기본 속도: 버프 없으면 배율 1, 이동 3.5', () => {
  assert.equal(MOVE.base, 3.5);
  assert.deepEqual(speedOf({}), { mv: 1, as: 1, cs: 1 });
});
test('1단 ×1.25, 1단+2단 공격 ×1.4375(상한 1.5 안), 장비 1단은 물약 1단과 안 겹침', () => {
  assert.deepEqual(speedOf({ h1: 9 }), { mv: 1.25, as: 1.25, cs: 1.25 });
  assert.equal(speedOf({ h1: 9, h2: 9 }).as, 1.25 * 1.15);
  assert.equal(speedOf({ h1: 9, h2c: 9 }).cs, 1.5);
  assert.deepEqual(speedOf({ h1: 9 }, true), speedOf({ h1: 9 }));
});
test('둔화 ×0.7, 1단 가속과 상쇄', () => {
  assert.equal(speedOf({}, false, 2).mv, HASTE.slow);
  assert.equal(speedOf({ h1: 9 }, false, 2).mv, 1);
});
test('어떤 배율에서도 근접 공격 간격 ≥ 공격 동작(동작 안 잘림)', () => {
  for (const b of [{}, { h1: 1 }, { h2: 1 }, { h1: 1, h2: 1 }]) {
    const { as } = speedOf(b);
    for (const c of Object.values(CLS)) if (!c.proj) assert.ok(c.cd / as >= ATK.T / as, `${c.n} ${as}`);
  }
});
test('14d 사냥터 규칙: 일반 몬스터 추격 ≤ 기본 이동 80%, 빠른 몬스터 ≤ 95%, 1단 가속이면 모두 따돌림', () => {
  for (const [k, m] of Object.entries(MD)) if (!m.boss) {
    const c = m.spd * CHASE.k;
    assert.ok(c <= MOVE.base * (m.fast ? CHASE.fast : CHASE.norm), `${k} ${c}`);
    assert.ok(c < MOVE.base * HASTE.t1, k);
  }
});
test('14b 가속 물약: 직업마다 2단 물약 1종, 1단 물약은 공용', () => {
  for (const c of Object.keys(CLS)) { const it = IT[CPOT[c]]; assert.ok(it && it.cls === c && (it.buf === 'h2' || it.buf === 'h2c'), c); }
  assert.equal(IT[CPOT.mage].buf, 'h2c');
  for (const id of ['haste', 'haste2']) assert.ok(IT[id].buf === 'h1' && !IT[id].cls && SHOP.includes(id));
  for (const id of Object.values(CPOT)) assert.ok(SHOP.includes(id));
  // 300초당 유지비: 진한 물약이 더 싸다(설계 3-6)
  assert.ok(IT.haste2.price / IT.haste2.dur! * 300 < IT.haste.price);
});
test('14b 1단+2단 공격 ×1.44(상한 1.5 안), 마법사 시전 상한 1.5', () => {
  assert.ok(Math.abs(speedOf({ h1: 1, h2: 1 }).as - 1.4375) < 1e-9);
  assert.ok(speedOf({ h1: 1, h2c: 1 }).cs <= HASTE.asCap);
  assert.equal(speedOf({ h2c: 1 }).as, 1);   // 명상은 공격 간격에 영향 없음
});

test('14c 장비 가속: 질풍 반지·물결 목걸이는 1단 상시, 능력치 점수 ×1.3, 설명에 가속', async () => {
  const { IT } = await import('../../src/data/defs.ts');
  const { gearValue, gearText } = await import('../../src/data/stats.ts');
  assert.ok(IT.gale.haste && IT.wave.haste);
  assert.equal(gearValue({ id: 'gale', e: 0, g: 0 }), 8 * 1.3);
  assert.match(gearText({ id: 'wave', e: 0, g: 0 }), /가속$/);
  assert.deepEqual(speedOf({}, true), speedOf({ h1: 1 }));
});
test('14c 마법사 바람걸음: Lv 15, 1단 가속 300초 버프', async () => {
  const { SK } = await import('../../src/data/content.ts');
  const s = SK.find(x => x.id === 'swift')!;
  assert.equal(s.cls, 'mage'); assert.equal(s.buf, 'h1'); assert.equal(s.dur, 300);
});

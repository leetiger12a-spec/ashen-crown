// 밸런스 단위 테스트: 저장본 경험치 변환 곡선과 계산기 --check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { need, needOf, BAL_VER } from '../../src/data/balance.ts';

test('저장본 버전별 이전 곡선: 0 = 22×Lv^1.85, 1 = XP_RAMP 9.9', () => {
  for (const l of [1, 5, 10, 20, 28, 35]) {
    assert.equal(needOf(0, l), Math.floor(22 * l ** 1.85));
    assert.equal(needOf(1, l), Math.floor(22 * l ** 1.85 * (1 + 9.9 * Math.min(1, (l - 1) / 27))));
  }
  assert.equal(BAL_VER, 3);
  for (const l of [1, 10, 28]) assert.equal(needOf(2, l), Math.floor(22 * l ** 1.85 * (1 + 13.5 * Math.min(1, (l - 1) / 27))));
});

test('현재 곡선은 레벨마다 증가한다', () => {
  for (let l = 1; l < 40; l++) assert.ok(need(l + 1) > need(l), `Lv ${l}`);
});

test('100 Lv 200 넘는 곡선: Lv 400까지 증가·정수·안전한 크기, 10레벨 묶음마다 4~12% 증가', () => {
  for (let l = 40; l < 400; l++) { const a = need(l), b = need(l + 1); assert.ok(b > a && Number.isSafeInteger(b), `Lv ${l}`); }
  const sum = (a: number, b: number) => { let t = 0; for (let l = a; l < b; l++) t += need(l); return t; };
  for (const a of [200, 210, 250, 300]) { const r = sum(a + 10, a + 20) / sum(a, a + 10); assert.ok(r > 1.04 && r < 1.12, `Lv ${a}: ${r.toFixed(3)}`); }
  assert.ok(sum(200, 210) < 1e8, 'Lv 200→210 합 1억 아래');
});

test('밸런스 계산기 --check 통과 (Lv 28 도달 8시간 ±15% 등)', () => {
  execFileSync(process.execPath, ['tools/balance.ts', '--check'], { stdio: 'pipe' });
});

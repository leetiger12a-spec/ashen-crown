import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dir8, sheetCol, COL, heroDir, heroCol, wepLayer } from '../../src/render/dir.ts';

test('dir8: 월드 이동 → 화면 8방향', () => {
  assert.equal(dir8(1, 1, 5), 0);    // 화면 아래
  assert.equal(dir8(1, -1, 5), 2);   // 화면 오른쪽
  assert.equal(dir8(-1, -1, 5), 4);  // 화면 위
  assert.equal(dir8(-1, 1, 5), 6);   // 화면 왼쪽
  assert.equal(dir8(1, 0, 5), 1);    // 오른쪽 아래
  assert.equal(dir8(0, 0, 5), 5);    // 정지면 이전 방향 유지
});

test('sheetCol: 상태별 열', () => {
  const m = { dead: false, die: 0, atkA: 0, hit: 0, anim: 0 };
  assert.equal(sheetCol(m, false), COL.idle);
  assert.equal(sheetCol({ ...m, anim: .2 }, true), COL.walk + 1);
  assert.equal(sheetCol({ ...m, atkA: .25 }, true), COL.atk);
  assert.equal(sheetCol({ ...m, atkA: .1 }, true), COL.atk + 1);
  assert.equal(sheetCol({ ...m, hit: .1 }, false), COL.hit);
  assert.equal(sheetCol({ ...m, dead: true, die: .9 }, false), COL.die + 2);
  for (let a = 0; a < 3; a += .01) assert.ok(sheetCol({ ...m, anim: a }, true) < 14);
});

test('주인공 시트: 방향 변환·열·무기 겹', () => {
  // dirOf 0=동(화면 오른쪽) → dir8 2, 2=화면 아래 → 0, 6=위 → 4, 4=왼쪽 → 6
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(heroDir), [2, 1, 0, 7, 6, 5, 4, 3]);
  assert.equal(heroCol(0, false, 0, 0), 0); assert.equal(heroCol(0, true, .45, 0), 8 - 4);
  assert.equal(heroCol(.35, false, 0, 0), 8); assert.equal(heroCol(.001, false, 0, 0), 11);
  const ly = { w0: 1, w1: 1, w2: 1, w3: 1 };
  assert.equal(wepLayer({ cls: 'knight', wlen: 1 }, ly), null); assert.equal(wepLayer({ cls: 'knight', wlen: 18 }, ly), 'w0');
  assert.equal(wepLayer({ cls: 'knight', wlen: 34 }, ly), 'w3'); assert.equal(wepLayer({ cls: 'mage', wlen: 26 }, { w0: 1 }), 'w0');
});

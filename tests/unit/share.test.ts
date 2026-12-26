// 219·221 가족 보스 레이드: 고를 수 있는 보스
import test from 'node:test';
import assert from 'node:assert/strict';
import { MD } from '../../src/data/defs.ts';
import { FAM, famOk } from '../../src/data/scale.ts';
test('219 가족 레이드 보스: 이야기 보스만, 모르는 값은 거절', () => {
  const K = Object.keys(MD).filter(famOk); assert.ok(K.length > 15); assert.ok(K.every(k => MD[k].boss)); assert.ok(!famOk('zarveth')); assert.ok(!famOk('__proto__')); assert.ok(!famOk(3)); assert.ok(FAM.wait >= 5);
});

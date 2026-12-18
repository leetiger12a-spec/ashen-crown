// 플레이 기록 코드(PL1-): 만들고 되읽기, 틀린 코드 거부, 저장 옮기기 코드와 섞이지 않음
import '../sim/tshook.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const L = await import('../../src/game/playlog.ts'), SC = await import('../../src/game/savecode.ts');

test('플레이 기록: 코드로 내보내고 되읽는다', () => {
  L.plogTick(90, 3); L.plogFeat('p:inv'); L.plogRate(4, 12); L.plogQuit(3, 12);
  const o = L.decodeLog(L.plogCode());
  assert.ok(o); assert.equal(Math.round(o!.zone[3]), 90); assert.equal(o!.feat['p:inv'], 1); assert.equal(o!.rate.at(-1)!.r, 4); assert.equal(o!.quits.at(-1)!.lv, 12);
  assert.match(L.summarize(o!, '<b data-a="p" data-v="inv"></b><b data-a="auto"></b>'), /안 쓴 기능 1\/2 \(auto\)/);
});
test('플레이 기록: 틀린 코드·저장 코드는 거부', () => {
  const c = L.plogCode();
  assert.equal(L.decodeLog(c.slice(0, -4) + 'AAAA'), null);
  assert.equal(L.decodeLog(SC.encodeSave('{"lv":1,"cls":"knight"}')), null);
  assert.equal(SC.decodeSave(c), null);
});

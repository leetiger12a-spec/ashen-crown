// 플레이 기록(자기개선 루프 v2): 설정에서 별점·기록 보내기 코드가 동작하고 오류가 없다
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser } from 'playwright';
import { startServer, stopServer, launch, open, saveOf } from './helpers.ts';
let b: Browser;
before(async () => { await startServer(); b = await launch(); });
after(async () => { await b?.close(); stopServer(); });
test('플레이 기록: 설정 별점 → 기록 보내기 코드(PL1-)에 남는다', async () => {
  const { page, errs } = await open(b, saveOf({ cls: 'knight', lv: 5 }));
  await page.evaluate(() => { const { S } = (window as any).__game; for (let i = 0; i < 100; i++) S.update(.05); });
  await page.click('[data-a="p"][data-v="sound"]');
  await page.click('[data-a="rate"][data-v="4"]');
  await page.click('[data-a="p"][data-v="plog"]');
  const code = await page.inputValue('#xout');
  assert.match(code, /^PL1-[0-9a-f]{8}-/);
  const o = JSON.parse(Buffer.from(code.slice(13), 'base64').toString());
  assert.equal(o.rate.at(-1).r, 4); assert.ok(o.feat['p:sound'] >= 1);
  assert.deepEqual(errs, []);
  await page.context().close();
});

// 270 설정 도우미(public/setup): 휴대폰에서 메일을 넣으면 운영자 자리가 채워진 규칙이 복사되고, 옆으로 넘치지 않음
import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import { mkdirSync, readFileSync } from 'node:fs'; import { chromium, devices } from 'playwright';
test('설정 도우미', async () => {
  const s = http.createServer((q, r) => { try { r.setHeader('content-type', q.url!.endsWith('.rules') ? 'text/plain; charset=utf-8' : 'text/html'); r.end(readFileSync('public/setup' + (q.url === '/' ? '/index.html' : q.url))); } catch { r.statusCode = 404; r.end(); } }).listen(8123), b = await chromium.launch(), errs: string[] = [];
  try {
    const p = await (await b.newContext({ ...devices['Pixel 7'], permissions: ['clipboard-read', 'clipboard-write'] })).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://localhost:8123/'); assert.ok(await p.locator('#rules').isDisabled());
    await p.fill('#mail', 'Test.User@Example.com'); await p.click('#rules'); const t = await p.evaluate(() => navigator.clipboard.readText()); assert.ok(t.includes("== 'test.user@example.com'") && !t.includes('OPERATOR_EMAIL')); assert.equal(t.length, readFileSync('public/setup/firestore.rules', 'utf8').length + 'test.user@example.com'.length - 'OPERATOR_EMAIL'.length);
    await p.locator('[data-ok]').first().click(); await p.reload(); assert.equal(await p.locator('section.ok').count(), 1); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); mkdirSync('/tmp/cs', { recursive: true }); await p.screenshot({ path: '/tmp/cs/setup.jpg', fullPage: true, type: 'jpeg', quality: 55, scale: 'css' }); assert.deepEqual(errs, []);
  } finally { await b.close(); s.close(); }
});

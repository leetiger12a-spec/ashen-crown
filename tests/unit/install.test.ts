import test from 'node:test';
import assert from 'node:assert/strict';
import { chromeUrl, howOf, inApp } from '../../src/install.ts';
const K = 'Mozilla/5.0 (Linux; Android 15; SM-A175N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0 Mobile Safari/537.36;KAKAOTALK 2610';
const C = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', SS = C.replace('Chrome/', 'SamsungBrowser/28.0 Chrome/');
test('213 앱으로 설치: 카카오톡 안은 크롬으로, 크롬·삼성 인터넷은 설치 창, 창을 못 띄우면 메뉴 안내, 설치했으면 없음', () => {
  assert.ok(inApp(K)); assert.ok(!inApp(C)); assert.ok(!inApp(SS)); assert.ok(!inApp('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) KAKAOTALK'));
  assert.equal(howOf(K, false, false), 'chrome'); assert.equal(howOf(C, false, true), 'ready'); assert.equal(howOf(SS, false, false), 'menu'); assert.equal(howOf(C, true, false), 'done');
  assert.equal(chromeUrl('https://a.io/g/?3d#x'), 'intent://a.io/g/?3d#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fa.io%2Fg%2F%3F3d;end');
});

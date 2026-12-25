// 205 첫 화면들: 무대 돌판의 겉면이 위를 보고, 직업마다 무대가 다르고, 첫 화면 그림이 가볍고, 한 화면에 글이 늘지 않음
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { ringSlabs, THEME } from '../../src/render3d/stagelook.ts';
import { CLS } from '../../src/data/content.ts';

test('205 무대 돌판: 윗면은 위를, 옆면은 바깥을 봄', () => {
  for (const [r0, r1, n] of [[0, .66, 1], [1.2, 1.78, 14]]) {
    const P: number[] = [], C: number[] = []; ringSlabs(r0, r1, n, 0, .1, 3, P, C); assert.equal(P.length, C.length); assert.ok(P.every(Number.isFinite)); let up = 0;
    for (let i = 0; i < P.length; i += 9) { const [a, b, c] = [0, 3, 6].map(k => P.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), nm = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...nm); if (L < 1e-9) continue; assert.ok(nm[1] / L > -.01, `아래를 보는 면 ${i / 9}`); if (nm[1] / L > .99) up += L / 2; }
    const A = Math.PI * (r1 * r1 - r0 * r0); assert.ok(up > A * .7 && up < A, `윗면 넓이 ${up.toFixed(2)} / ${A.toFixed(2)}`);
  }
});
test('205 직업마다 무대 빛깔·문양·알갱이·자세가 모두 다름', () => {
  assert.deepEqual(Object.keys(THEME).sort(), Object.keys(CLS).sort()); const L = Object.values(THEME);
  for (const k of [(t: typeof L[0]) => t.tint, (t: typeof L[0]) => t.mote, (t: typeof L[0]) => t.star.join(), (t: typeof L[0]) => t.yaw]) assert.equal(new Set(L.map(k)).size, L.length);
});
test('205 불러오기 화면: 그림 합계 330KB 안, 배너 글자는 그림이어도 이름은 글로 남김', () => {
  const kb = ['sky', 'sun', 'castle', 'fog', 'logo', 'party'].reduce((a, n) => a + statSync(`src/assets/title/${n}.webp`).size, 0) / 1024; assert.ok(kb < 330, `${kb.toFixed(0)}KB`);
  const h = readFileSync('index.html', 'utf8'); assert.match(h, /id="loading"[^]*<h1>잿빛 왕관<\/h1>/); for (const id of ['ldBar', 'ldMsg']) assert.ok(h.includes(`id="${id}"`)); const css = readFileSync('src/style.css', 'utf8'); assert.match(css, /prefers-reduced-motion: reduce\) \{ #loading/); assert.match(css, /html\.lite \.embers/);
});

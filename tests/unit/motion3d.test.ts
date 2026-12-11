// 15 동작: 장비 특성 → 칼질·걸음 수치, 판정 순간 유지, 시험 페이지 사본 동기
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEP, ARM, heftOf, swingOf, swingTotal, fitSwing, swingPhase, contactAt, OLD_MARKS, gaitOf, strideRate, runWeight, fadeOf } from '../../src/render3d/motion3d.ts';
import { IT as ITEMS } from '../../src/data/defs.ts';
import { labCopy, LAB } from '../../tools/art/k3d/labjs.mjs';

test('무기·갑옷 표가 defs.ts 의 모든 무기·갑옷을 덮는다', () => {
  for (const [id, it] of Object.entries(ITEMS)) {
    if (it.k === 'wep') assert.ok(WEP[id], `무기 ${id} 특성 없음`);
    if (it.k === 'arm') assert.ok(ARM[id], `갑옷 ${id} 등급 없음`);
  }
});

test('단검 < 장검 < 대검: 들기·회수 길어지고, 내려치기는 들기보다 훨씬 짧다', () => {
  const [d, s, g] = ['dagger', 'sword', 'great'].map(k => swingOf(WEP[k]));
  assert.ok(heftOf(WEP.dagger) < heftOf(WEP.sword) && heftOf(WEP.sword) < heftOf(WEP.great));
  assert.ok(d.wind < s.wind && s.wind < g.wind && d.rec < s.rec && s.rec < g.rec);
  assert.ok(swingTotal(d) < swingTotal(s) && swingTotal(s) < swingTotal(g));
  for (const x of [d, s, g]) assert.ok(x.strike < x.wind / 2, '천천히 들고 빠르게 내려침');
  assert.equal(d.shake, 0); assert.ok(g.shake > s.shake); assert.ok(g.dust && !s.dust && !d.dust);
});

test('게임 시간에 맞춰도 판정 순간은 hitIn 그대로(v11 규칙), 전체는 total 안', () => {
  for (const k of Object.keys(WEP)) for (const [hitIn, total] of [[.39, .6], [.2, .35], [.6, 1.2]]) {
    const f = fitSwing(swingOf(WEP[k]), hitIn, total);
    assert.ok(Math.abs(contactAt(f) - hitIn) < 1e-9);
    assert.ok(swingTotal(f) <= total + 1e-9);
  }
});

test('칼질 진행: 0 에서 시작, 닿는 순간 contact, 멈춤 동안 그대로, 끝에 1, 줄지 않음', () => {
  const s = swingOf(WEP.great), c = contactAt(s);
  assert.equal(swingPhase(s, OLD_MARKS, 0), 0);
  assert.ok(Math.abs(swingPhase(s, OLD_MARKS, c) - OLD_MARKS.contact) < 1e-9);
  assert.equal(swingPhase(s, OLD_MARKS, c + s.hold * .5), OLD_MARKS.contact);
  assert.equal(swingPhase(s, OLD_MARKS, swingTotal(s) + .01), 1);
  let p = 0; for (let t = 0; t < swingTotal(s); t += .005) { const q = swingPhase(s, OLD_MARKS, t); assert.ok(q >= p - 1e-12); p = q; }
  // 들기는 천천히, 내려치기는 빠르게: 같은 진행 폭을 내려치기가 훨씬 짧은 시간에 지난다
  const wv = OLD_MARKS.raise / s.wind, sv = (OLD_MARKS.contact - OLD_MARKS.raise) / s.strike; assert.ok(sv > wv);
});

test('갑옷: 무거울수록 출렁임 크고 팔 흔들림·회전 줄고 앞으로 숙임', () => {
  const [a, b] = [gaitOf(ARM.leather), gaitOf(ARM.plate)];
  assert.ok(b.bob > a.bob && b.armSwing < a.armSwing && b.turn < a.turn && b.lean > a.lean && b.moveMul < a.moveMul);
});

test('발 미끄러짐 없는 배율·걷기/달리기 섞기·섞는 시간', () => {
  assert.equal(strideRate(3.5, 1.75), 2);
  assert.equal(runWeight(1.5), 0); assert.equal(runWeight(3.5), 1); assert.ok(runWeight(2.5) > 0 && runWeight(2.5) < 1);
  assert.equal(fadeOf('idle', 'walk'), .2); assert.equal(fadeOf('walk', 'atk'), .06); assert.equal(fadeOf('walk', 'cast'), .15);
});

test('시험 페이지 사본이 원본과 같다(다르면 node tools/art/k3d/labjs.mjs)', () => {
  assert.equal(readFileSync(LAB, 'utf8'), labCopy());
});

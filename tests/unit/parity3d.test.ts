// 3D 를 2D 와 맞추는 규칙: 지역 알갱이, 화질 단계, 30 FPS 제한, 순간이동 판정
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { envOf, qualityOf, readQ, frameDue, isJump, monGlow, emberRate, squashOf, aimYaw, swingPlan, SWORD_X, ATK_CONTACT, lungeOf } from '../../src/render3d/parity3d.ts';

test('지역 알갱이: 2D 와 같은 지역에만', () => {
  assert.equal(envOf(4, 0)[0].rate, 30);
  assert.equal(envOf(2, 0).length, 0); assert.equal(envOf(2, .5).length, 1);   // 반딧불은 밤에만
  assert.equal(envOf(-1, 0).length, 1); assert.equal(envOf(8, 0).length, 0);
});

test('화질: 절약은 30 FPS·그림자 끔·해상도 1', () => {
  assert.deepEqual(qualityOf(2, 3), { ratio: 1, shadow: false, fpsCap: 30, fx: .5 });
  assert.equal(qualityOf(0, 3).ratio, 2); assert.equal(qualityOf(1, 3).ratio, 1.5); assert.equal(qualityOf(0, 1).fpsCap, 0);
  const ls = (v: string | null) => ({ getItem: () => v });
  assert.equal(readQ(ls(null)), 0); assert.equal(readQ(ls('2')), 2); assert.equal(readQ(ls('9')), 0); assert.equal(readQ(undefined), 0);
});

test('30 FPS 제한: 60Hz 화면에서 한 칸 건너 그림', () => {
  let last = 0, drawn = 0;
  for (let i = 1; i <= 120; i++) { const now = i * 1000 / 60; if (frameDue(now, last, 30)) { drawn++; last = now; } }
  assert.ok(drawn >= 58 && drawn <= 61, `${drawn}`);
  assert.ok(frameDue(16, 0, 0));
});

test('순간이동 판정: 8칸 넘게 옮기면', () => { assert.ok(!isJump(3, 4)); assert.ok(isJump(6, 6)); });

test('몬스터 몸빛·불티·눌림은 2D 와 같은 규칙', () => {
  assert.equal(monGlow('slime', false), null);
  assert.equal(monGlow('wraith', false)!.c, 0x8fa8ff);
  assert.ok(monGlow('wyrm', true)!.r > monGlow('wyrm', false)!.r);
  assert.equal(emberRate('imp', false), 3); assert.equal(emberRate('pyre', true), 14); assert.equal(emberRate('wraith', false), 0);
  assert.deepEqual(squashOf(0, false), [1, 1]); assert.deepEqual(squashOf(.14, true), [1, 1]);
  const [x, y] = squashOf(.14, false); assert.ok(Math.abs(x - 1.12) < 1e-9 && Math.abs(y - .9) < 1e-9);
  const [x2] = squashOf(.05, false); assert.ok(x2 > 1 && x2 < x);
});

test('공격 방향: 오른손 칼날이 대상 한가운데로 떨어지게 돈다', () => {
  for (const [dx, dz] of [[1, 0], [0, 1], [-.7, .7], [-1.2, -.3], [.2, -1.5]]) {
    const yaw = aimYaw(dx, dz, SWORD_X)!;
    const lx = dx * Math.cos(yaw) - dz * Math.sin(yaw), lz = dx * Math.sin(yaw) + dz * Math.cos(yaw);   // 대상을 몸 기준으로
    assert.ok(Math.abs(lx + SWORD_X) < 1e-9, `오른손 줄(-x) 위에 있어야: ${lx}`);
    assert.ok(lz > 0, '대상은 앞쪽');
  }
  assert.equal(aimYaw(0, 0, SWORD_X), null);
  assert.ok(Math.abs(aimYaw(0, 1, 0)!) < 1e-12);
});

test('칼질: 판정 순간에 닿고, 앞부분은 조금만 건너뛰고, 닿은 뒤는 다음 공격까지 천천히', () => {
  const L = .917, c = L * ATK_CONTACT;
  for (const [hit, total, skip] of [[.39, .85, .25], [.26, .57, .25], [.16, 1.4, .4], [.16, 1, .4]]) {
    const s = swingPlan(L, hit, total, skip);
    assert.ok(Math.abs(s.start + hit * s.ts1 - c) < 1e-9, '판정 순간에 칼이 닿음');
    assert.ok(s.start <= L * skip + 1e-9, '들어 올리기를 너무 많이 건너뛰지 않음');
    assert.ok(s.ts1 >= 1 && s.ts2 >= .5 && s.ts2 <= 1.5);
  }
  const k = swingPlan(L, .39, .85, .25); assert.equal(k.ts1, 1); assert.ok(k.ts2 < 1, '기본 공격속도에선 원래 빠르기, 마무리는 더 느리게');
});

test('공격 내딛기: 칼 닿는 순간 가장 앞, 처음·끝은 제자리', () => {
  assert.equal(lungeOf(0), 0); assert.equal(lungeOf(1), 0); assert.equal(lungeOf(ATK_CONTACT), 1);
  assert.ok(lungeOf(.3) > 0 && lungeOf(.3) < 1 && lungeOf(.9) > 0 && lungeOf(.9) < 1);
});

test('무기 강화 빛: 손뼈 정점에서 칼날 축', async () => {
  const { bladeAxis } = await import('../../src/render3d/parity3d.ts');
  const p: number[] = [];
  for (let i = 0; i < 40; i++) p.push(Math.cos(i) * .05, Math.sin(i) * .05, .1);   // 손(뼈 길이 .3 안)
  for (let i = 0; i < 200; i++) { const t = .5 + i / 199 * 1.5; p.push(.03 * Math.cos(i), t, .03 * Math.sin(i)); }   // y 축 칼날 .5~2
  const b = bladeAxis(p, .3)!;
  assert.ok(b, '칼 찾음');
  assert.ok(Math.abs(b.b[1] - 2) < .05 && Math.abs(b.a[1] - .5) < .05, `축 ${b.a} → ${b.b}`);
  assert.ok(b.r > .03 && b.r < .08, `굵기 ${b.r}`);
  assert.equal(bladeAxis(p.slice(0, 120), .3), null, '칼 없는 손');
});

test('가림 실루엣: 범위 안 가까운 몬스터 n 마리', async () => {
  const { xrayPick } = await import('../../src/render3d/parity3d.ts');
  assert.deepEqual([...xrayPick([5, 30, 1, Infinity, 3, 21], 22, 3)].sort(), [0, 2, 4]);
  assert.deepEqual([...xrayPick([5, 1], 22, 0)], []);
  assert.deepEqual([...xrayPick([25, 40], 22, 6)], []);
});

test('오른쪽 위 메뉴에 가방·캐릭터 선택 단추(3D·2D 공용, 사용자 12-12 "캐릭터 바꾸는게 없는거 같은데")', () => {
  const h = readFileSync('index.html', 'utf8'), menu = h.slice(h.indexOf('<div class="menu">'), h.indexOf('</div>', h.indexOf('<div class="menu">')));
  for (const v of ['inv', 'slot', 'sound']) assert.match(menu, new RegExp(`data-a="p" data-v="${v}"`), v + ' 단추 없음');
  assert.match(readFileSync('src/main.ts', 'utf8'), /if \(pmode === 'slot'\)/, '캐릭터 선택 창');
});
